#[cfg(target_arch = "wasm32")]
mod gpu;
mod supersample;

use mandelbrot::{
    ColorBands, Coordinate, MAX_ZOOM, PRESETS, Palette, ReferenceOrbit, RenderOptions, Renderer,
    Shading, Viewport,
};
use std::cell::RefCell;
use wasm_bindgen::prelude::*;

thread_local! {
    // Tasks of one view share its reference orbit
    static LAST: RefCell<Option<Renderer>> = const { RefCell::new(None) };
}

fn viewport(x: &str, y: &str, zoom: f64) -> Result<Viewport, JsError> {
    Ok(Viewport {
        center_x: x.parse()?,
        center_y: y.parse()?,
        zoom,
    })
}

fn options(
    width: u32,
    height: u32,
    max_iterations: u32,
    normal_shading: bool,
    palette: &str,
) -> RenderOptions {
    RenderOptions {
        width,
        height,
        max_iterations: max_iterations as usize,
        shading: if normal_shading {
            Shading::Normal
        } else {
            Shading::Flat
        },
        palette: Palette::from_name(palette).unwrap_or_default(),
    }
}

/// Bands to carry on from, or none (NaN) to choose them afresh.
fn bands(scale: f64, phase: f64) -> Option<ColorBands> {
    (!scale.is_nan()).then_some(ColorBands { scale, phase })
}

fn to_strings(view: &Viewport) -> Vec<String> {
    vec![view.center_x.to_string(), view.center_y.to_string()]
}

/// Chooses the color bands of a view, carried on from the given ones unless they are NaN, and
/// its iteration limit too unless given one: `[iterations, scale, phase]`.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = setUp)]
pub fn set_up(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    width: u32,
    height: u32,
    max_iterations: Option<u32>,
    band_scale: f64,
    band_phase: f64,
) -> Result<Vec<f64>, JsError> {
    let view = viewport(center_x, center_y, zoom)?;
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
        Ok(vec![iterations, bands.scale, bands.phase])
    })
}

/// The reference orbit `setUp` used, as the last arguments of [`share_orbit`], to hand it to
/// other workers. Empty for views that need none.
#[wasm_bindgen(js_name = lastOrbit)]
pub fn last_orbit() -> js_sys::Array {
    LAST.with_borrow(|last| {
        let parts = js_sys::Array::new();
        let Some(renderer) = last else {
            return parts;
        };
        if let Some(orbit) = renderer.reference_orbit() {
            let (x, y) = orbit.center();
            let points = orbit.points_within(renderer.max_iterations());
            let points: Vec<f64> = points.iter().flat_map(|&(x, y)| [x, y]).collect();
            parts.push(&x.to_string().into());
            parts.push(&y.to_string().into());
            parts.push(&orbit.frac_bits().into());
            parts.push(&orbit.reach().into());
            parts.push(&js_sys::Float64Array::from(&points[..]).into());
        }
        parts
    })
}

#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = shareOrbit)]
pub fn share_orbit(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    width: u32,
    height: u32,
    max_iterations: u32,
    orbit_x: &str,
    orbit_y: &str,
    frac_bits: u32,
    reach: f64,
    points: &[f64],
) -> Result<(), JsError> {
    let view = viewport(center_x, center_y, zoom)?;
    let opts = RenderOptions {
        width,
        height,
        max_iterations: max_iterations as usize,
        ..RenderOptions::default()
    };
    let (points, _) = points.as_chunks::<2>();
    let points = points.iter().map(|&[x, y]| (x, y)).collect();
    let orbit = ReferenceOrbit::from_points(
        (orbit_x.parse()?, orbit_y.parse()?),
        frac_bits,
        reach,
        opts.max_iterations,
        points,
    );
    LAST.set(Some(Renderer::with_orbit(&view, &opts, orbit)));
    Ok(())
}

/// Renders rows of the view with the color bands [`set_up`] chose.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderRows)]
pub fn render_rows_rgba(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    width: u32,
    height: u32,
    max_iterations: u32,
    normal_shading: bool,
    palette: &str,
    first_row: u32,
    row_count: u32,
    band_scale: f64,
    band_phase: f64,
) -> Result<Vec<u8>, JsError> {
    let view = viewport(center_x, center_y, zoom)?;
    let opts = options(width, height, max_iterations, normal_shading, palette);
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
        Ok(pixels
            .iter()
            .flat_map(|&[r, g, b]| [r, g, b, 255])
            .collect())
    })
}

