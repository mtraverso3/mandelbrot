use crate::bla;
use crate::render::{BASE_VIEW_WIDTH, CYCLE_CHECK_START, ESCAPE_RADIUS_SQR, Escape, Outcome};
use crate::{Coordinate, Viewport};
use num_bigint::BigInt;
use num_traits::ToPrimitive;
use std::sync::Arc;

const GUARD_BITS: u32 = 96;
/// Zooming into a view uses up its orbit's guard bits, down to this many.
const MIN_GUARD_BITS: u32 = 64;
/// How far from a view's center its reference may lie, in view widths. Further out, pixels skip
/// so much less that a new orbit pays for itself.
const MAX_SHIFT: f64 = 0.5;
/// How much further than the view needs an orbit's table reaches once the view has moved, so
/// it also serves the next moves. Tables of up to several times the reach skip just as much.
const SPARE_REACH: f64 = 4.0;
const MAX_SPARE_REACH: f64 = 16.0;
pub(crate) const INTERIOR_CONTRACTION: f64 = 1e-6;
pub(crate) const CONTRACTION_CAP: f64 = 1e100;

/// How far a point has been iterated, to go on from there.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Progress {
    delta: (f64, f64),
    derivative: (f64, f64),
    contraction: Contraction,
    checkpoint: (f64, f64, f64, f64),
    next_checkpoint: usize,
    /// Index into the reference orbit
    m: usize,
    n: usize,
    /// Whether a higher iteration limit can change what became of the point
    open: bool,
}

impl Progress {
    pub(crate) fn start() -> Self {
        Self {
            delta: (0.0, 0.0),
            derivative: (1.0, 0.0),
            contraction: Contraction::new(),
            checkpoint: (f64::NAN, f64::NAN, f64::NAN, f64::NAN),
            next_checkpoint: CYCLE_CHECK_START,
            m: 0,
            n: 0,
            open: true,
        }
    }
}

#[derive(Clone, Debug)]
pub struct ReferenceOrbit {
    center_x: Coordinate,
    center_y: Coordinate,
    max_iterations: usize,
    frac_bits: u32,
    /// The last point, in fixed point with `frac_bits` fractional bits, unless only the
    /// rounded points are known
    last: Option<(BigInt, BigInt)>,
    points: Vec<(f64, f64)>,
    /// The largest offset from the reference that `bla` is valid for
    reach: f64,
    bla: bla::Table,
}

fn max_offset(view: &Viewport, aspect: f64) -> f64 {
    BASE_VIEW_WIDTH / view.zoom * (1.0 + aspect) / 2.0
}

fn zoom_bits(zoom: f64) -> u32 {
    zoom.log2().ceil().max(0.0) as u32
}

pub(crate) fn precision_bits(zoom: f64) -> u32 {
    zoom_bits(zoom) + GUARD_BITS
}

fn has_escaped(points: &[(f64, f64)]) -> bool {
    let (x, y) = points[points.len() - 1];
    x * x + y * y > ESCAPE_RADIUS_SQR
}

impl ReferenceOrbit {
    pub fn compute(view: &Viewport, max_iterations: usize, aspect: f64) -> Self {
        let mut orbit = Self {
            last: Some((BigInt::ZERO, BigInt::ZERO)),
            ..Self::from_points(
                (view.center_x.clone(), view.center_y.clone()),
                precision_bits(view.zoom),
                max_offset(view, aspect),
                0,
                vec![(0.0, 0.0)],
            )
        };
        orbit.extend(max_iterations);
        orbit
    }

    /// An orbit another [`ReferenceOrbit`] computed, given its [`center`](Self::center),
    /// [`frac_bits`](Self::frac_bits), [`reach`](Self::reach) and
    /// [`points_within`](Self::points_within) the limit. It cannot be extended.
    pub fn from_points(
        (center_x, center_y): (Coordinate, Coordinate),
        frac_bits: u32,
        reach: f64,
        max_iterations: usize,
        points: Vec<(f64, f64)>,
    ) -> Self {
        Self {
            center_x,
            center_y,
            max_iterations,
            frac_bits,
            last: None,
            bla: bla::Table::new(&points, reach),
            points,
            reach,
        }
    }

