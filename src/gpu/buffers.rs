//! Host-side mirrors of the shader's structs, and the buffers one render binds.

use super::{GpuError, GpuRenderer, Output};
use crate::bands::MAX_PIECES;
use crate::bla::{AnyTable, CurvedStep, Skip, Step, Table};
use crate::color::MAX_STOPS;
use crate::deep::with_shared_exponent;
use crate::formula::{Complex, Linear, Matrix};
use crate::perturbation::fixed_to_f64;
use crate::render::{PERTURBATION_ZOOM, Renderer, Shading};
use crate::scaled::ldexp;
use crate::{Formula, ReferenceOrbit};
use bytemuck::{Pod, Zeroable};
use std::sync::Arc;
use wgpu::BufferUsages as Usage;
use wgpu::util::DeviceExt;

/// Size of `State` in the shader, with complex numbers and with matrices for linear maps.
const COMPLEX_STATE_SIZE: usize = 72;
const MATRIX_STATE_SIZE: usize = 88;
/// Bytes the tables are made of at a time.
const WORD: usize = size_of::<u32>();
/// More than any orbit that fits a buffer has.
const MAX_SKIP_LEVELS: usize = 32;
/// Iterate passes in one submission, at most.
pub(super) const MAX_PASSES: usize = 5;
/// Uniform offsets have to be multiples of this.
pub(super) const SLICE_STRIDE: usize = 256;
/// Bytes ahead of the pixels in `Unfinished`.
const UNFINISHED_HEADER: usize = 8;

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
    bla_levels: u32,
    max_skip_radius_sqr: f32,
    check_bulbs: u32,
    normal_shading: u32,
    light: [f32; 2],
    pixel_mantissa: f32,
    pixel_exponent: i32,
    pub(super) use_points: u32,
    pack_escapes: u32,
    stops: u32,
    ambient_light: f32,
    light_boost: f32,
    _padding: [u32; 3],
    cardioid: [f32; 4],
    bulb: [f32; 4],
    interior: [f32; 4],
    outline: [f32; 4],
    bands: [[f32; 4]; MAX_PIECES],
    palette: [[f32; 4]; MAX_STOPS],
    skips: [[u32; 4]; MAX_SKIP_LEVELS],
    skip_maps: u32,
    skip_mantissas: u32,
    skip_exponents: u32,
    orbit_length: u32,
}

