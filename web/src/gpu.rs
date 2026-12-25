use crate::{bands, options, supersample, viewport};
use mandelbrot::{
    ColorBands, GpuCanvas, GpuError, GpuRenderer, PackedEscape, RenderOptions, Renderer,
};
use std::cell::{Cell, RefCell};
use std::rc::Rc;
use wasm_bindgen::prelude::*;

/// Renders through WebGPU. Starting a render cancels the one before it.
#[wasm_bindgen]
pub struct GpuViewer {
    inner: Rc<Inner>,
}

struct Inner {
    gpu: GpuRenderer,
    generation: Cell<u32>,
    // Choosing a view's iterations and bands, its preview, full render and refinement share a
    // reference orbit and one probe
    last: RefCell<Option<Rc<Renderer>>>,
    /// Where `draw` draws to
    canvas: RefCell<Option<Rc<GpuCanvas>>>,
}

impl Inner {
    fn last(&self) -> Option<Rc<Renderer>> {
        self.last.borrow().clone()
    }

    fn keep(&self, renderer: Renderer) -> Rc<Renderer> {
        let renderer = Rc::new(renderer);
        *self.last.borrow_mut() = Some(renderer.clone());
        renderer
    }
}

/// Named `TooLarge` when only this view is beyond the GPU, rather than the GPU failing.
fn js_error(error: GpuError) -> JsValue {
    let js = js_sys::Error::new(&error.to_string());
    if matches!(error, GpuError::TooLarge(_) | GpuError::OutOfMemory) {
        js.set_name("TooLarge");
    }
    js.into()
}

#[wasm_bindgen]
impl GpuViewer {
    /// Rejects when the browser has no usable WebGPU adapter.
    pub async fn create() -> Result<GpuViewer, JsError> {
        let gpu = GpuRenderer::new_async()
            .await
            .map_err(|e| JsError::new(&e.to_string()))?;
        Ok(Self {
            inner: Rc::new(Inner {
                gpu,
                generation: Cell::new(0),
                last: RefCell::new(None),
                canvas: RefCell::new(None),
            }),
        })
    }

    #[wasm_bindgen(getter, js_name = adapterName)]
    pub fn adapter_name(&self) -> String {
        self.inner.gpu.adapter_name().to_string()
    }

    /// Frees the GPU memory kept for the next render.
    pub fn release(&self) {
        self.inner.gpu.release();
    }

    /// Makes `canvas` the one that `draw` draws to.
    #[wasm_bindgen(js_name = drawTo)]
    pub fn draw_to(&self, canvas: web_sys::OffscreenCanvas) -> Result<(), JsValue> {
        let canvas = self.inner.gpu.canvas(canvas).map_err(js_error)?;
        *self.inner.canvas.borrow_mut() = Some(Rc::new(canvas));
        Ok(())
    }

    pub fn cancel(&self) {
        let generation = &self.inner.generation;
        generation.set(generation.get().wrapping_add(1));
    }

    /// Resolves to the iteration limit the view needs, or `undefined` if a later call
    /// cancelled it.
    #[wasm_bindgen(js_name = autoIterations)]
    pub fn auto_iterations(
        &self,
        center_x: &str,
        center_y: &str,
        zoom: f64,
        width: u32,
        height: u32,
    ) -> Result<js_sys::Promise, JsError> {
        let view = viewport(center_x, center_y, zoom)?;
        self.cancel();
        let inner = self.inner.clone();
        let generation = inner.generation.get();
        let opts = RenderOptions {
            width,
            height,
            ..RenderOptions::default()
        };
        Ok(wasm_bindgen_futures::future_to_promise(async move {
            let renderer = inner
                .gpu
                .choosing_iterations(&view, &opts, inner.last().as_deref(), None, || {
                    inner.generation.get() != generation
                })
                .await
                .map_err(js_error)?;
            Ok(renderer.map_or(JsValue::UNDEFINED, |renderer| {
                (inner.keep(renderer).max_iterations() as u32).into()
            }))
        }))
    }

