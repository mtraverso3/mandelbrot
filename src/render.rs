use crate::bands::{ColorBands, MIN_PROBE_ESCAPES, Spread};
use crate::color::{self, CYCLE, Light, Outline, Palette, Shader};
use crate::deep::unit_exponent;
use crate::fill::{Iterate, TILE, Tile};
use crate::formula::{Complex, Linear, Map, Matrix, with_map};
use crate::perturbation::ReferenceOrbit;
use crate::probe::{Points, Tally};
use crate::recolor::{PACKED_INTERIOR, PackedEscape, pack};
use crate::scaled::ldexp;
use crate::weight::{INTERIOR_POINT, weight_code};
use crate::{Coordinate, Formula, Scaled, Zoom};
use image::{Rgb, RgbImage};
use rayon::prelude::*;
use std::sync::Arc;

#[derive(Clone, Debug, PartialEq)]
pub struct Viewport {
    pub center_x: Coordinate,
    pub center_y: Coordinate,
    pub zoom: Zoom,
    pub formula: Formula,
}

impl Viewport {
    pub fn from_f64(center_x: f64, center_y: f64, zoom: f64) -> Self {
        Self {
            center_x: Coordinate::from_f64(center_x),
            center_y: Coordinate::from_f64(center_y),
            zoom: Zoom::from(zoom),
            formula: Formula::default(),
        }
    }

    /// How much of the plane the view shows from left to right.
    pub fn width(&self) -> Scaled {
        Scaled::from(BASE_VIEW_WIDTH) / self.zoom.scaled()
    }

    /// Moves by fractions of the view's width, in both directions.
    pub fn pan(&self, dx: f64, dy: f64) -> Self {
        let scale = center_digits(self.zoom);
        let width = self.width();
        Self {
            center_x: self.center_x.offset(width * dx.into(), scale),
            center_y: self.center_y.offset(width * dy.into(), scale),
            zoom: self.zoom,
            formula: self.formula,
        }
    }

    /// Zooms by `factor`, up to [`MAX_ZOOM`], while the point at (`dx`, `dy`) stays in place. That
    /// is where it lies from the center, in fractions of the view's width.
    pub fn zoom_at(&self, dx: f64, dy: f64, factor: f64) -> Self {
        let zoom = (self.zoom * factor).min(MAX_ZOOM);
        let keep = self.width() * (1.0 - self.zoom.ratio(zoom)).into();
        let scale = center_digits(zoom);
        Self {
            center_x: self.center_x.offset(keep * dx.into(), scale),
            center_y: self.center_y.offset(keep * dy.into(), scale),
            zoom,
            formula: self.formula,
        }
    }
}

