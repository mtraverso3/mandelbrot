#[cfg(target_arch = "wasm32")]
mod gpu;
mod supersample;

use mandelbrot::{
    ColorBands, Coordinate, Formula, Light, MAX_STOPS, MAX_ZOOM, Outline, PRESETS, Palette,
    ReferenceOrbit, RenderOptions, Renderer, Samples, Shading, Tally, TinyPoint, Viewport, Zoom,
    parse_color,
};
use std::cell::RefCell;
use wasm_bindgen::prelude::*;

thread_local! {
    // Tasks of one view share its reference orbit
    static LAST: RefCell<Option<Renderer>> = const { RefCell::new(None) };
    // The parts of a view's points sampled last, by `(part, parts)`, to go on from at a higher limit
    static SAMPLES: RefCell<Vec<((usize, usize), Samples)>> = const { RefCell::new(Vec::new()) };
}

/// For moving around, which is the same in every fractal.
fn viewport(x: &str, y: &str, zoom: &str) -> Result<Viewport, JsError> {
    Ok(Viewport {
        center_x: x.parse()?,
        center_y: y.parse()?,
        zoom: zoom.parse()?,
        formula: Formula::Mandelbrot,
    })
}

/// What to draw: a fractal and the part of it that fills the picture. Functions that take one use
/// it up.
#[wasm_bindgen]
pub struct View(Viewport);

#[wasm_bindgen]
impl View {
    #[wasm_bindgen(constructor)]
    pub fn new(fractal: &str, x: &str, y: &str, zoom: &str) -> Result<View, JsError> {
        Ok(Self(Viewport {
            formula: fractal.parse()?,
            ..viewport(x, y, zoom)?
        }))
    }
}

fn options(width: u32, height: u32, max_iterations: u32, coloring: RenderOptions) -> RenderOptions {
    RenderOptions {
        width,
        height,
        max_iterations: max_iterations as usize,
        ..coloring
    }
}

/// How to color a render. Functions that take one use it up.
#[wasm_bindgen]
pub struct Coloring(RenderOptions);

#[wasm_bindgen]
impl Coloring {
    /// `palette` and `interior` are as in [`Palette`] and [`parse_color`]. What they do not allow
    /// is left at its default.
    #[allow(clippy::too_many_arguments)]
    #[wasm_bindgen(constructor)]
    pub fn new(
        palette: &str,
        interior: &str,
        normal_shading: bool,
        light_angle: f64,
        light_strength: f64,
        density: f64,
        shift: f64,
        outline: f64,
        outline_color: &str,
    ) -> Self {
        let default = RenderOptions::default();
        Self(RenderOptions {
            palette: palette.parse().unwrap_or(default.palette),
            interior: parse_color(interior).unwrap_or(default.interior),
            shading: if normal_shading {
                Shading::Normal
            } else {
                Shading::Flat
            },
            light: Light {
                angle: light_angle,
                strength: light_strength,
            },
            density,
            shift,
            outline: Outline {
                width: outline,
                color: parse_color(outline_color).unwrap_or(default.outline.color),
            },
            ..default
        })
    }

    /// The uniforms of the shader in `painter.js`, in its order, for a picture `width` pixels wide.
    pub fn uniforms(self, width: u32, band_scale: f64, band_phase: f64) -> Vec<f32> {
        let bands = ColorBands {
            scale: band_scale,
            phase: band_phase,
        };
        let colors = self.0.shader_colors(bands, width as f64);
        let mut values = vec![
            colors.inv_band_scale,
            colors.band_cycle,
            colors.band_phase,
            colors.stops as f32,
            colors.light[0],
            colors.light[1],
            colors.ambient_light,
            colors.light_boost,
        ];
        values.extend(colors.interior);
        values.extend(colors.outline);
        values.extend(colors.palette.as_flattened());
        values
    }
}

/// Bands to carry on from, or none (NaN) to choose them afresh.
fn bands(scale: f64, phase: f64) -> Option<ColorBands> {
    (!scale.is_nan()).then_some(ColorBands { scale, phase })
}

