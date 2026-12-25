//! Host-side mirrors of the shader's structs, and the buffers one render binds.

use super::{GpuError, GpuRenderer, Output};
use crate::ReferenceOrbit;
use crate::color::{CYCLE, MAX_STOPS, STOP_UNITS};
use crate::perturbation::fixed_to_f64;
use crate::render::{PERTURBATION_ZOOM, Renderer, Shading};
use bytemuck::{Pod, Zeroable};
use std::sync::Arc;
use wgpu::BufferUsages as Usage;
use wgpu::util::DeviceExt;

/// Size of `State` in the shader.
const STATE_SIZE: usize = 72;
const ITERATION_BLOCK: f64 = 4096.0;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub(super) struct Params {
    pub(super) width: u32,
    pub(super) first_row: u32,
    pub(super) rows: u32,
    max_iterations: u32,
    last: u32,
    pixel_size: f32,
    left: f32,
    top: f32,
    slice_steps: u32,
    pub(super) first_slice: u32,
    bla_levels: u32,
    max_skip_radius_sqr: f32,
    check_bulbs: u32,
    normal_shading: u32,
    light: [f32; 2],
    inv_band_scale: f32,
    band_cycle: f32,
    band_phase: f32,
    pixel_mantissa: f32,
    pixel_exponent: i32,
    pub(super) use_points: u32,
    pack_escapes: u32,
    stops: u32,
    ambient_light: f32,
    light_boost: f32,
    _padding: [u32; 2],
    cardioid: [f32; 4],
    bulb: [f32; 4],
    interior: [f32; 4],
    palette: [[f32; 4]; MAX_STOPS],
}

impl Params {
    /// Parameters for the first slice of the whole image; bands set their own rows.
    pub(super) fn new(
        renderer: &Renderer,
        orbit: &ReferenceOrbit,
        slice_steps: u32,
        output: Output,
    ) -> Self {
        let opts = renderer.options();
        let view = renderer.view();
        let bands = renderer.drawn_bands();
        let (band_scale, band_phase) = (bands.scale, bands.phase);
        let shader = renderer.shader();
        let light = shader.direction;
        let [red, green, blue] = opts.interior.0.map(f32::from);
        let mut palette = [[0.0; 4]; MAX_STOPS];
        for (entry, stop) in palette.iter_mut().zip(opts.palette.stops()) {
            let [r, g, b] = stop.color.map(f32::from);
            *entry = [r, g, b, stop.at as f32 * (CYCLE as f32 / STOP_UNITS as f32)];
        }
        let (pixel_mantissa, pixel_exponent) = split(renderer.pixel_size());
        let (left, top) = renderer.origin();
        let (cardioid, bulb) = bulb_terms(orbit);
        Self {
            width: opts.width,
            first_row: 0,
            rows: opts.height,
            max_iterations: opts.max_iterations.min(u32::MAX as usize - 1) as u32,
            last: (orbit.points_within(opts.max_iterations).len() - 1) as u32,
            pixel_size: renderer.pixel_size() as f32,
            left: left as f32,
            top: top as f32,
            slice_steps,
            first_slice: 1,
            bla_levels: orbit.bla().levels().len() as u32,
            max_skip_radius_sqr: max_skip_radius_sqr(orbit),
            // As on the CPU, whose perturbation renderer has no such test
            check_bulbs: (view.zoom < PERTURBATION_ZOOM) as u32,
            normal_shading: (opts.shading == Shading::Normal) as u32,
            light: [light.0 as f32, light.1 as f32],
            inv_band_scale: (1.0 / band_scale) as f32,
            band_cycle: (ITERATION_BLOCK / band_scale).rem_euclid(CYCLE) as f32,
            band_phase: band_phase.rem_euclid(CYCLE) as f32,
            pixel_mantissa,
            pixel_exponent,
            use_points: 0,
            pack_escapes: (output == Output::RgbaAndEscapes) as u32,
            stops: opts.palette.stops().len() as u32,
            ambient_light: shader.ambient as f32,
            light_boost: shader.boost as f32,
            _padding: [0; 2],
            cardioid,
            bulb,
            interior: [red, green, blue, 0.0],
            palette,
        }
    }
}