fn center_digits(zoom: Zoom) -> u32 {
    zoom.scaled().log10().max(0.0).ceil() as u32 + 10
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[cfg_attr(feature = "cli", derive(clap::ValueEnum))]
pub enum Shading {
    Flat,
    Normal,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RenderOptions {
    pub width: u32,
    pub height: u32,
    pub max_iterations: usize,
    pub shading: Shading,
    pub palette: Palette,
    /// The color of points that never escape.
    pub interior: Rgb<u8>,
    pub light: Light,
    /// How many times as fast the colors change from point to point as the bands say.
    pub density: f64,
    /// How far the colors are moved along the palette, in cycles.
    pub shift: f64,
    pub outline: Outline,
}

impl RenderOptions {
    /// Whether the colors depend on the direction of the set or the distance to it.
    pub(crate) fn tracks_derivative(&self) -> bool {
        self.shading == Shading::Normal || self.outline.width > 0.0
    }

    /// The bands to draw a view with whose bands are `bands`.
    pub(crate) fn drawn_bands(&self, bands: ColorBands) -> ColorBands {
        bands.repainted(self.density, self.shift * CYCLE)
    }
}

impl Default for RenderOptions {
    fn default() -> Self {
        Self {
            width: 4096,
            height: 3280,
            max_iterations: 1500,
            shading: Shading::Normal,
            palette: Palette::CLASSIC,
            interior: color::WHITE,
            light: Light::default(),
            density: 1.0,
            shift: 0.0,
            outline: Outline::default(),
        }
    }
}

pub(crate) const ESCAPE_RADIUS_SQR: f64 = 100.0 * 100.0;
pub const PERTURBATION_ZOOM: Zoom = Zoom::from_f64(1e10);
pub const MAX_ZOOM: Zoom = Zoom::MAX;
pub(crate) const LANES: usize = 8;
const PROBE_COLUMNS: usize = 64;
pub const MAX_AUTO_ITERATIONS: usize = 400_000;
const UNDECIDED_FRACTION: f64 = 0.01;
pub(crate) const CYCLE_CHECK_START: usize = 16;
pub(crate) const BASE_VIEW_WIDTH: f64 = 3.0;

/// What a coarse grid of a view's points tells about it.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Probe {
    spread: Option<Spread>,
    /// Whether a higher iteration limit would tell more of the points apart
    undecided: bool,
}

impl Probe {
    pub(crate) fn new(mut tally: Tally, formula: Formula, max_iterations: usize) -> Self {
        // Folded fractals hold points that wander forever without settling, which no limit
        // decides. Once hardly any point still escapes late, the undecided ones are likely those.
        let wandering = formula != Formula::Mandelbrot
            && tally.escapes.len() >= MIN_PROBE_ESCAPES
            && !is_many(tally.late(max_iterations), tally.total);
        Self {
            undecided: is_many(tally.undecided, tally.total) && !wandering,
            spread: Spread::of(&mut tally.escapes),
        }
    }

    /// Whether a probe of `total` points is sure to find `max_iterations` too low, whatever became
    /// of those that are not in `tally`.
    pub(crate) fn shows_too_low(
        tally: &Tally,
        total: usize,
        formula: Formula,
        max_iterations: usize,
    ) -> bool {
        let wandering =
            formula != Formula::Mandelbrot && !is_many(tally.late(max_iterations), total);
        is_many(tally.undecided, total) && !wandering
    }

    /// Bands carried on from `previous`, or chosen afresh.
    pub(crate) fn color_bands(&self, view: &Viewport, previous: Option<ColorBands>) -> ColorBands {
        match previous {
            Some(previous) => previous.continued(self.spread),
            None => ColorBands::fresh(zoom_band_scale(view.zoom), self.spread),
        }
    }

    /// The next limit to try when choosing one, unless this settles for `limit`.
    pub(crate) fn higher_limit(&self, limit: usize) -> Option<usize> {
        self.undecided.then(|| next_limit(limit))?
    }
}

/// The limit to try after `limit`, unless that is the last.
pub(crate) fn next_limit(limit: usize) -> Option<usize> {
    let higher = limit * 4;
    (higher <= MAX_AUTO_ITERATIONS).then_some(higher)
}

/// Whether `count` of the probe's `total` points are enough to matter.
fn is_many(count: usize, total: usize) -> bool {
    count as f64 > UNDECIDED_FRACTION * total as f64
}

/// The lowest limit, from the default up by factors of 4, at which almost every point of the
/// view is known to escape or to be interior.
pub fn auto_iterations(view: &Viewport, width: u32, height: u32) -> usize {
    let opts = RenderOptions {
        width,
        height,
        ..RenderOptions::default()
    };
    Renderer::choosing_iterations(view, &opts, None, None).max_iterations()
}

/// Rows of the grid of points that choose color bands and iteration limits.
fn probe_rows(width: u32, height: u32) -> usize {
    let aspect = height as f64 / width as f64;
    ((PROBE_COLUMNS as f64 * aspect).round() as usize).clamp(1, 4 * PROBE_COLUMNS)
}

/// How many points that grid has.
pub(crate) fn probe_points(width: u32, height: u32) -> usize {
    probe_rows(width, height) * PROBE_COLUMNS
}

pub fn render(view: &Viewport, opts: &RenderOptions) -> RgbImage {
    Renderer::new(view, opts).render()
}

pub fn render_rows(view: &Viewport, opts: &RenderOptions, first_row: u32, rows: &mut [u8]) {
    Renderer::new(view, opts).render_rows(first_row, rows);
}

/// Rounded up so slightly different resolutions of a view can share one orbit.
fn orbit_aspect(opts: &RenderOptions) -> f64 {
    (opts.height as f64 / opts.width.max(1) as f64 * 8.0).ceil() / 8.0
}

/// The orbit `previous` used if it can serve this view too, or a new one around its center.
fn reference_orbit(
    view: &Viewport,
    opts: &RenderOptions,
    previous: Option<&Renderer>,
) -> Arc<ReferenceOrbit> {
    let aspect = orbit_aspect(opts);
    let limit = opts.max_iterations;
    previous
        .and_then(|p| p.orbit.as_ref())
        .and_then(|orbit| orbit.serving(view, limit, aspect))
        .unwrap_or_else(|| Arc::new(ReferenceOrbit::compute(view, limit, aspect)))
}

pub struct Renderer {
    view: Viewport,
    opts: RenderOptions,
    frame: Frame,
    orbit: Option<Arc<ReferenceOrbit>>,
    probe: Option<Probe>,
}

impl Renderer {
    pub fn new(view: &Viewport, opts: &RenderOptions) -> Self {
        Self::reusing(view, opts, None)
    }

    pub fn view(&self) -> &Viewport {
        &self.view
    }

    pub(crate) fn options(&self) -> &RenderOptions {
        &self.opts
    }

    pub fn max_iterations(&self) -> usize {
        self.opts.max_iterations
    }

    pub fn reusing(view: &Viewport, opts: &RenderOptions, previous: Option<&Renderer>) -> Self {
        Self::continuing(view, opts, previous, None)
    }

    /// Like [`Renderer::reusing`], with color bands carried on from `bands`, typically those
    /// of the previous view, instead of chosen afresh for this one.
    pub fn continuing(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
    ) -> Self {
        Self::probing(view, opts, previous, bands, &mut None)
    }

    /// Like [`Renderer::continuing`], with the limit [`auto_iterations`] chooses in place of
    /// the one in `opts`.
    pub fn choosing_iterations(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
    ) -> Self {
        let with_limit = |max_iterations| RenderOptions {
            max_iterations,
            ..*opts
        };
        let first = with_limit(RenderOptions::default().max_iterations);
        let mut points = None;
        let mut renderer = Self::probing(view, &first, previous, bands, &mut points);
        while let Some(limit) = renderer.higher_limit() {
            let opts = with_limit(limit);
            renderer = Self::probing(view, &opts, Some(&renderer), bands, &mut points);
        }
        renderer
    }

    /// [`Renderer::continuing`], which probes by following `points` further, where there are any
    /// from a lower limit, and leaves them there for a higher one.
    fn probing(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
        points: &mut Option<Points>,
    ) -> Self {
        let mut renderer = Self::unprobed(view, opts, previous);
        let probe = renderer.probe.unwrap_or_else(|| {
            let followed = points
                .take()
                .and_then(|points| points.with_orbit(renderer.orbit.as_ref()));
            let points = points.insert(followed.unwrap_or_else(|| renderer.probe_points(0, 1)));
            points.follow(opts.max_iterations);
            Probe::new(
                Tally::of(&points.outcomes),
                view.formula,
                opts.max_iterations,
            )
        });
        renderer.set_probe(probe, bands);
        renderer
    }

    /// Renders with exactly `bands`, as chosen by another renderer of the same view.
    pub fn with_bands(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: ColorBands,
    ) -> Self {
        let mut renderer = Self::unprobed(view, opts, previous);
        renderer.set_bands(bands);
        renderer
    }

    /// Hands another renderer's reference orbit to later renderers of the view, through their
    /// `previous`.
    pub fn with_orbit(view: &Viewport, opts: &RenderOptions, orbit: ReferenceOrbit) -> Self {
        let mut renderer = Self {
            view: view.clone(),
            opts: *opts,
            frame: Frame::new(view, opts),
            orbit: None,
            probe: None,
        };
        renderer.set_orbit(Arc::new(orbit));
        renderer
    }

    /// Takes over what it can from `previous`, including the outcome of probing the same view.
    /// Color bands are left to choose.
    pub fn unprobed(view: &Viewport, opts: &RenderOptions, previous: Option<&Renderer>) -> Self {
        let rows = |opts: &RenderOptions| probe_rows(opts.width, opts.height);
        let mut renderer = Self {
            view: view.clone(),
            opts: *opts,
            frame: Frame::new(view, opts),
            orbit: None,
            probe: previous
                .filter(|p| {
                    p.view == *view
                        && p.opts.max_iterations == opts.max_iterations
                        && rows(&p.opts) == rows(opts)
                })
                .and_then(|p| p.probe),
        };
        if view.zoom >= PERTURBATION_ZOOM {
            renderer.set_orbit(reference_orbit(view, opts, previous));
        }
        renderer
    }

    fn set_orbit(&mut self, orbit: Arc<ReferenceOrbit>) {
        self.frame.measure_from(&orbit, &self.view);
        self.orbit = Some(orbit);
    }

    pub(crate) fn set_probe(&mut self, probe: Probe, bands: Option<ColorBands>) {
        self.set_bands(probe.color_bands(&self.view, bands));
        self.probe = Some(probe);
    }

    fn set_bands(&mut self, bands: ColorBands) {
        self.frame.bands = bands;
        self.frame.drawn_bands = self.opts.drawn_bands(bands);
    }

    /// The next limit to try when choosing one, unless the probe settled for this one.
    pub(crate) fn higher_limit(&self) -> Option<usize> {
        self.probe?.higher_limit(self.opts.max_iterations)
    }

    fn probe_rows(&self) -> usize {
        probe_rows(self.opts.width, self.opts.height)
    }

    /// Every one in `parts` of the points to probe, from the one at `part`.
    pub(crate) fn probe_points(&self, part: usize, parts: usize) -> Points {
        let (width, height) = (self.opts.width as f64, self.opts.height as f64);
        let rows = self.probe_rows();
        let offsets = (part..rows * PROBE_COLUMNS).step_by(parts).map(|point| {
            let x = (point % PROBE_COLUMNS) as f64 + 0.5;
            let y = (point / PROBE_COLUMNS) as f64 + 0.5;
            self.frame
                .offset_at(x * width / PROBE_COLUMNS as f64, y * height / rows as f64)
        });
        let (center_x, center_y) = (self.frame.center_x, self.frame.center_y);
        match &self.orbit {
            Some(orbit) => Points::perturbed(orbit.clone(), self.frame.unit, offsets),
            None => Points::direct(
                self.view.formula,
                offsets.map(|(dx, dy)| (center_x + dx, center_y + dy)),
            ),
        }
    }

    /// Renders only part of this one's picture: `width` by `height` pixels from (`left`, `top`).
    pub fn cropped(&self, left: u32, top: u32, width: u32, height: u32) -> Self {
        let mut frame = self.frame.clone();
        frame.left -= left as f64;
        frame.top -= top as f64;
        Self {
            view: self.view.clone(),
            opts: RenderOptions {
                width,
                height,
                ..self.opts
            },
            frame,
            orbit: self.orbit.clone(),
            probe: None,
        }
    }

    pub fn color_bands(&self) -> ColorBands {
        self.frame.bands
    }

    #[cfg(feature = "gpu")]
    pub(crate) fn shader_colors(&self) -> color::ShaderColors {
        self.opts
            .shader_colors(self.frame.bands, self.frame.image_width)
    }

    pub fn reference_orbit(&self) -> Option<&Arc<ReferenceOrbit>> {
        self.orbit.as_ref()
    }

    pub fn render(&self) -> RgbImage {
        let mut img = RgbImage::new(self.opts.width, self.opts.height);
        self.render_rows(0, &mut img);
        img
    }

    pub fn render_rows(&self, first_row: u32, rows: &mut [u8]) {
        if self.opts.width == 0 || rows.is_empty() {
            return;
        }
        self.check_rows(first_row, rows.len(), 3);
        let frame = &self.frame;
        let (pixels, _) = rows.as_chunks_mut::<3>();
        if self.opts.tracks_derivative() {
            self.map_rows::<true, _>(first_row, pixels, |e| frame.color(e).0);
        } else {
            self.map_rows::<false, _>(first_row, pixels, |e| frame.color(e).0);
        }
    }

    /// Like [`Renderer::render_rows`], but keeps what [`crate::recolor`] needs to color the
    /// pixels.
    pub fn render_escapes(&self, first_row: u32, escapes: &mut [PackedEscape]) {
        if self.opts.width == 0 || escapes.is_empty() {
            return;
        }
        self.check_rows(first_row, escapes.len(), 1);
        let pixel_size = self.frame.pixel_size;
        if self.opts.tracks_derivative() {
            self.map_rows::<true, _>(first_row, escapes, |e| {
                e.map_or(PACKED_INTERIOR, |e| {
                    let distance = e.distance() / pixel_size;
                    pack(e.smooth_iterations(), e.normal(), distance)
                })
            });
        } else {
            self.map_rows::<false, _>(first_row, escapes, |e| {
                e.map_or(PACKED_INTERIOR, |e| {
                    pack(e.smooth_iterations(), (1.0, 0.0), f64::INFINITY)
                })
            });
        }
    }

    fn check_rows(&self, first_row: u32, len: usize, pixel_len: usize) {
        let row_len = self.opts.width as usize * pixel_len;
        assert!(
            len.is_multiple_of(row_len)
                && first_row as usize + len / row_len <= self.opts.height as usize,
            "row buffer must hold whole rows within the image"
        );
    }

    /// Fills whole rows with `pixel` of each pixel's escape.
    fn map_rows<const TRACK_DERIVATIVE: bool, T: Send>(
        &self,
        first_row: u32,
        rows: &mut [T],
        pixel: impl Fn(Option<&Escape>) -> T + Sync,
    ) {
        match &self.orbit {
            None => with_map!(self.view.formula, M => {
                self.map_direct::<M, TRACK_DERIVATIVE, T>(first_row, rows, pixel)
            }),
            Some(orbit) => self.map_perturbed::<TRACK_DERIVATIVE, T>(orbit, first_row, rows, pixel),
        }
    }

    /// Colors arbitrary points, in pixels from the image's top left. After each color comes how
    /// little it should count in an average: see [`point_weight`](crate::point_weight).
    pub fn render_points(&self, points: &[[f32; 2]]) -> Vec<[u8; 4]> {
        match &self.orbit {
            None => with_map!(self.view.formula, M => self.points_direct::<M>(points)),
            Some(orbit) => self.points_perturbed(orbit, points),
        }
    }

    fn points_direct<M: Map>(&self, points: &[[f32; 2]]) -> Vec<[u8; 4]> {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        // Enough to keep the lanes busy
        const CHUNK: usize = 1024;
        points
            .par_chunks(CHUNK)
            .flat_map_iter(|chunk| {
                let mut colors = vec![[0; 4]; chunk.len()];
                escape_points::<M, true>(
                    &mut chunk.iter().map(|&point| frame.point(point)),
                    max_iterations,
                    &mut |i, escape| colors[i] = frame.weighed_color(escape),
                );
                colors
            })
            .collect()
    }

    fn points_perturbed(&self, orbit: &ReferenceOrbit, points: &[[f32; 2]]) -> Vec<[u8; 4]> {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        points
            .par_iter()
            .map(|&[x, y]| {
                let dc = frame.offset_at(x as f64, y as f64);
                let escape = orbit.escape_in_units::<true>(dc, frame.unit, max_iterations);
                frame.weighed_color(escape.as_ref())
            })
            .collect()
    }

    fn map_direct<M: Map, const TRACK_DERIVATIVE: bool, T: Send>(
        &self,
        first_row: u32,
        rows: &mut [T],
        pixel: impl Fn(Option<&Escape>) -> T + Sync,
    ) {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        self.map_tiles(first_row, rows, pixel, &|pixels, found| {
            let mut points = pixels.iter().map(|&(x, y)| (frame.real(x), frame.imag(y)));
            escape_points::<M, TRACK_DERIVATIVE>(&mut points, max_iterations, found);
        });
    }

    fn map_perturbed<const TRACK_DERIVATIVE: bool, T: Send>(
        &self,
        orbit: &ReferenceOrbit,
        first_row: u32,
        rows: &mut [T],
        pixel: impl Fn(Option<&Escape>) -> T + Sync,
    ) {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        self.map_tiles(first_row, rows, pixel, &|pixels, found| {
            for (i, &(x, y)) in pixels.iter().enumerate() {
                let dc = (frame.offset_x(x), frame.offset_y(y));
                let escape =
                    orbit.escape_in_units::<TRACK_DERIVATIVE>(dc, frame.unit, max_iterations);
                found(i, escape.as_ref());
            }
        });
    }

    /// Fills whole rows with `pixel` of the escapes that `iterate` finds for a list of pixels,
    /// passing them on with their indices.
    fn map_tiles<T: Send>(
        &self,
        first_row: u32,
        rows: &mut [T],
        pixel: impl Fn(Option<&Escape>) -> T + Sync,
        iterate: &Iterate<'_>,
    ) {
        let width = self.opts.width as usize;
        let has_no_holes = self.view.formula == Formula::Mandelbrot;
        rows.par_chunks_mut(width * TILE)
            .enumerate()
            .for_each(|(strip, rows)| {
                let top = first_row as usize + strip * TILE;
                for left in (0..width).step_by(TILE) {
                    Tile::new((left, top), rows, width, &pixel, iterate).render(has_no_holes);
                }
            });
    }
}

#[cfg(feature = "gpu")]
impl Renderer {
    /// Like [`Renderer::with_bands`], with a reference orbit at any zoom, as the GPU needs, so
    /// renders of one view can share it.
    pub fn for_gpu(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: ColorBands,
    ) -> Self {
        let mut renderer = Self::unprobed_for_gpu(view, opts, previous);
        renderer.set_bands(bands);
        renderer
    }

    pub(crate) fn unprobed_for_gpu(
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
    ) -> Self {
        let mut renderer = Self::unprobed(view, opts, previous);
        if renderer.orbit.is_none() {
            renderer.set_orbit(reference_orbit(view, opts, previous));
        }
        renderer
    }

    pub(crate) fn probe(&self) -> Option<Probe> {
        self.probe
    }

    /// A renderer whose pixels are the probe's points: one at the center of each cell of the
    /// grid.
    pub(crate) fn of_probe(&self) -> Self {
        let opts = RenderOptions {
            width: PROBE_COLUMNS as u32,
            height: self.probe_rows() as u32,
            shading: Shading::Flat,
            ..self.opts
        };
        let mut frame = Frame::new(&self.view, &opts);
        if let Some(orbit) = &self.orbit {
            frame.measure_from(orbit, &self.view);
        }
        frame.left -= 0.5;
        frame.top -= 0.5;
        Self {
            view: self.view.clone(),
            opts,
            frame,
            orbit: self.orbit.clone(),
            probe: None,
        }
    }

    /// Where the reference point lies, in pixels from the top left.
    pub(crate) fn origin(&self) -> (f64, f64) {
        (self.frame.left, self.frame.top)
    }

    /// In units of 2 to the power of [`Self::unit`].
    pub(crate) fn pixel_size(&self) -> f64 {
        self.frame.pixel_size
    }

    pub(crate) fn unit(&self) -> i32 {
        self.frame.unit
    }
}

fn zoom_band_scale(zoom: Zoom) -> f64 {
    (zoom.scaled() + Scaled::from(1.0)).log2()
}

/// Maps pixels to offsets from the reference point, or from the view's center without one.
#[derive(Clone)]
struct Frame {
    left: f64,
    top: f64,
    center_x: f64,
    center_y: f64,
    pixel_size: f64,
    /// Offsets, `pixel_size` and gradients are in units of 2 to the power of this
    unit: i32,
    bands: ColorBands,
    drawn_bands: ColorBands,
    palette: Palette,
    interior: Rgb<u8>,
    shading: Shading,
    shader: Shader,
    outline: Outline,
    /// Of the whole image, where this is only a part of it.
    image_width: f64,
}

impl Frame {
    fn new(view: &Viewport, opts: &RenderOptions) -> Self {
        let bands = ColorBands::even(zoom_band_scale(view.zoom), 0.0);
        let unit = unit_exponent(view.zoom);
        Self {
            left: opts.width as f64 / 2.0,
            top: opts.height as f64 / 2.0,
            center_x: view.center_x.to_f64(),
            center_y: view.center_y.to_f64(),
            pixel_size: (view.width() * Scaled::pow2(-unit)).to_f64() / opts.width as f64,
            unit,
            bands,
            drawn_bands: opts.drawn_bands(bands),
            palette: opts.palette,
            interior: opts.interior,
            shading: opts.shading,
            outline: opts.outline,
            image_width: opts.width as f64,
            shader: opts.light.shader(),
        }
    }

    fn measure_from(&mut self, orbit: &ReferenceOrbit, view: &Viewport) {
        let (dx, dy) = orbit.offset_of(view);
        let in_units = |offset: Scaled| (offset * Scaled::pow2(-self.unit)).to_f64();
        self.left -= in_units(dx) / self.pixel_size;
        self.top -= in_units(dy) / self.pixel_size;
    }

    fn offset_x(&self, x: usize) -> f64 {
        (x as f64 - self.left) * self.pixel_size
    }

    fn offset_y(&self, y: usize) -> f64 {
        (y as f64 - self.top) * self.pixel_size
    }

    fn offset_at(&self, x: f64, y: f64) -> (f64, f64) {
        (
            (x - self.left) * self.pixel_size,
            (y - self.top) * self.pixel_size,
        )
    }

    fn point(&self, [x, y]: [f32; 2]) -> (f64, f64) {
        let (dx, dy) = self.offset_at(x as f64, y as f64);
        (self.center_x + dx, self.center_y + dy)
    }

    fn real(&self, x: usize) -> f64 {
        self.center_x + self.offset_x(x)
    }

    fn imag(&self, y: usize) -> f64 {
        self.center_y + self.offset_y(y)
    }

    fn weighed_color(&self, escape: Option<&Escape>) -> [u8; 4] {
        let [r, g, b] = self.color(escape).0;
        let code = match escape {
            None => INTERIOR_POINT,
            // Everything near the set has the outline's color, which must not be lost
            Some(_) if self.outline.width > 0.0 => 0,
            Some(escape) => weight_code(escape.distance() / self.pixel_size),
        };
        [r, g, b, code]
    }

    fn color(&self, escape: Option<&Escape>) -> Rgb<u8> {
        let Some(escape) = escape else {
            return self.interior;
        };
        let mut rgb = self
            .palette
            .color(self.smooth_position(escape.smooth_iterations()));
        if self.shading == Shading::Normal {
            rgb = self.shader.shade(rgb, escape.normal());
        }
        if self.outline.width > 0.0 {
            let reach = self.outline.reach(self.image_width);
            rgb = self
                .outline
                .fade(rgb, escape.distance() / self.pixel_size, reach);
        }
        rgb
    }

    fn smooth_position(&self, smooth_iterations: f64) -> f64 {
        self.drawn_bands.position(smooth_iterations)
    }
}

#[derive(Clone, Copy, Debug)]
pub(crate) enum Outcome {
    Escaped(Escape),
    Interior,
    Undecided,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Escape {
    pub(crate) iterations: usize,
    pub(crate) norm_sqr: f64,
    /// How |z| changes as c moves, if the derivative was tracked.
    pub(crate) gradient: Complex,
}

impl Escape {
    fn log_modulus(&self) -> f64 {
        self.norm_sqr.ln() * 0.5
    }

    pub(crate) fn smooth_iterations(&self) -> f64 {
        let nu = (self.log_modulus() / std::f64::consts::LN_2).log2();
        self.iterations as f64 + 1.0 - nu
    }

    pub(crate) fn normal(&self) -> (f64, f64) {
        let (x, y) = rescale(self.gradient);
        let length = (x * x + y * y).sqrt();
        (x / length, y / length)
    }

    /// The estimated distance to the set.
    pub(crate) fn distance(&self) -> f64 {
        self.norm_sqr.sqrt() * self.log_modulus() / self.gradient.norm()
    }
}

/// Scales by a power of two, which keeps the squared norm finite and the direction exact.
fn rescale((x, y): (f64, f64)) -> (f64, f64) {
    let largest = x.abs().max(y.abs());
    if largest == 0.0 || !largest.is_finite() {
        return (x, y);
    }
    // Read off the bits, as this runs for every pixel and logarithms are slow
    let exponent = (largest.to_bits() >> 52) as i32 - 1023;
    (ldexp(x, -exponent), ldexp(y, -exponent))
}

type Lanes = [f64; LANES];

/// Points iterated side by side so the arithmetic vectorizes.
struct Block {
    /// Which point each lane holds, if any
    points: [Option<usize>; LANES],
    /// The step at which each point started
    started: [usize; LANES],
    /// The iterations after which each lane takes its next checkpoint
    next_checkpoint: [usize; LANES],
    cr: Lanes,
    ci: Lanes,
    zr: Lanes,
    zi: Lanes,
    // The derivatives by the real and, unless the formula is analytic, the imaginary part of c
    by_cr: (Lanes, Lanes),
    by_ci: (Lanes, Lanes),
    checkpoint_r: Lanes,
    checkpoint_i: Lanes,
}

impl Block {
    fn empty() -> Self {
        let nan = [f64::NAN; LANES];
        Self {
            points: [None; LANES],
            started: [0; LANES],
            next_checkpoint: [0; LANES],
            cr: nan,
            ci: nan,
            zr: nan,
            zi: nan,
            by_cr: (nan, nan),
            by_ci: (nan, nan),
            checkpoint_r: nan,
            checkpoint_i: nan,
        }
    }

    /// Starts on a point at a step, or fills the lane with NaN, on which every check fails.
    fn take(&mut self, lane: usize, next: Option<(usize, Complex)>, step: usize) {
        let ((cr, ci), z) = next.map_or(((f64::NAN, f64::NAN), f64::NAN), |(_, c)| (c, 0.0));
        self.points[lane] = next.map(|(point, _)| point);
        self.started[lane] = step;
        self.next_checkpoint[lane] = CYCLE_CHECK_START + 1;
        (self.cr[lane], self.ci[lane]) = (cr, ci);
        (self.zr[lane], self.zi[lane]) = (z, z);
        (self.by_cr.0[lane], self.by_cr.1[lane]) = (1.0, 0.0);
        (self.by_ci.0[lane], self.by_ci.1[lane]) = (0.0, 1.0);
        (self.checkpoint_r[lane], self.checkpoint_i[lane]) = (z, z);
    }

    /// A derivative after the next step, but for what c adds. Whole lanes at a time, as the
    /// compiler only vectorizes half of it otherwise.
    #[inline(always)]
    fn follow<M: Map>(&self, (dr, di): &(Lanes, Lanes)) -> (Lanes, Lanes) {
        let Self { zr, zi, .. } = self;
        let twice = |lanes: &Lanes| lanes.map(|d| d * 2.0);
        let (dr2, di2) = (twice(dr), twice(di));
        let real = std::array::from_fn(|i| {
            let slope = M::REAL.slope(zr[i] * zr[i] - zi[i] * zi[i]);
            slope * (dr2[i] * zr[i] - di2[i] * zi[i])
        });
        let imaginary = std::array::from_fn(|i| {
            let slope = M::IMAGINARY.slope(zr[i] * zi[i]);
            slope * (dr2[i] * zi[i] + di2[i] * zr[i])
        });
        (real, imaginary)
    }

    fn gradient<M: Map>(&self, lane: usize) -> Complex {
        let z = (self.zr[lane], self.zi[lane]);
        let [by_cr, by_ci] =
            [&self.by_cr, &self.by_ci].map(|(real, imaginary)| (real[lane], imaginary[lane]));
        if M::FORMULA == Formula::Mandelbrot {
            by_cr.gradient(z)
        } else {
            Matrix(by_cr, by_ci).gradient(z)
        }
    }

    /// The first step before which a lane takes a checkpoint or reaches the limit.
    fn next_stop(&self, max_iterations: usize) -> usize {
        let taken = (0..LANES).filter(|&lane| self.points[lane].is_some());
        let stops =
            taken.map(|lane| self.started[lane] + self.next_checkpoint[lane].min(max_iterations));
        stops.min().unwrap_or(usize::MAX)
    }
}

/// The points that wait for a lane, and what to do with those that are done.
struct Queue<'a> {
    points: std::iter::Enumerate<&'a mut dyn Iterator<Item = Complex>>,
    found: &'a mut dyn FnMut(usize, Option<&Escape>),
    /// Whether the two largest areas of the set need no iterating
    skips_bulbs: bool,
    /// How many points lanes hold
    held: usize,
}

impl Queue<'_> {
    /// Passes on what became of the point in a lane, if any, and starts the next that takes
    /// iterating at a step.
    #[inline(never)]
    fn replace(&mut self, block: &mut Block, lane: usize, escape: Option<&Escape>, step: usize) {
        if let Some(point) = block.points[lane].take() {
            self.held -= 1;
            (self.found)(point, escape);
        }
        let next = loop {
            match self.points.next() {
                Some((point, (cr, ci))) if self.skips_bulbs && in_main_cardioid_or_bulb(cr, ci) => {
                    (self.found)(point, None);
                }
                next => break next,
            }
        };
        self.held += next.is_some() as usize;
        block.take(lane, next, step);
    }
}

