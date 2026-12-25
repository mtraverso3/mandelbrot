//! Following a coarse grid of a view's points, to choose its color bands and iteration limit.

use crate::perturbation::{
    CONTRACTION_CAP, Contraction, INTERIOR_CONTRACTION, Progress, ReferenceOrbit,
};
use crate::render::{ESCAPE_RADIUS_SQR, Escape, LANES, Outcome, in_main_cardioid_or_bulb};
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
    Direct(Vec<Direct>),
    Perturbed {
        orbit: Arc<ReferenceOrbit>,
        /// Offsets, and where those go on that a higher limit can still change
        points: Vec<(f64, f64, Option<Progress>)>,
    },
}

impl Points {
    /// Points by themselves, which plain `f64` iteration can tell apart.
    pub(crate) fn direct(points: impl Iterator<Item = (f64, f64)>) -> Self {
        let points: Vec<_> = points.map(|(cr, ci)| Direct::start(cr, ci)).collect();
        Self {
            outcomes: vec![Outcome::Undecided; points.len()],
            at: At::Direct(points),
        }
    }

    /// Points by their offsets from the reference point of `orbit`.
    pub(crate) fn perturbed(
        orbit: Arc<ReferenceOrbit>,
        offsets: impl Iterator<Item = (f64, f64)>,
    ) -> Self {
        let points: Vec<_> = offsets
            .map(|(x, y)| (x, y, Some(Progress::start())))
            .collect();
        Self {
            outcomes: vec![Outcome::Undecided; points.len()],
            at: At::Perturbed { orbit, points },
        }
    }