    /// Resolves to the `[scale, phase]` to color the view with, carried on from the given
    /// bands unless they are NaN, or to `undefined` if a later call cancelled it.
    #[allow(clippy::too_many_arguments)]
    #[wasm_bindgen(js_name = chooseBands)]
    pub fn choose_bands(
        &self,
        center_x: &str,
        center_y: &str,
        zoom: f64,
        width: u32,
        height: u32,
        max_iterations: u32,
        band_scale: f64,
        band_phase: f64,
    ) -> Result<js_sys::Promise, JsError> {
        let bands = bands(band_scale, band_phase);
        let view = viewport(center_x, center_y, zoom)?;
        let opts = RenderOptions {
            width,
            height,
            max_iterations: max_iterations as usize,
            ..RenderOptions::default()
        };
        self.cancel();
        let inner = self.inner.clone();
        let generation = inner.generation.get();
        Ok(wasm_bindgen_futures::future_to_promise(async move {
            let renderer = inner
                .gpu
                .continuing(&view, &opts, inner.last().as_deref(), bands, || {
                    inner.generation.get() != generation
                })
                .await
                .map_err(js_error)?;
            Ok(renderer.map_or(JsValue::UNDEFINED, |renderer| {
                let bands = inner.keep(renderer).color_bands();
                js_sys::Float64Array::from(&[bands.scale, bands.phase][..]).into()
            }))
        }))
    }

    /// Renders `part`, the `[left, top, width, height]` to draw of the whole picture. Calls
    /// `on_rows(firstRow, rgba, escapes)` for each band of it as it finishes, where `escapes` is what `recolor` takes, or undefined without `keep_escapes`.
    /// Resolves to whether the render finished, rather than being cancelled by a later one.
    #[allow(clippy::too_many_arguments)]
    pub fn render(
        &self,
        center_x: &str,
        center_y: &str,
        zoom: f64,
        width: u32,
        height: u32,
        max_iterations: u32,
        normal_shading: bool,
        palette: &str,
        band_scale: f64,
        band_phase: f64,
        part: &[u32],
        keep_escapes: bool,
        on_rows: js_sys::Function,
    ) -> Result<js_sys::Promise, JsError> {
        let bands = ColorBands {
            scale: band_scale,
            phase: band_phase,
        };
        let view = viewport(center_x, center_y, zoom)?;
        let opts = options(width, height, max_iterations, normal_shading, palette);
        let &[left, top, part_width, part_height] = part else {
            return Err(JsError::new("a part has four numbers"));
        };
        self.cancel();
        let inner = self.inner.clone();
        let generation = inner.generation.get();
        Ok(wasm_bindgen_futures::future_to_promise(async move {
            let renderer = Renderer::for_gpu(&view, &opts, inner.last().as_deref(), bands);
            let renderer = inner.keep(renderer);
            let renderer = renderer.cropped(left, top, part_width, part_height);
            let cancelled = || inner.generation.get() != generation;
            let pass_on = |first_row: u32, rgba: &[u8], escapes: JsValue| {
                let rgba = js_sys::Uint8Array::from(rgba);
                let _ = on_rows.call3(&JsValue::NULL, &first_row.into(), &rgba, &escapes);
            };
            let finished = if keep_escapes {
                let on_rows = |first_row, rgba: &[u8], escapes: &[PackedEscape]| {
                    let escapes = js_sys::Uint32Array::from(escapes.as_flattened());
                    pass_on(first_row, rgba, escapes.into());
                };
                inner
                    .gpu
                    .render_rows_and_escapes(&renderer, cancelled, on_rows)
                    .await
            } else {
                let on_rows = |first_row, rgba: &[u8]| pass_on(first_row, rgba, JsValue::UNDEFINED);
                inner.gpu.render_rows(&renderer, cancelled, on_rows).await
            };
            let finished = finished.map_err(js_error)?;
            Ok(finished.into())
        }))
    }