/// Finds the escapes of `points`, passing each on to `found` with its index as soon as it is known.
/// Every lane takes the next point once it is done with one, so none waits for the others.
pub(crate) fn escape_points<'a, M: Map, const TRACK_DERIVATIVE: bool>(
    points: &'a mut (dyn Iterator<Item = Complex> + 'a),
    max_iterations: usize,
    found: &'a mut (dyn FnMut(usize, Option<&Escape>) + 'a),
) {
    let mut b = Block::empty();
    let mut queue = Queue {
        points: points.enumerate(),
        found,
        skips_bulbs: M::FORMULA == Formula::Mandelbrot,
        held: 0,
    };
    let mut step = 0;
    let mut stop = 0;
    for lane in 0..LANES {
        queue.replace(&mut b, lane, None, step);
    }

    while queue.held > 0 {
        if step >= stop {
            for lane in 0..LANES {
                let n = step - b.started[lane];
                if b.points[lane].is_some() && n >= max_iterations {
                    queue.replace(&mut b, lane, None, step);
                } else if n == b.next_checkpoint[lane] {
                    b.checkpoint_r[lane] = b.zr[lane];
                    b.checkpoint_i[lane] = b.zi[lane];
                    b.next_checkpoint[lane] = 2 * n - 1;
                }
            }
            stop = b.next_stop(max_iterations);
        }
        let mut zr2: Lanes = std::array::from_fn(|i| b.zr[i] * b.zr[i]);
        let mut zi2: Lanes = std::array::from_fn(|i| b.zi[i] * b.zi[i]);
        let norm_sqr: Lanes = std::array::from_fn(|i| zr2[i] + zi2[i]);

        if any(|i| norm_sqr[i] > ESCAPE_RADIUS_SQR) {
            for lane in 0..LANES {
                if norm_sqr[lane] > ESCAPE_RADIUS_SQR {
                    let escape = Escape {
                        iterations: step - b.started[lane],
                        norm_sqr: norm_sqr[lane],
                        gradient: b.gradient::<M>(lane),
                    };
                    queue.replace(&mut b, lane, Some(&escape), step);
                    (zr2[lane], zi2[lane]) = (0.0, 0.0);
                }
            }
            stop = b.next_stop(max_iterations);
        }

        if TRACK_DERIVATIVE {
            b.by_cr = b.follow::<M>(&b.by_cr);
            b.by_cr.0 = b.by_cr.0.map(|dr| dr + 1.0);
            if M::FORMULA != Formula::Mandelbrot {
                b.by_ci = b.follow::<M>(&b.by_ci);
                b.by_ci.1 = b.by_ci.1.map(|di| di + 1.0);
            }
        }
        for i in 0..LANES {
            let zri = b.zr[i] * b.zi[i] + b.zi[i] * b.zr[i];
            let (re, im) = M::fold((zr2[i] - zi2[i], zri));
            b.zr[i] = re + b.cr[i];
            b.zi[i] = im + b.ci[i];
        }
        step += 1;

        // An exactly repeated state means the orbit is periodic and can never escape.
        let is_cycling =
            |b: &Block, i: usize| (b.zr[i] == b.checkpoint_r[i]) & (b.zi[i] == b.checkpoint_i[i]);
        // Repeating one part is rare enough to look at the other only then
        if any(|i| b.zr[i] == b.checkpoint_r[i]) {
            for lane in 0..LANES {
                if is_cycling(&b, lane) {
                    queue.replace(&mut b, lane, None, step);
                }
            }
            stop = b.next_stop(max_iterations);
        }
    }
}

