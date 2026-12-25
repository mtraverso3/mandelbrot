//! Following a coarse grid of a view's points, to choose its color bands and iteration limit.

use crate::bands::ColorBands;
use crate::formula::{Complex, Linear, Map, Matrix, with_map};
use crate::perturbation::{CONTRACTION_CAP, INTERIOR_CONTRACTION, Progress, ReferenceOrbit};
use crate::render::{
    ESCAPE_RADIUS_SQR, Escape, LANES, Outcome, Probe, Renderer, in_main_cardioid_or_bulb,
    next_limit, probe_points,
};
use crate::{Formula, Viewport};
use rayon::prelude::*;
use std::sync::Arc;

/// Points that take turns in the lanes of one thread
const DIRECT_CHUNK: usize = 128;

type Lanes = [f64; LANES];

/// Where to continue points from when the iteration limit is raised.
pub(crate) struct Points {
    pub(crate) outcomes: Vec<Outcome>,
    at: At,
}

enum At {
    Direct {
        formula: Formula,
        points: Vec<Direct>,
    },
    Perturbed {
        orbit: Arc<ReferenceOrbit>,
        /// Of offsets, as an exponent of 2
        unit: i32,
        /// Offsets, and where those go on that a higher limit can still change
        points: Vec<(f64, f64, Option<Progress>)>,
    },
}

impl Points {
    /// Points by themselves, which plain `f64` iteration can tell apart.
    pub(crate) fn direct(formula: Formula, points: impl Iterator<Item = Complex>) -> Self {
        let points: Vec<_> = points.map(Direct::start).collect();
        Self {
            outcomes: vec![Outcome::Undecided; points.len()],
            at: At::Direct { formula, points },
        }
    }

    /// Points by their offsets from the reference point of `orbit`.
    pub(crate) fn perturbed(
        orbit: Arc<ReferenceOrbit>,
        unit: i32,
        offsets: impl Iterator<Item = (f64, f64)>,
    ) -> Self {
        let points: Vec<_> = offsets
            .map(|(x, y)| (x, y, Some(Progress::start())))
            .collect();
        Self {
            outcomes: vec![Outcome::Undecided; points.len()],
            at: At::Perturbed {
                orbit,
                unit,
                points,
            },
        }
    }

    /// These points if they can go on with `orbit`, which has to be of the same view.
    pub(crate) fn with_orbit(mut self, orbit: Option<&Arc<ReferenceOrbit>>) -> Option<Self> {
        match (&mut self.at, orbit) {
            (At::Direct { .. }, None) => {}
            (At::Perturbed { orbit, .. }, Some(longer)) if longer.continues(orbit) => {
                *orbit = longer.clone();
            }
            _ => return None,
        }
        Some(self)
    }

    /// Follows the points up to `max_iterations`, no less than before, with the same outcomes as
    /// from the start.
    pub(crate) fn follow(&mut self, max_iterations: usize) {
        match &mut self.at {
            At::Direct { formula, points } => points
                .par_chunks_mut(DIRECT_CHUNK)
                .zip(self.outcomes.par_chunks_mut(DIRECT_CHUNK))
                .for_each(|(points, outcomes)| {
                    with_map!(*formula, M => classify::<M>(points, outcomes, max_iterations))
                }),
            // Deep points start over, for exactly the same outcomes as from the start
            At::Perturbed {
                orbit,
                unit,
                points,
            } if *unit != 0 => points
                .par_iter()
                .zip(&mut self.outcomes)
                .for_each(|(&(x, y, _), outcome)| {
                    *outcome = orbit.follow_deep::<false, true>((x, y), *unit, max_iterations);
                }),
            At::Perturbed { orbit, points, .. } => points
                .par_iter_mut()
                .zip(&mut self.outcomes)
                .for_each(|((x, y, progress), outcome)| {
                    if let Some(start) = progress.take() {
                        (*outcome, *progress) = orbit.classify(start, *x, *y, max_iterations);
                    }
                }),
        }
    }
}

/// Some of the points that [`Renderer::continuing`] follows to choose a view's color bands, for
/// workers to share them out between each other.
pub struct Samples {
    view: Viewport,
    size: (u32, u32),
    max_iterations: usize,
    points: Points,
}