/// `[center_x, center_y, zoom]`
fn to_strings(view: &Viewport) -> Vec<String> {
    vec![
        view.center_x.to_string(),
        view.center_y.to_string(),
        view.zoom.to_string(),
    ]
}

/// Chooses the color bands of a view, carried on from the given ones unless they are NaN, and
/// its iteration limit too unless given one: `[iterations, scale, phase]`. [`sample`] shares
/// the same work out between workers.
#[wasm_bindgen(js_name = setUp)]
pub fn set_up(
    view: View,
    width: u32,
    height: u32,
    max_iterations: Option<u32>,
    band_scale: f64,
    band_phase: f64,
) -> Vec<f64> {
    let view = view.0;
    let bands = bands(band_scale, band_phase);
    let mut opts = RenderOptions {
        width,
        height,
        ..RenderOptions::default()
    };
    LAST.with_borrow_mut(|last| {
        let renderer = match max_iterations {
            Some(max_iterations) => {
                opts.max_iterations = max_iterations as usize;
                Renderer::continuing(&view, &opts, last.as_ref(), bands)
            }
            None => Renderer::choosing_iterations(&view, &opts, last.as_ref(), bands),
        };
        let bands = renderer.color_bands();
        let iterations = renderer.max_iterations() as f64;
        *last = Some(renderer);
        vec![iterations, bands.scale, bands.phase]
    })
}

/// Computes the reference orbit of a view, as the last arguments of [`share_orbit`], to hand it
/// to other workers. Empty for views that need none.
#[wasm_bindgen(js_name = computeOrbit)]
pub fn compute_orbit(view: View, width: u32, height: u32, max_iterations: u32) -> js_sys::Array {
    let view = view.0;
    let opts = options(width, height, max_iterations, RenderOptions::default());
    let parts = js_sys::Array::new();
    LAST.with_borrow_mut(|last| {
        let renderer = Renderer::unprobed(&view, &opts, last.as_ref());
        if let Some(orbit) = renderer.reference_orbit() {
            let (x, y) = orbit.center();
            let points = orbit.points_within(renderer.max_iterations());
            let points: Vec<f64> = points.iter().flat_map(|&(x, y)| [x, y]).collect();
            parts.push(&x.to_string().into());
            parts.push(&y.to_string().into());
            parts.push(&orbit.frac_bits().into());
            parts.push(&orbit.reach().into());
            let tiny: Vec<f64> = orbit
                .tiny_points_within(renderer.max_iterations())
                .iter()
                .flat_map(|&TinyPoint { index, x, y }| {
                    [index as f64, x.0, x.1 as f64, y.0, y.1 as f64]
                })
                .collect();
            parts.push(&js_sys::Float64Array::from(&tiny[..]).into());
            parts.push(&js_sys::Float64Array::from(&points[..]).into());
        }
        *last = Some(renderer);
    });
    parts
}

/// Follows one in `parts` of the points that choose a view's color bands and iteration limit:
/// `[limit, undecided, total, ...escapes]`, as in [`Tally`]. `limit` is the next to try when
/// choosing one, if this part alone can tell, or else 0. Quickest after the same part of the view
/// at a lower limit.
#[wasm_bindgen]
pub fn sample(
    view: View,
    width: u32,
    height: u32,
    max_iterations: u32,
    part: usize,
    parts: usize,
) -> Vec<f64> {
    let view = view.0;
    let opts = options(width, height, max_iterations, RenderOptions::default());
    let earlier = SAMPLES.with_borrow_mut(|held| {
        held.retain(|(_, samples)| *samples.view() == view);
        let index = held.iter().position(|&(which, _)| which == (part, parts))?;
        Some(held.swap_remove(index).1)
    });
    let samples = LAST.with_borrow_mut(|last| {
        let renderer = Renderer::unprobed(&view, &opts, last.as_ref());
        let samples = Samples::follow(&renderer, part, parts, earlier);
        *last = Some(renderer);
        samples
    });
    let tally = samples.tally();
    let higher = samples.higher_limit().unwrap_or(0);
    SAMPLES.with_borrow_mut(|held| held.push(((part, parts), samples)));
    let mut values = vec![higher as f64, tally.undecided as f64, tally.total as f64];
    values.extend(tally.escapes);
    values
}

