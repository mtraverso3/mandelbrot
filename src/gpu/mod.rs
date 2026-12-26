//! Renders on the GPU with f32 perturbation around a reference orbit computed on the CPU.

mod buffers;
#[cfg(any(test, target_arch = "wasm32"))]
mod paint;
#[cfg(test)]
mod tests;

use crate::bands::ColorBands;
use crate::probe::Tally;
use crate::render::{Escape, Outcome, PERTURBATION_ZOOM, Probe, RenderOptions, Renderer, Viewport};
use crate::{Formula, PackedEscape, ReferenceOrbit, Zoom};
use buffers::{Buffers, MAX_PASSES, Needs, Params, SLICE_STRIDE, Sample, Slice};
use futures_channel::oneshot::{self, Receiver};
#[cfg(target_arch = "wasm32")]
pub use paint::GpuCanvas;
use std::fmt;
use std::sync::{Arc, Mutex, OnceLock, PoisonError};

/// Past this, pixel offsets approach the smallest normal f32, so they start out with a
/// separate exponent.
const DEEP_ZOOM: Zoom = Zoom::from_f64(1e30);
const WORKGROUP_SIZE: u32 = 8;
/// The sample of a pixel that is neither escaped nor known to be interior.
const UNDECIDED: u32 = u32::MAX - 1;
const INTERIOR: u32 = u32::MAX;

/// The iterate and color passes with one of the files that define linear maps.
macro_rules! shader {
    ($linear:literal) => {
        concat!(
            include_str!("shaders/bindings.wgsl"),
            include_str!($linear),
            include_str!("shaders/iterate.wgsl"),
            include_str!("shaders/deep.wgsl"),
            include_str!("shaders/color.wgsl"),
        )
    };
}
const SHADER: &str = shader!("shaders/complex.wgsl");
const MATRIX_SHADER: &str = shader!("shaders/matrix.wgsl");

/// How a render is split up, so buffers stay small and each submission stays well within the
/// time the OS allows before it resets the GPU.
#[derive(Clone, Copy)]
struct Chunking {
    band_pixels: usize,
    /// Steps on every pixel in a submission
    slice_steps: u32,
}

/// Up to this many times more steps go into a submission as pixels finish.
const MAX_SPEEDUP: u32 = 4;

impl Chunking {
    /// The steps of each pass in a band's first submission. Most pixels finish early, so the
    /// first passes are short.
    fn first_passes(self) -> [u32; MAX_PASSES] {
        [16, 16, 8, 4, 2].map(|share| (self.slice_steps / share).max(1))
    }

    /// The same for a later one, with `unfinished` of the band's `pixels` left.
    fn later_passes(self, pixels: u32, unfinished: u32) -> [u32; 4] {
        let speedup = (pixels / unfinished).clamp(1, MAX_SPEEDUP);
        [(self.slice_steps / 4).max(1).saturating_mul(speedup); 4]
    }
}

const CHUNKING: Chunking = Chunking {
    band_pixels: 1 << 20,
    slice_steps: 4096,
};
/// Of `slice` in the shader.
const SLICE_BINDING: usize = 3;
/// A multiple of the workgroup size.
const POINT_ROW: usize = 1024;
const RGBA_SIZE: usize = 4;
/// Bytes of output that are read back along with the count of unfinished pixels, which saves a
/// wait. More would cost too much for submissions that turn out not to finish the band.
const EAGER_READBACK: u64 = 1 << 20;

#[derive(Debug)]
pub enum GpuError {
    Adapter(wgpu::RequestAdapterError),
    Device(wgpu::RequestDeviceError),
    Poll(wgpu::PollError),
    Readback(wgpu::BufferAsyncError),
    /// The view's tables need this many bytes in one buffer, more than the GPU allows.
    TooLarge(u64),
    OutOfMemory,
    #[cfg(target_arch = "wasm32")]
    Canvas(wgpu::CreateSurfaceError),
    #[cfg(target_arch = "wasm32")]
    CanvasLost,
}

