//! Draws finished bands into textures, such as a canvas's, so they never leave the GPU.

use super::GpuRenderer;
use super::buffers::Buffers;

pub(super) struct Painter {
    pipeline: wgpu::RenderPipeline,
}

impl Painter {
    pub(super) fn new(device: &wgpu::Device, format: wgpu::TextureFormat) -> Self {
        let module = device.create_shader_module(wgpu::include_wgsl!("shaders/paint.wgsl"));
        let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some("paint"),
            layout: None,
            vertex: wgpu::VertexState {
                module: &module,
                entry_point: Some("corner"),
                compilation_options: Default::default(),
                buffers: &[],
            },
            primitive: Default::default(),
            depth_stencil: None,
            multisample: Default::default(),
            fragment: Some(wgpu::FragmentState {
                module: &module,
                entry_point: Some("paint"),
                compilation_options: Default::default(),
                targets: &[Some(format.into())],
            }),
            multiview_mask: None,
            cache: None,
        });
        Self { pipeline }
    }

    /// Draws the band `buffers` hold over all of `texture`, which has its size.
    pub(super) fn paint(&self, gpu: &GpuRenderer, buffers: &Buffers, texture: &wgpu::Texture) {
        let bindings = [&buffers.targets.params, &buffers.targets.pixels];
        let entries: Vec<_> = bindings
            .iter()
            .enumerate()
            .map(|(binding, buffer)| wgpu::BindGroupEntry {
                binding: binding as u32,
                resource: buffer.as_entire_binding(),
            })
            .collect();
        let bind_group = gpu.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None,
            layout: &self.pipeline.get_bind_group_layout(0),
            entries: &entries,
        });
        let view = texture.create_view(&Default::default());
        let mut encoder = gpu.device.create_command_encoder(&Default::default());
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &view,
                depth_slice: None,
                resolve_target: None,
                ops: Default::default(),
            })],
            ..Default::default()
        });
        pass.set_pipeline(&self.pipeline);
        pass.set_bind_group(0, &bind_group, &[]);
        pass.draw(0..3, 0..1);
        drop(pass);
        gpu.queue.submit([encoder.finish()]);
    }
}

/// One that every browser draws to a canvas in.
#[cfg(target_arch = "wasm32")]
const CANVAS_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;

/// A canvas that [`GpuRenderer::draw_rows`] draws to.
#[cfg(target_arch = "wasm32")]
pub struct GpuCanvas {
    surface: wgpu::Surface<'static>,
    painter: Painter,
}

#[cfg(target_arch = "wasm32")]
impl GpuCanvas {
    pub(super) fn new(
        gpu: &GpuRenderer,
        canvas: wgpu::web_sys::OffscreenCanvas,
    ) -> Result<Self, super::GpuError> {
        // In the browser, any instance does
        let surface = wgpu::Instance::default()
            .create_surface(wgpu::SurfaceTarget::OffscreenCanvas(canvas))
            .map_err(super::GpuError::Canvas)?;
        let painter = Painter::new(&gpu.device, CANVAS_FORMAT);
        Ok(Self { surface, painter })
    }

    /// Gives the canvas the size of the band `buffers` hold and draws it.
    pub(super) fn paint(
        &self,
        gpu: &GpuRenderer,
        buffers: &Buffers,
        (width, height): (u32, u32),
    ) -> Result<(), super::GpuError> {
        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format: CANVAS_FORMAT,
            color_space: Default::default(),
            width,
            height,
            present_mode: wgpu::PresentMode::Fifo,
            desired_maximum_frame_latency: 2,
            // So that a canvas nothing was drawn to stays transparent
            alpha_mode: wgpu::CompositeAlphaMode::PreMultiplied,
            view_formats: Vec::new(),
        };
        self.surface.configure(&gpu.device, &config);
        let (wgpu::CurrentSurfaceTexture::Success(frame)
        | wgpu::CurrentSurfaceTexture::Suboptimal(frame)) = self.surface.get_current_texture()
        else {
            return Err(super::GpuError::CanvasLost);
        };
        self.painter.paint(gpu, buffers, &frame.texture);
        gpu.queue.present(frame);
        Ok(())
    }
}
