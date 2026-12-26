//! Bivariate linear approximation: while |δ| is below a block's radius, δ² is negligible and
//! the block's iterations collapse into δ → Aδ + B·δc.
//!
//! Where the formula is analytic, blocks can also keep their δ² term, so they only need δ³ to be
//! negligible. That holds much further out, for some more work on each skip.

use crate::Formula;
use crate::formula::{Complex, Linear, Map, Matrix, with_map};

const EPSILON: f64 = 1.0 / (1u64 << 24) as f64;
/// Blocks with a δ² term reach so far that they can afford to be more precise.
const CURVED_EPSILON: f64 = 1.0 / (1u64 << 28) as f64;
/// The largest bend, so it can take anything that f64 cannot hold close to 1.
const MAX_BEND: f64 = 1e250;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Step<L> {
    pub(crate) a: L,
    pub(crate) b: L,
    pub(crate) radius_sqr: f64,
}

/// A step that maps δ to w + `bend`·w² + B·δc, where w = Aδ.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct CurvedStep {
    linear: Step<Complex>,
    bend: Complex,
}

/// What tables hold: a block of iterations that can be skipped.
pub(crate) trait Skip: Copy + Send + Sync + PartialEq + std::fmt::Debug {
    type Linear: Linear;

    /// A single iteration past the reference point `z`.
    fn single<M: Map<Linear = Self::Linear>>(z: Complex) -> Self;

    /// `self` followed by `next`.
    fn then(&self, next: &Self, max_offset: f64) -> Self;

    /// The step without its δ² term. The radius still counts on that.
    fn linear(&self) -> &Step<Self::Linear>;

    /// Where δ leads without c moving, given Aδ.
    fn bent(&self, linear: Complex) -> Complex;

    /// What turns Aδ into [`Self::bent`], for a δ past the range of f64.
    fn turn(&self, linear: Complex) -> Self::Linear;

    /// The slope at δ, given Aδ.
    fn slope(&self, linear: Complex) -> Self::Linear;
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Table<S> {
    // levels[k][j] advances 2^(k + 1) iterations from reference index 1 + j * 2^(k + 1). Blocks
    // of a single iteration would save nothing, and take up almost half of the memory.
    levels: Vec<Vec<S>>,
}

/// The table of an orbit of any formula.
#[derive(Clone, Debug, PartialEq)]
pub(crate) enum AnyTable {
    Curved(Table<CurvedStep>),
    Matrix(Table<Step<Matrix>>),
}

impl AnyTable {
    pub(crate) fn new(formula: Formula) -> Self {
        match formula {
            Formula::Mandelbrot => Self::Curved(Table::new()),
            _ => Self::Matrix(Table::new()),
        }
    }

    /// Covers the rest of `orbit`, whose start this table was built from.
    pub(crate) fn extend(&mut self, formula: Formula, orbit: &[Complex], max_offset: f64) {
        with_map!(formula, M => <M as Map>::Skip::table_mut(self).extend::<M>(orbit, max_offset));
    }
}

#[cfg(feature = "gpu")]
impl AnyTable {
    pub(crate) fn level_count(&self) -> usize {
        match self {
            Self::Curved(table) => table.levels.len(),
            Self::Matrix(table) => table.levels.len(),
        }
    }

    /// Blocks are never valid further out than their first half, so the largest radius on the
    /// lowest level bounds every skip.
    pub(crate) fn largest_radius_sqr(&self) -> f64 {
        match self {
            Self::Curved(table) => table.largest_radius_sqr(),
            Self::Matrix(table) => table.largest_radius_sqr(),
        }
    }
}

/// The skips there are tables of.
pub(crate) trait Tabled: Skip {
    fn table(any: &AnyTable) -> &Table<Self>;
    fn table_mut(any: &mut AnyTable) -> &mut Table<Self>;
}

macro_rules! tabled {
    ($($name:ident: $skip:ty),+) => {$(
        impl Tabled for $skip {
            fn table(any: &AnyTable) -> &Table<Self> {
                match any {
                    AnyTable::$name(table) => table,
                    _ => unreachable!("tables suit their formula"),
                }
            }

            fn table_mut(any: &mut AnyTable) -> &mut Table<Self> {
                match any {
                    AnyTable::$name(table) => table,
                    _ => unreachable!("tables suit their formula"),
                }
            }
        }
    )+};
}

tabled!(Curved: CurvedStep, Matrix: Step<Matrix>);

impl<S: Skip> Table<S> {
    fn new() -> Self {
        Self { levels: Vec::new() }
    }