    /// These points if they can go on with `orbit`, which has to be of the same view.
    pub(crate) fn with_orbit(mut self, orbit: Option<&Arc<ReferenceOrbit>>) -> Option<Self> {
        match (&mut self.at, orbit) {
            (At::Direct(_), None) => {}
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
            At::Direct(points) => points
                .par_chunks_mut(DIRECT_CHUNK)
                .zip(self.outcomes.par_chunks_mut(DIRECT_CHUNK))
                .for_each(|(points, outcomes)| classify(points, outcomes, max_iterations)),
            At::Perturbed { orbit, points } => points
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

/// A point iterated in plain `f64`, which stands at z_n.
#[derive(Clone, Copy, Debug)]
struct Direct {
    c: (f64, f64),
    z: (f64, f64),
    contraction: Contraction,
    n: usize,
}

impl Direct {
    fn start(cr: f64, ci: f64) -> Self {
        Self {
            c: (cr, ci),
            z: (cr, ci),
            contraction: Contraction::new(),
            n: 1,
        }
    }
}

/// Iterates the undecided ones of `points` side by side, so the arithmetic vectorizes, each lane
/// taking the next point once it is done with one.
fn classify(points: &mut [Direct], outcomes: &mut [Outcome], max_iterations: usize) {
    for (point, outcome) in points.iter().zip(&mut *outcomes) {
        if point.n == 1 && in_main_cardioid_or_bulb(point.c.0, point.c.1) {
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
        let (taken, done) = block.run(steps);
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

struct Block {
    points: [Option<usize>; LANES],
    /// Iterations left to the limit
    left: [usize; LANES],
    cr: Lanes,
    ci: Lanes,
    zr: Lanes,
    zi: Lanes,
    kr: Lanes,
    ki: Lanes,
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
            kr: [0.0; LANES],
            ki: [0.0; LANES],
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
        let (c, z, k) = point.map_or((nan, nan, nan), |point| {
            let Direct {
                c, z, contraction, ..
            } = points[point];
            (c, z, (contraction.0, contraction.1))
        });
        self.points[lane] = point;
        self.left[lane] = point.map_or(0, |point| max_iterations - points[point].n);
        (self.cr[lane], self.ci[lane]) = c;
        (self.zr[lane], self.zi[lane]) = z;
        (self.kr[lane], self.ki[lane]) = k;
    }

    fn state(&self, lane: usize, n: usize) -> Direct {
        Direct {
            c: (self.cr[lane], self.ci[lane]),
            z: (self.zr[lane], self.zi[lane]),
            contraction: Contraction(self.kr[lane], self.ki[lane]),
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
    fn run(&mut self, steps: usize) -> (usize, [Option<Outcome>; LANES]) {
        const CAP_SQR: f64 = CONTRACTION_CAP * CONTRACTION_CAP;
        const INTERIOR_SQR: f64 = INTERIOR_CONTRACTION * INTERIOR_CONTRACTION;
        let mut done = [None; LANES];
        let mut decided = false;
        // Locals, so the compiler can keep the lanes in registers
        let (cr, ci) = (self.cr, self.ci);
        let (mut zr, mut zi, mut kr, mut ki) = (self.zr, self.zi, self.kr, self.ki);
        let mut taken = 0;
        while taken < steps && !decided {
            let zr2: Lanes = std::array::from_fn(|i| zr[i] * zr[i]);
            let zi2: Lanes = std::array::from_fn(|i| zi[i] * zi[i]);
            let norm_sqr: Lanes = std::array::from_fn(|i| zr2[i] + zi2[i]);
            // As in `Contraction::multiply`
            let (fr, fi): (Lanes, Lanes) = (zr.map(|z| 2.0 * z), zi.map(|z| 2.0 * z));
            let r: Lanes = std::array::from_fn(|i| kr[i] * fr[i] - ki[i] * fi[i]);
            let i: Lanes = std::array::from_fn(|i| kr[i] * fi[i] + ki[i] * fr[i]);
            (kr, ki) = (r, i);
            let size_sqr: Lanes = std::array::from_fn(|i| kr[i] * kr[i] + ki[i] * ki[i]);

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
                            z: (zr[lane], zi[lane]),
                            derivative: (1.0, 0.0),
                        }));
                        decided = true;
                    } else if size_sqr[lane] < INTERIOR_SQR {
                        done[lane] = Some(Outcome::Interior);
                        decided = true;
                    } else if size_sqr[lane] > CAP_SQR {
                        let scale = CONTRACTION_CAP / size_sqr[lane].sqrt();
                        kr[lane] *= scale;
                        ki[lane] *= scale;
                    }
                }
            }

            zi = std::array::from_fn(|i| zr[i] * zi[i] + zi[i] * zr[i] + ci[i]);
            zr = std::array::from_fn(|i| zr2[i] - zi2[i] + cr[i]);
            taken += 1;
        }
        (self.zr, self.zi, self.kr, self.ki) = (zr, zi, kr, ki);
        (taken, done)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::Viewport;
    use crate::render::escape_lanes;

    /// One point by itself, a step at a time.
    fn classify_one(cr: f64, ci: f64, max_iterations: usize) -> Outcome {
        if in_main_cardioid_or_bulb(cr, ci) {
            return Outcome::Interior;
        }
        let (mut zr, mut zi) = (0.0f64, 0.0f64);
        let mut contraction = Contraction::new();
        for n in 0..max_iterations {
            let zr2 = zr * zr;
            let zi2 = zi * zi;
            let norm_sqr = zr2 + zi2;
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Outcome::Escaped(Escape {
                    iterations: n,
                    norm_sqr,
                    z: (zr, zi),
                    derivative: (1.0, 0.0),
                });
            }
            if n > 0 && contraction.multiply((2.0 * zr, 2.0 * zi)) {
                return Outcome::Interior;
            }
            let zi_next = zr * zi + zi * zr + ci;
            zr = zr2 - zi2 + cr;
            zi = zi_next;
        }
        Outcome::Undecided
    }

    fn classify(points: &[(f64, f64)], limits: &[usize]) -> Vec<Outcome> {
        let mut points = Points::direct(points.iter().copied());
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
        for (x, y, size) in [(-0.75, 0.0, 3.0), (-1.249559196, 0.030466443, 1.7e-6)] {
            let points = grid(x, y, size);
            for limit in [0, 1, 2, 300, 6000] {
                let alone: Vec<_> = points
                    .iter()
                    .map(|&(cr, ci)| classify_one(cr, ci, limit))
                    .collect();
                let together = classify(&points, &[limit]);
                assert_eq!(exactly(&together), exactly(&alone), "limit {limit}");
            }
        }
    }

    #[test]
    fn raising_the_limit_matches_starting_over() {
        let points = grid(-1.249559196, 0.030466443, 1.7e-6);
        let raised = classify(&points, &[1500, 6000, 24000]);
        assert_eq!(exactly(&raised), exactly(&classify(&points, &[24000])));

        let deep = Viewport {
            center_x: "-1.24949889563508492587065068503213228909045011806661"
                .parse()
                .unwrap(),
            center_y: "0.03033300303590165779311010118330780526875599532123"
                .parse()
                .unwrap(),
            zoom: 4.7374e16.into(),
        };
        let dendrite = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e12.into(),
        };
        for view in [deep, dendrite] {
            let offsets = grid(0.0, 0.0, view.width().to_f64());
            let orbit = |limit| Arc::new(ReferenceOrbit::compute(&view, limit, 1.0));
            let mut raised = Points::perturbed(orbit(100), offsets.iter().copied());
            raised.follow(100);
            for limit in [1500, 6000, 24000] {
                let orbit = orbit(limit);
                raised = raised.with_orbit(Some(&orbit)).unwrap();
                raised.follow(limit);
                let mut fresh = Points::perturbed(orbit, offsets.iter().copied());
                fresh.follow(limit);
                assert_eq!(exactly(&raised.outcomes), exactly(&fresh.outcomes));
            }
        }
    }

    #[test]
    fn classify_separates_interior_escaping_and_undecided_points() {
        assert!(matches!(classify_one(-0.1, 0.1, 100), Outcome::Interior));
        assert!(matches!(classify_one(-0.12, 0.75, 1000), Outcome::Interior));
        assert!(matches!(classify_one(0.5, 0.5, 1000), Outcome::Escaped(_)));
        assert!(matches!(classify_one(0.2501, 0.0, 100), Outcome::Undecided));
    }

    #[test]
    fn classify_escapes_match_the_renderer() {
        let cr = std::array::from_fn(|lane| -0.7453 + lane as f64 * 1e-4);
        let escapes = escape_lanes::<false>(&cr, &[0.1127; LANES], 2000);
        for (lane, escape) in escapes.iter().enumerate() {
            let classified = match classify_one(cr[lane], 0.1127, 2000) {
                Outcome::Escaped(e) => Some(e.iterations),
                _ => None,
            };
            assert_eq!(classified, escape.map(|e| e.iterations));
        }
    }
}
