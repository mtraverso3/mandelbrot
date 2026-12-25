//! Escapes packed small enough to keep for a whole picture, so that it can be colored again
//! without iterating any pixel again.
//!
//! A pixel takes 64 bits: its smooth iteration count as 24.24 bit fixed point, then 16 bits for
//! the direction of its normal. The GPU's color pass packs them the same way.

use crate::color::{self, Palette};
use crate::render::{ColorBands, Shading, light_direction};

/// The low word holds the count's lowest 16 bits and the direction, the high word the rest.
pub type PackedEscape = [u32; 2];

/// Points that did not escape. Escapes never pack to this, as their counts are capped below it.
pub(crate) const PACKED_INTERIOR: PackedEscape = [u32::MAX; 2];

/// Added to counts, as those of points that start out far outside the set are negative.
const COUNT_BIAS: f64 = 16.0;
const COUNT_UNIT: f64 = (1u32 << 24) as f64;
const MAX_COUNT: f64 = COUNT_UNIT - 1.0;
/// Steps in a quarter turn.
const QUARTER: f64 = 16384.0;

pub(crate) fn pack(smooth_iterations: f64, normal: (f64, f64)) -> PackedEscape {
    let count = (smooth_iterations + COUNT_BIAS).clamp(0.0, MAX_COUNT);
    let count = (count * COUNT_UNIT) as u64;
    let bits = (count << 16) | pack_direction(normal) as u64;
    [bits as u32, (bits >> 32) as u32]
}

fn unpack([low, high]: PackedEscape) -> (f64, (f64, f64)) {
    let count = ((high as u64) << 16) | (low >> 16) as u64;
    (
        count as f64 / COUNT_UNIT - COUNT_BIAS,
        unpack_direction(low as u16),
    )
}

/// The position along the diamond |x| + |y| = 1, which takes no trigonometry either way.
fn pack_direction((x, y): (f64, f64)) -> u16 {
    let along = y / (x.abs() + y.abs());
    let turn = if x < 0.0 { 2.0 - along } else { along };
    (turn * QUARTER).round() as i32 as u16
}

fn unpack_direction(packed: u16) -> (f64, f64) {
    let turn = packed as i16 as f64 / QUARTER;
    let x = 1.0 - turn.abs();
    let y = turn.abs().min(2.0 - turn.abs()).copysign(turn);
    let scale = 1.0 / (x * x + y * y).sqrt();
    (x * scale, y * scale)
}

/// Colors packed escapes as RGBA. [`Shading::Normal`] needs escapes that were rendered with it,
/// as flat renders do not track the normals.
pub fn recolor(
    escapes: &[PackedEscape],
    bands: ColorBands,
    palette: Palette,
    shading: Shading,
) -> Vec<u8> {
    match shading {
        Shading::Flat => recolor_shaded::<false>(escapes, bands, palette),
        Shading::Normal => recolor_shaded::<true>(escapes, bands, palette),
    }
}

fn recolor_shaded<const NORMAL: bool>(
    escapes: &[PackedEscape],
    bands: ColorBands,
    palette: Palette,
) -> Vec<u8> {
    let light = light_direction();
    let mut rgba = vec![255; escapes.len() * 4];
    let (pixels, _) = rgba.as_chunks_mut::<4>();
    for (pixel, &escape) in pixels.iter_mut().zip(escapes) {
        let mut rgb = color::INTERIOR;
        if escape != PACKED_INTERIOR {
            let (smooth_iterations, normal) = unpack(escape);
            rgb = palette.color(bands.position(smooth_iterations));
            if NORMAL {
                rgb = color::shade(rgb, normal, light);
            }
        }
        pixel[..3].copy_from_slice(&rgb.0);
    }
    rgba
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{RenderOptions, Renderer, Viewport, preset};

    #[test]
    fn packing_keeps_counts_precise_up_to_ten_million() {
        for smooth in [-9.5, 0.0, 1.25, 1234.567891, 9_999_999.123456] {
            let (unpacked, _) = unpack(pack(smooth, (1.0, 0.0)));
            assert!((unpacked - smooth).abs() <= 1.0 / COUNT_UNIT, "{smooth}");
        }
    }

    #[test]
    fn packing_keeps_directions() {
        for i in 0..1000 {
            let (y, x) = (i as f64 * std::f64::consts::TAU / 1000.0).sin_cos();
            let (_, (ux, uy)) = unpack(pack(5.0, (x, y)));
            assert!((ux - x).hypot(uy - y) < 1e-4, "({x}, {y}): ({ux}, {uy})");
        }
    }

    #[test]
    fn no_escape_packs_to_the_interior_marker() {
        for x in [-1.0, 1.0] {
            for y in [-1e-9, 0.0, 1e-9] {
                assert_ne!(pack(1e30, (x, y)), PACKED_INTERIOR);
            }
        }
    }

    #[test]
    fn recolored_escapes_match_a_fresh_render() {
        let far_out = Viewport::from_f64(0.0, 0.0, 1e-3);
        let deep = Viewport {
            zoom: 1e12,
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

            for palette in Palette::ALL {
                for shading in [Shading::Flat, Shading::Normal] {
                    let opts = RenderOptions {
                        palette,
                        shading,
                        ..opts
                    };
                    let fresh = Renderer::reusing(&view, &opts, Some(&renderer)).render();
                    let recolored = recolor(&escapes, renderer.color_bands(), palette, shading);
                    for (i, (a, b)) in fresh.pixels().zip(recolored.chunks(4)).enumerate() {
                        let close = a.0.iter().zip(b).all(|(a, b)| a.abs_diff(*b) <= 2);
                        assert!(
                            close && b[3] == 255,
                            "pixel {i} at zoom {:e}, {palette:?}, {shading:?}: {a:?}, {b:?}",
                            view.zoom
                        );
                    }
                }
            }
        }
    }
}