    /// Covers the rest of `orbit`, whose start this table was built from.
    fn extend<M: Map<Linear = S::Linear>>(&mut self, orbit: &[Complex], max_offset: f64) {
        // Z_0 = 0 cannot be skipped over, and the last point may already have escaped
        let end = orbit.len().saturating_sub(1).max(1);
        let (pairs, _) = orbit[1..end].as_chunks::<2>();
        if pairs.is_empty() {
            return;
        }
        if self.levels.is_empty() {
            self.levels.push(Vec::new());
        }
        let first = &mut self.levels[0];
        let new = &pairs[first.len()..];
        first.extend(
            new.iter()
                .map(|&[x, y]| S::single::<M>(x).then(&S::single::<M>(y), max_offset)),
        );

        let mut k = 0;
        while self.levels[k].len() >= 2 {
            if k + 1 == self.levels.len() {
                self.levels.push(Vec::new());
            }
            let (lower, upper) = self.levels.split_at_mut(k + 1);
            let (pairs, _) = lower[k].as_chunks::<2>();
            let merged = &mut upper[0];
            let new = &pairs[merged.len()..];
            merged.extend(new.iter().map(|[x, y]| x.then(y, max_offset)));
            k += 1;
        }
    }

    #[cfg(feature = "gpu")]
    fn largest_radius_sqr(&self) -> f64 {
        let merged = self.levels.first().into_iter().flatten();
        merged
            .map(|step| step.linear().radius_sqr)
            .fold(0.0, f64::max)
    }

    /// The part of each level built from the first `points` points of the orbit.
    #[cfg(feature = "gpu")]
    pub(crate) fn levels_within(&self, points: usize) -> impl Iterator<Item = &[S]> + Clone {
        let singles = points.saturating_sub(2);
        let levels = self.levels.iter().enumerate();
        levels.map(move |(k, level)| &level[..level.len().min(singles >> (k + 1))])
    }

    pub(crate) fn lookup(&self, m: usize, delta_sqr: f64, budget: usize) -> Option<(&S, usize)> {
        let index = m.checked_sub(1)?;
        let aligned = (index.trailing_zeros() as usize).min(self.levels.len());
        let mut found = None;
        // A merged block is never valid further out than its first half
        for (level, steps) in self.levels.iter().enumerate().take(aligned) {
            let length = 2 << level;
            match steps.get(index >> (level + 1)) {
                Some(step) if length <= budget && delta_sqr < step.linear().radius_sqr => {
                    found = Some((step, length))
                }
                _ => break,
            }
        }
        found
    }

    /// Whether a higher iteration limit would let [`Table::lookup`] skip further than the
    /// `length` it found, or 0 for none. `grows` is whether the orbit then goes on for longer,
    /// and the table with it.
    pub(crate) fn cut_short(&self, m: usize, delta_sqr: f64, length: usize, grows: bool) -> bool {
        let Some(index) = m.checked_sub(1) else {
            return false;
        };
        // The next longer block advances 2^level iterations
        let level = length.checked_ilog2().map_or(1, |level| level + 1);
        if index.trailing_zeros() < level {
            return false;
        }
        let steps = self.levels.get(level as usize - 1);
        match steps.and_then(|steps| steps.get(index >> level)) {
            Some(step) => delta_sqr < step.linear().radius_sqr,
            None => grows,
        }
    }
}

impl<L: Linear> Skip for Step<L> {
    type Linear = L;