    /// The same orbit followed up to a higher iteration limit, if its exact state is known.
    fn extended(&self, max_iterations: usize) -> Option<Self> {
        self.last.as_ref()?;
        let mut orbit = self.clone();
        orbit.extend(max_iterations);
        Some(orbit)
    }

    fn extend(&mut self, max_iterations: usize) {
        let Some((zr, zi)) = &mut self.last else {
            return;
        };
        let frac_bits = self.frac_bits;
        let shift = frac_bits as usize;
        let cr = self.center_x.to_fixed(frac_bits);
        let ci = self.center_y.to_fixed(frac_bits);
        self.points
            .reserve_exact((max_iterations + 1).saturating_sub(self.points.len()));
        while self.points.len() <= max_iterations && !has_escaped(&self.points) {
            let zr2 = (&*zr * &*zr) >> shift;
            let zi2 = (&*zi * &*zi) >> shift;
            let zri = (&*zr * &*zi) >> (shift - 1);
            *zr = zr2 - zi2 + &cr;
            *zi = zri + &ci;
            self.points
                .push((fixed_to_f64(zr, frac_bits), fixed_to_f64(zi, frac_bits)));
        }
        self.max_iterations = max_iterations;
        self.bla.extend(&self.points, self.reach);
    }

    /// The same orbit with a table for offsets up to `reach`.
    fn reaching(&self, reach: f64) -> Self {
        Self {
            last: self.last.clone(),
            ..Self::from_points(
                (self.center_x.clone(), self.center_y.clone()),
                self.frac_bits,
                reach,
                self.max_iterations,
                self.points.clone(),
            )
        }
    }

    /// This orbit, extended or with another table if need be, unless `view` is too far from it
    /// or too deep.
    pub fn serving(
        self: &Arc<Self>,
        view: &Viewport,
        max_iterations: usize,
        aspect: f64,
    ) -> Option<Arc<Self>> {
        if self.frac_bits < zoom_bits(view.zoom) + MIN_GUARD_BITS {
            return None;
        }
        let (dx, dy) = self.offset_of(view);
        let shift = dx.hypot(dy);
        if shift > MAX_SHIFT * BASE_VIEW_WIDTH / view.zoom {
            return None;
        }
        let mut orbit = self.clone();
        if orbit.max_iterations < max_iterations {
            orbit = Arc::new(orbit.extended(max_iterations)?);
        }
        let needed = max_offset(view, aspect) + shift;
        if !(needed..=needed * MAX_SPARE_REACH).contains(&orbit.reach) {
            orbit = Arc::new(orbit.reaching(needed * SPARE_REACH));
        }
        Some(orbit)
    }

    /// The center of `view`, relative to the reference point.
    pub(crate) fn offset_of(&self, view: &Viewport) -> (f64, f64) {
        (
            view.center_x.difference(&self.center_x),
            view.center_y.difference(&self.center_y),
        )
    }

    /// The reference point.
    pub fn center(&self) -> (&Coordinate, &Coordinate) {
        (&self.center_x, &self.center_y)
    }

    pub fn frac_bits(&self) -> u32 {
        self.frac_bits
    }

    pub fn reach(&self) -> f64 {
        self.reach
    }

    pub fn len(&self) -> usize {
        self.points.len()
    }

    pub fn is_empty(&self) -> bool {
        self.points.is_empty()
    }

    /// The points that renders with this iteration limit use.
    pub fn points_within(&self, max_iterations: usize) -> &[(f64, f64)] {
        &self.points[..self.points.len().min(max_iterations.saturating_add(1))]
    }

    #[cfg(feature = "gpu")]
    pub(crate) fn bla(&self) -> &bla::Table {
        &self.bla
    }

    pub(crate) fn escape<const TRACK_DERIVATIVE: bool>(
        &self,
        dcr: f64,
        dci: f64,
        max_iterations: usize,
    ) -> Option<Escape> {
        let start = &mut Progress::start();
        match self.iterate::<TRACK_DERIVATIVE, true, false>(start, dcr, dci, max_iterations) {
            Outcome::Escaped(escape) => Some(escape),
            _ => None,
        }
    }