impl Samples {
    /// Every one in `parts` of the points of `renderer`'s view, from the one at `part`. They go
    /// on from `earlier`, the same part at a lower limit, where that fits.
    pub fn follow(renderer: &Renderer, part: usize, parts: usize, earlier: Option<Self>) -> Self {
        let opts = renderer.options();
        let size = (opts.width, opts.height);
        let max_iterations = opts.max_iterations;
        let mut points = earlier
            .filter(|earlier| {
                earlier.view == *renderer.view()
                    && earlier.size == size
                    && earlier.max_iterations <= max_iterations
            })
            .and_then(|earlier| earlier.points.with_orbit(renderer.reference_orbit()))
            .unwrap_or_else(|| renderer.probe_points(part, parts));
        points.follow(max_iterations);
        Self {
            view: renderer.view().clone(),
            size,
            max_iterations,
            points,
        }
    }

    pub fn view(&self) -> &Viewport {
        &self.view
    }

    pub fn tally(&self) -> Tally {
        Tally::of(&self.points.outcomes)
    }

    /// The next limit to try when choosing one, if these points alone are enough to tell that
    /// this one is too low for the view.
    pub fn higher_limit(&self) -> Option<usize> {
        let total = probe_points(self.size.0, self.size.1);
        Probe::shows_too_low(&self.tally(), total, self.view.formula, self.max_iterations)
            .then(|| next_limit(self.max_iterations))?
    }
}

/// What became of points that were followed up to an iteration limit.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Tally {
    /// The smooth iteration counts of those that escaped
    pub escapes: Vec<f64>,
    /// How many neither escaped nor are known to be interior
    pub undecided: usize,
    pub total: usize,
}

impl Tally {
    pub(crate) fn of(outcomes: &[Outcome]) -> Self {
        let mut tally = Self {
            total: outcomes.len(),
            ..Self::default()
        };
        for outcome in outcomes {
            match outcome {
                Outcome::Escaped(escape) => tally.escapes.push(escape.smooth_iterations()),
                Outcome::Undecided => tally.undecided += 1,
                Outcome::Interior => {}
            }
        }
        tally
    }

    /// How many of the points escaped late for this iteration limit.
    pub(crate) fn late(&self, max_iterations: usize) -> usize {
        let late = max_iterations as f64 / 4.0;
        self.escapes.iter().filter(|&&n| n > late).count()
    }

    /// The color bands [`Renderer::continuing`] chooses when all of its points make up this
    /// tally, and the next limit [`Renderer::choosing_iterations`] tries, if it does.
    pub fn choose(
        self,
        view: &Viewport,
        max_iterations: usize,
        bands: Option<ColorBands>,
    ) -> (ColorBands, Option<usize>) {
        let probe = Probe::new(self, view.formula, max_iterations);
        (
            probe.color_bands(view, bands),
            probe.higher_limit(max_iterations),
        )
    }
}

/// A point iterated in plain `f64`, which stands at z_n.
#[derive(Clone, Copy, Debug)]
struct Direct {
    c: Complex,
    z: Complex,
    contraction: Matrix,
    n: usize,
}

impl Direct {
    fn start(c: Complex) -> Self {
        Self {
            c,
            z: c,
            contraction: Matrix::ONE,
            n: 1,
        }
    }
}

/// Iterates the undecided ones of `points` side by side, so the arithmetic vectorizes, each lane
/// taking the next point once it is done with one.
fn classify<M: Map>(points: &mut [Direct], outcomes: &mut [Outcome], max_iterations: usize) {
    for (point, outcome) in points.iter().zip(&mut *outcomes) {
        if M::FORMULA == Formula::Mandelbrot
            && point.n == 1
            && in_main_cardioid_or_bulb(point.c.0, point.c.1)
        {
            *outcome = Outcome::Interior;
        }
    }
    let undecided: Vec<usize> = (0..points.len())
        .filter(|&i| matches!(outcomes[i], Outcome::Undecided) && points[i].n < max_iterations)
        .collect();
    let mut waiting = undecided.into_iter();
    let mut block = Block::empty();
    for lane in 0..LANES {
        block.take(lane, waiting.next(), points, max_iterations);
    }
    while let Some(steps) = block.steps() {
        let (taken, done) = block.run::<M>(steps);
        for lane in 0..LANES {
            let Some(point) = block.points[lane] else {
                continue;
            };
            block.left[lane] -= taken;
            if let Some(outcome) = done[lane] {
                outcomes[point] = match outcome {
                    // Found on the last of the steps taken, before it moved on
                    Outcome::Escaped(escape) => Outcome::Escaped(Escape {
                        iterations: max_iterations - block.left[lane] - 1,
                        ..escape
                    }),
                    outcome => outcome,
                };
            } else if block.left[lane] == 0 {
                points[point] = block.state(lane, max_iterations);
            } else {
                continue;
            }
            block.take(lane, waiting.next(), points, max_iterations);
        }
    }
}

