use crate::color::{self, CYCLE, Light, Outline, Palette, Shader};
use crate::deep::unit_exponent;
use crate::formula::{Complex, Linear, Map, Matrix, with_map};
use crate::perturbation::ReferenceOrbit;
use crate::probe::{Points, Tally};
use crate::recolor::{PACKED_INTERIOR, PackedEscape, pack};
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
        ColorBands {
            scale: bands.scale / self.density,
            phase: bands.phase * self.density + self.shift * CYCLE,
        }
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
const MIN_BANDS: f64 = 4.0;
const MAX_BANDS: f64 = 48.0;
const ANCHOR_POSITION: f64 = 4.0;
const MIN_PROBE_ESCAPES: usize = 32;
pub const MAX_AUTO_ITERATIONS: usize = 400_000;
const UNDECIDED_FRACTION: f64 = 0.01;
pub(crate) const CYCLE_CHECK_START: usize = 16;
pub(crate) const BASE_VIEW_WIDTH: f64 = 3.0;

/// How smooth iteration counts map onto the palette: an escape's position in it is its count
/// divided by `scale`, plus `phase`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ColorBands {
    pub scale: f64,
    pub phase: f64,
}

impl ColorBands {
    pub(crate) fn position(self, smooth_iterations: f64) -> f64 {
        smooth_iterations / self.scale + self.phase
    }
}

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
            Some(previous) => continue_bands(previous, self.spread),
            None => color_bands(zoom_band_scale(view.zoom), self.spread),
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

/// Percentiles of the smooth iteration counts of a view's escapes, 10% to 90%.
#[derive(Clone, Copy, Debug)]
struct Spread {
    low: f64,
    median: f64,
    high: f64,
}

impl Spread {
    /// `None` when too few points escaped, or all alike, to choose bands from.
    fn of(smooth: &mut [f64]) -> Option<Self> {
        if smooth.len() < MIN_PROBE_ESCAPES {
            return None;
        }
        smooth.sort_by(f64::total_cmp);
        let percentile = |p: f64| smooth[((smooth.len() - 1) as f64 * p).round() as usize];
        let (low, median, high) = (percentile(0.1), percentile(0.5), percentile(0.9));
        (high > low).then_some(Self { low, median, high })
    }

    fn clamp_scale(&self, scale: f64) -> f64 {
        let spread = self.high - self.low;
        scale.clamp(spread / MAX_BANDS, spread / MIN_BANDS)
    }
}

fn color_bands(zoom_width: f64, spread: Option<Spread>) -> ColorBands {
    let Some(spread) = spread else {
        return ColorBands {
            scale: zoom_width,
            phase: 0.0,
        };
    };
    let scale = spread.clamp_scale(zoom_width);
    // Blending the anchor in with the clamp keeps colors continuous while zooming
    let anchoring = 1.0 - scale.min(zoom_width) / scale.max(zoom_width);
    ColorBands {
        scale,
        phase: anchoring * (ANCHOR_POSITION - spread.low / scale),
    }
}