    fn single<M: Map<Linear = L>>(z: Complex) -> Self {
        Self {
            a: M::slope(z),
            b: L::ONE,
            radius_sqr: (EPSILON * z.norm()).min(M::crease_distance(z)).powi(2),
        }
    }

    fn then(&self, next: &Self, max_offset: f64) -> Self {
        let a = next.a.after(self.a);
        let b = next.a.after(self.b).plus(next.b);
        let reach = (next.radius_sqr.sqrt() - self.b.norm() * max_offset) / self.a.norm();
        let radius = if reach.is_finite() {
            reach.max(0.0)
        } else {
            0.0
        };
        Self {
            a,
            b,
            radius_sqr: self.radius_sqr.min(radius * radius),
        }
    }

    #[inline(always)]
    fn linear(&self) -> &Self {
        self
    }

    #[inline(always)]
    fn bent(&self, linear: Complex) -> Complex {
        linear
    }

    #[inline(always)]
    fn turn(&self, _: Complex) -> L {
        L::ONE
    }

    #[inline(always)]
    fn slope(&self, _: Complex) -> L {
        self.a
    }
}

impl CurvedStep {
    /// The same step without its δ² term if that is above `most`, as it is past points close to
    /// 0. It then only holds where the term is negligible.
    pub(crate) fn straightened(mut self, most: f64) -> Self {
        let bend = self.bend.norm();
        if bend <= most {
            return self;
        }
        let farthest = CURVED_EPSILON / (bend * self.linear.a.norm());
        let farthest_sqr = if farthest.is_finite() {
            farthest * farthest
        } else {
            0.0
        };
        self.linear.radius_sqr = self.linear.radius_sqr.min(farthest_sqr);
        self.bend = (0.0, 0.0);
        self
    }

    #[cfg(feature = "gpu")]
    pub(crate) fn bend(&self) -> Complex {
        self.bend
    }
}

impl Skip for CurvedStep {
    type Linear = Complex;

    fn single<M: Map<Linear = Complex>>(z: Complex) -> Self {
        let a = M::slope(z);
        let inverse = inverse(a);
        Self {
            linear: Step {
                a,
                b: Linear::ONE,
                radius_sqr: f64::INFINITY,
            },
            bend: inverse.after(inverse),
        }
        .straightened(MAX_BEND)
    }

    fn then(&self, next: &Self, max_offset: f64) -> Self {
        let (x, y) = (&self.linear, &next.linear);
        let a = y.a.after(x.a);
        let b = y.a.after(x.b).plus(y.b);
        let bend = inverse(y.a).after(self.bend).plus(next.bend);

        let (x_slope, y_slope) = (x.a.norm(), y.a.norm());
        let (x_bend, y_bend) = (self.bend.norm(), next.bend.norm());
        let offset = x.b.norm() * max_offset;
        // Limits of |w| for the δ³ and δ⁴ terms to be negligible, and for the bend not to take
        // over, which bounds how far the slope can turn
        let ratio = y_slope / x_bend;
        // Roots of each factor, as their products can be too small for f64
        let cubic = (CURVED_EPSILON / (2.0 * y_bend)).sqrt() * ratio.sqrt();
        let quartic = (CURVED_EPSILON / y_bend).cbrt() * ratio.cbrt().powi(2);
        let farthest = cubic.min(quartic).min(ratio / 2.0);
        let within = (farthest / (x_slope * y_slope)).min(x.radius_sqr.sqrt());
        // What the first half can make of an offset has to be within reach of the second
        let next_reach = y.radius_sqr.sqrt().min(1.0 / (2.0 * y_bend * y_slope));
        let stretch = x_slope * (1.0 + x_bend * x_slope * within);
        let radius = within.min((next_reach - offset) / stretch);

        // The term in both δ and δc has to be negligible as well
        let is_separable = 2.0 * y_bend * y_slope * offset <= CURVED_EPSILON;
        let radius = if is_separable && (a.norm() + radius).is_finite() {
            radius.max(0.0)
        } else {
            0.0
        };
        Self {
            linear: Step {
                a,
                b,
                radius_sqr: radius * radius,
            },
            bend,
        }
        .straightened(MAX_BEND)
    }

