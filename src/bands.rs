//! How smooth iteration counts map onto the palette.

/// Color bands between the 10th and 90th percentile of a view's escapes, where chosen afresh.
const FRESH_BANDS: (f64, f64) = (4.0, 48.0);
/// Those that a view may have in the bands of the one before it. Changing them recolors points
/// that are on screen, so this range is wider.
const KEPT_BANDS: (f64, f64) = (2.0, 64.0);
/// How many bands stretching them gives a view with too few.
const STRETCHED_BANDS: f64 = 3.0;
/// In a view with too many bands, how many from the lowest escapes up stay as they are, and how
/// many the escapes past those are squeezed into.
const UNTOUCHED_BANDS: f64 = 32.0;
const SQUEEZED_BANDS: f64 = 8.0;
const ANCHOR_POSITION: f64 = 4.0;
pub(crate) const MIN_PROBE_ESCAPES: usize = 32;
/// Enough to zoom through several minibrots.
const MAX_BENDS: usize = 7;
/// The most pieces of different scales that [`ColorBands`] have.
pub(crate) const MAX_PIECES: usize = MAX_BENDS + 1;
/// Whole iterations below this are exact in `f32`.
const MAX_BEND: f64 = 16_777_216.0;

/// Where the bands go on in another scale.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
struct Bend {
    /// A whole number of iterations.
    start: f64,
    scale: f64,
}

/// How smooth iteration counts map onto the palette: an escape's position in it is its count
/// divided by a scale, plus a phase. The scale may change at some counts, which lets escapes far
/// from the set keep their colors when those closer to it, which take more iterations, need others.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ColorBands {
    scale: f64,
    phase: f64,
    /// By their start, of which the first `bend_count` are used and the rest are default.
    bends: [Bend; MAX_BENDS],
    bend_count: usize,
}

/// Bands from one bend to the next.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Piece {
    pub(crate) start: f64,
    pub(crate) scale: f64,
    /// The position at `start`.
    pub(crate) phase: f64,
}

impl ColorBands {
    /// Bands of the same scale throughout.
    pub const fn even(scale: f64, phase: f64) -> Self {
        Self {
            scale,
            phase,
            bends: [Bend {
                start: 0.0,
                scale: 0.0,
            }; MAX_BENDS],
            bend_count: 0,
        }
    }

    /// Bands from their `values`, unless those are malformed.
    pub fn from_values(values: &[f64]) -> Option<Self> {
        let (pairs, rest) = values.as_chunks::<2>();
        let (&[scale, phase], bends) = pairs.split_first()?;
        let valid = rest.is_empty()
            && bends.len() <= MAX_BENDS
            && values.iter().all(|value| value.is_finite())
            && scale > 0.0
            && bends.iter().all(|&[start, scale]| {
                scale > 0.0 && start > 0.0 && start < MAX_BEND && start.fract() == 0.0
            })
            && bends.is_sorted_by(|a, b| a[0] < b[0]);
        let mut bands = Self::even(scale, phase);
        for &[start, scale] in bends.iter().filter(|_| valid) {
            bands.bend(Bend { start, scale });
        }
        valid.then_some(bands)
    }

    /// The scale and phase, then the start and scale of each bend.
    pub fn values(&self) -> Vec<f64> {
        let mut values = vec![self.scale, self.phase];
        values.extend(
            self.bends()
                .iter()
                .flat_map(|bend| [bend.start, bend.scale]),
        );
        values
    }

    fn bends(&self) -> &[Bend] {
        &self.bends[..self.bend_count]
    }

    /// Adds a bend after all others. Past the most there can be, the first is straightened,
    /// which moves only colors below the second.
    fn bend(&mut self, bend: Bend) {
        if self.bend_count == MAX_BENDS {
            let [first, second, ..] = self.bends;
            let position = self.position(second.start);
            self.scale = first.scale;
            self.phase = position - second.start / first.scale;
            self.bends.rotate_left(1);
            self.bend_count -= 1;
        }
        self.bends[self.bend_count] = bend;
        self.bend_count += 1;
    }

    pub(crate) fn pieces(&self) -> impl Iterator<Item = Piece> {
        let first = Piece {
            start: 0.0,
            scale: self.scale,
            phase: self.phase,
        };
        let rest = self.bends().iter().scan(first, |last, bend| {
            *last = Piece {
                start: bend.start,
                scale: bend.scale,
                phase: last.phase + (bend.start - last.start) / last.scale,
            };
            Some(*last)
        });
        std::iter::once(first).chain(rest)
    }