/// Keeps `previous` where its bands suit the view, so points keep their colors while zooming,
/// and otherwise changes the scale as little as possible while the median escape keeps its color.
fn continue_bands(previous: ColorBands, spread: Option<Spread>) -> ColorBands {
    let Some(spread) = spread else {
        return previous;
    };
    let scale = spread.clamp_scale(previous.scale);
    if scale == previous.scale {
        return previous;
    }
    ColorBands {
        scale,
        phase: previous.phase + spread.median / previous.scale - spread.median / scale,
    }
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

    /// Colors arbitrary points, in pixels from the image's top left.
    pub fn render_points(&self, points: &[[f32; 2]]) -> Vec<[u8; 3]> {
        match (self.opts.tracks_derivative(), &self.orbit) {
            (false, None) => {
                with_map!(self.view.formula, M => self.points_direct::<M, false>(points))
            }
            (true, None) => {
                with_map!(self.view.formula, M => self.points_direct::<M, true>(points))
            }
            (false, Some(orbit)) => self.points_perturbed::<false>(orbit, points),
            (true, Some(orbit)) => self.points_perturbed::<true>(orbit, points),
        }
    }

    fn points_direct<M: Map, const TRACK_DERIVATIVE: bool>(
        &self,
        points: &[[f32; 2]],
    ) -> Vec<[u8; 3]> {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        points
            .par_chunks(LANES)
            .flat_map_iter(|chunk| {
                let lane = |i: usize| chunk[i.min(chunk.len() - 1)];
                let c = std::array::from_fn(|i| frame.point(lane(i)));
                let escapes = escape_lanes::<M, TRACK_DERIVATIVE>(
                    &c.map(|c| c.0),
                    &c.map(|c| c.1),
                    max_iterations,
                );
                let colors = escapes.map(|escape| frame.color(escape.as_ref()).0);
                colors.into_iter().take(chunk.len())
            })
            .collect()
    }

    fn points_perturbed<const TRACK_DERIVATIVE: bool>(
        &self,
        orbit: &ReferenceOrbit,
        points: &[[f32; 2]],
    ) -> Vec<[u8; 3]> {
        let frame = &self.frame;
        let max_iterations = self.opts.max_iterations;
        points
            .par_iter()
            .map(|&[x, y]| {
                let dc = frame.offset_at(x as f64, y as f64);
                let escape =
                    orbit.escape_in_units::<TRACK_DERIVATIVE>(dc, frame.unit, max_iterations);
                frame.color(escape.as_ref()).0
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
        rows.par_chunks_mut(self.opts.width as usize)
            .enumerate()
            .for_each(|(offset, row)| {
                let ci = frame.imag(first_row as usize + offset);
                for (block, pixels) in row.chunks_mut(LANES).enumerate() {
                    let cr = std::array::from_fn(|lane| frame.real(block * LANES + lane));
                    let escapes =
                        escape_lanes::<M, TRACK_DERIVATIVE>(&cr, &[ci; LANES], max_iterations);
                    for (out, escape) in pixels.iter_mut().zip(&escapes) {
                        *out = pixel(escape.as_ref());
                    }
                }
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
        rows.par_chunks_mut(self.opts.width as usize)
            .enumerate()
            .for_each(|(offset, row)| {
                let dci = frame.offset_y(first_row as usize + offset);
                for (x, out) in row.iter_mut().enumerate() {
                    let dc = (frame.offset_x(x), dci);
                    let escape =
                        orbit.escape_in_units::<TRACK_DERIVATIVE>(dc, frame.unit, max_iterations);
                    *out = pixel(escape.as_ref());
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
        let bands = ColorBands {
            scale: zoom_band_scale(view.zoom),
            phase: 0.0,
        };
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
    pub(crate) fn smooth_iterations(&self) -> f64 {
        let log_modulus = self.norm_sqr.ln() * 0.5;
        let nu = (log_modulus / std::f64::consts::LN_2).log2();
        self.iterations as f64 + 1.0 - nu
    }

    pub(crate) fn normal(&self) -> (f64, f64) {
        let (x, y) = rescale(self.gradient);
        let length = x.hypot(y);
        (x / length, y / length)
    }

    /// The estimated distance to the set.
    pub(crate) fn distance(&self) -> f64 {
        let modulus = self.norm_sqr.sqrt();
        modulus * modulus.ln() / self.gradient.norm()
    }
}

/// Scales by a power of two, which keeps the squared norm finite and the direction exact.
fn rescale((x, y): (f64, f64)) -> (f64, f64) {
    let largest = x.abs().max(y.abs());
    if largest == 0.0 || !largest.is_finite() {
        return (x, y);
    }
    let scale = 2f64.powi(-(largest.log2().floor() as i32));
    (x * scale, y * scale)
}

type Lanes = [f64; LANES];

/// Adjacent pixels iterated in lockstep so the arithmetic vectorizes.
struct Block {
    cr: Lanes,
    ci: Lanes,
    zr: Lanes,
    zi: Lanes,
    // The derivatives by the real and, unless the formula is analytic, the imaginary part of c
    by_cr: (Lanes, Lanes),
    by_ci: (Lanes, Lanes),
    checkpoint_r: Lanes,
    checkpoint_i: Lanes,
    active: usize,
}

impl Block {
    fn new<M: Map>(cr: &Lanes, ci: &Lanes) -> Self {
        let mut block = Self {
            cr: *cr,
            ci: *ci,
            zr: [0.0; LANES],
            zi: [0.0; LANES],
            by_cr: ([1.0; LANES], [0.0; LANES]),
            by_ci: ([0.0; LANES], [1.0; LANES]),
            checkpoint_r: [0.0; LANES],
            checkpoint_i: [0.0; LANES],
            active: LANES,
        };
        for lane in 0..LANES {
            if M::FORMULA == Formula::Mandelbrot
                && in_main_cardioid_or_bulb(block.cr[lane], block.ci[lane])
            {
                block.retire(lane);
            }
        }
        block
    }

    /// Parks a lane on the fixed point z = 0 with a NaN checkpoint so no check fires again.
    fn retire(&mut self, lane: usize) {
        debug_assert!(self.is_active(lane));
        self.cr[lane] = 0.0;
        self.ci[lane] = 0.0;
        self.zr[lane] = 0.0;
        self.zi[lane] = 0.0;
        self.checkpoint_r[lane] = f64::NAN;
        self.active -= 1;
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

    fn is_active(&self, lane: usize) -> bool {
        !self.checkpoint_r[lane].is_nan()
    }

    fn is_cycling(&self, lane: usize) -> bool {
        self.zr[lane] == self.checkpoint_r[lane] && self.zi[lane] == self.checkpoint_i[lane]
    }
}

pub(crate) fn escape_lanes<M: Map, const TRACK_DERIVATIVE: bool>(
    cr: &Lanes,
    ci: &Lanes,
    max_iterations: usize,
) -> [Option<Escape>; LANES] {
    let mut escapes = [None; LANES];
    let mut b = Block::new::<M>(cr, ci);
    let mut next_checkpoint = CYCLE_CHECK_START;

    for n in 0..max_iterations {
        if b.active == 0 {
            break;
        }
        let mut zr2: Lanes = std::array::from_fn(|i| b.zr[i] * b.zr[i]);
        let mut zi2: Lanes = std::array::from_fn(|i| b.zi[i] * b.zi[i]);
        let norm_sqr: Lanes = std::array::from_fn(|i| zr2[i] + zi2[i]);

        if norm_sqr.iter().any(|&r| r > ESCAPE_RADIUS_SQR) {
            for lane in 0..LANES {
                if norm_sqr[lane] > ESCAPE_RADIUS_SQR {
                    escapes[lane] = Some(Escape {
                        iterations: n,
                        norm_sqr: norm_sqr[lane],
                        gradient: b.gradient::<M>(lane),
                    });
                    b.retire(lane);
                    (zr2[lane], zi2[lane]) = (0.0, 0.0);
                }
            }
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

        // An exactly repeated state means the orbit is periodic and can never escape.
        if (0..LANES).any(|lane| b.is_cycling(lane)) {
            for lane in 0..LANES {
                if b.is_cycling(lane) {
                    b.retire(lane);
                }
            }
        }
        if n == next_checkpoint {
            for i in 0..LANES {
                if b.is_active(i) {
                    b.checkpoint_r[i] = b.zr[i];
                    b.checkpoint_i[i] = b.zi[i];
                }
            }
            next_checkpoint *= 2;
        }
    }
    escapes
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
            let colors: Vec<u8> = renderer.render_points(&points).concat();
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

    fn spread_iterations(low: f64, high: f64) -> Vec<f64> {
        (0..=100)
            .map(|i| low + (high - low) * i as f64 / 100.0)
            .collect()
    }

    fn fresh_bands(zoom_width: f64, smooth: &mut [f64]) -> (f64, f64) {
        let bands = color_bands(zoom_width, Spread::of(smooth));
        (bands.scale, bands.phase)
    }

    #[test]
    fn color_bands_keep_zoom_width_within_range() {
        let (width, phase) = fresh_bands(20.0, &mut spread_iterations(300.0, 1000.0));
        assert_eq!((width, phase), (20.0, 0.0));
    }

    #[test]
    fn color_bands_widen_and_narrow_to_the_view() {
        let mut few = spread_iterations(100.0, 110.0);
        let (width, phase) = fresh_bands(1e6, &mut few);
        assert!((width - 8.0 / MIN_BANDS).abs() < 1e-9);
        assert!((101.0 / width + phase - ANCHOR_POSITION).abs() < 1e-3);

        let mut many = spread_iterations(15000.0, 30000.0);
        let (width, _) = fresh_bands(55.0, &mut many);
        assert!((width - 12000.0 / MAX_BANDS).abs() < 1e-6);
    }

    #[test]
    fn color_bands_change_continuously_with_zoom() {
        let mut iterations = spread_iterations(100.0, 110.0);
        let limit = 8.0 / MIN_BANDS;
        let position = |zoom_width: f64, iterations: &mut [f64]| {
            let (width, phase) = fresh_bands(zoom_width, iterations);
            105.0 / width + phase
        };
        let below = position(limit * (1.0 - 1e-9), &mut iterations);
        let above = position(limit * (1.0 + 1e-9), &mut iterations);
        assert!((below - above).abs() < 1e-6, "{below} vs {above}");
    }

    #[test]
    fn color_bands_ignore_views_with_few_escapes() {
        assert_eq!(fresh_bands(133.0, &mut [100.0; 10]), (133.0, 0.0));
        assert_eq!(fresh_bands(133.0, &mut [100.0; 100]), (133.0, 0.0));
    }

    #[test]
    fn continued_bands_stay_while_they_suit_the_view() {
        let previous = ColorBands {
            scale: 20.0,
            phase: 3.7,
        };
        let bands = continue_bands(previous, Spread::of(&mut spread_iterations(300.0, 1000.0)));
        assert_eq!(bands, previous);
        assert_eq!(
            continue_bands(previous, Spread::of(&mut [100.0; 10])),
            previous
        );
    }

    #[test]
    fn continued_bands_move_as_little_as_needed() {
        let previous = ColorBands {
            scale: 1e4,
            phase: 1.25,
        };
        let mut iterations = spread_iterations(15000.0, 30000.0);
        let bands = continue_bands(previous, Spread::of(&mut iterations));
        assert!((bands.scale - 12000.0 / MIN_BANDS).abs() < 1e-6);
        let median = 22500.0;
        let position = |b: ColorBands| median / b.scale + b.phase;
        assert!((position(bands) - position(previous)).abs() < 1e-9);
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
        assert_ne!(first.color_bands().scale, zoom_band_scale(view.zoom));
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
        let previous = ColorBands {
            scale: 1e4,
            phase: 1.25,
        };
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
