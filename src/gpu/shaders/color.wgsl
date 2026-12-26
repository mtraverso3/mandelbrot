// Color bands in one cycle of the palette
const CYCLE: f32 = 16.0;
// Iteration counts are split at this power of two so their palette position stays exact in f32
const ITERATION_BLOCK_BITS: u32 = 12u;
const LIGHT_HEIGHT: f32 = 1.0;
// As in recolor.rs
const PACKED_INTERIOR: vec2<u32> = vec2(0xffffffffu);
const COUNT_BIAS: i32 = 16;
const MAX_COUNT: i32 = 0xfffffe;
const COUNT_UNIT: f32 = 65536.0;
const QUARTER: f32 = 1024.0;
const OCTAVE: f32 = 256.0;
const PIXEL_CODE: f32 = 2048.0;
const MAX_CODE: f32 = 4095.0;
// As in weight.rs
const WEIGHT_STEPS: f32 = 25.0;
const LEAST_WEIGHT: f32 = 1.0 / 1024.0;

@compute @workgroup_size(8, 8)
fn color(@builtin(global_invocation_id) id: vec3<u32>) {
    if id.x >= params.width || id.y >= params.rows {
        return;
    }
    let index = id.y * params.width + id.x;
    let sample = samples[index];
    if params.pack_escapes != 0u {
        let packed = pack_escape(sample);
        let at = params.width * params.rows + 2u * index;
        pixels[at] = packed.x;
        pixels[at + 1u] = packed.y;
    }
    if sample.iterations >= UNDECIDED {
        pixels[index] = rgba(params.interior.rgb);
        return;
    }
    var rgb = palette(palette_position(sample));
    if params.normal_shading != 0u {
        rgb = shade(rgb, normalize(sample.outward));
    }
    if params.outline.w > 0.0 {
        let t = smoothstep(0.0, params.outline.w, length(sample.outward));
        rgb = floor(params.outline.rgb + (rgb - params.outline.rgb) * t);
    }
    var color = rgba(rgb);
    if params.use_points != 0u && params.outline.w == 0.0 {
        color = (color & 0xffffffu) | (weight_code(length(sample.outward)) << 24u);
    }
    pixels[index] = color;
}

/// As in weight.rs.
fn weight_code(distance: f32) -> u32 {
    return u32(round(-log2(min(distance, 1.0) + LEAST_WEIGHT) * WEIGHT_STEPS));
}

fn rgba(rgb: vec3<f32>) -> u32 {
    let channels = vec3<u32>(rgb);
    return channels.x | (channels.y << 8u) | (channels.z << 16u) | 0xff000000u;
}

/// What to take off a point's iterations + 1 to make them smooth.
fn escape_fraction(sample: Sample) -> f32 {
    return log2(0.5 * log2(sample.norm_sqr));
}

/// `recolor::pack` for the CPU's recoloring, with whole iterations kept apart from the fraction
/// as f32 cannot hold both.
fn pack_escape(sample: Sample) -> vec2<u32> {
    if sample.iterations >= UNDECIDED {
        return PACKED_INTERIOR;
    }
    let below = -escape_fraction(sample);
    let whole = min(i32(sample.iterations), MAX_COUNT) + 1 + COUNT_BIAS + i32(floor(below));
    let count = u32(clamp(whole, 0, MAX_COUNT));
    let fraction = min(u32((below - floor(below)) * COUNT_UNIT), 0xffffu);
    let distance = round(log2(length(sample.outward)) * OCTAVE + PIXEL_CODE);
    let code = u32(clamp(distance, 0.0, MAX_CODE));
    let direction = pack_direction(sample.outward);
    return vec2((fraction << 24u) | (code << 12u) | direction, (count << 8u) | (fraction >> 8u));
}

fn pack_direction(normal: vec2<f32>) -> u32 {
    let along = normal.y / (abs(normal.x) + abs(normal.y));
    let turn = select(along, 2.0 - along, normal.x < 0.0);
    return u32(i32(round(turn * QUARTER))) & 0xfffu;
}

/// Where `ColorBands` puts a sample, reduced modulo the cycle.
fn palette_position(sample: Sample) -> f32 {
    let rest_of_one = 1.0 - escape_fraction(sample);
    // Unused pieces start past any count
    var piece = params.bands[0];
    for (var i = 1u; i < 8u; i++) {
        let next = params.bands[i];
        if f32(i32(sample.iterations) - i32(next.x)) + rest_of_one < 0.0 {
            break;
        }
        piece = next;
    }
    // Rounds down below the start as well
    let iterations = i32(sample.iterations) - i32(piece.x);
    let blocks = f32(iterations >> ITERATION_BLOCK_BITS) * piece.z;
    let rest = f32(iterations & ((1 << ITERATION_BLOCK_BITS) - 1)) + rest_of_one;
    let position = blocks + rest * piece.y + piece.w;
    return position - CYCLE * floor(position / CYCLE);
}

fn palette(position: f32) -> vec3<f32> {
    var next = 0u;
    while next < params.stops && params.palette[next].w <= position {
        next++;
    }
    // Around the end of the cycle, the last stop runs into the first
    var start = params.palette[(next + params.stops - 1u) % params.stops];
    var end = params.palette[next % params.stops];
    start.w -= select(0.0, CYCLE, next == 0u);
    end.w += select(0.0, CYCLE, next == params.stops);
    let t = (position - start.w) / (end.w - start.w);
    // Exact between equal colors, unlike some implementations of `mix`
    return floor(start.rgb + (end.rgb - start.rgb) * t);
}

fn shade(rgb: vec3<f32>, normal: vec2<f32>) -> vec3<f32> {
    let t = (dot(normal, params.light) + LIGHT_HEIGHT) / (1.0 + LIGHT_HEIGHT);
    let light = clamp(t * (1.0 - params.ambient_light) + params.ambient_light, 0.0, 1.0);
    return min(floor(rgb * light * params.light_boost), vec3(255.0));
}