/// Chooses color bands, carried on from the given ones unless they are NaN, from the escapes
/// that all parts of [`sample`] found: `[scale, phase, limit]`, with the next iteration limit to
/// try when choosing one, or 0 to settle for this one.
#[wasm_bindgen(js_name = chooseBands)]
pub fn choose_bands(
    view: View,
    max_iterations: u32,
    undecided: usize,
    total: usize,
    escapes: Vec<f64>,
    band_scale: f64,
    band_phase: f64,
) -> Vec<f64> {
    let view = view.0;
    let tally = Tally {
        escapes,
        undecided,
        total,
    };
    let bands = bands(band_scale, band_phase);
    let (bands, higher) = tally.choose(&view, max_iterations as usize, bands);
    vec![bands.scale, bands.phase, higher.unwrap_or(0) as f64]
}

fn copy_points(points: &js_sys::Float64Array) -> Vec<(f64, f64)> {
    let mut copied = Vec::with_capacity(points.length() as usize / 2);
    let mut chunk = [[0.0; 2]; 512];
    for start in (0..points.length()).step_by(2 * chunk.len()) {
        let part = points.subarray(start, start + 2 * chunk.len() as u32);
        let read = part.length() as usize / 2;
        part.copy_to(chunk[..read].as_flattened_mut());
        copied.extend(chunk[..read].iter().map(|&[x, y]| (x, y)));
    }
    copied
}

#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = shareOrbit)]
pub fn share_orbit(
    view: View,
    width: u32,
    height: u32,
    max_iterations: u32,
    orbit_x: &str,
    orbit_y: &str,
    frac_bits: u32,
    reach: f64,
    tiny: &[f64],
    points: &js_sys::Float64Array,
) -> Result<(), JsError> {
    let view = view.0;
    let opts = RenderOptions {
        width,
        height,
        max_iterations: max_iterations as usize,
        ..RenderOptions::default()
    };
    // The wasm heap never shrinks, so the last orbit has to go before the next one arrives,
    // and its points are never held twice
    LAST.set(None);
    // Samples hold on to their view's orbit
    SAMPLES.with_borrow_mut(|held| held.retain(|(_, samples)| *samples.view() == view));
    let points = copy_points(points);
    let (tiny, _) = tiny.as_chunks::<5>();
    let tiny = tiny
        .iter()
        .map(|&[index, x, x_exponent, y, y_exponent]| TinyPoint {
            index: index as usize,
            x: (x, x_exponent as i32),
            y: (y, y_exponent as i32),
        });
    let tiny = tiny.collect();
    let orbit = ReferenceOrbit::from_points(
        view.formula,
        (orbit_x.parse()?, orbit_y.parse()?),
        frac_bits,
        reach,
        points,
        tiny,
    );
    LAST.set(Some(Renderer::with_orbit(&view, &opts, orbit)));
    Ok(())
}

/// Renders rows of the view with the color bands [`choose_bands`] chose.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderRows)]
pub fn render_rows_rgba(
    view: View,
    width: u32,
    height: u32,
    max_iterations: u32,
    coloring: Coloring,
    first_row: u32,
    row_count: u32,
    band_scale: f64,
    band_phase: f64,
) -> Vec<u8> {
    let view = view.0;
    let opts = options(width, height, max_iterations, coloring.0);
    let bands = ColorBands {
        scale: band_scale,
        phase: band_phase,
    };
    LAST.with_borrow_mut(|last| {
        let renderer = Renderer::with_bands(&view, &opts, last.as_ref(), bands);
        let row_count = row_count.min(height.saturating_sub(first_row));
        let mut rgb = vec![0; width as usize * row_count as usize * 3];
        renderer.render_rows(first_row, &mut rgb);
        *last = Some(renderer);

        let (pixels, _) = rgb.as_chunks::<3>();
        pixels
            .iter()
            .flat_map(|&[r, g, b]| [r, g, b, 255])
            .collect()
    })
}