/// The escapes of as many points as there are lanes.
#[cfg(test)]
pub(crate) fn escape_lanes<M: Map, const TRACK_DERIVATIVE: bool>(
    cr: &Lanes,
    ci: &Lanes,
    max_iterations: usize,
) -> [Option<Escape>; LANES] {
    let mut escapes = [None; LANES];
    let mut points = (0..LANES).map(|i| (cr[i], ci[i]));
    escape_points::<M, TRACK_DERIVATIVE>(&mut points, max_iterations, &mut |i, escape| {
        escapes[i] = escape.copied();
    });
    escapes
}

/// Whether `check` holds for any lane, without branching on each so that it vectorizes.
#[inline(always)]
fn any(check: impl Fn(usize) -> bool) -> bool {
    (0..LANES).fold(false, |any, lane| any | check(lane))
}

pub(crate) fn in_main_cardioid_or_bulb(cr: f64, ci: f64) -> bool {
    let ci2 = ci * ci;
    let shifted = cr - 0.25;
    let q = shifted * shifted + ci2;
    let in_cardioid = q * (q + shifted) <= 0.25 * ci2;
    let in_period2_bulb = (cr + 1.0) * (cr + 1.0) + ci2 <= 0.0625;
    in_cardioid || in_period2_bulb
}