    #[cfg(all(test, feature = "gpu"))]
    pub(crate) fn escape_unskipped(
        &self,
        dcr: f64,
        dci: f64,
        max_iterations: usize,
    ) -> Option<usize> {
        let start = &mut Progress::start();
        match self.iterate::<false, false, false>(start, dcr, dci, max_iterations) {
            Outcome::Escaped(escape) => Some(escape.iterations),
            _ => None,
        }
    }

    /// What becomes of a point by `max_iterations`, going on from `progress`. Also returns where a
    /// higher limit has to go on from for exactly the outcome it would have from the start, if
    /// it can change the outcome.
    pub(crate) fn classify(
        &self,
        mut progress: Progress,
        dcr: f64,
        dci: f64,
        max_iterations: usize,
    ) -> (Outcome, Option<Progress>) {
        progress.open = false;
        let outcome = self.iterate::<false, true, true>(&mut progress, dcr, dci, max_iterations);
        (outcome, progress.open.then_some(progress))
    }

    /// Whether progress made with `other` holds with this orbit, which may go on further.
    pub(crate) fn continues(&self, other: &Self) -> bool {
        self.center() == other.center()
            && self.frac_bits == other.frac_bits
            && self.reach == other.reach
            && self.points.len() >= other.points.len()
    }

    fn iterate<const TRACK_DERIVATIVE: bool, const SKIP: bool, const DETECT_INTERIOR: bool>(
        &self,
        progress: &mut Progress,
        dcr: f64,
        dci: f64,
        max_iterations: usize,
    ) -> Outcome {
        let orbit = &self.points;
        let last = orbit.len() - 1;
        let Progress {
            delta: (mut dr, mut di),
            derivative: (mut der_r, mut der_i),
            mut contraction,
            mut checkpoint,
            mut next_checkpoint,
            mut m,
            mut n,
            ..
        } = *progress;
        let grows = DETECT_INTERIOR && !has_escaped(orbit);
        macro_rules! save {
            () => {
                *progress = Progress {
                    delta: (dr, di),
                    derivative: (der_r, der_i),
                    contraction,
                    checkpoint,
                    next_checkpoint,
                    m,
                    n,
                    open: true,
                }
            };
        }

        while n < max_iterations {
            let skip = SKIP
                .then(|| self.bla.lookup(m, dr * dr + di * di, max_iterations - n))
                .flatten();
            if DETECT_INTERIOR && !progress.open {
                let length = skip.map_or(0, |(_, length)| length);
                if self.bla.cut_short(m, dr * dr + di * di, length, grows) {
                    save!();
                }
            }
            if let Some((step, length)) = skip {
                (dr, di) = (
                    step.a.0 * dr - step.a.1 * di + step.b.0 * dcr - step.b.1 * dci,
                    step.a.0 * di + step.a.1 * dr + step.b.0 * dci + step.b.1 * dcr,
                );
                if TRACK_DERIVATIVE {
                    (der_r, der_i) = (
                        step.a.0 * der_r - step.a.1 * der_i + step.b.0,
                        step.a.0 * der_i + step.a.1 * der_r + step.b.1,
                    );
                }
                if DETECT_INTERIOR && contraction.multiply(step.a) {
                    return Outcome::Interior;
                }
                m += length;
                n += length;
                continue;
            }

            let (ref_r, ref_i) = orbit[m];
            let zr = ref_r + dr;
            let zi = ref_i + di;
            let norm_sqr = zr * zr + zi * zi;
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Outcome::Escaped(Escape {
                    iterations: n,
                    norm_sqr,
                    z: (zr, zi),
                    derivative: (der_r, der_i),
                });
            }
            if DETECT_INTERIOR && n > 0 && contraction.multiply((2.0 * zr, 2.0 * zi)) {
                return Outcome::Interior;
            }
            // An exactly repeated state means the orbit is periodic and can never escape
            let state = (ref_r, ref_i, dr, di);
            if state == checkpoint {
                return Outcome::Interior;
            }
            if n >= next_checkpoint {
                checkpoint = state;
                next_checkpoint *= 2;
            }
            if TRACK_DERIVATIVE {
                let (d2r, d2i) = (der_r * 2.0, der_i * 2.0);
                (der_r, der_i) = (d2r * zr - d2i * zi + 1.0, d2r * zi + d2i * zr);
            }

            // Rebasing onto the start of the orbit avoids glitches with a single reference
            if m == last || norm_sqr < dr * dr + di * di {
                (dr, di) = (zr, zi);
                m = 0;
            }
            let (ref_r, ref_i) = orbit[m];
            (dr, di) = (
                2.0 * (ref_r * dr - ref_i * di) + (dr * dr - di * di) + dcr,
                2.0 * (ref_r * di + ref_i * dr) + 2.0 * dr * di + dci,
            );
            m += 1;
            n += 1;
        }
        if DETECT_INTERIOR && !progress.open {
            save!();
        }
        Outcome::Undecided
    }
}