impl Params {
    /// Parameters for the whole image; bands set their own rows.
    pub(super) fn new(renderer: &Renderer, buffers: &Buffers, output: Output) -> Self {
        let opts = renderer.options();
        let view = renderer.view();
        let Tables {
            orbit, len, skips, ..
        } = &buffers.tables;
        let colors = renderer.shader_colors();
        let (pixel_mantissa, pixel_exponent) = split(renderer.pixel_size());
        let (left, top) = renderer.origin();
        let (cardioid, bulb) = bulb_terms(orbit);
        Self {
            width: opts.width,
            first_row: 0,
            rows: opts.height,
            max_iterations: opts.max_iterations.min(u32::MAX as usize - 1) as u32,
            last: (orbit.points_within(opts.max_iterations).len() - 1) as u32,
            pixel_size: ldexp(renderer.pixel_size(), renderer.unit()) as f32,
            left: left as f32,
            top: top as f32,
            bla_levels: orbit.skips().level_count() as u32 + 1,
            max_skip_radius_sqr: orbit.skips().largest_radius_sqr() as f32,
            // As on the CPU, whose perturbation renderer has no such test
            check_bulbs: (view.formula == Formula::Mandelbrot && view.zoom < PERTURBATION_ZOOM)
                as u32,
            normal_shading: (opts.shading == Shading::Normal) as u32,
            light: colors.light,
            pixel_mantissa,
            pixel_exponent: pixel_exponent + renderer.unit(),
            use_points: 0,
            pack_escapes: (output == Output::RgbaAndEscapes) as u32,
            stops: colors.stops,
            ambient_light: colors.ambient_light,
            light_boost: colors.light_boost,
            _padding: [0; 3],
            cardioid,
            bulb,
            interior: colors.interior,
            outline: colors.outline,
            bands: colors.bands,
            palette: colors.palette,
            skips: skips.levels,
            skip_maps: skips.maps,
            skip_mantissas: skips.mantissas,
            skip_exponents: skips.exponents,
            orbit_length: *len as u32,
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

/// `x` as an f32 mantissa and a power of two, for values past f32 range.
fn split(x: f64) -> (f32, i32) {
    // Blocks whose coefficients overflowed have no radius, so are never used
    if x == 0.0 || !x.is_finite() {
        return (x as f32, 0);
    }
    let exponent = x.abs().log2().floor() as i32 + 1;
    ((x / 2f64.powi(exponent)) as f32, exponent)
}

/// A linear map or complex number as f32 mantissas sharing one power of two.
fn split_map<L: Uploaded>(map: L) -> (L::Entries, i32) {
    let (_, exponent) = split(map.largest_entry());
    (map.scale(2f64.powi(-exponent)).entries(), exponent)
}

/// The orbit's points as `orbit` has them in the shader.
fn upload_orbit(orbit: &ReferenceOrbit, max_iterations: usize, deep: bool) -> Vec<u32> {
    let points = orbit.points_within(max_iterations);
    let mut words = Vec::with_capacity(orbit_size(points.len(), deep) / WORD);
    words.extend(points.iter().flat_map(|z| z.entries().map(f32::to_bits)));
    if deep {
        let mut split: Vec<_> = points.iter().map(|&z| split_map(z)).collect();
        for tiny in orbit.tiny_points_within(max_iterations) {
            let (z, exponent) = with_shared_exponent(orbit.point(tiny.index));
            let (mantissa, rest) = split_map(z);
            split[tiny.index] = (mantissa, exponent + rest);
        }
        words.extend(split.iter().flat_map(|(z, _)| z.map(f32::to_bits)));
        words.extend(split.iter().map(|&(_, exponent)| exponent as u32));
        words.resize(words.len().next_multiple_of(2), 0);
    }
    words
}

fn orbit_size(len: usize, deep: bool) -> usize {
    let words = if deep {
        (5 * len).next_multiple_of(2)
    } else {
        2 * len
    };
    words * WORD
}

/// Linear maps as the shader takes them.
trait Uploaded: Linear {
    type Entries: Pod;
    fn entries(self) -> Self::Entries;
    fn largest_entry(self) -> f64;
}

impl Uploaded for Complex {
    type Entries = [f32; 2];

    fn entries(self) -> [f32; 2] {
        [self.0 as f32, self.1 as f32]
    }

    fn largest_entry(self) -> f64 {
        self.0.abs().max(self.1.abs())
    }
}

impl Uploaded for Matrix {
    type Entries = [[f32; 2]; 2];

    fn entries(self) -> [[f32; 2]; 2] {
        [self.0.entries(), self.1.entries()]
    }

    fn largest_entry(self) -> f64 {
        self.0.largest_entry().max(self.1.largest_entry())
    }
}

/// Where to find what in a skip table on the GPU.
#[derive(Clone, Copy, Default)]
struct SkipLayout {
    /// The first step and the number of steps of each level
    levels: [[u32; 4]; MAX_SKIP_LEVELS],
    maps: u32,
    mantissas: u32,
    exponents: u32,
}

/// Bends up to this leave nothing out that f32 cannot hold.
const MAX_BEND: f64 = 1e30;

/// Steps as the shader takes them.
trait UploadedStep: Skip<Linear: Uploaded> {
    /// `Maps` in the shader
    type Maps: Pod;
    /// This step as far as the shader can follow it.
    fn fitted(&self) -> Self;
    /// The maps, with these in place of `a` and `b`.
    fn maps(&self, a: Entries<Self>, b: Entries<Self>) -> Self::Maps;
}

type Entries<S> = <<S as Skip>::Linear as Uploaded>::Entries;

impl UploadedStep for CurvedStep {
    type Maps = [[f32; 2]; 4];

    fn fitted(&self) -> Self {
        self.straightened(MAX_BEND)
    }

    fn maps(&self, a: [f32; 2], b: [f32; 2]) -> Self::Maps {
        [a, b, self.bend().entries(), [0.0; 2]]
    }
}

impl UploadedStep for Step<Matrix> {
    type Maps = [[[f32; 2]; 2]; 2];

    fn fitted(&self) -> Self {
        *self
    }

    fn maps(&self, a: [[f32; 2]; 2], b: [[f32; 2]; 2]) -> Self::Maps {
        [a, b]
    }
}

fn steps_size<S: UploadedStep>(table: &Table<S>, points: usize, deep: bool) -> usize {
    let steps: usize = table.levels_within(points).map(<[_]>::len).sum();
    let maps = size_of::<S::Maps>();
    let deep_size = if deep { maps + 4 * WORD } else { 0 };
    steps.next_multiple_of(4) * WORD + steps * (maps + deep_size)
}

/// The steps as `bla` has them in the shader.
fn upload_steps<S: UploadedStep>(
    table: &Table<S>,
    points: usize,
    deep: bool,
) -> (Vec<u32>, SkipLayout) {
    let mut layout = SkipLayout::default();
    let mut first = 0;
    for (entry, level) in layout.levels[1..]
        .iter_mut()
        .zip(table.levels_within(points))
    {
        *entry = [first, level.len() as u32, 0, 0];
        first += level.len() as u32;
    }

    let steps = || table.levels_within(points).flatten().map(S::fitted);
    let mut words = Vec::with_capacity(steps_size(table, points, deep) / WORD);
    // The shader indexes four words at a time
    let start = |words: &Vec<u32>| (words.len() / 4) as u32;
    words.extend(steps().map(|step| (step.linear().radius_sqr as f32).to_bits()));
    words.resize(words.len().next_multiple_of(4), 0);
    layout.maps = start(&words);
    for step in steps() {
        let Step { a, b, .. } = step.linear();
        words.extend_from_slice(bytemuck::cast_slice(&[step.maps(a.entries(), b.entries())]));
    }
    if deep {
        layout.mantissas = start(&words);
        let mut exponents = Vec::with_capacity(4 * first as usize);
        for step in steps() {
            let Step { a, b, radius_sqr } = *step.linear();
            let (a, a_exponent) = split_map(a);
            let (b, b_exponent) = split_map(b);
            let (radius, radius_exponent) = split(radius_sqr.sqrt());
            words.extend_from_slice(bytemuck::cast_slice(&[step.maps(a, b)]));
            exponents.extend([
                a_exponent as u32,
                b_exponent as u32,
                radius.to_bits(),
                radius_exponent as u32,
            ]);
        }
        layout.exponents = start(&words);
        words.append(&mut exponents);
    }
    (words, layout)
}

#[repr(C)]
#[derive(Clone, Copy, Debug, Pod, Zeroable)]
pub(super) struct Sample {
    pub(super) iterations: u32,
    pub(super) norm_sqr: f32,
    outward: [f32; 2],
}

/// Mirrors `Slice` in the shader, padded to [`SLICE_STRIDE`].
#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
pub(super) struct Slice {
    steps: u32,
    first: u32,
    _padding: [u32; SLICE_STRIDE / 4 - 2],
}

impl Slice {
    pub(super) fn new(steps: u32, first: bool) -> Self {
        Self {
            steps,
            first: first as u32,
            _padding: [0; SLICE_STRIDE / 4 - 2],
        }
    }
}

/// What a render needs buffers for.
pub(super) struct Needs {
    pub(super) orbit: Arc<ReferenceOrbit>,
    /// The orbit may go on past this; the rest of it stays behind
    pub(super) max_iterations: usize,
    /// Whether the render uses the skip table
    pub(super) skip: bool,
    /// Whether offsets start out with a separate exponent
    pub(super) deep: bool,
    /// Pixels in the largest band
    pub(super) pixels: usize,
}

impl Needs {
    fn state_size(&self) -> usize {
        match self.orbit.skips() {
            AnyTable::Curved(_) => COMPLEX_STATE_SIZE,
            AnyTable::Matrix(_) => MATRIX_STATE_SIZE,
        }
    }
}

/// The buffers one render binds. Whatever still fits is taken over by the next one.
pub(super) struct Buffers {
    tables: Tables,
    pub(super) targets: Targets,
    /// Passes take turns with these, as each takes on what the one before left unfinished
    pub(super) bind_groups: [wgpu::BindGroup; 2],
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
        let targets = targets.unwrap_or_else(|| Targets::new(&gpu.device, needs));
        let [a, b] = &targets.unfinished;
        let bind_groups = [(b, a), (a, b)]
            .map(|(unfinished, left_over)| bind(gpu, &tables, &targets, unfinished, left_over));
        Ok(Self {
            tables,
            targets,
            bind_groups,
        })
    }
}

fn bind(
    gpu: &GpuRenderer,
    tables: &Tables,
    targets: &Targets,
    unfinished: &wgpu::Buffer,
    left_over: &wgpu::Buffer,
) -> wgpu::BindGroup {
    // One at a time, picked by the offset it is bound with
    let slice = wgpu::BindingResource::Buffer(wgpu::BufferBinding {
        buffer: &targets.slices,
        offset: 0,
        size: wgpu::BufferSize::new(SLICE_STRIDE as u64),
    });
    let bindings = [
        targets.params.as_entire_binding(),
        tables.points.as_entire_binding(),
        tables.steps.as_entire_binding(),
        slice,
        targets.states.as_entire_binding(),
        targets.samples.as_entire_binding(),
        unfinished.as_entire_binding(),
        targets.pixels.as_entire_binding(),
        targets.points.as_entire_binding(),
        left_over.as_entire_binding(),
    ];
    let entries: Vec<_> = bindings
        .into_iter()
        .enumerate()
        .map(|(binding, resource)| wgpu::BindGroupEntry {
            binding: binding as u32,
            resource,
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
    ($owner:ty: $($buffer:ident),+ $(; $buffers:ident)?) => {
        impl Drop for $owner {
            fn drop(&mut self) {
                $(self.$buffer.destroy();)+
                $(self.$buffers.iter().for_each(wgpu::Buffer::destroy);)?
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
    deep: bool,
    points: wgpu::Buffer,
    steps: wgpu::Buffer,
    skips: SkipLayout,
}

free_on_drop!(Tables: points, steps);

impl Tables {
    fn new(gpu: &GpuRenderer, needs: &Needs) -> Result<Self, GpuError> {
        let Needs {
            orbit, skip, deep, ..
        } = needs;
        let device = &gpu.device;
        let len = orbit.points_within(needs.max_iterations).len();
        let limits = device.limits();
        let limit = limits
            .max_storage_buffer_binding_size
            .min(limits.max_buffer_size);
        // Bindings may not be empty, but renders that never skip read no step
        let points_to_skip = if *skip { len } else { 0 };
        let steps_size = match orbit.skips() {
            AnyTable::Curved(table) => steps_size(table, points_to_skip, *deep),
            AnyTable::Matrix(table) => steps_size(table, points_to_skip, *deep),
        };
        let largest = steps_size.max(orbit_size(len, *deep));
        if largest as u64 > limit {
            return Err(GpuError::TooLarge(largest as u64));
        }
        let points = upload_orbit(orbit, needs.max_iterations, *deep);
        let (mut steps, skips) = match orbit.skips() {
            AnyTable::Curved(table) => upload_steps(table, points_to_skip, *deep),
            AnyTable::Matrix(table) => upload_steps(table, points_to_skip, *deep),
        };
        if steps.is_empty() {
            steps.resize(4, 0);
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
            deep: *deep,
            points: init("orbit", bytemuck::cast_slice(&points)),
            steps: init("bla", bytemuck::cast_slice(&steps)),
            skips,
        })
    }

    fn meet(&self, needs: &Needs) -> bool {
        Arc::ptr_eq(&self.orbit, &needs.orbit)
            && self.len >= needs.orbit.points_within(needs.max_iterations).len()
            && (self.skip || !needs.skip)
            && (self.deep || !needs.deep)
    }
}

/// What a render writes, for bands of up to `capacity` pixels.
pub(super) struct Targets {
    capacity: usize,
    state_size: usize,
    pub(super) params: wgpu::Buffer,
    states: wgpu::Buffer,
    pub(super) samples: wgpu::Buffer,
    pub(super) pixels: wgpu::Buffer,
    pub(super) slices: wgpu::Buffer,
    /// Which pixels a pass left unfinished, and those of the pass before
    pub(super) unfinished: [wgpu::Buffer; 2],
    /// Workgroups of the next pass
    pub(super) dispatch: wgpu::Buffer,
    pub(super) readback: wgpu::Buffer,
    pub(super) unfinished_readback: wgpu::Buffer,
    pub(super) points: wgpu::Buffer,
}

free_on_drop!(
    Targets: params, states, samples, pixels, slices, dispatch, readback, unfinished_readback,
    points; unfinished
);

impl Targets {
    fn meet(&self, needs: &Needs) -> bool {
        self.capacity >= needs.pixels && self.state_size >= needs.state_size()
    }

    fn new(device: &wgpu::Device, needs: &Needs) -> Self {
        let (capacity, state_size) = (needs.pixels, needs.state_size());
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
        let list = Usage::STORAGE | Usage::COPY_SRC | Usage::COPY_DST;
        let unfinished = || buffer("unfinished", UNFINISHED_HEADER + capacity * 4, list);
        Self {
            capacity,
            state_size,
            params: buffer(
                "params",
                size_of::<Params>(),
                Usage::UNIFORM | Usage::COPY_DST,
            ),
            states: buffer("states", capacity * state_size, Usage::STORAGE),
            samples: buffer("samples", sample_size, Usage::STORAGE | Usage::COPY_SRC),
            pixels: buffer("pixels", colored_size, Usage::STORAGE | Usage::COPY_SRC),
            slices: buffer(
                "slices",
                MAX_PASSES * SLICE_STRIDE,
                Usage::UNIFORM | Usage::COPY_DST,
            ),
            unfinished: [unfinished(), unfinished()],
            dispatch: device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("dispatch"),
                contents: bytemuck::cast_slice(&[0u32, 1, 1]),
                usage: Usage::INDIRECT | Usage::COPY_DST,
            }),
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
