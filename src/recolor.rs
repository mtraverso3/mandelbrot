//! Escapes packed small enough to keep for a whole picture, so that it can be colored again
//! without iterating any pixel again.
//!
//! A pixel takes 64 bits: its smooth iteration count as 24.16 bit fixed point, then 12 bits each
//! for its distance to the set and for the direction of its normal. The GPU's color pass packs them the same way.

use crate::bands::ColorBands;
use crate::render::{RenderOptions, Shading};

/// The low word holds the count's lowest 8 bits, the distance and the direction, the high word the
/// rest.
pub type PackedEscape = [u32; 2];

/// Points that did not escape. Escapes never pack to this, as their counts are capped below it.
pub(crate) const PACKED_INTERIOR: PackedEscape = [u32::MAX; 2];

/// Added to counts, as those of points that start out far outside the set are negative.
const COUNT_BIAS: f64 = 16.0;
const COUNT_UNIT: f64 = 65536.0;
const MAX_COUNT: f64 = 0xffffff as f64;
/// Steps in a quarter turn.
const QUARTER: f64 = 1024.0;
/// Distances are kept as logarithms, from 1/256 to almost 256 pixels in steps of a 256th octave.
const OCTAVE: f64 = 256.0;
const PIXEL_CODE: f64 = 2048.0;
const MAX_CODE: f64 = 4095.0;

/// `distance` is in pixels.
pub(crate) fn pack(smooth_iterations: f64, normal: (f64, f64), distance: f64) -> PackedEscape {
    let count = (smooth_iterations + COUNT_BIAS).clamp(0.0, MAX_COUNT);
    let count = (count * COUNT_UNIT) as u64;
    let distance = (distance.log2() * OCTAVE + PIXEL_CODE).round();
    let distance = distance.clamp(0.0, MAX_CODE) as u64;
    let bits = (count << 24) | (distance << 12) | pack_direction(normal) as u64;
    [bits as u32, (bits >> 32) as u32]
}

/// The smooth iteration count, normal and distance.
fn unpack([low, high]: PackedEscape) -> (f64, (f64, f64), f64) {
    let count = ((high as u64) << 8) | (low >> 24) as u64;
    (
        count as f64 / COUNT_UNIT - COUNT_BIAS,
        unpack_direction(low & 0xfff),
        ((((low >> 12) & 0xfff) as f64 - PIXEL_CODE) / OCTAVE).exp2(),
    )
}

/// The smooth iteration count of a point that escaped.
#[cfg(test)]
pub(crate) fn count(escape: PackedEscape) -> Option<f64> {
    (escape != PACKED_INTERIOR).then(|| unpack(escape).0)
}

/// The position along the diamond |x| + |y| = 1, which takes no trigonometry either way.
fn pack_direction((x, y): (f64, f64)) -> u32 {
    let along = y / (x.abs() + y.abs());
    let turn = if x < 0.0 { 2.0 - along } else { along };
    (turn * QUARTER).round() as i32 as u32 & 0xfff
}

fn unpack_direction(packed: u32) -> (f64, f64) {
    let turn = ((packed << 20) as i32 >> 20) as f64 / QUARTER;
    let x = 1.0 - turn.abs();
    let y = turn.abs().min(2.0 - turn.abs()).copysign(turn);
    let scale = 1.0 / (x * x + y * y).sqrt();
    (x * scale, y * scale)
}

/// Colors packed escapes of a render in `bands`, `opts.width` pixels wide, as RGBA.
/// [`Shading::Normal`] and outlines need escapes that were rendered with either, as other renders
/// track neither normals nor distances.
pub fn recolor(escapes: &[PackedEscape], bands: ColorBands, opts: &RenderOptions) -> Vec<u8> {
    match (opts.shading, opts.outline.width > 0.0) {
        (Shading::Flat, false) => recolor_with::<false, false>(escapes, bands, opts),
        (Shading::Flat, true) => recolor_with::<false, true>(escapes, bands, opts),
        (Shading::Normal, false) => recolor_with::<true, false>(escapes, bands, opts),
        (Shading::Normal, true) => recolor_with::<true, true>(escapes, bands, opts),
    }
}