fn lane_of(columns: &[(Lanes, Lanes); 2], lane: usize) -> Matrix {
    let [first, second] = columns;
    Matrix(
        (first.0[lane], first.1[lane]),
        (second.0[lane], second.1[lane]),
    )
}

fn set_lane(columns: &mut [(Lanes, Lanes); 2], lane: usize, Matrix(x, y): Matrix) {
    let [first, second] = columns;
    (first.0[lane], first.1[lane]) = x;
    (second.0[lane], second.1[lane]) = y;
}

struct Block {
    points: [Option<usize>; LANES],
    /// Iterations left to the limit
    left: [usize; LANES],
    cr: Lanes,
    ci: Lanes,
    zr: Lanes,
    zi: Lanes,
    // The columns of the contractions, of which analytic formulas only need the first
    columns: [(Lanes, Lanes); 2],
}

impl Block {
    fn empty() -> Self {
        Self {
            points: [None; LANES],
            left: [0; LANES],
            cr: [0.0; LANES],
            ci: [0.0; LANES],
            zr: [0.0; LANES],
            zi: [0.0; LANES],
            columns: [([0.0; LANES], [0.0; LANES]); 2],
        }
    }

    /// Fills a lane with a point, or with NaN, on which every check fails, where none is left.
    fn take(
        &mut self,
        lane: usize,
        point: Option<usize>,
        points: &[Direct],
        max_iterations: usize,
    ) {
        let nan = (f64::NAN, f64::NAN);
        let (c, z, contraction) = point.map_or((nan, nan, Matrix(nan, nan)), |point| {
            let Direct {
                c, z, contraction, ..
            } = points[point];
            (c, z, contraction)
        });
        self.points[lane] = point;
        self.left[lane] = point.map_or(0, |point| max_iterations - points[point].n);
        (self.cr[lane], self.ci[lane]) = c;
        (self.zr[lane], self.zi[lane]) = z;
        set_lane(&mut self.columns, lane, contraction);
    }

    fn state(&self, lane: usize, n: usize) -> Direct {
        Direct {
            c: (self.cr[lane], self.ci[lane]),
            z: (self.zr[lane], self.zi[lane]),
            contraction: lane_of(&self.columns, lane),
            n,
        }
    }

    /// How far every lane can go, or `None` once all are empty.
    fn steps(&self) -> Option<usize> {
        let taken = (0..LANES).filter(|&lane| self.points[lane].is_some());
        taken.map(|lane| self.left[lane]).min()
    }