/// The terms of the main cardioid and period-2 bulb tests that depend only on the
/// reference point, computed exactly: `[q0 (q0 + s0) - y0^2 / 4, q0, s0, y0]` with
/// `s0 = x0 - 1/4` and `q0 = s0^2 + y0^2`, and `[(x0 + 1)^2 + y0^2 - 1/16, x0 + 1, y0, 0]`.
fn bulb_terms(orbit: &ReferenceOrbit) -> ([f32; 4], [f32; 4]) {
    let bits = orbit.frac_bits() + 64;
    let shift = bits as usize;
    let one = num_bigint::BigInt::from(1) << shift;
    let (x, y) = orbit.center();
    let (x, y) = (x.to_fixed(bits), y.to_fixed(bits));
    let square = |v: &num_bigint::BigInt| (v * v) >> shift;
    let s = &x - (&one >> 2usize);
    let q = square(&s) + square(&y);
    let cardioid = ((&q * (&q + &s)) >> shift) - (square(&y) >> 2usize);
    let x1 = &x + &one;
    let bulb = square(&x1) + square(&y) - (&one >> 4usize);
    let f = |v: &num_bigint::BigInt| fixed_to_f64(v, bits) as f32;
    (
        [f(&cardioid), f(&q), f(&s), f(&y)],
        [f(&bulb), f(&x1), f(&y), 0.0],
    )
}

/// Blocks are never valid further out than their first half, so the largest radius on the
/// first merged level bounds every skip.
fn max_skip_radius_sqr(orbit: &ReferenceOrbit) -> f32 {
    orbit.bla().levels().get(1).map_or(0.0, |level| {
        level
            .iter()
            .map(|step| step.radius_sqr as f32)
            .fold(0.0, f32::max)
    })
}

/// `x` as an f32 mantissa and a power of two, for values past f32 range.
fn split(x: f64) -> (f32, i32) {
    // Blocks whose coefficients overflowed have no radius, so are never used
    if x == 0.0 || !x.is_finite() {
        return (x as f32, 0);
    }
    let exponent = x.abs().log2().floor() as i32 + 1;
    ((x / 2f64.powi(exponent)) as f32, exponent)
}

/// A complex number as an f32 mantissa pair sharing one power of two.
fn split_complex((re, im): (f64, f64)) -> ([f32; 2], i32) {
    let (_, exponent) = split(re.abs().max(im.abs()));
    let scale = 2f64.powi(-exponent);
    ([(re * scale) as f32, (im * scale) as f32], exponent)
}

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct OrbitPoint {
    z: [f32; 2],
    mantissa: [f32; 2],
    exponent: i32,
    _padding: u32,
}

impl OrbitPoint {
    fn new(z: (f64, f64)) -> Self {
        let (mantissa, exponent) = split_complex(z);
        Self {
            z: [z.0 as f32, z.1 as f32],
            mantissa,
            exponent,
            _padding: 0,
        }
    }
}

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct Step {
    a: [f32; 2],
    b: [f32; 2],
    a_mantissa: [f32; 2],
    b_mantissa: [f32; 2],
    a_exponent: i32,
    b_exponent: i32,
    radius_sqr: f32,
    radius_mantissa: f32,
    radius_exponent: i32,
    _padding: u32,
}

impl Step {
    fn new(step: &crate::bla::Step) -> Self {
        let (a_mantissa, a_exponent) = split_complex(step.a);
        let (b_mantissa, b_exponent) = split_complex(step.b);
        let (radius_mantissa, radius_exponent) = split(step.radius_sqr.sqrt());
        Self {
            a: [step.a.0 as f32, step.a.1 as f32],
            b: [step.b.0 as f32, step.b.1 as f32],
            a_mantissa,
            b_mantissa,
            a_exponent,
            b_exponent,
            radius_sqr: step.radius_sqr as f32,
            radius_mantissa,
            radius_exponent,
            _padding: 0,
        }
    }
}