impl fmt::Display for GpuError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Adapter(e) => write!(f, "no GPU available: {e}"),
            Self::Device(e) => write!(f, "could not open the GPU: {e}"),
            Self::Poll(e) => write!(f, "GPU render failed: {e}"),
            Self::Readback(e) => write!(f, "could not read the GPU render back: {e}"),
            Self::TooLarge(size) => write!(f, "the view needs a GPU buffer of {size} bytes"),
            Self::OutOfMemory => f.write_str("the GPU ran out of memory"),
            #[cfg(target_arch = "wasm32")]
            Self::Canvas(e) => write!(f, "the GPU cannot draw to a canvas: {e}"),
            #[cfg(target_arch = "wasm32")]
            Self::CanvasLost => f.write_str("the GPU lost its canvas"),
        }
    }
}

impl std::error::Error for GpuError {}

/// Features compiled in or out of the iterate pass, like the CPU renderer's const generics.
#[derive(Clone, Copy)]
struct Variant {
    formula: Formula,
    skip: bool,
    track_derivative: bool,
    deep: bool,
    detect_interior: bool,
}

impl Variant {
    fn new(renderer: &Renderer) -> Self {
        let zoom = renderer.view().zoom;
        Self {
            formula: renderer.view().formula,
            // As on the CPU, skipped blocks are only long enough to pay for their lookups
            // once perturbation is needed
            skip: zoom >= PERTURBATION_ZOOM,
            track_derivative: renderer.options().tracks_derivative(),
            deep: zoom > DEEP_ZOOM,
            detect_interior: false,
        }
    }

    /// Among the variants of its formula.
    fn index(self) -> usize {
        [
            self.deep,
            self.detect_interior,
            self.skip,
            self.track_derivative,
        ]
        .into_iter()
        .fold(0, |index, flag| index * 2 + flag as usize)
    }
}

/// What a render reads back for each pixel.
#[derive(Clone, Copy, PartialEq)]
enum Output {
    Rgba,
    /// Colors that stay on the GPU to be drawn from there
    #[cfg(any(test, target_arch = "wasm32"))]
    Drawn,
    /// All of the band's colors, then all of its packed escapes
    RgbaAndEscapes,
    /// Raw escapes, for probing and for comparing against exact iteration in tests
    Samples,
}

impl Output {
    /// Bytes per pixel the color pass writes.
    fn colored_size(self) -> usize {
        match self {
            Self::RgbaAndEscapes => RGBA_SIZE + size_of::<PackedEscape>(),
            _ => RGBA_SIZE,
        }
    }

    /// Bytes per pixel read back.
    fn size(self) -> usize {
        match self {
            Self::Samples => size_of::<Sample>(),
            #[cfg(any(test, target_arch = "wasm32"))]
            Self::Drawn => 0,
            _ => self.colored_size(),
        }
    }
}

/// The start of a buffer to read back from the GPU.
struct Readback<'a> {
    slice: wgpu::BufferSlice<'a>,
    /// Told once it arrived, if it has been asked for
    arrived: Option<Receiver<Result<(), wgpu::BufferAsyncError>>>,
}

impl<'a> Readback<'a> {
    fn new(buffer: &'a wgpu::Buffer, size: u64) -> Self {
        Self {
            slice: buffer.slice(..size),
            arrived: None,
        }
    }

    /// Asks for the data ahead of reading it.
    fn start(&mut self) {
        let (sender, receiver) = oneshot::channel();
        self.slice.map_async(wgpu::MapMode::Read, move |result| {
            let _ = sender.send(result);
        });
        self.arrived = Some(receiver);
    }

    /// Leaves the buffer to the GPU again without reading it.
    fn abandon(self) {
        if self.arrived.is_some() {
            self.slice.buffer().unmap();
        }
    }
}

pub struct GpuRenderer {
    device: wgpu::Device,
    queue: wgpu::Queue,
    module: wgpu::ShaderModule,
    /// For formulas other than the Mandelbrot set's, built on first use.
    matrix_module: OnceLock<wgpu::ShaderModule>,
    bind_group_layout: wgpu::BindGroupLayout,
    layout: wgpu::PipelineLayout,
    /// Built on first use, indexed by formula and [`Variant::index`].
    iterate: [[OnceLock<wgpu::ComputePipeline>; 16]; Formula::ALL.len()],
    color: wgpu::ComputePipeline,
    adapter_name: String,
    /// Those of the last render, unless one is running
    kept: Mutex<Option<Buffers>>,
}

impl GpuRenderer {
    #[cfg(not(target_arch = "wasm32"))]
    pub fn new() -> Result<Self, GpuError> {
        pollster::block_on(Self::new_async())
    }