fn recolor_with<const NORMAL: bool, const OUTLINE: bool>(
    escapes: &[PackedEscape],
    bands: ColorBands,
    opts: &RenderOptions,
) -> Vec<u8> {
    let bands = opts.drawn_bands(bands);
    let shader = opts.light.shader();
    let reach = opts.outline.reach(opts.width as f64);
    let mut rgba = vec![255; escapes.len() * 4];
    let (pixels, _) = rgba.as_chunks_mut::<4>();
    for (pixel, &escape) in pixels.iter_mut().zip(escapes) {
        let mut rgb = opts.interior;
        if escape != PACKED_INTERIOR {
            let (smooth_iterations, normal, distance) = unpack(escape);
            rgb = opts.palette.color(bands.position(smooth_iterations));
            if NORMAL {
                rgb = shader.shade(rgb, normal);
            }
            if OUTLINE {
                rgb = opts.outline.fade(rgb, distance, reach);
            }
        }
        pixel[..3].copy_from_slice(&rgb.0);
    }
    rgba
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::render::colorings;
    use crate::{Renderer, Viewport, preset};

    #[test]
    fn packing_keeps_counts_precise_up_to_ten_million() {
        for smooth in [-9.5, 0.0, 1.25, 1234.567891, 9_999_999.123456] {
            let (unpacked, ..) = unpack(pack(smooth, (1.0, 0.0), 1.0));
            assert!((unpacked - smooth).abs() <= 1.0 / COUNT_UNIT, "{smooth}");
        }
    }

    #[test]
    fn packing_keeps_directions() {
        for i in 0..1000 {
            let (y, x) = (i as f64 * std::f64::consts::TAU / 1000.0).sin_cos();
            let (_, (ux, uy), _) = unpack(pack(5.0, (x, y), 1.0));
            assert!((ux - x).hypot(uy - y) < 1e-3, "({x}, {y}): ({ux}, {uy})");
        }
    }

    #[test]
    fn packing_keeps_distances() {
        let distance = |pixels| unpack(pack(5.0, (0.6, -0.8), pixels)).2;
        for pixels in [0.004, 0.1, 1.0, 1.7, 200.0] {
            assert!((distance(pixels) / pixels - 1.0).abs() < 2e-3, "{pixels}");
        }
        assert!(distance(0.0) < 0.004 && distance(1e300) > 250.0);
    }

    #[test]
    fn no_escape_packs_to_the_interior_marker() {
        for x in [-1.0, 1.0] {
            for y in [-1e-9, 0.0, 1e-9] {
                assert_ne!(pack(1e30, (x, y), f64::INFINITY), PACKED_INTERIOR);
            }
        }
    }

    #[test]
    fn recolored_escapes_match_a_fresh_render() {
        let far_out = Viewport::from_f64(0.0, 0.0, 1e-3);
        let deep = Viewport {
            zoom: 1e12.into(),
            ..preset("spirals").unwrap()
        };
        for view in [
            preset("mandelbrot").unwrap(),
            preset("spirals").unwrap(),
            deep,
            far_out,
        ] {
            let opts = RenderOptions {
                width: 61,
                height: 40,
                max_iterations: 3000,
                ..RenderOptions::default()
            };
            let renderer = Renderer::new(&view, &opts);
            let mut escapes = vec![[0; 2]; 61 * 40];
            renderer.render_escapes(0, &mut escapes[..61 * 25]);
            renderer.render_escapes(25, &mut escapes[61 * 25..]);

            for opts in colorings(opts) {
                let fresh = Renderer::reusing(&view, &opts, Some(&renderer)).render();
                let recolored = recolor(&escapes, renderer.color_bands(), &opts);
                for (i, (a, b)) in fresh.pixels().zip(recolored.chunks(4)).enumerate() {
                    let close = a.0.iter().zip(b).all(|(a, b)| a.abs_diff(*b) <= 2);
                    assert!(
                        close && b[3] == 255,
                        "pixel {i} at zoom {}, {}, {:?}: {a:?}, {b:?}",
                        view.zoom,
                        opts.palette,
                        opts.shading
                    );
                }
            }
        }
    }
}