#[repr(C)]
#[derive(Clone, Copy, Debug, Pod, Zeroable)]
pub(super) struct Sample {
    pub(super) iterations: u32,
    pub(super) norm_sqr: f32,
    normal: [f32; 2],
}

/// What a render needs buffers for.
pub(super) struct Needs {
    pub(super) orbit: Arc<ReferenceOrbit>,
    /// The orbit may go on past this; the rest of it stays behind
    pub(super) max_iterations: usize,
    /// Whether the render uses the skip table
    pub(super) skip: bool,
    /// Pixels in the largest band
    pub(super) pixels: usize,
}

/// The buffers one render binds. Whatever still fits is taken over by the next one.
pub(super) struct Buffers {
    tables: Tables,
    pub(super) targets: Targets,
    pub(super) bind_group: wgpu::BindGroup,
}

impl Buffers {
    pub(super) fn meet(&self, needs: &Needs) -> bool {
        self.tables.meet(needs) && self.targets.meet(needs)
    }

    /// New buffers, except for what `kept` already has.
    pub(super) fn new(
        gpu: &GpuRenderer,
        kept: Option<Self>,
        needs: &Needs,
    ) -> Result<Self, GpuError> {
        // Frees what no longer fits before allocating more
        let (tables, targets) = kept.map_or((None, None), |kept| {
            (
                Some(kept.tables).filter(|tables| tables.meet(needs)),
                Some(kept.targets).filter(|targets| targets.meet(needs)),
            )
        });
        let tables = match tables {
            Some(tables) => tables,
            None => Tables::new(gpu, needs)?,
        };
        let targets = targets.unwrap_or_else(|| Targets::new(&gpu.device, needs.pixels));
        let bind_group = bind(gpu, &tables, &targets);
        Ok(Self {
            tables,
            targets,
            bind_group,
        })
    }
}

fn bind(gpu: &GpuRenderer, tables: &Tables, targets: &Targets) -> wgpu::BindGroup {
    let bindings = [
        &targets.params,
        &tables.points,
        &tables.steps,
        &tables.levels,
        &targets.states,
        &targets.samples,
        &targets.unfinished,
        &targets.pixels,
        &targets.points,
    ];
    let entries: Vec<_> = bindings
        .iter()
        .enumerate()
        .map(|(binding, buffer)| wgpu::BindGroupEntry {
            binding: binding as u32,
            resource: buffer.as_entire_binding(),
        })
        .collect();
    gpu.device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: None,
        layout: &gpu.bind_group_layout,
        entries: &entries,
    })
}

/// In the browser, dropping a buffer leaves it to the garbage collector, which cannot see how
/// much GPU memory it holds, so buffers are freed as soon as nothing uses them.
macro_rules! free_on_drop {
    ($owner:ty: $($buffer:ident),+) => {
        impl Drop for $owner {
            fn drop(&mut self) {
                $(self.$buffer.destroy();)+
            }
        }
    };
}

/// A reference orbit on the GPU, with its table of skips.
struct Tables {
    orbit: Arc<ReferenceOrbit>,
    /// How many points were uploaded
    len: usize,
    skip: bool,
    points: wgpu::Buffer,
    steps: wgpu::Buffer,
    levels: wgpu::Buffer,
}

free_on_drop!(Tables: points, steps, levels);