    pub(crate) fn position(&self, smooth_iterations: f64) -> f64 {
        let (mut start, mut scale, mut phase) = (0.0, self.scale, self.phase);
        for bend in self.bends() {
            if smooth_iterations < bend.start {
                break;
            }
            phase += (bend.start - start) / scale;
            (start, scale) = (bend.start, bend.scale);
        }
        (smooth_iterations - start) / scale + phase
    }

    /// The smooth iteration count at `position`.
    fn count_at(&self, position: f64) -> f64 {
        let piece = self.pieces().take_while(|piece| piece.phase <= position);
        let piece = piece.last().or(self.pieces().next()).expect("one piece");
        piece.start + (position - piece.phase) * piece.scale
    }

    /// These with colors that change `density` times as fast, moved by `shift` bands.
    pub(crate) fn repainted(mut self, density: f64, shift: f64) -> Self {
        self.scale /= density;
        self.phase = self.phase * density + shift;
        for bend in &mut self.bends[..self.bend_count] {
            bend.scale /= density;
        }
        self
    }

    /// Bands for a view by itself, `zoom_width` iterations wide where that suits it.
    pub(crate) fn fresh(zoom_width: f64, spread: Option<Spread>) -> Self {
        let Some(spread) = spread else {
            return Self::even(zoom_width, 0.0);
        };
        let width = spread.high - spread.low;
        let (fewest, most) = FRESH_BANDS;
        let scale = zoom_width.clamp(width / most, width / fewest);
        // Blending the anchor in with the clamp keeps colors continuous while zooming
        let anchoring = 1.0 - scale.min(zoom_width) / scale.max(zoom_width);
        Self::even(scale, anchoring * (ANCHOR_POSITION - spread.low / scale))
    }

    /// Keeps these where they suit the view, so points keep their colors while zooming, and
    /// otherwise changes as little as possible of what is on screen.
    pub(crate) fn continued(self, spread: Option<Spread>) -> Self {
        let Some(spread) = spread else {
            return self;
        };
        let bands = self.position(spread.high) - self.position(spread.low);
        let (fewest, most) = KEPT_BANDS;
        if bands > most {
            self.squeezed(spread)
        } else if bands < fewest {
            self.stretched(spread, bands / STRETCHED_BANDS)
        } else {
            self
        }
    }

    /// Squeezes the bands of the highest escapes. Those lie so close together that they look like
    /// noise, which hides the change.
    fn squeezed(self, spread: Spread) -> Self {
        let start = self.count_at(self.position(spread.low) + UNTOUCHED_BANDS);
        let start = start.ceil().max(1.0);
        if start >= spread.high.min(MAX_BEND) {
            // Too few iterations apart for a bend
            let bands = self.position(spread.high) - self.position(spread.low);
            return self.stretched(spread, bands / (UNTOUCHED_BANDS + SQUEEZED_BANDS));
        }
        let mut squeezed = self.straight_from(start);
        squeezed.bend(Bend {
            start,
            scale: (spread.high - start) / SQUEEZED_BANDS,
        });
        squeezed
    }

    /// Multiplies the scale from the lowest escapes on by `factor`, while the median escape keeps
    /// its color.
    fn stretched(self, spread: Spread, factor: f64) -> Self {
        let from = spread.low.floor();
        let mut stretched = self;
        if from < 1.0 {
            stretched.scale *= factor;
            for bend in &mut stretched.bends[..self.bend_count] {
                bend.scale *= factor;
            }
        } else if from < MAX_BEND {
            stretched = self.straight_from(from);
            let here = self.pieces().take_while(|piece| piece.start <= from).last();
            let here = here.map_or(self.scale, |piece| piece.scale);
            let above = self.bends().iter().filter(|bend| bend.start > from);
            stretched.bend(Bend {
                start: from,
                scale: here * factor,
            });
            for bend in above {
                stretched.bend(Bend {
                    start: bend.start,
                    scale: bend.scale * factor,
                });
            }
        }
        stretched.phase += self.position(spread.median) - stretched.position(spread.median);
        stretched
    }

    /// These without the bends from `start` on.
    fn straight_from(&self, start: f64) -> Self {
        let mut straight = Self::even(self.scale, self.phase);
        for &bend in self.bends().iter().filter(|bend| bend.start < start) {
            straight.bend(bend);
        }
        straight
    }
}

/// Percentiles of the smooth iteration counts of a view's escapes, 10% to 90%.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Spread {
    low: f64,
    median: f64,
    high: f64,
}