    #[inline(always)]
    fn linear(&self) -> &Step<Complex> {
        &self.linear
    }

    #[inline(always)]
    fn bent(&self, linear: Complex) -> Complex {
        linear.plus(self.bend.apply(linear).apply(linear))
    }

    #[inline(always)]
    fn turn(&self, linear: Complex) -> Complex {
        self.bend.apply(linear).plus(Linear::ONE)
    }

    #[inline(always)]
    fn slope(&self, linear: Complex) -> Complex {
        let turn = self.bend.apply(linear).scale(2.0);
        self.linear.a.after(turn.plus(Linear::ONE))
    }
}

/// 1/z, also where |z|² leaves the range of f64.
fn inverse(z: Complex) -> Complex {
    let scale = 1.0 / z.norm();
    let (x, y) = z.scale(scale);
    (x, -y).scale(scale)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::formula::{BurningShip, Mandelbrot};

    fn built<M: Map>(orbit: &[Complex], max_offset: f64) -> Table<M::Skip> {
        let mut table = Table::new();
        table.extend::<M>(orbit, max_offset);
        table
    }

    fn assert_merged_steps_compose<M: Map>() {
        let orbit = [
            (0.0, 0.0),
            (0.25, 0.5),
            (-0.5, 0.125),
            (0.75, -0.25),
            (1.0, 1.0),
        ];
        let table = built::<M>(&orbit, 0.0);
        let (x, y) = (
            M::Skip::single::<M>(orbit[1]),
            M::Skip::single::<M>(orbit[2]),
        );
        let merged = table.levels[0][0];
        let (delta, dc) = ((1e-13, -2e-13), (3e-14, 1e-14));
        let step = |skip: &M::Skip, d: Complex| {
            let Step { a, b, .. } = skip.linear();
            skip.bent(a.apply(d)).plus(b.apply(dc))
        };
        let expected = step(&y, step(&x, delta));
        let actual = step(&merged, delta);
        assert!((expected.0 - actual.0).abs() < 1e-24 && (expected.1 - actual.1).abs() < 1e-24);
    }

    #[test]
    fn merged_steps_compose_the_linear_maps() {
        assert_merged_steps_compose::<Mandelbrot>();
        assert_merged_steps_compose::<BurningShip>();
    }

    #[test]
    fn lookup_respects_alignment_radius_and_budget() {
        let orbit: Vec<Complex> = (0..20).map(|i| (0.1 * i as f64, 0.2)).collect();
        let table = built::<Mandelbrot>(&orbit, 0.0);
        assert!(table.lookup(0, 0.0, 100).is_none());
        let (_, length) = table.lookup(1, 0.0, 100).unwrap();
        assert_eq!(length, 16);
        assert_eq!(table.lookup(1, 0.0, 5).unwrap().1, 4);
        assert_eq!(table.lookup(3, 0.0, 100).unwrap().1, 2);
        assert!(table.lookup(2, 0.0, 100).is_none());
        assert!(table.lookup(1, 1.0, 100).is_none());
    }

    #[test]
    fn an_extended_table_equals_one_built_directly() {
        let orbit: Vec<Complex> = (0..200)
            .map(|i| ((0.1 * i as f64).sin(), 1e-3 * i as f64))
            .collect();
        for start in [1, 2, 3, 17, 199, 200] {
            let mut table = built::<Mandelbrot>(&orbit[..start], 1e-9);
            table.extend::<Mandelbrot>(&orbit, 1e-9);
            assert_eq!(table, built::<Mandelbrot>(&orbit, 1e-9), "from {start}");
        }
    }

    #[test]
    fn unreachable_blocks_have_zero_radius() {
        let orbit = [(0.0, 0.0), (1.0, 0.0), (1.0, 0.0), (1.0, 0.0)];
        let table = built::<Mandelbrot>(&orbit, 1.0);
        assert_eq!(table.levels[0][0].linear.radius_sqr, 0.0);
    }

    #[test]
    fn curved_steps_match_iterating_within_their_radius() {
        let orbit: Vec<Complex> = (0..65)
            .map(|i| ((0.7 * i as f64).sin(), 0.8 * (1.3 * i as f64).cos()))
            .collect();
        let max_offset = 1e-12;
        let table = built::<Mandelbrot>(&orbit, max_offset);
        let mut checked = 0;
        for (level, steps) in table.levels.iter().enumerate() {
            let length = 2 << level;
            for (j, skip) in steps.iter().enumerate() {
                let Step { a, b, radius_sqr } = *skip.linear();
                if radius_sqr == 0.0 {
                    continue;
                }
                for direction in 0..8 {
                    let (y, x) = (direction as f64).sin_cos();
                    let dc = (y * max_offset / 2.0, x * max_offset / 2.0);
                    let start = (x, y).scale(0.99 * radius_sqr.sqrt());
                    let (mut delta, mut slope) = (start, Complex::ONE);
                    for &z in &orbit[1 + j * length..][..length] {
                        slope = Mandelbrot::slope(z.plus(delta)).after(slope);
                        delta = Mandelbrot::step(z, delta).plus(dc);
                    }
                    let linear = a.apply(start);
                    let actual = skip.bent(linear).plus(b.apply(dc));
                    let error = |a: Complex, b: Complex| a.plus(b.scale(-1.0)).norm() / b.norm();
                    let tolerance = 10.0 * CURVED_EPSILON * (level + 1) as f64;
                    assert!(error(actual, delta) < tolerance, "{length} from {j}");
                    assert!(
                        error(skip.slope(linear), slope) < tolerance,
                        "{length} from {j}"
                    );
                    checked += 1;
                }
            }
        }
        assert!(checked > 100);
    }

    #[test]
    fn curved_steps_reach_further_than_linear_ones() {
        let orbit: Vec<Complex> = (0..9).map(|i| (0.1 * i as f64, 0.2)).collect();
        let curved = built::<Mandelbrot>(&orbit, 0.0);
        let singles = orbit[1..]
            .iter()
            .map(|&z| Step::<Complex>::single::<Mandelbrot>(z));
        let singles: Vec<_> = singles.collect();
        for (curved, pair) in curved.levels[0].iter().zip(singles.as_chunks::<2>().0) {
            let linear = pair[0].then(&pair[1], 0.0);
            assert!(curved.linear.radius_sqr > 1e4 * linear.radius_sqr);
        }
    }

    #[test]
    fn blocks_past_points_close_to_zero_still_reach_far() {
        for close in [1e-100, 1e-130, 1e-140] {
            let orbit = [
                (0.0, 0.0),
                (0.5, 0.0),
                (close, 0.0),
                (0.5, 0.0),
                (0.5, 0.0),
                (0.5, 0.0),
            ];
            let table = built::<Mandelbrot>(&orbit, 0.0);
            let block = table.levels[1][0];
            // They reach to where the point is
            let radius = block.linear.radius_sqr.sqrt();
            assert!(radius > 1e-3 * CURVED_EPSILON * close && radius < 2.0 * close);
        }
    }

    #[test]
    fn blocks_through_zero_are_not_skipped() {
        let orbit = [
            (0.0, 0.0),
            (0.5, 0.0),
            (0.0, 0.0),
            (0.5, 0.0),
            (0.5, 0.0),
            (0.5, 0.0),
        ];
        let table = built::<Mandelbrot>(&orbit, 0.0);
        assert_eq!(table.levels[0][0].linear.radius_sqr, 0.0);
        assert_eq!(table.levels[1][0].linear.radius_sqr, 0.0);
        assert!(table.levels[0][1].linear.radius_sqr > 0.0);
    }

    #[test]
    fn inverses_hold_for_any_size() {
        for size in [1e-200, 1e-3, 1.0, 1e200] {
            let z = (0.6 * size, -0.8 * size);
            let (x, y) = inverse(z).apply(z);
            assert!((x - 1.0).abs() < 1e-14 && y.abs() < 1e-14);
        }
    }
}
