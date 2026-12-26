// Past zoom 1e30, pixel offsets start below the smallest normal f32. Until they grow past
// 2^PLAIN_EXPONENT they are iterated as mantissa * 2^exponent, against the orbit and the
// skip table kept the same way; past that plain f32 is exact enough. Offsets shrink again where
// the orbit passes close to 0, as it does once a period near a minibrot, and then return to
// this form.

// Squares of larger offsets are normal f32s, so they can still be compared
const PLAIN_EXPONENT: i32 = -60;

/// Whether a plain step led to an offset so small that the terms f32 lost could matter.
fn needs_exponent(delta: vec2<f32>) -> bool {
    return max(abs(delta.x), abs(delta.y)) < ldexp(1.0, PLAIN_EXPONENT);
}

struct Fx {
    mantissa: vec2<f32>,
    exponent: i32,
}

fn fx_normalize(x: Fx) -> Fx {
    let largest = max(abs(x.mantissa.x), abs(x.mantissa.y));
    if largest == 0.0 {
        return x;
    }
    let shift = frexp(largest).exp;
    return Fx(ldexp(x.mantissa, vec2(-shift)), x.exponent + shift);
}

fn fx_plain(x: Fx) -> vec2<f32> {
    return ldexp(x.mantissa, vec2(x.exponent));
}

fn fx_add(a: Fx, b: Fx) -> Fx {
    // A zero's exponent says nothing, so it must not decide the alignment
    if all(a.mantissa == vec2(0.0)) {
        return b;
    }
    if all(b.mantissa == vec2(0.0)) {
        return a;
    }
    let exponent = max(a.exponent, b.exponent);
    let mantissa = ldexp(a.mantissa, vec2(a.exponent - exponent)) + ldexp(b.mantissa, vec2(b.exponent - exponent));
    return Fx(mantissa, exponent);
}

fn fx_apply(map: Linear, map_exponent: i32, v: Fx) -> Fx {
    return Fx(apply(map, v.mantissa), map_exponent + v.exponent);
}

/// |a| < |b| for normalized values.
fn fx_smaller(a: Fx, b_size: f32, b_exponent: i32) -> bool {
    let a_size = length(a.mantissa);
    if b_size == 0.0 {
        return false;
    }
    if a_size == 0.0 {
        return true;
    }
    let shift = a.exponent - b_exponent;
    if shift > 64 {
        return false;
    }
    if shift < -64 {
        return true;
    }
    return ldexp(a_size, shift) < b_size;
}

fn deep_point(m: u32) -> Fx {
    let mantissa = bitcast<vec2<f32>>(orbit[params.orbit_length + m]);
    return Fx(mantissa, bitcast<i32>(orbit[2u * params.orbit_length + (m >> 1u)][m & 1u]));
}

struct DeepMaps {
    mantissas: Maps,
    a_exponent: i32,
    b_exponent: i32,
}

fn deep_maps(step: u32) -> DeepMaps {
    let exponents = bitcast<vec2<i32>>(bla[params.skip_exponents + step].xy);
    return DeepMaps(maps_at(params.skip_mantissas, step), exponents.x, exponents.y);
}

fn deep_skip(skip: DeepMaps, w: Fx, dc: Fx) -> Fx {
    let next = Fx(bent(skip.mantissas, fx_plain(w), w.mantissa), w.exponent);
    return fx_add(next, fx_apply(skip.mantissas.b, skip.b_exponent, dc));
}

/// One step on from an offset to the orbit's point `m`.
fn deep_next(m: u32, offset: Fx, dc: Fx) -> Fx {
    let reference = deep_point(m);
    let twice = Fx(2.0 * mul(reference.mantissa, offset.mantissa), reference.exponent + offset.exponent);
    let square = Fx(mul(offset.mantissa, offset.mantissa), 2 * offset.exponent);
    return fx_add(fx_folded(reference, fx_add(twice, square)), dc);
}