impl Tables {
    fn new(gpu: &GpuRenderer, needs: &Needs) -> Result<Self, GpuError> {
        let Needs { orbit, skip, .. } = needs;
        let device = &gpu.device;
        let points = orbit.points_within(needs.max_iterations);
        let len = points.len();
        let table = orbit.bla().levels_within(len);
        // The shader only skips from level 1 up, so the largest level stays behind
        let uploaded = || table.clone().skip(1).filter(|_| *skip);
        let limits = device.limits();
        let limit = limits
            .max_storage_buffer_binding_size
            .min(limits.max_buffer_size);
        let largest = (len * size_of::<OrbitPoint>())
            .max(uploaded().map(<[_]>::len).sum::<usize>() * size_of::<Step>());
        if largest as u64 > limit {
            return Err(GpuError::TooLarge(largest as u64));
        }
        let points: Vec<OrbitPoint> = points.iter().map(|&z| OrbitPoint::new(z)).collect();
        let mut steps = Vec::new();
        let mut levels = vec![[0u32; 2]];
        for level in uploaded() {
            levels.push([steps.len() as u32, level.len() as u32]);
            steps.extend(level.iter().map(Step::new));
        }
        if steps.is_empty() {
            steps.push(Step::zeroed());
        }

        let init = |label, contents: &[u8]| {
            device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some(label),
                contents,
                usage: Usage::STORAGE,
            })
        };
        Ok(Self {
            orbit: orbit.clone(),
            len,
            skip: *skip,
            points: init("orbit", bytemuck::cast_slice(&points)),
            steps: init("bla", bytemuck::cast_slice(&steps)),
            levels: init("bla levels", bytemuck::cast_slice(&levels)),
        })
    }

    fn meet(&self, needs: &Needs) -> bool {
        Arc::ptr_eq(&self.orbit, &needs.orbit)
            && self.len >= needs.orbit.points_within(needs.max_iterations).len()
            && (self.skip || !needs.skip)
    }
}

/// What a render writes, for bands of up to `capacity` pixels.
pub(super) struct Targets {
    capacity: usize,
    pub(super) params: wgpu::Buffer,
    states: wgpu::Buffer,
    pub(super) samples: wgpu::Buffer,
    pub(super) pixels: wgpu::Buffer,
    pub(super) unfinished: wgpu::Buffer,
    pub(super) readback: wgpu::Buffer,
    pub(super) unfinished_readback: wgpu::Buffer,
    pub(super) points: wgpu::Buffer,
}

free_on_drop!(
    Targets: params, states, samples, pixels, unfinished, readback, unfinished_readback, points
);

impl Targets {
    fn meet(&self, needs: &Needs) -> bool {
        self.capacity >= needs.pixels
    }

    fn new(device: &wgpu::Device, capacity: usize) -> Self {
        let buffer = |label, size: usize, usage| {
            device.create_buffer(&wgpu::BufferDescriptor {
                label: Some(label),
                size: size as u64,
                usage,
                mapped_at_creation: false,
            })
        };
        let sample_size = capacity * Output::Samples.size();
        let colored_size = capacity * Output::RgbaAndEscapes.size();
        let read = Usage::MAP_READ | Usage::COPY_DST;
        let counter = Usage::STORAGE | Usage::COPY_SRC | Usage::COPY_DST;
        Self {
            capacity,
            params: buffer(
                "params",
                size_of::<Params>(),
                Usage::UNIFORM | Usage::COPY_DST,
            ),
            states: buffer("states", capacity * STATE_SIZE, Usage::STORAGE),
            samples: buffer("samples", sample_size, Usage::STORAGE | Usage::COPY_SRC),
            pixels: buffer("pixels", colored_size, Usage::STORAGE | Usage::COPY_SRC),
            unfinished: buffer("unfinished", 4, counter),
            readback: buffer("readback", sample_size.max(colored_size), read),
            unfinished_readback: buffer("unfinished readback", 4, read),
            points: buffer("points", capacity * 8, Usage::STORAGE | Usage::COPY_DST),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn split_keeps_values_past_f32_range() {
        for x in [3e-200, -7.5e150, 1.0, 0.1] {
            let (mantissa, exponent) = split(x);
            assert!((0.5..1.0).contains(&mantissa.abs()), "{x}: {mantissa}");
            let back = mantissa as f64 * 2f64.powi(exponent);
            assert!((back / x - 1.0).abs() < 1e-7, "{x} came back as {back}");
        }
        assert_eq!(split(0.0), (0.0, 0));
        assert_eq!(split(f64::INFINITY), (f32::INFINITY, 0));
    }
}
