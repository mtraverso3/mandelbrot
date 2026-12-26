// complex.wgsl for formulas that fold the parts of z², whose linear maps are real matrices.

alias Linear = mat2x2<f32>;

// As `Fold` in formula.rs, for each part
override FOLD_REAL: u32 = 0u;
override FOLD_IMAGINARY: u32 = 0u;
const FLIP: u32 = 1u;
const ABS: u32 = 2u;

const ONE: Linear = mat2x2(1.0, 0.0, 0.0, 1.0);

struct Maps {
    a: Linear,
    b: Linear,
}

fn maps_at(start: u32, step: u32) -> Maps {
    let a = bitcast<vec4<f32>>(bla[start + 2u * step]);
    let b = bitcast<vec4<f32>>(bla[start + 2u * step + 1u]);
    return Maps(mat2x2(a.xy, a.zw), mat2x2(b.xy, b.zw));
}

fn bent(skip: Maps, w: vec2<f32>, w_scaled: vec2<f32>) -> vec2<f32> {
    return w_scaled;
}

fn skip_slope(skip: Maps, w: vec2<f32>) -> Linear {
    return skip.a;
}

fn apply(map: Linear, v: vec2<f32>) -> vec2<f32> {
    return map * v;
}

fn after(map: Linear, first: Linear) -> Linear {
    return map * first;
}

fn step_slope(z: vec2<f32>) -> Linear {
    let slopes = 2.0 * fold_slopes(square(z));
    return mat2x2(slopes * z, slopes * vec2(-z.y, z.x));
}

fn gradient(z: vec2<f32>, map: Linear) -> vec2<f32> {
    return z * map;
}

fn largest_entry(map: Linear) -> f32 {
    let entries = max(abs(map[0]), abs(map[1]));
    return max(entries.x, entries.y);
}

fn entries_length(map: Linear) -> f32 {
    return length(vec4(map[0], map[1]));
}

fn scaled(map: Linear, exponent: i32) -> Linear {
    return mat2x2(ldexp(map[0], vec2(exponent)), ldexp(map[1], vec2(exponent)));
}

fn square(z: vec2<f32>) -> vec2<f32> {
    return vec2((z.x - z.y) * (z.x + z.y), 2.0 * z.x * z.y);
}

fn fold_slope(fold: u32, value: f32) -> f32 {
    if fold == ABS {
        return select(1.0, -1.0, value < 0.0);
    }
    return select(1.0, -1.0, fold == FLIP);
}

fn fold_slopes(value: vec2<f32>) -> vec2<f32> {
    return vec2(fold_slope(FOLD_REAL, value.x), fold_slope(FOLD_IMAGINARY, value.y));
}

fn folded(z: vec2<f32>, change: vec2<f32>) -> vec2<f32> {
    return folded_change(square(z), change);
}

/// How the folded `value` changes along with `value` itself, without the cancellation.
fn folded_change(value: vec2<f32>, change: vec2<f32>) -> vec2<f32> {
    let before = fold_slopes(value);
    let after = fold_slopes(value + change);
    return select(after * (2.0 * value + change), before * change, before == after);
}

fn fx_folded(z: Fx, change: Fx) -> Fx {
    // Measured in the unit of the change. Where z² is far larger, no crease is close, and where
    // it is far smaller, it makes no difference.
    let unit = fx_normalize(change);
    let shift = clamp(2 * z.exponent - unit.exponent, -120, 120);
    return Fx(folded_change(ldexp(square(z.mantissa), vec2(shift)), unit.mantissa), unit.exponent);
}
