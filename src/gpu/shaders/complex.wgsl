// How a point of the orbit follows an earlier one, or c. The Mandelbrot set's formula is
// analytic, so all of these linear maps multiply by a complex number.

alias Linear = vec2<f32>;

const ONE: Linear = vec2(1.0, 0.0);

/// A skip takes an offset d to w + bend w^2 + b dc, where w = a d.
struct Maps {
    a: Linear,
    b: Linear,
    bend: vec2<f32>,
}

/// The maps of `step` in the part of the skip table that begins at `start`.
fn maps_at(start: u32, step: u32) -> Maps {
    let maps = bitcast<vec4<f32>>(bla[start + 2u * step]);
    return Maps(maps.xy, maps.zw, bitcast<vec4<f32>>(bla[start + 2u * step + 1u]).xy);
}

/// w + bend w^2, given w times any power of two, which it is returned in too.
fn bent(skip: Maps, w: vec2<f32>, w_scaled: vec2<f32>) -> vec2<f32> {
    return w_scaled + mul(mul(skip.bend, w), w_scaled);
}

/// The derivative of a skip by its offset, given w.
fn skip_slope(skip: Maps, w: vec2<f32>) -> Linear {
    return mul(skip.a, ONE + 2.0 * mul(skip.bend, w));
}

fn apply(map: Linear, v: vec2<f32>) -> vec2<f32> {
    return mul(map, v);
}

/// `map` after `first`.
fn after(map: Linear, first: Linear) -> Linear {
    return mul(map, first);
}

/// The derivative of a step at `z`.
fn step_slope(z: vec2<f32>) -> Linear {
    return 2.0 * z;
}

/// The gradient of |z| as c moves, times |z|, if `map` takes changes of c to changes of z.
fn gradient(z: vec2<f32>, map: Linear) -> vec2<f32> {
    return mul(z, vec2(map.x, -map.y));
}

fn largest_entry(map: Linear) -> f32 {
    return max(abs(map.x), abs(map.y));
}

fn entries_length(map: Linear) -> f32 {
    return length(map);
}

fn scaled(map: Linear, exponent: i32) -> Linear {
    return ldexp(map, vec2(exponent));
}

/// What `change`, of z² around `z`, comes to after the formula's folds.
fn folded(z: vec2<f32>, change: vec2<f32>) -> vec2<f32> {
    return change;
}

fn fx_folded(z: Fx, change: Fx) -> Fx {
    return change;
}