/// `opts` in every built-in palette and in colors with nothing left at its default, flat and shaded.
#[cfg(test)]
pub(crate) fn colorings(opts: RenderOptions) -> Vec<RenderOptions> {
    let adjusted = RenderOptions {
        palette: "000764_300-ffffff_2500-ffaa00_9000".parse().unwrap(),
        interior: Rgb([20, 0, 40]),
        light: Light {
            angle: 200.0,
            strength: 0.4,
        },
        density: 2.5,
        shift: 0.3,
        outline: Outline {
            width: 30.0,
            color: Rgb([0, 120, 60]),
        },
        ..opts
    };
    let built_in = Palette::BUILT_IN.map(|(_, palette)| RenderOptions { palette, ..opts });
    built_in
        .into_iter()
        .chain([adjusted])
        .flat_map(|opts| {
            [Shading::Flat, Shading::Normal].map(|shading| RenderOptions { shading, ..opts })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::formula::Mandelbrot;

    /// One point by itself, a step at a time.
    fn escape_one<M: Map>((cr, ci): Complex, max_iterations: usize) -> Option<Escape> {
        let (mut zr, mut zi) = (0.0, 0.0);
        let mut derivative = M::Linear::ONE;
        for iterations in 0..max_iterations {
            let norm_sqr = zr * zr + zi * zi;
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Some(Escape {
                    iterations,
                    norm_sqr,
                    gradient: derivative.gradient((zr, zi)),
                });
            }
            derivative = M::slope((zr, zi)).after(derivative).plus(M::Linear::ONE);
            let (re, im) = M::fold((zr * zr - zi * zi, 2.0 * zr * zi));
            (zr, zi) = (re + cr, im + ci);
        }
        None
    }

    #[test]
    fn points_escape_as_they_do_alone() {
        const SIDE: usize = 40;
        let at = |i: usize| (i % SIDE, i / SIDE);
        let points: Vec<_> = (0..SIDE * SIDE + 3)
            .map(|i| (at(i).0 as f64 * 0.075 - 2.1, at(i).1 as f64 * 0.075 - 1.5))
            .collect();
        for formula in Formula::ALL {
            for limit in [0, 1, 16, 17, 18, 33, 700] {
                let mut found = vec![0; points.len()];
                with_map!(formula, M => escape_points::<M, true>(
                    &mut points.iter().copied(),
                    limit,
                    &mut |i, escape| {
                        found[i] += 1;
                        let alone = escape_one::<M>(points[i], limit);
                        let key = |e: &Escape| (e.iterations, e.norm_sqr);
                        assert_eq!(escape.map(key), alone.as_ref().map(key), "{:?}", points[i]);
                        let tracked = escape.zip(alone.as_ref());
                        // Folds have no slope on their creases, where some of these points lie
                        if let (Formula::Mandelbrot, Some((a, b))) = (formula, tracked) {
                            let (ax, ay) = a.normal();
                            let (bx, by) = b.normal();
                            assert!((ax - bx).hypot(ay - by) < 1e-9);
                        }
                    },
                ));
                assert!(found.iter().all(|&times| times == 1), "{formula} {limit}");
            }
        }
    }

    #[test]
    fn filled_areas_match_iterating_every_pixel() {
        let views = [
            (-0.75, 0.05, 12.0),
            (-1.7687788, 0.0017389, 300.0),
            (0.2855, 0.0114, 400.0),
            (-0.7453, 0.1127, 300.0),
        ];
        for (x, y, zoom) in views {
            let view = Viewport::from_f64(x, y, zoom);
            let opts = RenderOptions {
                width: 300,
                height: 200,
                max_iterations: 600,
                ..RenderOptions::default()
            };
            let renderer = Renderer::new(&view, &opts);
            let mut escapes = vec![[0; 2]; 300 * 200];
            renderer.render_escapes(0, &mut escapes);
            let points = (0..escapes.len()).map(|i| {
                let frame = &renderer.frame;
                (frame.real(i % 300), frame.imag(i / 300))
            });
            let mut filled = 0;
            escape_points::<Mandelbrot, false>(&mut { points }, 600, &mut |i, escape| {
                filled += escape.is_none() as usize;
                assert_eq!(
                    escapes[i] == PACKED_INTERIOR,
                    escape.is_none(),
                    "{i} at {zoom}"
                );
            });
            assert!(filled > 1000, "{zoom}");
        }
    }

    fn reference_escape(
        formula: Formula,
        cr: f64,
        ci: f64,
        max_iterations: usize,
    ) -> Option<(usize, f64)> {
        let (real, imaginary) = formula.folds();
        let (mut zr, mut zi) = (0.0f64, 0.0f64);
        for n in 0..max_iterations {
            let norm_sqr = zr * zr + zi * zi;
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Some((n, norm_sqr));
            }
            (zr, zi) = (
                real.apply(zr * zr - zi * zi) + cr,
                imaginary.apply(zr * zi + zi * zr) + ci,
            );
        }
        None
    }

    fn assert_matches_reference(view: Viewport, width: u32, height: u32) {
        let opts = RenderOptions {
            width,
            height,
            max_iterations: 500,
            shading: Shading::Flat,
            ..RenderOptions::default()
        };
        let frame = Frame::new(&view, &opts);
        for y in 0..height as usize {
            let ci = frame.imag(y);
            for x0 in (0..width as usize).step_by(LANES) {
                let cr = std::array::from_fn(|lane| frame.real(x0 + lane));
                let escapes = with_map!(view.formula, M => {
                    escape_lanes::<M, true>(&cr, &[ci; LANES], opts.max_iterations)
                });
                for (lane, escape) in escapes.iter().enumerate() {
                    let actual = escape.map(|e| (e.iterations, e.norm_sqr));
                    let expected =
                        reference_escape(view.formula, cr[lane], ci, opts.max_iterations);
                    assert_eq!(actual, expected, "pixel ({}, {y})", x0 + lane);
                }
            }
        }
    }

    #[test]
    fn lanes_match_scalar_iteration_on_full_view() {
        assert_matches_reference(Viewport::from_f64(-0.75, 0.0, 1.0), 67, 53);
    }

    #[test]
    fn lanes_match_scalar_iteration_of_folded_formulas() {
        for formula in Formula::ALL {
            let view = Viewport {
                formula,
                ..Viewport::from_f64(-0.5, -0.3, 0.9)
            };
            assert_matches_reference(view, 67, 53);
        }
    }

    /// The gradient a render tracks against how |z| really changes.
    #[test]
    fn gradients_follow_the_folds() {
        const STEP: f64 = 1e-8;
        for formula in Formula::ALL {
            let mut checked = 0;
            for i in 0..400 {
                let c = (-1.9 + 0.13 * (i % 20) as f64, -1.3 + 0.13 * (i / 20) as f64);
                let escape = |x: f64, y: f64| {
                    let (cr, ci) = ([x; LANES], [y; LANES]);
                    with_map!(formula, M => escape_lanes::<M, true>(&cr, &ci, 30)[0])
                };
                let (Some(at), Some(right), Some(below)) = (
                    escape(c.0, c.1),
                    escape(c.0 + STEP, c.1),
                    escape(c.0, c.1 + STEP),
                ) else {
                    continue;
                };
                // Steps are too coarse where neighbors part ways
                if at.gradient.norm() > 1e4 {
                    continue;
                }
                let size = at.norm_sqr.sqrt();
                let slope = |to: Escape| (to.norm_sqr.sqrt() - size) / STEP;
                let expected = (slope(right), slope(below));
                let off = (expected.0 - at.gradient.0, expected.1 - at.gradient.1);
                assert!(
                    off.norm() < 1e-2 * at.gradient.norm(),
                    "{formula} at {c:?}: {:?}, not {expected:?}",
                    at.gradient
                );
                checked += 1;
            }
            assert!(checked > 50);
        }
    }

    #[test]
    fn lanes_match_scalar_iteration_on_deep_zoom() {
        let view = Viewport::from_f64(-1.249559196, 0.030466443, 1.73e6);
        assert_matches_reference(view, 45, 37);
    }

    #[test]
    fn cardioid_and_bulb_points_never_escape() {
        for (cr, ci) in [
            (0.0, 0.0),
            (-0.5, 0.3),
            (0.2, 0.0),
            (-1.0, 0.0),
            (-1.1, 0.1),
        ] {
            assert!(in_main_cardioid_or_bulb(cr, ci));
            assert_eq!(reference_escape(Formula::Mandelbrot, cr, ci, 5000), None);
        }
        for (cr, ci) in [(0.3, 0.0), (-0.75, 0.2), (-1.3, 0.0), (0.0, 1.0)] {
            assert!(!in_main_cardioid_or_bulb(cr, ci));
        }
    }

    #[test]
    fn render_produces_requested_dimensions() {
        let opts = RenderOptions {
            width: 21,
            height: 9,
            max_iterations: 50,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let img = render(&Viewport::from_f64(-0.75, 0.0, 1.0), &opts);
        assert_eq!(img.dimensions(), (21, 9));
    }

    #[test]
    fn palette_changes_only_escape_colors() {
        let view = Viewport::from_f64(-0.7453, 0.1127, 150.0);
        let render_with = |palette| {
            let opts = RenderOptions {
                width: 48,
                height: 32,
                max_iterations: 400,
                shading: Shading::Flat,
                palette,
                ..RenderOptions::default()
            };
            render(&view, &opts)
        };
        let classic = render_with(Palette::CLASSIC);
        for (name, palette) in Palette::BUILT_IN {
            let img = render_with(palette);
            let mut escaped = 0;
            for (pixel, classic) in img.pixels().zip(classic.pixels()) {
                assert_eq!(*pixel == color::WHITE, *classic == color::WHITE, "{name}");
                if *classic != color::WHITE {
                    escaped += 1;
                    let [r, g, b] = pixel.0;
                    assert!(palette != Palette::MONO || (r == g && g == b), "{pixel:?}");
                }
            }
            assert!(escaped > 0);
            if palette != Palette::CLASSIC {
                assert_ne!(img, classic, "{name}");
            }
        }
    }

    #[test]
    fn row_bands_match_full_render() {
        let view = Viewport::from_f64(-0.7453, 0.1127, 150.0);
        let opts = RenderOptions {
            width: 37,
            height: 23,
            max_iterations: 400,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let full = render(&view, &opts);
        let row_len = opts.width as usize * 3;
        let mut stitched = Vec::new();
        for (first_row, rows) in [(0, 5), (5, 1), (6, 10), (16, 7)] {
            let mut band = vec![0; row_len * rows];
            render_rows(&view, &opts, first_row, &mut band);
            stitched.extend(band);
        }
        assert_eq!(stitched, full.into_raw());
    }

    #[test]
    fn cropped_renders_match_that_part_of_the_picture() {
        for zoom in [150.0, 1e12] {
            let view = Viewport {
                zoom: zoom.into(),
                ..crate::preset("spirals").unwrap()
            };
            let opts = RenderOptions {
                width: 64,
                height: 48,
                ..RenderOptions::default()
            };
            let renderer = Renderer::new(&view, &opts);
            let whole = renderer.render();
            let part = renderer.cropped(41, 7, 16, 30).render();
            let expected = image::imageops::crop_imm(&whole, 41, 7, 16, 30).to_image();
            assert!(part == expected, "zoom {zoom}");
        }
    }

    #[test]
    fn points_on_the_grid_match_the_render() {
        for (zoom, shading) in [(1.0, Shading::Normal), (1e12, Shading::Flat)] {
            let view = Viewport {
                zoom: zoom.into(),
                ..crate::preset("spirals").unwrap()
            };
            let opts = RenderOptions {
                width: 21,
                height: 13,
                shading,
                ..RenderOptions::default()
            };
            let renderer = Renderer::new(&view, &opts);
            let points: Vec<[f32; 2]> = (0..13)
                .flat_map(|y| (0..21).map(move |x| [x as f32, y as f32]))
                .collect();
            let colors = renderer.render_points(&points);
            let colors: Vec<u8> = colors.iter().flat_map(|&[r, g, b, _]| [r, g, b]).collect();
            assert_eq!(colors, renderer.render().into_raw(), "zoom {zoom}");
        }
    }

    #[test]
    #[should_panic(expected = "whole rows")]
    fn render_rows_rejects_partial_rows() {
        let opts = RenderOptions {
            width: 4,
            height: 4,
            ..RenderOptions::default()
        };
        render_rows(&Viewport::from_f64(0.0, 0.0, 1.0), &opts, 0, &mut [0; 5]);
    }

    #[test]
    fn zoom_at_keeps_the_anchor_in_place() {
        let view = Viewport::from_f64(-0.5, 0.25, 4.0);
        let zoomed = view.zoom_at(0.1 / 0.75, -0.2 / 0.75, 8.0);
        assert_eq!(zoomed.zoom, 32.0.into());
        assert_eq!(zoomed.center_x.to_string(), "-0.4125");
        assert_eq!(zoomed.center_y.to_string(), "0.075");
        assert_eq!(MAX_ZOOM.to_string(), "1e1000");
        let deep = view.zoom_at(0.0, 0.0, 1e300).zoom_at(0.0, 0.0, 1e300);
        assert_eq!(
            deep.zoom_at(0.0, 0.0, 1e300).zoom_at(0.0, 0.0, 1e300).zoom,
            MAX_ZOOM
        );
    }

    #[test]
    fn deep_pans_keep_full_precision() {
        let view = Viewport {
            zoom: 1e40.into(),
            ..Viewport::from_f64(-0.75, 0.1, 1.0)
        };
        let moved = view.pan(0.1, -1e-5 / 3.0);
        assert_eq!(
            moved.center_x.to_string(),
            "-0.74999999999999999999999999999999999999997"
        );
        assert_eq!(
            moved.center_y.to_string(),
            "0.099999999999999999999999999999999999999999999"
        );
        assert_eq!(moved.pan(-0.1, 1e-5 / 3.0), view);
    }

    #[test]
    fn continuing_carries_bands_to_the_next_view() {
        let view = Viewport::from_f64(-0.7453, 0.1127, 150.0);
        let opts = RenderOptions {
            width: 64,
            height: 48,
            max_iterations: 400,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let first = Renderer::new(&view, &opts);
        let closer = view.zoom_at(0.0, 0.0, 1.2);
        let second = Renderer::continuing(&closer, &opts, None, Some(first.color_bands()));
        assert_eq!(second.color_bands(), first.color_bands());
        assert_ne!(
            Renderer::new(&closer, &opts).color_bands(),
            first.color_bands()
        );
    }

    #[test]
    fn reusing_shares_bands_between_resolutions() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e40.into(),
            formula: Formula::Mandelbrot,
        };
        let full = RenderOptions {
            width: 800,
            height: 600,
            max_iterations: 500,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let preview = RenderOptions {
            width: 200,
            height: 150,
            ..full
        };
        let first = Renderer::new(&view, &full);
        let second = Renderer::reusing(&view, &preview, Some(&first));
        assert!(Arc::ptr_eq(
            first.reference_orbit().unwrap(),
            second.reference_orbit().unwrap()
        ));
        assert_eq!(first.color_bands(), second.color_bands());
        assert_ne!(
            first.color_bands(),
            ColorBands::even(zoom_band_scale(view.zoom), 0.0)
        );
    }

    /// Chaotic texture reshuffles with the rounding of another reference, but nothing moves.
    #[test]
    fn a_nearby_reference_draws_the_same_picture() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e20.into(),
            formula: Formula::Mandelbrot,
        };
        let opts = RenderOptions {
            width: 64,
            height: 48,
            ..RenderOptions::default()
        };
        let first = Renderer::new(&view, &opts);
        for moved in [
            view.pan(1.0 / 3.0, 1.0 / 5.0),
            view.zoom_at(-0.25, 0.25, 2.0),
        ] {
            let fresh = Renderer::new(&moved, &opts);
            let bands = fresh.color_bands();
            let reusing = Renderer::with_bands(&moved, &opts, Some(&first), bands);
            let (x, _) = reusing.reference_orbit().unwrap().center();
            assert_eq!(*x, view.center_x);
            let (reusing, fresh) = (reusing.render(), fresh.render());
            let differing = reusing
                .pixels()
                .zip(fresh.pixels())
                .filter(|(a, b)| a.0.iter().zip(b.0).any(|(x, y)| x.abs_diff(y) > 2))
                .count();
            assert!(differing <= 30, "{differing} pixels differ");
        }
    }

    #[test]
    fn choosing_iterations_sets_up_the_same_render() {
        let deep = Viewport {
            center_x: "-1.24949889563508492587065068503213228909045011806661"
                .parse()
                .unwrap(),
            center_y: "0.03033300303590165779311010118330780526875599532123"
                .parse()
                .unwrap(),
            zoom: 4.7374e16.into(),
            formula: Formula::Mandelbrot,
        };
        let shallow = crate::preset("mini-mandelbrot").unwrap();
        for view in [shallow, deep] {
            let opts = RenderOptions {
                width: 32,
                height: 20,
                ..RenderOptions::default()
            };
            let chosen = Renderer::choosing_iterations(&view, &opts, None, None);
            assert!(chosen.max_iterations() > opts.max_iterations);
            let direct = Renderer::new(
                &view,
                &RenderOptions {
                    max_iterations: chosen.max_iterations(),
                    ..opts
                },
            );
            assert_eq!(chosen.color_bands(), direct.color_bands());
            assert_eq!(chosen.render(), direct.render(), "zoom {}", view.zoom);
        }
    }

    #[test]
    fn rendering_with_the_bands_of_a_view_matches_choosing_them() {
        let view = Viewport::from_f64(-0.7453, 0.1127, 150.0);
        let opts = RenderOptions {
            width: 64,
            height: 48,
            ..RenderOptions::default()
        };
        let previous = ColorBands::even(1e4, 1.25);
        let chosen = Renderer::continuing(&view, &opts, None, Some(previous));
        assert_ne!(chosen.color_bands(), previous);
        let given = Renderer::with_bands(&view, &opts, None, chosen.color_bands());
        assert_eq!(given.render(), chosen.render());
    }

    #[test]
    fn rendering_with_another_renderers_orbit_matches_computing_it() {
        let view = Viewport {
            zoom: 1e12.into(),
            ..crate::preset("spirals").unwrap()
        };
        let full = RenderOptions {
            width: 64,
            height: 48,
            ..RenderOptions::default()
        };
        let original = Renderer::new(&view, &full);
        let orbit = original.reference_orbit().unwrap();
        let (x, y) = orbit.center();
        let orbit = ReferenceOrbit::from_points(
            view.formula,
            (x.clone(), y.clone()),
            orbit.frac_bits(),
            orbit.reach(),
            orbit.points_within(full.max_iterations).to_vec(),
            orbit.tiny_points_within(full.max_iterations).to_vec(),
        );
        let handed = Renderer::with_orbit(&view, &full, orbit);
        let renderer = Renderer::with_bands(&view, &full, Some(&handed), original.color_bands());
        assert!(Arc::ptr_eq(
            renderer.reference_orbit().unwrap(),
            handed.reference_orbit().unwrap()
        ));
        assert_eq!(renderer.render(), original.render());
    }

    #[test]
    fn auto_iterations_follow_the_view() {
        let dendrite = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e40.into(),
            formula: Formula::Mandelbrot,
        };
        assert_eq!(auto_iterations(&dendrite, 400, 300), 1500);
        let minibrot = auto_iterations(
            &Viewport::from_f64(-1.249559196, 0.030466443, 1.73e6),
            400,
            300,
        );
        assert!(
            (24000..=MAX_AUTO_ITERATIONS).contains(&minibrot),
            "{minibrot}"
        );
    }

    #[test]
    fn points_that_wander_forever_do_not_raise_the_limit() {
        for formula in Formula::ALL {
            let whole = crate::preset(formula.name()).unwrap();
            assert_eq!(auto_iterations(&whole, 400, 300), 1500, "{formula}");
        }
    }

    #[test]
    fn render_handles_empty_images() {
        let opts = RenderOptions {
            width: 0,
            height: 5,
            ..RenderOptions::default()
        };
        let img = render(&Viewport::from_f64(0.0, 0.0, 1.0), &opts);
        assert_eq!(img.dimensions(), (0, 5));
    }
}
