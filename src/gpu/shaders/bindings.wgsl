// Declarations shared by the iterate and color passes, which are compiled as one module, along with
// either complex.wgsl or matrix.wgsl, depending on the formula

struct Params {
    width: u32,
    first_row: u32,
    rows: u32,
    max_iterations: u32,
    last: u32,
    pixel_size: f32,
    left: f32,
    top: f32,
    bla_levels: u32,
    max_skip_radius_sqr: f32,
    check_bulbs: u32,
    normal_shading: u32,
    light: vec2<f32>,
    inv_band_scale: f32,
    band_cycle: f32,
    band_phase: f32,
    pixel_mantissa: f32,
    pixel_exponent: i32,
    use_points: u32,
    pack_escapes: u32,
    stops: u32,
    ambient_light: f32,
    light_boost: f32,
    // The main cardioid's and period-2 bulb's equations expanded around the reference,
    // so each pixel only adds small terms in its offset: see `in_main_cardioid_or_bulb`
    cardioid: vec4<f32>,
    bulb: vec4<f32>,
    // RGB, 0-255
    interior: vec4<f32>,
    // Its color, then its reach in pixels
    outline: vec4<f32>,
    // Each stop's color, then its position in the cycle
    palette: array<vec4<f32>, 32>,
    // (first step, steps) of each level of the skip table; level k advances 2^k iterations
    skips: array<vec4<u32>, 32>,
    // Where the parts of `bla` after the first start
    skip_maps: u32,
    skip_mantissas: u32,
    skip_exponents: u32,
    // Points in `orbit`
    orbit_length: u32,
}

/// One iterate pass of a render.
struct Slice {
    steps: u32,
    first: u32,
}

/// The pixels a pass left unfinished, one after the other.
struct Unfinished {
    count: atomic<u32>,
    // Enough to take on all of them
    workgroups: atomic<u32>,
    pixels: array<u32>,
}

// The derivative is kept as mantissa * 2^exponent to stay within f32 range. So are delta, while delta_exponent is negative, and the contraction.
struct State {
    delta: vec2<f32>,
    derivative: Linear,
    checkpoint_reference: vec2<f32>,
    checkpoint_delta: vec2<f32>,
    contraction: Linear,
    exponent: i32,
    delta_exponent: i32,
    contraction_exponent: i32,
    m: u32,
    n: u32,
    next_checkpoint: u32,
    done: u32,
}

struct Sample {
    iterations: u32,
    norm_sqr: f32,
    // Away from the set, as long as the estimated distance to it in pixels
    outward: vec2<f32>,
}

const INTERIOR: u32 = 0xffffffffu;
// Neither escaped nor known to be interior within the iteration limit
const UNDECIDED: u32 = 0xfffffffeu;

@group(0) @binding(0) var<uniform> params: Params;
// The tables hold together what is read together, as most steps need little of an entry. Parts
// marked deep are only there for DEEP, and keep values past f32 range as mantissa * 2^exponent.
// Every point, then deep their mantissas, then their exponents in pairs
@group(0) @binding(1) var<storage, read> orbit: array<vec2<u32>>;
// Every step's squared radius, four to an element, then their `Maps`, then deep the mantissas of
// those, then (exponent of a, exponent of b, mantissa of the radius, exponent of the radius)
@group(0) @binding(2) var<storage, read> bla: array<vec4<u32>>;
@group(0) @binding(3) var<uniform> slice: Slice;
@group(0) @binding(4) var<storage, read_write> states: array<State>;
@group(0) @binding(5) var<storage, read_write> samples: array<Sample>;
// Left by the pass before, and by this one
@group(0) @binding(6) var<storage, read_write> unfinished: Unfinished;
// RGBA8 of every pixel, then their packed escapes in pairs if params.pack_escapes is set
@group(0) @binding(7) var<storage, read_write> pixels: array<u32>;
@group(0) @binding(8) var<storage, read> points: array<vec2<f32>>;
@group(0) @binding(9) var<storage, read_write> left_over: Unfinished;

fn mul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

fn orbit_point(m: u32) -> vec2<f32> {
    return bitcast<vec2<f32>>(orbit[m]);
}

/// What a skip of `step` multiplies the offset and c's offset by.
struct Maps {
    a: Linear,
    b: Linear,
}

fn skip_radius_sqr(step: u32) -> f32 {
    return bitcast<f32>(bla[step >> 2u][step & 3u]);
}
