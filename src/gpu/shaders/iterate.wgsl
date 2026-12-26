override SKIP: bool = false;
override TRACK_DERIVATIVE: bool = false;
override DEEP: bool = false;
override DETECT_INTERIOR: bool = false;

const ESCAPE_RADIUS_SQR: f32 = 10000.0;
const DERIVATIVE_LIMIT: f32 = 65536.0;
const CYCLE_CHECK_START: u32 = 16u;
// Larger than any orbit point, so no state matches before the first checkpoint
const NO_CHECKPOINT: f32 = 1e30;
// As on the CPU: the product of 2z along an orbit only shrinks this far inside the set, and
// is capped so a contraction late in the orbit still shows. Orbits that repeat within the view
// shrink by up to its size each time, so the cap has to be past that.
const INTERIOR_CONTRACTION: f32 = 1e-6;
const CONTRACTION_CAP_EXPONENT: i32 = 332;
// Point weights still tell distances far below a pixel apart, and packed escapes hold up to 256
const MIN_DISTANCE: f32 = 0x1p-20;
const MAX_DISTANCE: f32 = 256.0;

const WORKGROUP_PIXELS: u32 = 64u;

/// The first pass takes on every pixel, and the ones after it those still unfinished. Packed
/// together, these keep whole workgroups busy, which otherwise wait for their slowest pixel.
@compute @workgroup_size(8, 8)
fn iterate(
    @builtin(global_invocation_id) id: vec3<u32>,
    @builtin(workgroup_id) workgroup: vec3<u32>,
    @builtin(local_invocation_index) local_index: u32,
) {
    var index = id.y * params.width + id.x;
    if slice.first == 0u {
        let at = workgroup.x * WORKGROUP_PIXELS + local_index;
        if at >= atomicLoad(&unfinished.count) {
            return;
        }
        index = unfinished.pixels[at];
    } else if params.use_points != 0u {
        // Neighbors in the list of points are often neighbors in the image too
        let workgroups_across = params.width / 8u;
        index = (workgroup.y * workgroups_across + workgroup.x) * WORKGROUP_PIXELS + local_index;
        if index >= params.width * params.rows {
            return;
        }
    } else if id.x >= params.width || id.y >= params.rows {
        return;
    }
    let grid = vec2(f32(index % params.width), f32(params.first_row + index / params.width));
    let pixel = select(grid, points[index], params.use_points != 0u) - vec2(params.left, params.top);
    let dc = pixel * params.pixel_size;
    var state: State;
    if slice.first != 0u {
        state = State(
            vec2(0.0),
            ONE,
            vec2(NO_CHECKPOINT),
            vec2(0.0),
            ONE,
            0,
            select(0, params.pixel_exponent, DEEP),
            0,
            0u,
            0u,
            CYCLE_CHECK_START,
            0u,
        );
        if params.check_bulbs != 0u && in_main_cardioid_or_bulb(dc) {
            samples[index] = Sample(INTERIOR, 0.0, vec2(0.0));
            return;
        }
    } else {
        state = states[index];
    }
    for (var step = 0u; step < slice.steps && state.n < params.max_iterations; step++) {
        if DEEP && state.delta_exponent < 0 {
            state = deep_step(state, index, pixel);
            if state.done != 0u {
                break;
            }
            continue;
        }
        var level = -1;
        let delta_sqr = dot(state.delta, state.delta);
        if SKIP && delta_sqr < params.max_skip_radius_sqr {
            level = skip_level(state.m, delta_sqr, params.max_iterations - state.n);
        }
        if level >= 0 {
            let at = params.skips[level].x + ((state.m - 1u) >> u32(level));
            let skip = maps_at(params.skip_maps, at);
            let w = apply(skip.a, state.delta);
            let next = bent(skip, w, w) + apply(skip.b, dc);
            if DEEP && needs_exponent(next) {
                let deep = deep_maps(at);
                let deep_w = fx_apply(deep.mantissas.a, deep.a_exponent, Fx(state.delta, 0));
                state = store_delta(state, deep_skip(deep, deep_w, deep_offset(pixel)));
            } else {
                state.delta = next;
            }
            if DETECT_INTERIOR && contract(&state, skip_slope(skip, w), 0) {
                state = finish_interior(state, index);
                break;
            }
            if TRACK_DERIVATIVE {
                // Normalized first so the product with a large A stays finite
                state = normalize_derivative(state);
                state.derivative = after(skip_slope(skip, w), state.derivative) + skip.b * exp2_neg(state.exponent);
            }
            state.m += 1u << u32(level);
            state.n += 1u << u32(level);
            continue;
        }

        let reference = orbit_point(state.m);
        let z = reference + state.delta;
        let norm_sqr = dot(z, z);
        if norm_sqr > ESCAPE_RADIUS_SQR {
            samples[index] = Sample(state.n, norm_sqr, outward(z, state));
            state.done = 1u;
            break;
        }
        if DETECT_INTERIOR && state.n > 0u && contract(&state, step_slope(z), 0) {
            state = finish_interior(state, index);
            break;
        }
        // An exactly repeated state means the iteration is periodic and can never escape
        if all(reference == state.checkpoint_reference) && all(state.delta == state.checkpoint_delta) {
            state = finish_interior(state, index);
            break;
        }
        if state.n >= state.next_checkpoint {
            state.checkpoint_reference = reference;
            state.checkpoint_delta = state.delta;
            state.next_checkpoint *= 2u;
        }
        if TRACK_DERIVATIVE {
            state.derivative = after(step_slope(z), state.derivative) + ONE * exp2_neg(state.exponent);
            if largest_entry(state.derivative) > DERIVATIVE_LIMIT {
                state = normalize_derivative(state);
            }
        }
        if state.m == params.last || norm_sqr < dot(state.delta, state.delta) {
            state.delta = z;
            state.m = 0u;
        }
        let start = orbit_point(state.m);
        let change = 2.0 * mul(start, state.delta) + mul(state.delta, state.delta);
        let next = folded(start, change) + dc;
        if DEEP && needs_exponent(next) {
            state = store_delta(state, deep_next(state.m, Fx(state.delta, 0), deep_offset(pixel)));
        } else {
            state.delta = next;
        }
        state.m++;
        state.n++;
    }

    if state.done != 0u {
        return;
    }
    if state.n >= params.max_iterations {
        samples[index] = Sample(UNDECIDED, 0.0, vec2(0.0));
        return;
    }
    states[index] = state;
    let at = atomicAdd(&left_over.count, 1u);
    atomicMax(&left_over.workgroups, at / WORKGROUP_PIXELS + 1u);
    left_over.pixels[at] = index;
}