    /// Takes up to `steps` steps, stopping after one that decided a point. Returns how many it
    /// took and what it decided. The iterations of escapes are left for the caller to fill in.
    fn run<M: Map>(&mut self, steps: usize) -> (usize, [Option<Outcome>; LANES]) {
        const CAP_SQR: f64 = CONTRACTION_CAP * CONTRACTION_CAP;
        const INTERIOR_SQR: f64 = INTERIOR_CONTRACTION * INTERIOR_CONTRACTION;
        let mut done = [None; LANES];
        let mut decided = false;
        // Locals, so the compiler can keep the lanes in registers
        let (cr, ci) = (self.cr, self.ci);
        let (mut zr, mut zi, mut columns) = (self.zr, self.zi, self.columns);
        let used = if M::FORMULA == Formula::Mandelbrot {
            1
        } else {
            2
        };
        let mut taken = 0;
        while taken < steps && !decided {
            let zr2: Lanes = std::array::from_fn(|i| zr[i] * zr[i]);
            let zi2: Lanes = std::array::from_fn(|i| zi[i] * zi[i]);
            let norm_sqr: Lanes = std::array::from_fn(|i| zr2[i] + zi2[i]);
            // As in `Contraction::multiply`
            let (fr, fi): (Lanes, Lanes) = (zr.map(|z| 2.0 * z), zi.map(|z| 2.0 * z));
            let mut size_sqr: Lanes = [0.0; LANES];
            for (kr, ki) in &mut columns[..used] {
                let r: Lanes = std::array::from_fn(|i| {
                    M::REAL.slope(zr2[i] - zi2[i]) * (kr[i] * fr[i] - ki[i] * fi[i])
                });
                let i: Lanes = std::array::from_fn(|i| {
                    M::IMAGINARY.slope(zr[i] * zi[i]) * (kr[i] * fi[i] + ki[i] * fr[i])
                });
                (*kr, *ki) = (r, i);
                size_sqr = std::array::from_fn(|i| size_sqr[i] + (r[i] * r[i] + ki[i] * ki[i]));
            }

            let mut any = false;
            for i in 0..LANES {
                any |= (norm_sqr[i] > ESCAPE_RADIUS_SQR)
                    | (size_sqr[i] > CAP_SQR)
                    | (size_sqr[i] < INTERIOR_SQR);
            }
            if any {
                for lane in 0..LANES {
                    if norm_sqr[lane] > ESCAPE_RADIUS_SQR {
                        done[lane] = Some(Outcome::Escaped(Escape {
                            iterations: 0,
                            norm_sqr: norm_sqr[lane],
                            gradient: (1.0, 0.0),
                        }));
                        decided = true;
                    } else if size_sqr[lane] < INTERIOR_SQR {
                        done[lane] = Some(Outcome::Interior);
                        decided = true;
                    } else if size_sqr[lane] > CAP_SQR {
                        let contraction = M::Linear::from_matrix(lane_of(&columns, lane));
                        let capped = contraction.scale(CONTRACTION_CAP / contraction.norm());
                        set_lane(&mut columns, lane, capped.matrix());
                    }
                }
            }

            zi = std::array::from_fn(|i| M::IMAGINARY.apply(zr[i] * zi[i] + zi[i] * zr[i]) + ci[i]);
            zr = std::array::from_fn(|i| M::REAL.apply(zr2[i] - zi2[i]) + cr[i]);
            taken += 1;
        }
        (self.zr, self.zi, self.columns) = (zr, zi, columns);
        (taken, done)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::RenderOptions;
    use crate::formula::Mandelbrot;
    use crate::perturbation::{Contraction, DEEP_FOLDED};
    use crate::render::escape_lanes;

    /// One point by itself, a step at a time.
    fn classify_one<M: Map>((cr, ci): Complex, max_iterations: usize) -> Outcome {
        if M::FORMULA == Formula::Mandelbrot && in_main_cardioid_or_bulb(cr, ci) {
            return Outcome::Interior;
        }
        let (mut zr, mut zi) = (0.0f64, 0.0f64);
        let mut contraction = Contraction(M::Linear::ONE);
        for n in 0..max_iterations {
            let zr2 = zr * zr;
            let zi2 = zi * zi;
            let norm_sqr = zr2 + zi2;
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Outcome::Escaped(Escape {
                    iterations: n,
                    norm_sqr,
                    gradient: (1.0, 0.0),
                });
            }
            if n > 0 && contraction.multiply(M::slope((zr, zi))) {
                return Outcome::Interior;
            }
            let (re, im) = M::fold((zr2 - zi2, zr * zi + zi * zr));
            (zr, zi) = (re + cr, im + ci);
        }
        Outcome::Undecided
    }

    fn classify(formula: Formula, points: &[Complex], limits: &[usize]) -> Vec<Outcome> {
        let mut points = Points::direct(formula, points.iter().copied());
        for &limit in limits {
            points.follow(limit);
        }
        points.outcomes
    }

    /// Everything about an outcome, exactly.
    fn exactly(outcomes: &[Outcome]) -> Vec<String> {
        outcomes.iter().map(|o| format!("{o:?}")).collect()
    }

    fn grid(x: f64, y: f64, size: f64) -> Vec<(f64, f64)> {
        let at = |i: usize| (i as f64 / 32.0 - 0.5) * size;
        (0..33 * 33)
            .map(|i| (x + at(i % 33), y + at(i / 33)))
            .collect()
    }

    #[test]
    fn side_by_side_points_match_points_by_themselves() {
        let mandelbrot = Formula::Mandelbrot;
        let whole = Formula::ALL.map(|formula| (formula, -0.75, -0.25, 3.0));
        let small = (mandelbrot, -1.249559196, 0.030466443, 1.7e-6);
        for (formula, x, y, size) in whole.into_iter().chain([small]) {
            let points = grid(x, y, size);
            for limit in [0, 1, 2, 300, 6000] {
                let one = |&c: &Complex| with_map!(formula, M => classify_one::<M>(c, limit));
                let alone: Vec<_> = points.iter().map(one).collect();
                let together = classify(formula, &points, &[limit]);
                assert_eq!(exactly(&together), exactly(&alone), "{formula}, {limit}");
            }
        }
    }