/// The packed escapes of part of the picture, for `recolor`.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderEscapes)]
pub fn render_escapes(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    width: u32,
    height: u32,
    max_iterations: u32,
    normal_shading: bool,
    first_column: u32,
    first_row: u32,
    column_count: u32,
    row_count: u32,
    band_scale: f64,
    band_phase: f64,
) -> Result<Vec<u32>, JsError> {
    let view = viewport(center_x, center_y, zoom)?;
    let opts = options(width, height, max_iterations, normal_shading, "");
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
        Ok(words)
    })
}

/// Colors escapes from `renderEscapes` as RGBA. Normal shading needs them rendered with it.
#[wasm_bindgen]
pub fn recolor(
    escapes: &[u32],
    normal_shading: bool,
    palette: &str,
    band_scale: f64,
    band_phase: f64,
) -> Vec<u8> {
    let bands = ColorBands {
        scale: band_scale,
        phase: band_phase,
    };
    let (escapes, _) = escapes.as_chunks();
    let opts = options(0, 0, 0, normal_shading, palette);
    mandelbrot::recolor(escapes, bands, opts.palette, opts.shading)
}

#[allow(clippy::too_many_arguments)]
#[wasm_bindgen(js_name = renderPixels)]
pub fn render_pixels(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    width: u32,
    height: u32,
    samples: u32,
    max_iterations: u32,
    normal_shading: bool,
    palette: &str,
    pixels: Vec<u32>,
    round: u32,
    band_scale: f64,
    band_phase: f64,
) -> Result<Vec<u8>, JsError> {
    let view = viewport(center_x, center_y, zoom)?;
    let opts = options(width, height, max_iterations, normal_shading, palette);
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
        Ok(supersample::average(
            &colors,
            3,
            (samples * samples) as usize,
        ))
    })
}

#[wasm_bindgen(js_name = refinePixels)]
pub fn refine_pixels(rgba: &[u8], width: u32, height: u32) -> Vec<u32> {
    supersample::refine_pixels(rgba, width, height)
}

#[wasm_bindgen(js_name = paletteNames)]
pub fn palette_names() -> Vec<String> {
    Palette::ALL
        .map(|palette| palette.name().to_string())
        .to_vec()
}

#[wasm_bindgen(js_name = presetNames)]
pub fn preset_names() -> Vec<String> {
    PRESETS.iter().map(|(name, ..)| name.to_string()).collect()
}

/// `[center_x, center_y, zoom]`
#[wasm_bindgen(js_name = presetView)]
pub fn preset_view(name: &str) -> Option<Vec<String>> {
    mandelbrot::preset(name).map(|view| {
        let mut parts = to_strings(&view);
        parts.push(view.zoom.to_string());
        parts
    })
}

/// `[center_x, center_y]`
#[wasm_bindgen]
pub fn pan(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    dx: f64,
    dy: f64,
) -> Result<Vec<String>, JsError> {
    Ok(to_strings(&viewport(center_x, center_y, zoom)?.pan(dx, dy)))
}

/// `[center_x, center_y, zoom]`
#[wasm_bindgen(js_name = zoomAt)]
pub fn zoom_at(
    center_x: &str,
    center_y: &str,
    zoom: f64,
    dx: f64,
    dy: f64,
    factor: f64,
) -> Result<Vec<String>, JsError> {
    let view = viewport(center_x, center_y, zoom)?.zoom_at(dx, dy, factor);
    let mut parts = to_strings(&view);
    parts.push(view.zoom.to_string());
    Ok(parts)
}

#[wasm_bindgen]
pub fn difference(a: &str, b: &str) -> Result<f64, JsError> {
    Ok(a.parse::<Coordinate>()?.difference(&b.parse()?))
}

#[wasm_bindgen(js_name = normalizeCoordinate)]
pub fn normalize_coordinate(value: &str) -> Option<String> {
    value.parse::<Coordinate>().ok().map(|c| c.to_string())
}

#[wasm_bindgen(js_name = maxZoom)]
pub fn max_zoom() -> f64 {
    MAX_ZOOM
}