fn deep_offset(pixel: vec2<f32>) -> Fx {
    return Fx(pixel * params.pixel_mantissa, params.pixel_exponent);
}

/// Keeps `delta` with a separate exponent only if it needs one.
fn store_delta(state_in: State, delta: Fx) -> State {
    var state = state_in;
    let normalized = fx_normalize(delta);
    if normalized.exponent > PLAIN_EXPONENT {
        state.delta = ldexp(normalized.mantissa, vec2(normalized.exponent));
        state.delta_exponent = 0;
    } else {
        state.delta = normalized.mantissa;
        state.delta_exponent = normalized.exponent;
    }
    return state;
}

fn deep_step(state_in: State, index: u32, pixel: vec2<f32>) -> State {
    var state = state_in;
    let delta = Fx(state.delta, state.delta_exponent);
    let dc = deep_offset(pixel);
    var next: Fx;

    var level = -1;
    if SKIP {
        level = deep_skip_level(state.m, delta, params.max_iterations - state.n);
    }
    if level >= 0 {
        let skip = deep_maps(params.skips[level].x + ((state.m - 1u) >> u32(level)));
        let w = fx_apply(skip.mantissas.a, skip.a_exponent, delta);
        next = deep_skip(skip, w, dc);
        // As a multiple of the same power of two as `a`
        let slope = skip_slope(skip.mantissas, fx_plain(w));
        if DETECT_INTERIOR && contract(&state, slope, skip.a_exponent) {
            return finish_interior(state, index);
        }
        if TRACK_DERIVATIVE {
            // Aligned at the larger of the two, so neither overflows
            let exponent = skip.a_exponent + state.exponent;
            let aligned = max(exponent, skip.b_exponent);
            state.derivative = scaled(after(slope, state.derivative), exponent - aligned)
                + scaled(skip.mantissas.b, skip.b_exponent - aligned);
            state.exponent = aligned;
            state = normalize_derivative(state);
        }
        state.m += 1u << u32(level);
        state.n += 1u << u32(level);
    } else {
        let z = orbit_point(state.m) + ldexp(delta.mantissa, vec2(delta.exponent));
        let norm_sqr = dot(z, z);
        if norm_sqr > ESCAPE_RADIUS_SQR {
            samples[index] = Sample(state.n, norm_sqr, outward(z, state));
            state.done = 1u;
            return state;
        }
        if DETECT_INTERIOR && state.n > 0u && contract(&state, step_slope(z), 0) {
            return finish_interior(state, index);
        }
        if TRACK_DERIVATIVE {
            state.derivative = after(step_slope(z), state.derivative) + ONE * exp2_neg(state.exponent);
            if largest_entry(state.derivative) > DERIVATIVE_LIMIT {
                state = normalize_derivative(state);
            }
        }

        var offset = delta;
        let full = fx_normalize(fx_add(deep_point(state.m), delta));
        if state.m == params.last || fx_smaller(full, length(delta.mantissa), delta.exponent) {
            offset = full;
            state.m = 0u;
        }
        next = deep_next(state.m, offset, dc);
        state.m++;
        state.n++;
    }
    return store_delta(state, next);
}

/// `skip_level` for an offset kept as mantissa and exponent.
fn deep_skip_level(m: u32, delta: Fx, budget: u32) -> i32 {
    if m == 0u {
        return -1;
    }
    let index = m - 1u;
    let aligned = min(countTrailingZeros(index), params.bla_levels - 1u);
    var found = -1;
    for (var level = 1u; level <= aligned; level++) {
        let range = params.skips[level];
        let j = index >> level;
        if j >= range.y || (1u << level) > budget {
            break;
        }
        let radius = bla[params.skip_exponents + range.x + j].zw;
        if !fx_smaller(delta, bitcast<f32>(radius.x), bitcast<i32>(radius.y)) {
            break;
        }
        found = i32(level);
    }
    return found;
}