    #[test]
    fn raising_the_limit_matches_starting_over() {
        for (formula, points) in [
            (Formula::Mandelbrot, grid(-1.249559196, 0.030466443, 1.7e-6)),
            (Formula::BurningShip, grid(-1.755, -0.035, 0.1)),
        ] {
            let raised = classify(formula, &points, &[1500, 6000, 24000]);
            let fresh = classify(formula, &points, &[24000]);
            assert_eq!(exactly(&raised), exactly(&fresh), "{formula}");
        }

        let deep = Viewport {
            center_x: "-1.24949889563508492587065068503213228909045011806661"
                .parse()
                .unwrap(),
            center_y: "0.03033300303590165779311010118330780526875599532123"
                .parse()
                .unwrap(),
            zoom: 4.7374e16.into(),
            formula: Formula::Mandelbrot,
        };
        let dendrite = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e12.into(),
            formula: Formula::Mandelbrot,
        };
        let (formula, x, y) = DEEP_FOLDED[0];
        let ship = Viewport {
            center_x: x.parse().unwrap(),
            center_y: y.parse().unwrap(),
            zoom: 1e20.into(),
            formula,
        };
        for view in [deep, dendrite, ship] {
            let offsets = grid(0.0, 0.0, view.width().to_f64());
            let orbit = |limit| Arc::new(ReferenceOrbit::compute(&view, limit, 1.0));
            let mut raised = Points::perturbed(orbit(100), 0, offsets.iter().copied());
            raised.follow(100);
            for limit in [1500, 6000, 24000] {
                let orbit = orbit(limit);
                raised = raised.with_orbit(Some(&orbit)).unwrap();
                raised.follow(limit);
                let mut fresh = Points::perturbed(orbit, 0, offsets.iter().copied());
                fresh.follow(limit);
                assert_eq!(exactly(&raised.outcomes), exactly(&fresh.outcomes));
            }
        }
    }

    #[test]
    fn classify_separates_interior_escaping_and_undecided_points() {
        assert!(matches!(
            classify_one::<Mandelbrot>((-0.1, 0.1), 100),
            Outcome::Interior
        ));
        assert!(matches!(
            classify_one::<Mandelbrot>((-0.12, 0.75), 1000),
            Outcome::Interior
        ));
        assert!(matches!(
            classify_one::<Mandelbrot>((0.5, 0.5), 1000),
            Outcome::Escaped(_)
        ));
        assert!(matches!(
            classify_one::<Mandelbrot>((0.2501, 0.0), 100),
            Outcome::Undecided
        ));
    }

    #[test]
    fn classify_escapes_match_the_renderer() {
        let cr = std::array::from_fn(|lane| -0.7453 + lane as f64 * 1e-4);
        let escapes = escape_lanes::<Mandelbrot, false>(&cr, &[0.1127; LANES], 2000);
        for (lane, escape) in escapes.iter().enumerate() {
            let classified = match classify_one::<Mandelbrot>((cr[lane], 0.1127), 2000) {
                Outcome::Escaped(e) => Some(e.iterations),
                _ => None,
            };
            assert_eq!(classified, escape.map(|e| e.iterations));
        }
    }

    #[test]
    fn parts_of_the_points_choose_what_all_of_them_do() {
        let deep = Viewport {
            zoom: 1e12.into(),
            ..crate::preset("spirals").unwrap()
        };
        // Has points that wander forever, for which no limit is worth raising
        let ship = Viewport {
            formula: Formula::BurningShip,
            ..Viewport::from_f64(-1.76, -0.03, 30.0)
        };
        for view in [crate::preset("mini-mandelbrot").unwrap(), deep, ship] {
            let opts = |max_iterations| RenderOptions {
                width: 320,
                height: 200,
                max_iterations,
                ..RenderOptions::default()
            };
            let mut limit = RenderOptions::default().max_iterations;
            let mut parts: Vec<Option<Samples>> = (0..3).map(|_| None).collect();
            let bands = loop {
                let renderer = Renderer::unprobed(&view, &opts(limit), None);
                let mut all = Tally::default();
                for (part, samples) in parts.iter_mut().enumerate() {
                    let followed = Samples::follow(&renderer, part, 3, samples.take());
                    let tally = samples.insert(followed).tally();
                    all.escapes.extend(tally.escapes);
                    all.undecided += tally.undecided;
                    all.total += tally.total;
                }
                match all.choose(&view, limit, None) {
                    (_, Some(higher)) => limit = higher,
                    (bands, None) => break bands,
                }
            };
            let whole = Renderer::choosing_iterations(&view, &opts(1500), None, None);
            assert_eq!(
                (limit, bands),
                (whole.max_iterations(), whole.color_bands())
            );
        }
    }
}
