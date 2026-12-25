//! Julia sets, small and fast enough to follow the pointer.

use crate::Formula;
use crate::formula::{Complex, Linear, Map, with_map};
use crate::render::{ColorBands, ESCAPE_RADIUS_SQR, Escape, RenderOptions, Shading};
use image::Rgb;

/// The picture spans this much, which every Julia set of a point in the Mandelbrot set fits in
/// but for the tips of a few.
const SPAN: f64 = 3.6;
/// Fixed, so that colors do not jump from one Julia set to the next.
const BANDS: ColorBands = ColorBands {
    scale: 3.0,
    phase: 0.0,
};
/// Orbits that shrink their surroundings this much, squared, are drawn into a cycle.
const CONTRACTED: f64 = 1e-20;

/// The filled Julia set of the point (`cr`, `ci`) as RGBA, in the colors of `opts`. `size` is the
/// picture's side in pixels, rounded up to an even number.
pub fn render_julia(
    formula: Formula,
    cr: f64,
    ci: f64,
    size: u32,
    opts: &RenderOptions,
) -> Vec<u8> {
    with_map!(formula, M => render::<M>((cr, ci), size, opts))
}

fn render<M: Map>(c: Complex, size: u32, opts: &RenderOptions) -> Vec<u8> {
    let size = size.next_multiple_of(2) as usize;
    let bands = opts.drawn_bands(BANDS);
    let shader = opts.light.shader();
    let color = |escape: Option<&Escape>, side: f64| -> Rgb<u8> {
        let Some(escape) = escape else {
            return opts.interior;
        };
        let mut rgb = opts
            .palette
            .color(bands.position(escape.smooth_iterations()));
        if opts.shading == Shading::Normal {
            let (x, y) = escape.normal();
            rgb = shader.shade(rgb, (side * x, side * y));
        }
        if opts.outline.width > 0.0 {
            let reach = opts.outline.reach(size as f64);
            rgb = opts
                .outline
                .fade(rgb, escape.distance() * size as f64 / SPAN, reach);
        }
        rgb
    };

    let mut rgba = vec![255; size * size * 4];
    let (pixels, _) = rgba.as_chunks_mut::<4>();
    let (top, bottom) = pixels.split_at_mut(size * size / 2);
    let at = |i: usize| ((i as f64 + 0.5) / size as f64 - 0.5) * SPAN;
    // The set looks the same upside down, lit from the other side
    for (i, (pixel, opposite)) in top.iter_mut().zip(bottom.iter_mut().rev()).enumerate() {
        let escape = escape::<M>((at(i % size), at(i / size)), c, opts.max_iterations);
        pixel[..3].copy_from_slice(&color(escape.as_ref(), 1.0).0);
        opposite[..3].copy_from_slice(&color(escape.as_ref(), -1.0).0);
    }
    rgba
}

fn escape<M: Map>(mut z: Complex, c: Complex, max_iterations: usize) -> Option<Escape> {
    let mut derivative = M::Linear::ONE;
    for iterations in 0..max_iterations {
        let (zr2, zi2) = (z.0 * z.0, z.1 * z.1);
        if zr2 + zi2 > ESCAPE_RADIUS_SQR {
            return Some(Escape {
                iterations,
                norm_sqr: zr2 + zi2,
                gradient: derivative.gradient(z),
            });
        }
        derivative = M::slope(z).after(derivative);
        if derivative.norm_sqr() < CONTRACTED {
            return None;
        }
        z = M::fold((zr2 - zi2, 2.0 * z.0 * z.1)).plus(c);
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::formula::BurningShip;

    const RED: Rgb<u8> = Rgb([255, 0, 0]);

    fn inside(cr: f64, ci: f64) -> Vec<bool> {
        let opts = RenderOptions {
            max_iterations: 300,
            interior: RED,
            ..RenderOptions::default()
        };
        let rgba = render_julia(Formula::Mandelbrot, cr, ci, 100, &opts);
        assert_eq!(rgba.len(), 100 * 100 * 4);
        rgba.as_chunks::<4>()
            .0
            .iter()
            .map(|pixel| pixel[..3] == RED.0)
            .collect()
    }

    #[test]
    fn the_julia_set_of_zero_is_the_unit_disc() {
        for (i, inside) in inside(0.0, 0.0).into_iter().enumerate() {
            let x = ((i % 100) as f64 - 49.5) * 0.036;
            let y = ((i / 100) as f64 - 49.5) * 0.036;
            assert_eq!(inside, x.hypot(y) < 1.0, "({x}, {y})");
        }
    }

    #[test]
    fn only_points_in_the_mandelbrot_set_have_solid_julia_sets() {
        let count = |cr, ci| inside(cr, ci).into_iter().filter(|&inside| inside).count();
        assert!(count(-0.12, 0.74) > 1000, "Douady's rabbit");
        assert!(count(-1.0, 0.0) > 1000, "the basilica");
        assert_eq!(count(0.4, 0.4), 0);
        assert_eq!(count(-0.8, 0.3), 0);
    }

    #[test]
    fn opposite_points_escape_alike() {
        let opts = RenderOptions {
            shading: Shading::Flat,
            max_iterations: 100,
            ..RenderOptions::default()
        };
        let rgba = render_julia(Formula::BurningShip, -0.8, 0.156, 64, &opts);
        let (pixels, _) = rgba.as_chunks::<4>();
        assert!(pixels.iter().eq(pixels.iter().rev()));
        let one = escape::<BurningShip>((1.2, 0.7), (-0.8, 0.156), 100).unwrap();
        let other = escape::<BurningShip>((-1.2, -0.7), (-0.8, 0.156), 100).unwrap();
        assert_eq!(one.smooth_iterations(), other.smooth_iterations());
        assert_eq!(one.normal().0, -other.normal().0);
    }
}