    /// Renders the whole picture onto the canvas given to `drawTo`, a band at a time. Calls
    /// `on_drawn(firstRow)` for each, which has to take it off the canvas right away. Resolves
    /// like `render`.
    #[allow(clippy::too_many_arguments)]
    pub fn draw(
        &self,
        center_x: &str,
        center_y: &str,
        zoom: f64,
        width: u32,
        height: u32,
        max_iterations: u32,
        normal_shading: bool,
        palette: &str,
        band_scale: f64,
        band_phase: f64,
        on_drawn: js_sys::Function,
    ) -> Result<js_sys::Promise, JsError> {
        let bands = ColorBands {
            scale: band_scale,
            phase: band_phase,
        };
        let view = viewport(center_x, center_y, zoom)?;
        let opts = options(width, height, max_iterations, normal_shading, palette);
        let canvas = self.inner.canvas.borrow().clone();
        let canvas = canvas.ok_or_else(|| JsError::new("there is no canvas to draw to"))?;
        self.cancel();
        let inner = self.inner.clone();
        let generation = inner.generation.get();
        Ok(wasm_bindgen_futures::future_to_promise(async move {
            let renderer = Renderer::for_gpu(&view, &opts, inner.last().as_deref(), bands);
            let renderer = inner.keep(renderer);
            let finished = inner
                .gpu
                .draw_rows(
                    &renderer,
                    &canvas,
                    || inner.generation.get() != generation,
                    |first_row| {
                        let _ = on_drawn.call1(&JsValue::NULL, &first_row.into());
                    },
                )
                .await
                .map_err(js_error)?;
            Ok(finished.into())
        }))
    }

    /// Re-renders `pixels` from `samples`×`samples` points each, calling
    /// `on_pixels(first, rgba)` with their averaged colors as bands finish.
    #[allow(clippy::too_many_arguments)]
    pub fn refine(
        &self,
        center_x: &str,
        center_y: &str,
        zoom: f64,
        width: u32,
        height: u32,
        samples: u32,
        max_iterations: u32,
        normal_shading: bool,
        palette: &str,
        band_scale: f64,
        band_phase: f64,
        pixels: Vec<u32>,
        round: u32,
        on_pixels: js_sys::Function,
    ) -> Result<js_sys::Promise, JsError> {
        let bands = ColorBands {
            scale: band_scale,
            phase: band_phase,
        };
        let view = viewport(center_x, center_y, zoom)?;
        let opts = options(width, height, max_iterations, normal_shading, palette);
        let samples = samples.max(1);
        let per_pixel = (samples * samples) as usize;
        self.cancel();
        let inner = self.inner.clone();
        let generation = inner.generation.get();
        Ok(wasm_bindgen_futures::future_to_promise(async move {
            let renderer = Renderer::for_gpu(&view, &opts, inner.last().as_deref(), bands);
            let renderer = inner.keep(renderer);
            let mut pending = Vec::new();
            let mut done = 0u32;
            let finished = inner
                .gpu
                .render_points(
                    &renderer,
                    supersample::points(&pixels, width, samples, round),
                    || inner.generation.get() != generation,
                    |_, rgba| {
                        pending.extend_from_slice(rgba);
                        let whole = pending.len() / (4 * per_pixel) * 4 * per_pixel;
                        let colors = supersample::average(&pending[..whole], 4, per_pixel);
                        pending.drain(..whole);
                        let count = (colors.len() / 4) as u32;
                        let colors = js_sys::Uint8Array::from(&colors[..]);
                        let _ = on_pixels.call2(&JsValue::NULL, &done.into(), &colors);
                        done += count;
                    },
                )
                .await
                .map_err(js_error)?;
            Ok(finished.into())
        }))
    }
}
