//! Adaptive supersampling: only pixels that differ sharply from a neighbor are re-rendered
//! from a grid of points, averaged in linear light.

use mandelbrot::{INTERIOR_POINT, point_weight};

/// Summed channel difference between neighbors above which both are refined.
const CONTRAST: u32 = 64;

pub fn refine_pixels(pixels: &[u8], width: u32, height: u32) -> Vec<u32> {
    let (w, h) = (width as usize, height as usize);
    if pixels.len() < w * h * 4 {
        return Vec::new();
    }
    let contrast = |a: usize, b: usize| {
        let (a, b) = (&pixels[a * 4..a * 4 + 3], &pixels[b * 4..b * 4 + 3]);
        a.iter()
            .zip(b)
            .map(|(&a, &b)| a.abs_diff(b) as u32)
            .sum::<u32>()
            > CONTRAST
    };
    let mut refine = vec![false; w * h];
    let mut compare = |a: usize, b: usize| {
        if contrast(a, b) {
            refine[a] = true;
            refine[b] = true;
        }
    };
    for i in 0..w * h {
        if (i + 1) % w != 0 {
            compare(i, i + 1);
        }
        if i + w < w * h {
            compare(i, i + w);
        }
    }
    (0..refine.len() as u32)
        .filter(|&i| refine[i as usize])
        .collect()
}

pub fn points(
    pixels: &[u32],
    width: u32,
    samples: u32,
    round: u32,
) -> impl ExactSizeIterator<Item = [f32; 2]> + '_ {
    let per_pixel = (samples * samples) as usize;
    let step = 1.0 / samples as f32;
    (0..pixels.len() * per_pixel).map(move |k| {
        let pixel = pixels[k / per_pixel];
        let point = (k % per_pixel) as u32;
        let [u, v] = cell_position(pixel, round);
        let offset = |i: u32, within: f32| (i as f32 + within) * step - 0.5;
        [
            (pixel % width) as f32 + offset(point % samples, u),
            (pixel / width) as f32 + offset(point / samples, v),
        ]
    })
}

/// Cell centers in round 0, then an R2 low-discrepancy sequence started per pixel.
fn cell_position(pixel: u32, round: u32) -> [f32; 2] {
    const R2: [f32; 2] = [0.754_877_7, 0.569_840_3];
    if round == 0 {
        return [0.5, 0.5];
    }
    let hash = pixel.wrapping_mul(0x9e37_79b9) ^ (pixel >> 16);
    let hash = hash.wrapping_mul(0x85eb_ca6b);
    let start = [(hash >> 16) as f32, (hash & 0xffff) as f32].map(|h| h / 65536.0);
    [0, 1].map(|i| (0.5 + start[i] + R2[i] * round as f32).fract())
}

/// Adds up the points of each pixel, `count` of them, from their colors and weights as
/// [`mandelbrot::Renderer::render_points`] gives them. Returns five numbers for each pixel: red,
/// green and blue in linear light and the weight, summed over the points outside the set, and the
/// share of the points that are in it.
pub fn weigh(points: &[u8], count: usize) -> Vec<f32> {
    let to_linear: [f32; 256] = std::array::from_fn(|i| srgb_to_linear(i as f32 / 255.0));
    let weights: [f32; 256] = std::array::from_fn(|i| point_weight(i as u8));
    points
        .chunks_exact(4 * count)
        .flat_map(|run| {
            let mut sums = [0.0f32; 5];
            for &[r, g, b, code] in run.as_chunks().0 {
                if code == INTERIOR_POINT {
                    sums[4] += 1.0 / count as f32;
                    continue;
                }
                let weight = weights[code as usize];
                for (sum, channel) in sums.iter_mut().zip([r, g, b]) {
                    *sum += to_linear[channel as usize] * weight;
                }
                sums[3] += weight;
            }
            sums
        })
        .collect()
}

fn srgb_to_linear(v: f32) -> f32 {
    if v <= 0.04045 {
        v / 12.92
    } else {
        ((v + 0.055) / 1.055).powf(2.4)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn image(width: u32, height: u32, color: impl Fn(u32, u32) -> u8) -> Vec<u8> {
        (0..height)
            .flat_map(|y| (0..width).map(move |x| (x, y)))
            .flat_map(|(x, y)| {
                let v = color(x, y);
                [v, v, v, 255]
            })
            .collect()
    }

    #[test]
    fn smooth_images_need_no_refining() {
        let gradient = image(50, 40, |x, y| (x * 2 + y) as u8);
        assert!(refine_pixels(&gradient, 50, 40).is_empty());
    }

    #[test]
    fn refines_both_sides_of_edges() {
        let edge = image(5, 3, |x, _| if x < 2 { 0 } else { 255 });
        assert_eq!(refine_pixels(&edge, 5, 3), [1, 2, 6, 7, 11, 12]);
        let edge = image(3, 4, |_, y| if y < 3 { 0 } else { 255 });
        assert_eq!(refine_pixels(&edge, 3, 4), [6, 7, 8, 9, 10, 11]);
    }

    #[test]
    fn rows_do_not_wrap_around() {
        let stripes = image(4, 3, |x, _| if x == 3 { 255 } else { 0 });
        assert_eq!(refine_pixels(&stripes, 4, 3), [2, 3, 6, 7, 10, 11]);
    }

    #[test]
    fn points_cover_each_pixel_evenly() {
        let grid: Vec<_> = points(&[0, 7], 5, 2, 0).collect();
        assert_eq!(
            grid,
            [
                [-0.25, -0.25],
                [0.25, -0.25],
                [-0.25, 0.25],
                [0.25, 0.25],
                [1.75, 0.75],
                [2.25, 0.75],
                [1.75, 1.25],
                [2.25, 1.25],
            ]
        );
        let centered: Vec<_> = points(&[7], 5, 1, 0).collect();
        assert_eq!(centered, [[2.0, 1.0]]);
    }

    #[test]
    fn later_rounds_move_points_within_their_cells() {
        let first: Vec<_> = points(&[7, 8], 5, 2, 0).collect();
        for round in 1..20 {
            let later: Vec<_> = points(&[7, 8], 5, 2, round).collect();
            for (a, b) in first.iter().zip(&later) {
                assert_ne!(a, b, "round {round}");
                assert!((0..2).all(|i| (a[i] - b[i]).abs() < 0.25), "round {round}");
            }
            assert_ne!(later[0][0] - first[0][0], later[4][0] - first[4][0]);
        }
    }

    #[test]
    fn points_near_the_set_hardly_count() {
        let near = 200;
        let points = [[255, 0, 0, 0], [0, 255, 0, near]].concat();
        let weight = point_weight(near);
        assert_eq!(weigh(&points, 2), [1.0, weight, 0.0, 1.0 + weight, 0.0]);
        // On their own they count as usual
        assert_eq!(weigh(&points, 1)[5..], [0.0, weight, 0.0, weight, 0.0]);
    }

    #[test]
    fn points_in_the_set_are_kept_apart() {
        let inside = [9, 9, 9, INTERIOR_POINT];
        let points = [inside, [0, 0, 255, 0], inside, inside].concat();
        assert_eq!(weigh(&points, 4), [0.0, 0.0, 1.0, 1.0, 0.75]);
    }
}
