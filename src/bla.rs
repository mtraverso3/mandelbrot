//! Bivariate linear approximation: while |δ| is below a block's radius, δ² is negligible and
//! the block's iterations collapse into δ → Aδ + B·δc.

use crate::Formula;
use crate::formula::{Complex, Linear, Map, Matrix, with_map};

const EPSILON: f64 = 1.0 / (1u64 << 24) as f64;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Step<L> {
    pub(crate) a: L,
    pub(crate) b: L,
    pub(crate) radius_sqr: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Table<L> {
    // levels[k][j] advances 2^(k + 1) iterations from reference index 1 + j * 2^(k + 1). Blocks
    // of a single iteration would save nothing, and take up almost half of the memory.
    levels: Vec<Vec<Step<L>>>,
}

/// The table of an orbit of any formula.
#[derive(Clone, Debug, PartialEq)]
pub(crate) enum AnyTable {
    Complex(Table<Complex>),
    Matrix(Table<Matrix>),
}

impl AnyTable {
    pub(crate) fn new(formula: Formula) -> Self {
        match formula {
            Formula::Mandelbrot => Self::Complex(Table::new()),
            _ => Self::Matrix(Table::new()),
        }
    }

    /// Covers the rest of `orbit`, whose start this table was built from.
    pub(crate) fn extend(&mut self, formula: Formula, orbit: &[Complex], max_offset: f64) {
        with_map!(formula, M => <M as Map>::Linear::table_mut(self).extend::<M>(orbit, max_offset));
    }
}

#[cfg(feature = "gpu")]
impl AnyTable {
    pub(crate) fn level_count(&self) -> usize {
        match self {
            Self::Complex(table) => table.levels.len(),
            Self::Matrix(table) => table.levels.len(),
        }
    }

    /// Blocks are never valid further out than their first half, so the largest radius on the
    /// lowest level bounds every skip.
    pub(crate) fn largest_radius_sqr(&self) -> f64 {
        match self {
            Self::Complex(table) => table.largest_radius_sqr(),
            Self::Matrix(table) => table.largest_radius_sqr(),
        }
    }
}

/// The linear maps there are tables of.
pub(crate) trait Tabled: Linear {
    fn table(any: &AnyTable) -> &Table<Self>;
    fn table_mut(any: &mut AnyTable) -> &mut Table<Self>;
}

macro_rules! tabled {
    ($($linear:ident),+) => {$(
        impl Tabled for $linear {
            fn table(any: &AnyTable) -> &Table<Self> {
                match any {
                    AnyTable::$linear(table) => table,
                    _ => unreachable!("tables suit their formula"),
                }
            }

            fn table_mut(any: &mut AnyTable) -> &mut Table<Self> {
                match any {
                    AnyTable::$linear(table) => table,
                    _ => unreachable!("tables suit their formula"),
                }
            }
        }
    )+};
}

tabled!(Complex, Matrix);

impl<L: Linear> Table<L> {
    fn new() -> Self {
        Self { levels: Vec::new() }
    }

    fn extend<M: Map<Linear = L>>(&mut self, orbit: &[Complex], max_offset: f64) {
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
                .map(|&[x, y]| merge(&single::<M>(x), &single::<M>(y), max_offset)),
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
            merged.extend(new.iter().map(|[x, y]| merge(x, y, max_offset)));
            k += 1;
        }
    }

    #[cfg(feature = "gpu")]
    fn largest_radius_sqr(&self) -> f64 {
        let merged = self.levels.first().into_iter().flatten();
        merged.map(|step| step.radius_sqr).fold(0.0, f64::max)
    }

    /// The part of each level built from the first `points` points of the orbit.
    #[cfg(feature = "gpu")]
    pub(crate) fn levels_within(&self, points: usize) -> impl Iterator<Item = &[Step<L>]> + Clone {
        let singles = points.saturating_sub(2);
        let levels = self.levels.iter().enumerate();
        levels.map(move |(k, level)| &level[..level.len().min(singles >> (k + 1))])
    }

    pub(crate) fn lookup(
        &self,
        m: usize,
        delta_sqr: f64,
        budget: usize,
    ) -> Option<(&Step<L>, usize)> {
        let index = m.checked_sub(1)?;
        let aligned = (index.trailing_zeros() as usize).min(self.levels.len());
        let mut found = None;
        // A merged block is never valid further out than its first half
        for (level, steps) in self.levels.iter().enumerate().take(aligned) {
            let length = 2 << level;
            match steps.get(index >> (level + 1)) {
                Some(step) if length <= budget && delta_sqr < step.radius_sqr => {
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
            Some(step) => delta_sqr < step.radius_sqr,
            None => grows,
        }
    }
}

/// A single iteration past the reference point `z`.
fn single<M: Map>(z: Complex) -> Step<M::Linear> {
    Step {
        a: M::slope(z),
        b: Linear::ONE,
        radius_sqr: (EPSILON * z.norm()).min(M::crease_distance(z)).powi(2),
    }
}

fn merge<L: Linear>(x: &Step<L>, y: &Step<L>, max_offset: f64) -> Step<L> {
    let a = y.a.after(x.a);
    let b = y.a.after(x.b).plus(y.b);
    let reach = (y.radius_sqr.sqrt() - x.b.norm() * max_offset) / x.a.norm();
    let radius = if reach.is_finite() {
        reach.max(0.0)
    } else {
        0.0
    };
    Step {
        a,
        b,
        radius_sqr: x.radius_sqr.min(radius * radius),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::formula::{BurningShip, Mandelbrot};

    fn built<M: Map>(orbit: &[Complex], max_offset: f64) -> Table<M::Linear> {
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
        let (x, y) = (single::<M>(orbit[1]), single::<M>(orbit[2]));
        let merged = table.levels[0][0];
        let (delta, dc) = ((1e-9, -2e-9), (3e-10, 1e-10));
        let step = |s: &Step<M::Linear>, d: Complex| s.a.apply(d).plus(s.b.apply(dc));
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
        assert_eq!(table.levels[0][0].radius_sqr, 0.0);
    }
}