    pub async fn new_async() -> Result<Self, GpuError> {
        let instance = wgpu::Instance::default();
        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                ..Default::default()
            })
            .await
            .map_err(GpuError::Adapter)?;
        // Tables for high iteration limits outgrow the default buffer sizes
        let supported = adapter.limits();
        let required_limits = wgpu::Limits {
            max_buffer_size: supported.max_buffer_size,
            max_storage_buffer_binding_size: supported.max_storage_buffer_binding_size,
            ..Default::default()
        };
        let (device, queue) = adapter
            .request_device(&wgpu::DeviceDescriptor {
                required_limits,
                ..Default::default()
            })
            .await
            .map_err(GpuError::Device)?;
        Ok(Self::on(device, queue, adapter.get_info().name))
    }

    fn on(device: wgpu::Device, queue: wgpu::Queue, adapter_name: String) -> Self {
        let module = shader_module(&device, SHADER);

        let storage = |read_only| wgpu::BufferBindingType::Storage { read_only };
        let types = [
            wgpu::BufferBindingType::Uniform,
            storage(true),
            storage(true),
            wgpu::BufferBindingType::Uniform,
            storage(false),
            storage(false),
            storage(false),
            storage(false),
            storage(true),
            storage(false),
        ];
        let entries: Vec<_> = types
            .into_iter()
            .enumerate()
            .map(|(binding, ty)| wgpu::BindGroupLayoutEntry {
                binding: binding as u32,
                visibility: wgpu::ShaderStages::COMPUTE,
                ty: wgpu::BindingType::Buffer {
                    ty,
                    has_dynamic_offset: binding == SLICE_BINDING,
                    min_binding_size: None,
                },
                count: None,
            })
            .collect();
        let bind_group_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: None,
            entries: &entries,
        });
        let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: None,
            bind_group_layouts: &[Some(&bind_group_layout)],
            immediate_size: 0,
        });
        let color = compute_pipeline(&device, &layout, &module, "color", &[]);
        Self {
            device,
            queue,
            module,
            matrix_module: OnceLock::new(),
            bind_group_layout,
            layout,
            iterate: Default::default(),
            color,
            adapter_name,
            kept: Mutex::new(None),
        }
    }

    fn iterate_pipeline(&self, variant: Variant) -> &wgpu::ComputePipeline {
        let Variant { formula, .. } = variant;
        self.iterate[formula as usize][variant.index()].get_or_init(|| {
            let mut constants = vec![
                ("SKIP", variant.skip as u8 as f64),
                ("TRACK_DERIVATIVE", variant.track_derivative as u8 as f64),
                ("DEEP", variant.deep as u8 as f64),
                ("DETECT_INTERIOR", variant.detect_interior as u8 as f64),
            ];
            let module = if formula == Formula::Mandelbrot {
                &self.module
            } else {
                let (real, imaginary) = formula.folds();
                constants.push(("FOLD_REAL", real as u8 as f64));
                constants.push(("FOLD_IMAGINARY", imaginary as u8 as f64));
                self.matrix_module
                    .get_or_init(|| shader_module(&self.device, MATRIX_SHADER))
            };
            compute_pipeline(&self.device, &self.layout, module, "iterate", &constants)
        })
    }

    pub fn adapter_name(&self) -> &str {
        &self.adapter_name
    }

    /// Frees the GPU memory kept between renders, which the next one allocates again.
    pub fn release(&self) {
        self.keep(None);
    }

    fn keep(&self, buffers: Option<Buffers>) -> Option<Buffers> {
        let mut kept = self.kept.lock().unwrap_or_else(PoisonError::into_inner);
        std::mem::replace(&mut kept, buffers)
    }

    /// [`crate::auto_iterations`], probing on the GPU.
    #[cfg(not(target_arch = "wasm32"))]
    pub fn auto_iterations(
        &self,
        view: &Viewport,
        width: u32,
        height: u32,
    ) -> Result<usize, GpuError> {
        let opts = RenderOptions {
            width,
            height,
            ..RenderOptions::default()
        };
        let renderer =
            pollster::block_on(self.choosing_iterations(view, &opts, None, None, || false))?;
        Ok(renderer.expect("never cancelled").max_iterations())
    }

    /// [`Renderer::continuing`], probing on the GPU. Returns `Ok(None)` if `cancelled` returned
    /// true first.
    pub async fn continuing(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
        cancelled: impl Fn() -> bool,
    ) -> Result<Option<Renderer>, GpuError> {
        self.set_up(view, opts, previous, bands, &cancelled).await
    }

    /// [`Renderer::choosing_iterations`], probing on the GPU. Returns `Ok(None)` if `cancelled`
    /// returned true first.
    pub async fn choosing_iterations(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
        cancelled: impl Fn() -> bool,
    ) -> Result<Option<Renderer>, GpuError> {
        let mut limit = RenderOptions::default().max_iterations;
        let mut last = None;
        loop {
            let opts = RenderOptions {
                max_iterations: limit,
                ..*opts
            };
            let previous = last.as_ref().or(previous);
            let Some(renderer) = self
                .set_up(view, &opts, previous, bands, &cancelled)
                .await?
            else {
                return Ok(None);
            };
            match renderer.higher_limit() {
                Some(higher) => limit = higher,
                None => return Ok(Some(renderer)),
            }
            last = Some(renderer);
        }
    }

    async fn set_up(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
        previous: Option<&Renderer>,
        bands: Option<ColorBands>,
        cancelled: &dyn Fn() -> bool,
    ) -> Result<Option<Renderer>, GpuError> {
        let mut renderer = Renderer::unprobed_for_gpu(view, opts, previous);
        let probe = match renderer.probe() {
            Some(probe) => probe,
            None => match self.probe(&renderer, cancelled).await? {
                Some(probe) => probe,
                None => return Ok(None),
            },
        };
        renderer.set_probe(probe, bands);
        Ok(Some(renderer))
    }

    async fn probe(
        &self,
        renderer: &Renderer,
        cancelled: &dyn Fn() -> bool,
    ) -> Result<Option<Probe>, GpuError> {
        let grid = renderer.of_probe();
        let variant = Variant {
            detect_interior: true,
            ..Variant::new(&grid)
        };
        let mut outcomes = Vec::new();
        let finished = self
            .run(
                &grid,
                variant,
                CHUNKING,
                Output::Samples,
                cancelled,
                &mut |_, bytes| {
                    let samples = bytemuck::pod_collect_to_vec::<u8, Sample>(bytes);
                    outcomes.extend(samples.iter().map(outcome));
                },
            )
            .await?;
        Ok(finished.then(|| {
            Probe::new(
                Tally::of(&outcomes),
                renderer.view().formula,
                renderer.max_iterations(),
            )
        }))
    }

    #[cfg(not(target_arch = "wasm32"))]
    pub fn render(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
    ) -> Result<image::RgbImage, GpuError> {
        self.draw(&Renderer::new(view, opts))
    }

    /// [`GpuRenderer::render`] with the limit [`crate::auto_iterations`] chooses, which it
    /// returns too.
    #[cfg(not(target_arch = "wasm32"))]
    pub fn render_choosing_iterations(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
    ) -> Result<(image::RgbImage, usize), GpuError> {
        let renderer =
            pollster::block_on(self.choosing_iterations(view, opts, None, None, || false))?
                .expect("never cancelled");
        Ok((self.draw(&renderer)?, renderer.max_iterations()))
    }

    #[cfg(not(target_arch = "wasm32"))]
    fn draw(&self, renderer: &Renderer) -> Result<image::RgbImage, GpuError> {
        use rayon::prelude::*;
        let opts = renderer.options();
        let mut img = image::RgbImage::new(opts.width, opts.height);
        let row_len = opts.width as usize * 3;
        pollster::block_on(self.render_rows(
            renderer,
            || false,
            |first_row, rgba| {
                let start = first_row as usize * row_len;
                let rgb: &mut [u8] = &mut img;
                rgb[start..start + rgba.len() / 4 * 3]
                    .par_chunks_mut(3)
                    .zip(rgba.par_chunks(4))
                    .for_each(|(rgb, rgba)| rgb.copy_from_slice(&rgba[..3]));
            },
        ))?;
        Ok(img)
    }

    /// Renders the view `renderer` was set up for, passing RGBA rows to `on_rows` a band at a
    /// time from the top. Returns `Ok(false)` if `cancelled` returned true first.
    pub async fn render_rows(
        &self,
        renderer: &Renderer,
        cancelled: impl Fn() -> bool,
        mut on_rows: impl FnMut(u32, &[u8]),
    ) -> Result<bool, GpuError> {
        self.run(
            renderer,
            Variant::new(renderer),
            CHUNKING,
            Output::Rgba,
            &cancelled,
            &mut |first_row, rows| on_rows(first_row, rows),
        )
        .await
    }

    /// Like [`GpuRenderer::render_rows`], but also passes `on_rows` what [`crate::recolor`]
    /// needs to color the rows again.
    pub async fn render_rows_and_escapes(
        &self,
        renderer: &Renderer,
        cancelled: impl Fn() -> bool,
        mut on_rows: impl FnMut(u32, &[u8], &[PackedEscape]),
    ) -> Result<bool, GpuError> {
        self.run(
            renderer,
            Variant::new(renderer),
            CHUNKING,
            Output::RgbaAndEscapes,
            &cancelled,
            &mut |first_row, bytes| {
                let pixels = bytes.len() / Output::RgbaAndEscapes.size();
                let (rgba, escapes) = bytes.split_at(pixels * RGBA_SIZE);
                on_rows(first_row, rgba, bytemuck::cast_slice(escapes));
            },
        )
        .await
    }

    /// Lets [`GpuRenderer::draw_rows`] draw to `canvas`.
    #[cfg(target_arch = "wasm32")]
    pub fn canvas(&self, canvas: wgpu::web_sys::OffscreenCanvas) -> Result<GpuCanvas, GpuError> {
        GpuCanvas::new(self, canvas)
    }

    /// Like [`GpuRenderer::render_rows`], but draws each band to `canvas`, resized to fit it,
    /// instead of reading it back. `on_drawn` is given its first row and has to take the
    /// picture off the canvas.
    #[cfg(target_arch = "wasm32")]
    pub async fn draw_rows(
        &self,
        renderer: &Renderer,
        canvas: &GpuCanvas,
        cancelled: impl Fn() -> bool,
        mut on_drawn: impl FnMut(u32),
    ) -> Result<bool, GpuError> {
        self.run_bands(
            renderer,
            Variant::new(renderer),
            CHUNKING,
            Output::Drawn,
            &cancelled,
            async |buffers, params, _| {
                canvas.paint(self, buffers, (params.width, params.rows))?;
                on_drawn(params.first_row);
                Ok(())
            },
        )
        .await
    }

    /// Renders arbitrary points, in pixels from the image's top left, a band at a time, with
    /// weights like [`Renderer::render_points`].
    pub async fn render_points(
        &self,
        renderer: &Renderer,
        points: impl ExactSizeIterator<Item = [f32; 2]>,
        cancelled: impl Fn() -> bool,
        mut on_points: impl FnMut(usize, &[u8]),
    ) -> Result<bool, GpuError> {
        let capacity = points
            .len()
            .next_multiple_of(POINT_ROW)
            .min(CHUNKING.band_pixels.next_multiple_of(POINT_ROW));
        if capacity == 0 {
            return Ok(true);
        }
        // The weights need the distance to the set
        let variant = Variant {
            track_derivative: true,
            ..Variant::new(renderer)
        };
        let (iterate, buffers, mut params) = self
            .prepare(renderer, variant, Output::Rgba, capacity)
            .await?;
        params.use_points = 1;
        params.width = POINT_ROW as u32;
        let mut points = points;
        let mut band = Vec::with_capacity(capacity);
        let mut start = 0;
        let finished = loop {
            band.clear();
            band.extend(points.by_ref().take(capacity));
            let Some(&last) = band.last() else {
                break true;
            };
            let count = band.len();
            params.rows = count.div_ceil(POINT_ROW) as u32;
            band.resize(params.rows as usize * POINT_ROW, last);
            self.queue
                .write_buffer(&buffers.targets.points, 0, bytemuck::cast_slice(&band));
            let output = self
                .band(
                    iterate,
                    &buffers,
                    &params,
                    CHUNKING,
                    Output::Rgba,
                    &cancelled,
                )
                .await?;
            let Some(output) = output else {
                break false;
            };
            self.read(output, |bytes| {
                on_points(start, &bytes[..count * RGBA_SIZE])
            })
            .await?;
            start += count;
        };
        self.keep(Some(buffers));
        Ok(finished)
    }

    async fn run(
        &self,
        renderer: &Renderer,
        variant: Variant,
        chunking: Chunking,
        output: Output,
        cancelled: &dyn Fn() -> bool,
        on_rows: &mut dyn FnMut(u32, &[u8]),
    ) -> Result<bool, GpuError> {
        self.run_bands(
            renderer,
            variant,
            chunking,
            output,
            cancelled,
            async |_, params, output| {
                self.read(output, |bytes| on_rows(params.first_row, bytes))
                    .await
            },
        )
        .await
    }

    /// Passes each band to `on_band` while it is still in the buffers, along with its output.
    async fn run_bands(
        &self,
        renderer: &Renderer,
        variant: Variant,
        chunking: Chunking,
        output: Output,
        cancelled: &dyn Fn() -> bool,
        mut on_band: impl AsyncFnMut(&Buffers, &Params, Readback) -> Result<(), GpuError>,
    ) -> Result<bool, GpuError> {
        let opts = renderer.options();
        let (width, height) = (opts.width as usize, opts.height as usize);
        if width == 0 || height == 0 {
            return Ok(true);
        }
        let band_rows = (chunking.band_pixels / width).clamp(1, height);
        let (iterate, buffers, mut params) = self
            .prepare(renderer, variant, output, band_rows * width)
            .await?;

        let mut finished = true;
        for first_row in (0..height).step_by(band_rows) {
            params.first_row = first_row as u32;
            params.rows = band_rows.min(height - first_row) as u32;
            let rows = self
                .band(iterate, &buffers, &params, chunking, output, cancelled)
                .await?;
            let Some(rows) = rows else {
                finished = false;
                break;
            };
            on_band(&buffers, &params, rows).await?;
        }
        self.keep(Some(buffers));
        Ok(finished)
    }

    async fn prepare(
        &self,
        renderer: &Renderer,
        variant: Variant,
        output: Output,
        pixels: usize,
    ) -> Result<(&wgpu::ComputePipeline, Buffers, Params), GpuError> {
        let view = renderer.view();
        let opts = renderer.options();
        let orbit = match renderer.reference_orbit() {
            Some(orbit) => orbit.clone(),
            None => Arc::new(ReferenceOrbit::compute(
                view,
                opts.max_iterations,
                opts.height as f64 / opts.width as f64,
            )),
        };
        let needs = Needs {
            orbit,
            max_iterations: opts.max_iterations,
            skip: variant.skip,
            deep: variant.deep,
            pixels,
        };
        let buffers = match self.keep(None) {
            Some(kept) if kept.meet(&needs) => kept,
            kept => {
                let scope = self.device.push_error_scope(wgpu::ErrorFilter::OutOfMemory);
                let buffers = Buffers::new(self, kept, &needs)?;
                if scope.pop().await.is_some() {
                    return Err(GpuError::OutOfMemory);
                }
                buffers
            }
        };
        let params = Params::new(renderer, &buffers, output);
        Ok((self.iterate_pipeline(variant), buffers, params))
    }

    /// Runs a band until none of its pixels are left unfinished, returning its output, or `None`
    /// if `cancelled` returned true first.
    async fn band<'a>(
        &self,
        iterate: &wgpu::ComputePipeline,
        buffers: &'a Buffers,
        params: &Params,
        chunking: Chunking,
        output: Output,
        cancelled: &dyn Fn() -> bool,
    ) -> Result<Option<Readback<'a>>, GpuError> {
        self.queue
            .write_buffer(&buffers.targets.params, 0, bytemuck::bytes_of(params));
        let pixels = params.width * params.rows;
        let mut passes = chunking.first_passes().to_vec();
        let mut done = 0;
        loop {
            if cancelled() {
                return Ok(None);
            }
            let (unfinished, output) = self
                .submit(iterate, buffers, params, done, &passes, output)
                .await?;
            if unfinished == 0 {
                return Ok(Some(output));
            }
            output.abandon();
            done += passes.len();
            passes = chunking.later_passes(pixels, unfinished).to_vec();
        }
    }

    /// Runs passes of up to so many `steps` each on every unfinished pixel of the band, after
    /// the `done` ones before, returning how many pixels are still unfinished, and the output.
    /// That is colored and copied out every time, so the last submission needs no further round
    /// trip to the GPU.
    async fn submit<'a>(
        &self,
        iterate: &wgpu::ComputePipeline,
        buffers: &'a Buffers,
        params: &Params,
        done: usize,
        steps: &[u32],
        output: Output,
    ) -> Result<(u32, Readback<'a>), GpuError> {
        let targets = &buffers.targets;
        let mut slices: Vec<_> = steps
            .iter()
            .map(|&steps| Slice::new(steps, false))
            .collect();
        slices[0] = Slice::new(steps[0], done == 0);
        self.queue
            .write_buffer(&targets.slices, 0, bytemuck::cast_slice(&slices));
        let mut encoder = self.device.create_command_encoder(&Default::default());
        let workgroups = (
            params.width.div_ceil(WORKGROUP_SIZE),
            params.rows.div_ceil(WORKGROUP_SIZE),
        );
        for i in 0..steps.len() {
            let turn = (done + i) % 2;
            let every_pixel = done + i == 0;
            if !every_pixel {
                // The workgroup count follows the pixel count
                let before = &targets.unfinished[1 - turn];
                encoder.copy_buffer_to_buffer(before, 4, &targets.dispatch, 0, 4);
            }
            encoder.clear_buffer(&targets.unfinished[turn], 0, Some(8));
            let mut pass = encoder.begin_compute_pass(&Default::default());
            pass.set_pipeline(iterate);
            let offset = (i * SLICE_STRIDE) as u32;
            pass.set_bind_group(0, &buffers.bind_groups[turn], &[offset]);
            if every_pixel {
                pass.dispatch_workgroups(workgroups.0, workgroups.1, 1);
            } else {
                pass.dispatch_workgroups_indirect(&targets.dispatch, 0);
            }
        }
        if output != Output::Samples {
            let mut pass = encoder.begin_compute_pass(&Default::default());
            pass.set_pipeline(&self.color);
            pass.set_bind_group(0, &buffers.bind_groups[0], &[0]);
            pass.dispatch_workgroups(workgroups.0, workgroups.1, 1);
        }
        let source = match output {
            Output::Samples => &targets.samples,
            _ => &targets.pixels,
        };
        let size = (params.rows * params.width) as u64 * output.size() as u64;
        encoder.copy_buffer_to_buffer(
            &targets.unfinished[(done + steps.len() - 1) % 2],
            0,
            &targets.unfinished_readback,
            0,
            4,
        );
        if size > 0 {
            encoder.copy_buffer_to_buffer(source, 0, &targets.readback, 0, size);
        }
        self.queue.submit([encoder.finish()]);
        let mut output = Readback::new(&targets.readback, size);
        if (1..=EAGER_READBACK).contains(&size) {
            output.start();
        }
        let unfinished = Readback::new(&targets.unfinished_readback, 4);
        let unfinished = self.read(unfinished, bytemuck::pod_read_unaligned).await?;
        Ok((unfinished, output))
    }

    async fn read<T>(
        &self,
        mut readback: Readback<'_>,
        f: impl FnOnce(&[u8]) -> T,
    ) -> Result<T, GpuError> {
        if readback.arrived.is_none() {
            readback.start();
        }
        // Natively the callbacks run during the poll; on the web the browser runs them later
        self.device
            .poll(wgpu::PollType::wait_indefinitely())
            .map_err(GpuError::Poll)?;
        let arrived = readback.arrived.expect("started above");
        arrived
            .await
            .expect("map callback always runs")
            .map_err(GpuError::Readback)?;
        let view = readback.slice.get_mapped_range().expect("mapped above");
        let value = f(&view);
        drop(view);
        readback.slice.buffer().unmap();
        Ok(value)
    }
}

fn outcome(sample: &Sample) -> Outcome {
    match sample.iterations {
        INTERIOR => Outcome::Interior,
        UNDECIDED => Outcome::Undecided,
        iterations => Outcome::Escaped(Escape {
            iterations: iterations as usize,
            norm_sqr: sample.norm_sqr as f64,
            gradient: (1.0, 0.0),
        }),
    }
}

fn shader_module(device: &wgpu::Device, source: &str) -> wgpu::ShaderModule {
    device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("mandelbrot"),
        source: wgpu::ShaderSource::Wgsl(source.into()),
    })
}

fn compute_pipeline(
    device: &wgpu::Device,
    layout: &wgpu::PipelineLayout,
    module: &wgpu::ShaderModule,
    entry_point: &str,
    constants: &[(&str, f64)],
) -> wgpu::ComputePipeline {
    device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
        label: Some(entry_point),
        layout: Some(layout),
        module,
        entry_point: Some(entry_point),
        compilation_options: wgpu::PipelineCompilationOptions {
            constants,
            ..Default::default()
        },
        cache: None,
    })
}