/// The product of 2z along an orbit, from z_1: it shrinks towards zero only when the orbit is
/// drawn into an attracting cycle, i.e. the point is inside the set.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Contraction(pub(crate) f64, pub(crate) f64);

impl Contraction {
    pub(crate) fn new() -> Self {
        Self(1.0, 0.0)
    }

    /// Multiplies in `factor`, returning whether the orbit is now known to be interior.
    pub(crate) fn multiply(&mut self, factor: (f64, f64)) -> bool {
        let (r, i) = (
            self.0 * factor.0 - self.1 * factor.1,
            self.0 * factor.1 + self.1 * factor.0,
        );
        let norm_sqr = r * r + i * i;
        let scale = if norm_sqr > CONTRACTION_CAP * CONTRACTION_CAP {
            CONTRACTION_CAP / norm_sqr.sqrt()
        } else {
            1.0
        };
        (self.0, self.1) = (r * scale, i * scale);
        norm_sqr < INTERIOR_CONTRACTION * INTERIOR_CONTRACTION
    }
}

pub(crate) fn fixed_to_f64(value: &BigInt, frac_bits: u32) -> f64 {
    let shift = value.bits().saturating_sub(64);
    let top = (value >> shift as usize)
        .to_f64()
        .expect("64-bit values fit in f64");
    let exponent = shift as i32 - frac_bits as i32;
    top * 2f64.powi(exponent / 2) * 2f64.powi(exponent - exponent / 2)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn iterations(outcome: Outcome) -> Option<usize> {
        match outcome {
            Outcome::Escaped(escape) => Some(escape.iterations),
            _ => None,
        }
    }

    fn exact_escape(view: &Viewport, dx: f64, dy: f64, max_iterations: usize) -> Option<usize> {
        let frac_bits = precision_bits(view.zoom) + 64;
        let scale = (view.zoom.log10() as u32) + 40;
        let cr = view.center_x.offset(dx, scale).to_fixed(frac_bits);
        let ci = view.center_y.offset(dy, scale).to_fixed(frac_bits);
        let shift = frac_bits as usize;
        let (mut zr, mut zi) = (BigInt::ZERO, BigInt::ZERO);
        for n in 0..max_iterations {
            let (r, i) = (fixed_to_f64(&zr, frac_bits), fixed_to_f64(&zi, frac_bits));
            if r * r + i * i > ESCAPE_RADIUS_SQR {
                return Some(n);
            }
            let zri = (&zr * &zi) >> (shift - 1);
            zr = ((&zr * &zr) >> shift) - ((&zi * &zi) >> shift) + &cr;
            zi = zri + &ci;
        }
        None
    }

    fn assert_matches_exact(
        view: &Viewport,
        size: usize,
        max_iterations: usize,
        max_skip_mismatches: usize,
    ) {
        let orbit = ReferenceOrbit::compute(view, max_iterations, 1.0);
        let pixel = 3.0 / view.zoom / size as f64;
        let mut distinct = std::collections::HashSet::new();
        let mut skip_mismatches = 0;
        for y in 0..size {
            for x in 0..size {
                let dx = (x as f64 - size as f64 / 2.0) * pixel;
                let dy = (y as f64 - size as f64 / 2.0) * pixel;
                let exact = exact_escape(view, dx, dy, max_iterations);
                let plain = iterations(orbit.iterate::<true, false, false>(
                    &mut Progress::start(),
                    dx,
                    dy,
                    max_iterations,
                ));
                let skipped = iterations(orbit.iterate::<true, true, false>(
                    &mut Progress::start(),
                    dx,
                    dy,
                    max_iterations,
                ));
                assert_eq!(plain, exact, "pixel ({x}, {y})");
                if let (Outcome::Interior, _) =
                    orbit.classify(Progress::start(), dx, dy, max_iterations)
                {
                    assert_eq!(
                        exact, None,
                        "pixel ({x}, {y}) wrongly classified as interior"
                    );
                }
                skip_mismatches += (skipped != exact) as usize;
                distinct.insert(exact);
            }
        }
        eprintln!(
            "zoom {:e}: {skip_mismatches}/{} skipped mismatches",
            view.zoom,
            size * size
        );
        assert!(
            skip_mismatches <= max_skip_mismatches,
            "{skip_mismatches} pixels changed by skipping"
        );
        assert!(distinct.len() > 1, "grid should not be uniform");
    }

    #[test]
    fn matches_exact_iteration_at_deep_zoom() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e30,
        };
        assert_matches_exact(&view, 24, 3000, 0);
    }

    #[test]
    fn matches_exact_iteration_at_extreme_zoom() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e100,
        };
        assert_matches_exact(&view, 16, 3000, 0);
    }

    #[test]
    fn matches_exact_iteration_when_reference_escapes_early() {
        // Just outside the cardioid cusp, the reference escapes first and pixels must rebase
        let view = Viewport {
            center_x: "0.2501".parse().unwrap(),
            center_y: "0".parse().unwrap(),
            zoom: 1e3,
        };
        assert!(ReferenceOrbit::compute(&view, 2000, 1.0).len() < 2000);
        assert_matches_exact(&view, 24, 2000, 0);
    }

    #[test]
    fn matches_exact_iteration_near_minibrot() {
        let view = Viewport::from_f64(-1.249559196, 0.030466443, 1.73e6);
        assert_matches_exact(&view, 24, 1500, 576 / 100);
    }

    #[test]
    fn repeating_orbits_stop_early_without_the_contraction_test() {
        let view = Viewport {
            center_x: "-1.75487766624669276004950889635852869189460661777279"
                .parse()
                .unwrap(),
            center_y: "0".parse().unwrap(),
            zoom: 1e12,
        };
        let orbit = ReferenceOrbit::compute(&view, 20000, 1.0);
        let outcome =
            orbit.iterate::<true, true, false>(&mut Progress::start(), 1e-13, -2e-13, 20000);
        assert!(matches!(outcome, Outcome::Interior));
    }

    #[test]
    fn fixed_point_converts_to_nearest_f64() {
        assert_eq!(fixed_to_f64(&BigInt::from(3), 1), 1.5);
        assert_eq!(fixed_to_f64(&BigInt::from(-3), 2), -0.75);
        let third = (BigInt::from(1) << 300usize) / 3;
        assert!((fixed_to_f64(&third, 300) - 1.0 / 3.0).abs() < 1e-16);
    }

    #[test]
    fn orbit_of_interior_point_runs_to_the_limit() {
        let orbit = ReferenceOrbit::compute(&Viewport::from_f64(-0.1, 0.1, 1e12), 500, 1.0);
        assert_eq!(orbit.len(), 501);
    }

    #[test]
    fn orbit_of_exterior_point_stops_after_escaping() {
        let orbit = ReferenceOrbit::compute(&Viewport::from_f64(0.5, 0.5, 1e12), 500, 1.0);
        assert!(orbit.len() < 20);
        let (x, y) = orbit.points[orbit.len() - 1];
        assert!(x * x + y * y > ESCAPE_RADIUS_SQR);
    }

    fn seahorse(zoom: f64) -> Viewport {
        Viewport {
            center_x: "-1.24949889563508492587065068503213228909045011806661"
                .parse()
                .unwrap(),
            center_y: "0.03033300303590165779311010118330780526875599532123"
                .parse()
                .unwrap(),
            zoom,
        }
    }

    #[test]
    fn serves_nearby_views_with_the_same_points() {
        let view = seahorse(1e16);
        let width = BASE_VIEW_WIDTH / view.zoom;
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 500, 1.0));
        let serving = |view: &Viewport, aspect| orbit.serving(view, 500, aspect);

        assert!(Arc::ptr_eq(&serving(&view, 1.0).unwrap(), &orbit));
        assert!(Arc::ptr_eq(&serving(&view, 0.5).unwrap(), &orbit));
        assert!(Arc::ptr_eq(
            &orbit.serving(&view, 200, 1.0).unwrap(),
            &orbit
        ));

        let moved = serving(&view.pan(width / 3.0, -width / 5.0), 1.0).unwrap();
        assert_eq!(moved.points, orbit.points);
        assert_eq!(moved.last, orbit.last);
        assert!(moved.reach > orbit.reach);
        let further = view.pan(-width / 3.0, width / 3.0);
        assert!(Arc::ptr_eq(
            &moved.serving(&further, 500, 1.0).unwrap(),
            &moved
        ));
        let deeper = moved
            .serving(&view.zoom_at(0.0, 0.0, 1e6), 500, 1.0)
            .unwrap();
        assert_eq!(deeper.points, orbit.points);
        assert!(deeper.reach < orbit.reach);

        assert!(serving(&view.pan(0.6 * width, 0.0), 1.0).is_none());
        assert!(serving(&seahorse(1e40), 1.0).is_none());
        assert!(serving(&view.zoom_at(width / 2.0, 0.0, 100.0), 1.0).is_none());
    }

    #[test]
    fn matches_exact_iteration_from_a_nearby_reference() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e30,
        };
        let width = BASE_VIEW_WIDTH / view.zoom;
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 3000, 1.0));
        for moved in [
            view.pan(width / 3.0, width / 5.0),
            view.pan(-0.45 * width, 0.1 * width),
            view.zoom_at(width / 5.0, 0.0, 2.5),
        ] {
            let orbit = orbit.serving(&moved, 3000, 1.0).unwrap();
            let (dx, dy) = orbit.offset_of(&moved);
            let pixel = BASE_VIEW_WIDTH / moved.zoom / 16.0;
            for i in 0..256 {
                let x = (i % 16) as f64 * pixel - 8.0 * pixel;
                let y = (i / 16) as f64 * pixel - 8.0 * pixel;
                let actual = iterations(orbit.iterate::<true, true, false>(
                    &mut Progress::start(),
                    dx + x,
                    dy + y,
                    3000,
                ));
                assert_eq!(actual, exact_escape(&moved, x, y, 3000), "pixel {i}");
            }
        }
    }

    #[test]
    fn an_extended_orbit_equals_one_computed_directly() {
        for (x, y) in [(-0.1, 0.1), (-1.2494989, 0.030333), (0.2501, 0.0)] {
            let view = Viewport::from_f64(x, y, 1e12);
            let short = ReferenceOrbit::compute(&view, 200, 1.0);
            let extended = short.extended(700).unwrap().extended(3000).unwrap();
            let direct = ReferenceOrbit::compute(&view, 3000, 1.0);
            assert_eq!(extended.points, direct.points);
            assert_eq!(extended.last, direct.last);
            assert_eq!(extended.bla, direct.bla);
            assert_eq!(extended.max_iterations, 3000);
        }
    }

    #[test]
    fn an_orbit_rebuilt_from_its_points_equals_the_original() {
        let view = seahorse(1e12);
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 3000, 0.5));
        let rebuilt = Arc::new(ReferenceOrbit::from_points(
            (view.center_x.clone(), view.center_y.clone()),
            orbit.frac_bits,
            orbit.reach,
            3000,
            orbit.points.clone(),
        ));
        assert_eq!(rebuilt.points, orbit.points);
        assert_eq!(rebuilt.bla, orbit.bla);
        assert!(rebuilt.serving(&view, 3000, 0.5).is_some());
        assert!(rebuilt.serving(&view, 4000, 0.5).is_none());
    }
}