impl Spread {
    /// `None` when too few points escaped, or all alike, to choose bands from.
    pub(crate) fn of(smooth: &mut [f64]) -> Option<Self> {
        if smooth.len() < MIN_PROBE_ESCAPES {
            return None;
        }
        smooth.sort_by(f64::total_cmp);
        let percentile = |p: f64| smooth[((smooth.len() - 1) as f64 * p).round() as usize];
        let (low, median, high) = (percentile(0.1), percentile(0.5), percentile(0.9));
        (high > low).then_some(Self { low, median, high })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{RenderOptions, Renderer, Viewport, preset};

    fn spread_iterations(low: f64, high: f64) -> Vec<f64> {
        (0..=100)
            .map(|i| low + (high - low) * i as f64 / 100.0)
            .collect()
    }

    fn spread(low: f64, high: f64) -> Option<Spread> {
        Spread::of(&mut spread_iterations(low, high))
    }

    /// Bands between the percentiles of a spread.
    fn count(bands: ColorBands, spread: Option<Spread>) -> f64 {
        let Spread { low, high, .. } = spread.unwrap();
        bands.position(high) - bands.position(low)
    }

    fn bent() -> ColorBands {
        ColorBands::from_values(&[2.0, 1.5, 100.0, 50.0, 1000.0, 7.0]).unwrap()
    }

    #[test]
    fn fresh_bands_keep_zoom_width_within_range() {
        let bands = ColorBands::fresh(20.0, spread(300.0, 1000.0));
        assert_eq!(bands, ColorBands::even(20.0, 0.0));
    }

    #[test]
    fn fresh_bands_widen_and_narrow_to_the_view() {
        let (fewest, most) = FRESH_BANDS;
        let few = ColorBands::fresh(1e6, spread(100.0, 110.0));
        assert!((few.scale - 8.0 / fewest).abs() < 1e-9);
        assert!((few.position(101.0) - ANCHOR_POSITION).abs() < 1e-3);

        let many = ColorBands::fresh(55.0, spread(15000.0, 30000.0));
        assert!((many.scale - 12000.0 / most).abs() < 1e-6);
    }

    #[test]
    fn fresh_bands_change_continuously_with_zoom() {
        let limit = 8.0 / FRESH_BANDS.0;
        let position =
            |zoom_width| ColorBands::fresh(zoom_width, spread(100.0, 110.0)).position(105.0);
        let (below, above) = (
            position(limit * (1.0 - 1e-9)),
            position(limit * (1.0 + 1e-9)),
        );
        assert!((below - above).abs() < 1e-6, "{below} vs {above}");
    }

    #[test]
    fn views_with_few_escapes_choose_no_bands() {
        let previous = ColorBands::even(20.0, 3.7);
        for escapes in [&mut [100.0; 10][..], &mut [100.0; 100]] {
            let spread = Spread::of(escapes);
            assert_eq!(
                ColorBands::fresh(133.0, spread),
                ColorBands::even(133.0, 0.0)
            );
            assert_eq!(previous.continued(spread), previous);
        }
    }

    #[test]
    fn values_round_trip() {
        for bands in [ColorBands::even(20.0, -3.7), bent()] {
            assert_eq!(ColorBands::from_values(&bands.values()), Some(bands));
        }
        let mut too_many = vec![1.0, 0.0];
        too_many.extend((1..=MAX_PIECES).flat_map(|i| [i as f64, 1.0]));
        for malformed in [
            &[][..],
            &[1.0],
            &[0.0, 1.0],
            &[f64::NAN, 1.0],
            &[1.0, 0.0, 5.0],
            &[1.0, 0.0, 5.5, 1.0],
            &[1.0, 0.0, 5.0, -1.0],
            &[1.0, 0.0, 5.0, 1.0, 5.0, 2.0],
            &too_many,
        ] {
            assert_eq!(ColorBands::from_values(malformed), None, "{malformed:?}");
        }
    }

    #[test]
    fn bent_bands_go_on_without_a_jump() {
        let bands = bent();
        for (at, expected) in [(-2.0, 0.5), (100.0, 51.5), (150.0, 52.5), (1007.0, 70.5)] {
            assert_eq!(bands.position(at), expected, "at {at}");
            assert!((bands.count_at(expected) - at).abs() < 1e-9);
        }
        let denser = bands.repainted(2.0, 3.0);
        for at in [5.0, 150.0, 2000.0] {
            let expected = 2.0 * bands.position(at) + 3.0;
            assert!((denser.position(at) - expected).abs() < 1e-9);
        }
    }

    #[test]
    fn continued_bands_stay_while_they_suit_the_view() {
        let previous = ColorBands::even(20.0, 3.7);
        assert_eq!(previous.continued(spread(300.0, 1000.0)), previous);
    }

    #[test]
    fn too_many_bands_are_squeezed_at_the_top() {
        for previous in [ColorBands::even(20.0, 3.7), bent()] {
            let spread = spread(500.0, 30000.0);
            let bands = previous.continued(spread);
            assert!((count(bands, spread) - UNTOUCHED_BANDS - SQUEEZED_BANDS).abs() < 1.0);
            let low = spread.unwrap().low;
            let kept = previous.count_at(previous.position(low) + UNTOUCHED_BANDS);
            for at in [0.0, 500.0, low, kept] {
                assert!((bands.position(at) - previous.position(at)).abs() < 1e-9);
            }
            assert_eq!(bands.continued(spread), bands);
        }
    }

    #[test]
    fn too_few_bands_are_stretched_around_the_median() {
        for previous in [ColorBands::even(1e4, 1.25), bent()] {
            let spread = spread(200.0, 201.0);
            let bands = previous.continued(spread);
            assert!((count(bands, spread) - STRETCHED_BANDS).abs() < 1e-9);
            let median = spread.unwrap().median;
            assert!((bands.position(median) - previous.position(median)).abs() < 1e-9);
            assert_eq!(bands.continued(spread), bands);
        }
    }

    #[test]
    fn escapes_less_than_an_iteration_apart_get_fewer_bands() {
        let spread = spread(100.1, 100.6);
        let bands = ColorBands::even(1e-3, 0.0).continued(spread);
        assert!((count(bands, spread) - UNTOUCHED_BANDS - SQUEEZED_BANDS).abs() < 1e-9);
    }

    #[test]
    fn bands_run_out_of_bends_only_at_the_bottom() {
        let mut bands = ColorBands::even(1.0, 0.0);
        for i in 1..20 {
            let last = bands;
            bands.bend(Bend {
                start: 100.0 * i as f64,
                scale: i as f64,
            });
            assert!(bands.bend_count <= MAX_BENDS);
            for at in [90.0, 100.0] {
                let at = 100.0 * (i - 1) as f64 + at;
                assert!((bands.position(at) - last.position(at)).abs() < 1e-9);
            }
        }
    }

    /// Those of every point on screen would change at once.
    #[test]
    fn zooming_in_and_out_keeps_the_colors_of_smooth_areas() {
        const WIDTH: usize = 96;
        const HEIGHT: usize = 60;
        let opts = RenderOptions {
            width: WIDTH as u32,
            height: HEIGHT as u32,
            ..RenderOptions::default()
        };
        for name in ["spirals", "seahorse-spiral", "elephant-valley"] {
            let end = preset(name).unwrap();
            let deepest = end.zoom.scaled().log2();
            let depths = || (0..).map(f64::from).take_while(|&depth| depth < deepest);
            let there_and_back = depths().chain(depths().collect::<Vec<_>>().into_iter().rev());
            let mut last: Option<ColorBands> = None;
            for depth in there_and_back {
                let view = Viewport {
                    zoom: depth.exp2().into(),
                    ..end.clone()
                };
                let renderer = Renderer::choosing_iterations(&view, &opts, None, last);
                let bands = renderer.color_bands();
                let Some(previous) = last.replace(bands).filter(|&last| last != bands) else {
                    continue;
                };
                let mut escapes = vec![[0; 2]; WIDTH * HEIGHT];
                renderer.render_escapes(0, &mut escapes);
                let counts: Vec<_> = escapes.iter().map(|&e| crate::recolor::count(e)).collect();
                let position = |i: usize| counts[i].map(|count| previous.position(count));
                let recolored = (WIDTH..WIDTH * (HEIGHT - 1)).filter(|&i| {
                    let Some(at) = position(i) else { return false };
                    let smooth = [i - 1, i + 1, i - WIDTH, i + WIDTH]
                        .iter()
                        .all(|&i| position(i).is_some_and(|near| (near - at).abs() < 2.0));
                    smooth && (bands.position(counts[i].unwrap()) - at).abs() > 0.5
                });
                let share = recolored.count() as f64 / escapes.len() as f64;
                assert!(share < 0.01, "{name} at 2^{depth}: {share}");
            }
        }
    }
}
