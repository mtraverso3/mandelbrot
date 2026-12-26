//! How much each point of a pixel counts in the pixel's color.
//!
//! Close to the set, colors run through the whole palette many times within a pixel, and an even
//! average of them is gray. So points count by their distance to the set: those in the open show the
//! color of the shape they lie in, and those between ever finer filaments hardly matter. Zooming in
//! brings out what they hold.

/// What stands in the place of a weight for points in the set.
pub const INTERIOR_POINT: u8 = 255;
const STEPS_PER_OCTAVE: f64 = 25.0;
/// The weight of points right at the set, so that a pixel with nothing but them is still even.
const LEAST: f64 = 1.0 / 1024.0;

/// The weight of a point `distance` pixels from the set, as [`point_weight`] reads it.
pub(crate) fn weight_code(distance: f64) -> u8 {
    (-(distance.min(1.0) + LEAST).log2() * STEPS_PER_OCTAVE).round() as u8
}

/// How much a point outside the set counts, up to 1, from the last byte of its color.
pub fn point_weight(code: u8) -> f32 {
    (-(code as f32) / STEPS_PER_OCTAVE as f32).exp2()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn points_count_by_their_distance() {
        for distance in [1.0, 0.5, 0.1, 0.01] {
            let weight = point_weight(weight_code(distance)) as f64;
            assert!(
                (weight / (distance + LEAST) - 1.0).abs() < 0.03,
                "{distance}"
            );
        }
        assert_eq!(weight_code(f64::INFINITY), 0);
        assert_eq!(weight_code(0.0), 250);
    }
}