/// The packed escapes of part of the picture, for `recolor`, which needs those that track the
/// derivative for normal shading and outlines.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderEscapes)]
pub fn render_escapes(
    view: View,
    width: u32,
    height: u32,
    max_iterations: u32,
    track_derivative: bool,
    first_column: u32,
    first_row: u32,
    column_count: u32,
    row_count: u32,
    band_scale: f64,
    band_phase: f64,
) -> Vec<u32> {
    let view = view.0;
    let shading = if track_derivative {
        Shading::Normal
    } else {
        Shading::Flat
    };
    let opts = RenderOptions {
        width,
        height,
        max_iterations: max_iterations as usize,
        shading,
        ..RenderOptions::default()
    };
    let bands = ColorBands {
        scale: band_scale,
        phase: band_phase,
    };
    LAST.with_borrow_mut(|last| {
        let renderer = Renderer::with_bands(&view, &opts, last.as_ref(), bands);
        let part = renderer.cropped(first_column, first_row, column_count, row_count);
        let mut words = vec![0; column_count as usize * row_count as usize * 2];
        let (escapes, _) = words.as_chunks_mut();
        part.render_escapes(0, escapes);
        *last = Some(renderer);
        words
    })
}

/// Colors escapes from `renderEscapes`, of a picture `width` pixels wide, as RGBA.
#[wasm_bindgen]
pub fn recolor(
    escapes: &[u32],
    width: u32,
    coloring: Coloring,
    band_scale: f64,
    band_phase: f64,
) -> Vec<u8> {
    let bands = ColorBands {
        scale: band_scale,
        phase: band_phase,
    };
    let (escapes, _) = escapes.as_chunks();
    let opts = options(width, 0, 0, coloring.0);
    mandelbrot::recolor(escapes, bands, &opts)
}

#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderPixels)]
pub fn render_pixels(
    view: View,
    width: u32,
    height: u32,
    samples: u32,
    max_iterations: u32,
    coloring: Coloring,
    pixels: Vec<u32>,
    round: u32,
    band_scale: f64,
    band_phase: f64,
) -> Vec<u8> {
    let view = view.0;
    let opts = options(width, height, max_iterations, coloring.0);
    let samples = samples.max(1);
    let bands = ColorBands {
        scale: band_scale,
        phase: band_phase,
    };
    LAST.with_borrow_mut(|last| {
        let renderer = Renderer::with_bands(&view, &opts, last.as_ref(), bands);
        let points: Vec<_> = supersample::points(&pixels, width, samples, round).collect();
        let colors = renderer.render_points(&points).concat();
        *last = Some(renderer);
        supersample::average(&colors, 3, (samples * samples) as usize)
    })
}

#[wasm_bindgen(js_name = refinePixels)]
pub fn refine_pixels(rgba: &[u8], width: u32, height: u32) -> Vec<u32> {
    supersample::refine_pixels(rgba, width, height)
}

#[wasm_bindgen(js_name = paletteNames)]
pub fn palette_names() -> Vec<String> {
    Palette::BUILT_IN.map(|(name, _)| name.to_string()).to_vec()
}

/// The palette's shortest text form, or nothing if it is not one.
#[wasm_bindgen(js_name = normalizePalette)]
pub fn normalize_palette(text: &str) -> Option<String> {
    let palette: Palette = text.parse().ok()?;
    Some(palette.to_string())
}

/// Each stop's position and color, `[at, 0xrrggbb, ...]`, or nothing if `text` is not a palette.
#[wasm_bindgen(js_name = paletteStops)]
pub fn palette_stops(text: &str) -> Option<Vec<u32>> {
    let palette: Palette = text.parse().ok()?;
    let flat = palette.stops().iter().flat_map(|stop| {
        let [r, g, b] = stop.color;
        [stop.at as u32, u32::from_be_bytes([0, r, g, b])]
    });
    Some(flat.collect())
}

#[wasm_bindgen(js_name = maxStops)]
pub fn max_stops() -> usize {
    MAX_STOPS
}

#[wasm_bindgen(js_name = presetNames)]
pub fn preset_names() -> Vec<String> {
    PRESETS.map(|(name, ..)| name.to_string()).to_vec()
}

/// `[center_x, center_y, zoom, fractal]`
#[wasm_bindgen(js_name = presetView)]
pub fn preset_view(name: &str) -> Option<Vec<String>> {
    let view = mandelbrot::preset(name)?;
    let mut strings = to_strings(&view);
    strings.push(view.formula.to_string());
    Some(strings)
}