fn finish_interior(state_in: State, index: u32) -> State {
    var state = state_in;
    samples[index] = Sample(INTERIOR, 0.0, vec2(0.0));
    state.done = 1u;
    return state;
}

/// Multiplies a step's slope into the contraction, returning whether the orbit is now known to be
/// interior.
fn contract(state: ptr<function, State>, slope: Linear, slope_exponent: i32) -> bool {
    let product = after(slope, (*state).contraction);
    let largest = largest_entry(product);
    if largest == 0.0 {
        return true;
    }
    let shift = frexp(largest).exp;
    let contraction = scaled(product, -shift);
    let exponent = (*state).contraction_exponent + slope_exponent + shift;
    (*state).contraction = contraction;
    (*state).contraction_exponent = min(exponent, max(CONTRACTION_CAP_EXPONENT, 64 - params.pixel_exponent));
    return exponent < -40
        || (exponent < 1 && ldexp(entries_length(contraction), exponent) < INTERIOR_CONTRACTION);
}

/// The highest level of the table that can skip from reference index `m`, or -1.
fn skip_level(m: u32, delta_sqr: f32, budget: u32) -> i32 {
    if m == 0u {
        return -1;
    }
    let index = m - 1u;
    let aligned = min(countTrailingZeros(index), params.bla_levels - 1u);
    var found = -1;
    // Level 0 saves nothing over a plain step, and is implied by level 1 since a merged block
    // is never valid further out than its first half
    for (var level = 1u; level <= aligned; level++) {
        let range = params.skips[level];
        let j = index >> level;
        if j >= range.y || (1u << level) > budget || delta_sqr >= skip_radius_sqr(range.x + j) {
            break;
        }
        found = i32(level);
    }
    return found;
}

fn normalize_derivative(state: State) -> State {
    var normalized = state;
    let shift = frexp(largest_entry(state.derivative)).exp;
    normalized.derivative = scaled(state.derivative, -shift);
    normalized.exponent += shift;
    return normalized;
}

fn exp2_neg(exponent: i32) -> f32 {
    if exponent > 126 {
        return 0.0;
    }
    return ldexp(1.0, min(-exponent, 127));
}

/// The escape's `Sample.outward`. |z| ln|z| over the gradient of |z| estimates the distance, whose
/// powers of two are applied at once, as each could be past f32 range.
fn outward(z: vec2<f32>, state: State) -> vec2<f32> {
    let slope = normalize_derivative(state);
    let modulus = length(z);
    let u = gradient(z / modulus, slope.derivative);
    let distance = modulus * log(modulus) / (length(u) * params.pixel_mantissa);
    let exponent = clamp(-(slope.exponent + params.pixel_exponent), -60, 60);
    return u / length(u) * clamp(ldexp(distance, exponent), MIN_DISTANCE, MAX_DISTANCE);
}

/// The CPU renderer's test, for the point `d` from the reference point. With that point's terms
/// computed exactly on the host, f32 rounding only touches terms the size of the offset.
fn in_main_cardioid_or_bulb(d: vec2<f32>) -> bool {
    // q (q + x - 1/4) - y^2 / 4 <= 0, with q = (x - 1/4)^2 + y^2 = q0 + q1
    let c = params.cardioid;
    let q0 = c.y;
    let s0 = c.z;
    let y0 = c.w;
    let q1 = 2.0 * (s0 * d.x + y0 * d.y) + dot(d, d);
    let cardioid = c.x + (q0 * (q1 + d.x) + q1 * (q0 + s0 + q1 + d.x) - (2.0 * y0 * d.y + d.y * d.y) * 0.25);
    // (x + 1)^2 + y^2 - 1/16 <= 0
    let b = params.bulb;
    let bulb = b.x + (2.0 * (b.y * d.x + b.z * d.y) + dot(d, d));
    return cardioid <= 0.0 || bulb <= 0.0;
}