#[wasm_bindgen(js_name = fractalNames)]
pub fn fractal_names() -> Vec<String> {
    Formula::ALL.map(|formula| formula.to_string()).to_vec()
}

/// `[center_x, center_y, zoom]` after moving by fractions of the view's width.
#[wasm_bindgen]
pub fn pan(
    center_x: &str,
    center_y: &str,
    zoom: &str,
    dx: f64,
    dy: f64,
) -> Result<Vec<String>, JsError> {
    Ok(to_strings(&viewport(center_x, center_y, zoom)?.pan(dx, dy)))
}

/// `[center_x, center_y, zoom]` after zooming in on a point that far from the center, in fractions
/// of the view's width.
#[wasm_bindgen(js_name = zoomAt)]
pub fn zoom_at(
    center_x: &str,
    center_y: &str,
    zoom: &str,
    dx: f64,
    dy: f64,
    factor: f64,
) -> Result<Vec<String>, JsError> {
    let view = viewport(center_x, center_y, zoom)?;
    Ok(to_strings(&view.zoom_at(dx, dy, factor)))
}

/// The Julia set of a point as RGBA, `size` pixels a side, which has to be even.
#[wasm_bindgen(js_name = renderJulia)]
pub fn render_julia(
    fractal: &str,
    x: f64,
    y: f64,
    size: u32,
    coloring: Coloring,
) -> Result<Vec<u8>, JsError> {
    // Enough for a small picture, few enough to follow the pointer
    const MAX_ITERATIONS: u32 = 300;
    let opts = options(size, size, MAX_ITERATIONS, coloring.0);
    Ok(mandelbrot::render_julia(
        fractal.parse()?,
        x,
        y,
        size,
        &opts,
    ))
}

/// The view of the nearest minibrot, `[center_x, center_y, zoom]`, for a view of `height / width`
/// = `aspect`.
#[wasm_bindgen(js_name = findMinibrot)]
pub fn find_minibrot(view: View, aspect: f64, max_iterations: u32) -> Option<Vec<String>> {
    let view = view.0;
    let found = mandelbrot::find_minibrot(&view, aspect, max_iterations as usize);
    found.map(|minibrot| to_strings(&minibrot.view))
}

/// How far the coordinate `a` is past `b`, in widths of a view at `zoom`.
#[wasm_bindgen]
pub fn difference(a: &str, b: &str, zoom: &str) -> Result<f64, JsError> {
    let view = viewport(a, b, zoom)?;
    let difference = view.center_x.difference(&view.center_y);
    Ok((difference / view.width()).to_f64())
}

#[wasm_bindgen(js_name = normalizeCoordinate)]
pub fn normalize_coordinate(value: &str) -> Option<String> {
    value.parse::<Coordinate>().ok().map(|c| c.to_string())
}

#[wasm_bindgen(js_name = maxZoom)]
pub fn max_zoom() -> String {
    MAX_ZOOM.to_string()
}

/// The zoom as other functions return it, or nothing if it is none or too deep.
#[wasm_bindgen(js_name = normalizeZoom)]
pub fn normalize_zoom(value: &str) -> Option<String> {
    let zoom: Zoom = value.parse().ok()?;
    (zoom <= MAX_ZOOM).then(|| zoom.to_string())
}

/// How many times as deep as `b` the zoom `a` is.
#[wasm_bindgen(js_name = zoomRatio)]
pub fn zoom_ratio(a: &str, b: &str) -> Result<f64, JsError> {
    Ok(a.parse::<Zoom>()?.ratio(b.parse()?))
}

#[wasm_bindgen(js_name = zoomLog2)]
pub fn zoom_log2(zoom: &str) -> Result<f64, JsError> {
    Ok(zoom.parse::<Zoom>()?.log2())
}

/// The zoom that is 2 to the power of `log2`, up to the deepest.
#[wasm_bindgen(js_name = zoomFromLog2)]
pub fn zoom_from_log2(log2: f64) -> String {
    Zoom::from_log2(log2).min(MAX_ZOOM).to_string()
}
