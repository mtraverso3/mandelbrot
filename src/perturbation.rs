use crate::bla::{AnyTable, Skip, Tabled};
#[cfg(feature = "gpu")]
use crate::bla::{LinearTable, Step, Table};
use crate::deep::{Big, with_shared_exponent};
#[cfg(feature = "gpu")]
use crate::formula::Mandelbrot;
use crate::formula::{Complex, Linear, Map, Matrix, with_map};
use crate::render::{CYCLE_CHECK_START, ESCAPE_RADIUS_SQR, Escape, Outcome};
use crate::scaled::Scaled;
use crate::{Coordinate, Formula, Viewport, Zoom};
use num_bigint::BigInt;
use num_traits::ToPrimitive;
use std::sync::{Arc, OnceLock};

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

/// How far a point has been iterated, to go on from there, but for its derivative.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Progress {
    delta: (f64, f64),
    contraction: Matrix,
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
            contraction: Matrix::ONE,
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
    formula: Formula,
    center_x: Coordinate,
    center_y: Coordinate,
    frac_bits: u32,
    /// The last point, in fixed point with `frac_bits` fractional bits, unless only the
    /// rounded points are known
    last: Option<(BigInt, BigInt)>,
    /// They end early where the orbit escapes or closes: see [`closes`](Self::closes)
    points: Vec<(f64, f64)>,
    /// The points that f64 cannot hold, or not all of, by their indices
    tiny: Vec<TinyPoint>,
    /// The derivative of the last point by c
    slope: Big<Matrix>,
    /// The largest offset from the reference that the tables are valid for
    reach: f64,
    /// The table, once something needs it
    skips: OnceLock<AnyTable>,
    #[cfg(feature = "gpu")]
    linear_skips: OnceLock<Table<Step<Complex>>>,
}

/// A point of an orbit that is too close to 0 for f64, as a mantissa and an exponent of 2 for
/// either part.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct TinyPoint {
    pub index: usize,
    pub x: (f64, i32),
    pub y: (f64, i32),
}

/// Tables reach at least this far, which costs deeper views nothing.
const MIN_REACH: f64 = 1e-250;
/// Points smaller than this are kept in full.
const TINY: f64 = 1e-150;

/// The largest offset of a pixel from the center of `view`.
fn view_reach(view: &Viewport, aspect: f64) -> Scaled {
    view.width() * Scaled::from((1.0 + aspect) / 2.0)
}

/// How far a table has to reach for offsets up to `farthest`.
fn table_reach(farthest: Scaled) -> f64 {
    farthest.to_f64().max(MIN_REACH)
}

fn zoom_bits(zoom: Zoom) -> u32 {
    zoom.log2().ceil().max(0.0) as u32
}

pub(crate) fn precision_bits(zoom: Zoom) -> u32 {
    zoom_bits(zoom) + GUARD_BITS
}

fn has_escaped(points: &[(f64, f64)]) -> bool {
    let (x, y) = points[points.len() - 1];
    x * x + y * y > ESCAPE_RADIUS_SQR
}

impl ReferenceOrbit {
    pub fn compute(view: &Viewport, max_iterations: usize, aspect: f64) -> Self {
        let farthest = view_reach(view, aspect);
        let mut orbit = Self {
            last: Some((BigInt::ZERO, BigInt::ZERO)),
            ..Self::from_points(
                view.formula,
                (view.center_x.clone(), view.center_y.clone()),
                precision_bits(view.zoom),
                table_reach(farthest),
                vec![(0.0, 0.0)],
                Vec::new(),
            )
        };
        orbit.extend(max_iterations, farthest);
        orbit
    }

    /// An orbit another [`ReferenceOrbit`] computed, given its [`center`](Self::center),
    /// [`frac_bits`](Self::frac_bits), [`reach`](Self::reach) and
    /// [`points_within`](Self::points_within) a limit and
    /// [`tiny_points_within`](Self::tiny_points_within). It cannot be extended.
    pub fn from_points(
        formula: Formula,
        (center_x, center_y): (Coordinate, Coordinate),
        frac_bits: u32,
        reach: f64,
        points: Vec<(f64, f64)>,
        tiny: Vec<TinyPoint>,
    ) -> Self {
        let mut orbit = Self {
            formula,
            slope: Big::new(Matrix::ZERO, 0),
            center_x,
            center_y,
            frac_bits,
            last: None,
            points,
            tiny,
            reach,
            skips: OnceLock::new(),
            #[cfg(feature = "gpu")]
            linear_skips: OnceLock::new(),
        };
        for m in 0..orbit.points.len() - 1 {
            orbit.slope = orbit.next_slope(m);
        }
        orbit
    }

    /// The derivative by c of the point after z_m, whose own is `slope`.
    fn next_slope(&self, m: usize) -> Big<Matrix> {
        let (z, exponent) = with_shared_exponent(self.point(m));
        let step = with_map!(self.formula, M => M::slope(z).matrix());
        self.slope
            .then(step, exponent)
            .plus(Big::new(Matrix::ONE, 0))
    }

    /// Whether the last point is so close to 0 that a point within `reach` of the reference gets
    /// there exactly, as the center of a minibrot does after each of its periods.
    ///
    /// Pixels rebase onto the start of the orbit at its end. Here that rounds them by no more
    /// than moving them by a rounding error of `reach` would, and hardly any skip leads past
    /// such a point, so one period serves as well as an orbit up to the limit.
    fn closes(&self, reach: Scaled) -> bool {
        if self.points.len() == 1 {
            return false;
        }
        let (x, y) = self.point(self.points.len() - 1);
        let spread = self.slope.least_stretch() * reach;
        x * x + y * y <= spread * spread
    }

    /// Whether pixels up to `reach` away can be followed up to `max_iterations`.
    fn suffices(&self, max_iterations: usize, reach: Scaled) -> bool {
        self.points.len() > max_iterations || has_escaped(&self.points) || self.closes(reach)
    }

    /// Whether the orbit would be longer with a higher limit.
    fn may_grow(&self) -> bool {
        !self.suffices(usize::MAX, self.reach.into())
    }

    /// The same orbit followed until it [`suffices`](Self::suffices), if its exact state is
    /// known.
    fn extended(&self, max_iterations: usize, reach: Scaled) -> Option<Self> {
        self.last.as_ref()?;
        let mut orbit = self.clone();
        orbit.extend(max_iterations, reach);
        Some(orbit)
    }

    fn extend(&mut self, max_iterations: usize, reach: Scaled) {
        let Some((mut zr, mut zi)) = self.last.take() else {
            return;
        };
        let frac_bits = self.frac_bits;
        let shift = frac_bits as usize;
        let (real, imaginary) = self.formula.folds();
        let cr = self.center_x.to_fixed(frac_bits);
        let ci = self.center_y.to_fixed(frac_bits);
        while !self.suffices(max_iterations, reach) {
            self.slope = self.next_slope(self.points.len() - 1);
            let zr2 = (&zr * &zr) >> shift;
            let zi2 = (&zi * &zi) >> shift;
            let zri = (&zr * &zi) >> (shift - 1);
            zr = real.apply_exact(zr2 - zi2) + &cr;
            zi = imaginary.apply_exact(zri) + &ci;
            let (x, y) = (fixed_to_f64(&zr, frac_bits), fixed_to_f64(&zi, frac_bits));
            // Folds also depend on the sign of the smaller part
            let is_tiny = |part: f64| part.abs() < TINY;
            let folds = self.formula != Formula::Mandelbrot;
            if is_tiny(x) && is_tiny(y) || folds && (is_tiny(x) || is_tiny(y)) {
                let part = |fixed: &BigInt| Scaled::from_fixed(fixed, frac_bits).parts();
                self.tiny.push(TinyPoint {
                    index: self.points.len(),
                    x: part(&zr),
                    y: part(&zi),
                });
            }
            self.points.push((x, y));
        }
        self.last = Some((zr, zi));
        if let Some(skips) = self.skips.get_mut() {
            skips.extend(self.formula, &self.points, self.reach);
        }
        #[cfg(feature = "gpu")]
        if let Some(skips) = self.linear_skips.get_mut() {
            skips.extend::<Mandelbrot>(&self.points, self.reach);
        }
    }

    /// The same orbit with a table for offsets up to `reach`.
    fn reaching(&self, reach: f64) -> Self {
        Self {
            formula: self.formula,
            center_x: self.center_x.clone(),
            center_y: self.center_y.clone(),
            frac_bits: self.frac_bits,
            last: self.last.clone(),
            points: self.points.clone(),
            tiny: self.tiny.clone(),
            slope: self.slope,
            reach,
            skips: OnceLock::new(),
            #[cfg(feature = "gpu")]
            linear_skips: OnceLock::new(),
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
        if self.formula != view.formula || self.frac_bits < zoom_bits(view.zoom) + MIN_GUARD_BITS {
            return None;
        }
        let (dx, dy) = self.offset_of(view);
        let width = view.width();
        let shift = (dx / width).to_f64().hypot((dy / width).to_f64());
        if shift > MAX_SHIFT {
            return None;
        }
        let farthest = view_reach(view, aspect) + width * Scaled::from(shift);
        let mut orbit = self.clone();
        if !orbit.suffices(max_iterations, farthest) {
            orbit = Arc::new(orbit.extended(max_iterations, farthest)?);
        }
        let needed = table_reach(farthest);
        if !(needed..=needed * MAX_SPARE_REACH).contains(&orbit.reach) {
            orbit = Arc::new(orbit.reaching(needed * SPARE_REACH));
        }
        Some(orbit)
    }

    /// The center of `view`, relative to the reference point.
    pub(crate) fn offset_of(&self, view: &Viewport) -> (Scaled, Scaled) {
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

    /// The points among [`Self::points_within`] this limit that f64 cannot hold.
    pub fn tiny_points_within(&self, max_iterations: usize) -> &[TinyPoint] {
        let end = self
            .tiny
            .partition_point(|point| point.index <= max_iterations);
        &self.tiny[..end]
    }

    /// The point z_m in full.
    pub(crate) fn point(&self, m: usize) -> (Scaled, Scaled) {
        match self.tiny.binary_search_by_key(&m, |point| point.index) {
            Ok(at) => {
                let TinyPoint { x, y, .. } = self.tiny[at];
                (Scaled::new(x.0, x.1), Scaled::new(y.0, y.1))
            }
            Err(_) => (self.points[m].0.into(), self.points[m].1.into()),
        }
    }

    pub(crate) fn formula(&self) -> Formula {
        self.formula
    }

    pub(crate) fn skips(&self) -> &AnyTable {
        self.skips.get_or_init(|| {
            let mut skips = AnyTable::new(self.formula);
            skips.extend(self.formula, &self.points, self.reach);
            skips
        })
    }

    #[cfg(feature = "gpu")]
    pub(crate) fn linear_skips(&self) -> LinearTable<'_> {
        if self.formula != Formula::Mandelbrot {
            return LinearTable::Matrix(Tabled::table(self.skips()));
        }
        LinearTable::Complex(self.linear_skips.get_or_init(|| {
            let mut skips = Table::new();
            skips.extend::<Mandelbrot>(&self.points, self.reach);
            skips
        }))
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

    /// [`Self::escape`] in units of 2^`unit`, also for the gradient.
    pub(crate) fn escape_in_units<const TRACK_DERIVATIVE: bool>(
        &self,
        (dcr, dci): Complex,
        unit: i32,
        max_iterations: usize,
    ) -> Option<Escape> {
        if unit == 0 {
            return self.escape::<TRACK_DERIVATIVE>(dcr, dci, max_iterations);
        }
        match self.follow_deep::<TRACK_DERIVATIVE, false>((dcr, dci), unit, max_iterations) {
            Outcome::Escaped(escape) => Some(escape),
            _ => None,
        }
    }

    #[cfg(all(test, feature = "gpu"))]
    pub(crate) fn escape_unskipped(
        &self,
        dc: Complex,
        unit: i32,
        max_iterations: usize,
    ) -> Option<usize> {
        let start = &mut Progress::start();
        let outcome = if unit == 0 {
            self.iterate::<false, false, false>(start, dc.0, dc.1, max_iterations)
        } else {
            self.follow_unskipped(dc, unit, max_iterations)
        };
        match outcome {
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
            && (self.points.len() == other.points.len()
                || self.points.len() > other.points.len() && other.may_grow())
    }

    fn iterate<const TRACK_DERIVATIVE: bool, const SKIP: bool, const DETECT_INTERIOR: bool>(
        &self,
        progress: &mut Progress,
        dcr: f64,
        dci: f64,
        max_iterations: usize,
    ) -> Outcome {
        with_map!(self.formula, M => self
            .iterate_map::<M, TRACK_DERIVATIVE, SKIP, DETECT_INTERIOR>(progress, (dcr, dci), max_iterations))
    }

    fn iterate_map<
        M: Map,
        const TRACK_DERIVATIVE: bool,
        const SKIP: bool,
        const DETECT_INTERIOR: bool,
    >(
        &self,
        progress: &mut Progress,
        dc: Complex,
        max_iterations: usize,
    ) -> Outcome {
        let table = M::Skip::table(self.skips());
        let orbit = &self.points;
        let last = orbit.len() - 1;
        let Progress {
            delta: (mut dr, mut di),
            mut checkpoint,
            mut next_checkpoint,
            mut m,
            mut n,
            ..
        } = *progress;
        let mut derivative = M::Linear::ONE;
        let mut contraction = Contraction(M::Linear::from_matrix(progress.contraction));
        let grows = DETECT_INTERIOR && self.may_grow();
        macro_rules! save {
            () => {
                *progress = Progress {
                    delta: (dr, di),
                    contraction: contraction.0.matrix(),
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
                .then(|| table.lookup(m, dr * dr + di * di, max_iterations - n))
                .flatten();
            if DETECT_INTERIOR && !progress.open {
                let length = skip.map_or(0, |(_, length)| length);
                if table.cut_short(m, dr * dr + di * di, length, grows) {
                    save!();
                }
            }
            if let Some((skip, length)) = skip {
                let step = skip.linear();
                let linear = step.a.apply((dr, di));
                (dr, di) = skip.bent(linear).plus(step.b.apply(dc));
                if TRACK_DERIVATIVE {
                    derivative = skip.slope(linear).after(derivative).plus(step.b);
                }
                if DETECT_INTERIOR && contraction.multiply(skip.slope(linear)) {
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
                    gradient: derivative.gradient((zr, zi)),
                });
            }
            if DETECT_INTERIOR && n > 0 && contraction.multiply(M::slope((zr, zi))) {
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
                derivative = M::slope((zr, zi)).after(derivative).plus(Linear::ONE);
            }

            // Rebasing onto the start of the orbit avoids glitches with a single reference
            if m == last || norm_sqr < dr * dr + di * di {
                (dr, di) = (zr, zi);
                m = 0;
            }
            (dr, di) = M::step(orbit[m], (dr, di)).plus(dc);
            m += 1;
            n += 1;
        }
        if DETECT_INTERIOR && !progress.open {
            save!();
        }
        Outcome::Undecided
    }
}

/// The product of the slopes along an orbit, from z_1: it shrinks towards zero only when the
/// orbit is drawn into an attracting cycle, i.e. the point is inside the set.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Contraction<L>(pub(crate) L);

impl<L: Linear> Contraction<L> {
    /// Multiplies in the slope of the next step, returning whether the orbit is now known to be
    /// interior.
    pub(crate) fn multiply(&mut self, slope: L) -> bool {
        let product = slope.after(self.0);
        let norm_sqr = product.norm_sqr();
        let scale = if norm_sqr > CONTRACTION_CAP * CONTRACTION_CAP {
            // Not the root of the square, which is infinite for skips past zoom 1e155
            CONTRACTION_CAP / product.norm()
        } else {
            1.0
        };
        self.0 = product.scale(scale);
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

/// How long the point that far from the center of `view` takes to escape, in fixed point.
#[cfg(test)]
pub(crate) fn exact_escape(
    view: &Viewport,
    dx: impl Into<Scaled>,
    dy: impl Into<Scaled>,
    max_iterations: usize,
) -> Option<usize> {
    let frac_bits = precision_bits(view.zoom) + 64;
    let scale = (view.zoom.scaled().log10() as u32) + 40;
    let cr = view.center_x.offset(dx.into(), scale).to_fixed(frac_bits);
    let ci = view.center_y.offset(dy.into(), scale).to_fixed(frac_bits);
    let shift = frac_bits as usize;
    let (real, imaginary) = view.formula.folds();
    let (mut zr, mut zi) = (BigInt::ZERO, BigInt::ZERO);
    for n in 0..max_iterations {
        let (r, i) = (fixed_to_f64(&zr, frac_bits), fixed_to_f64(&zi, frac_bits));
        if r * r + i * i > ESCAPE_RADIUS_SQR {
            return Some(n);
        }
        let zri = (&zr * &zi) >> (shift - 1);
        zr = real.apply_exact(((&zr * &zr) >> shift) - ((&zi * &zi) >> shift)) + &cr;
        zi = imaginary.apply_exact(zri) + &ci;
    }
    None
}

/// Points on the edge of each folded set, precise enough for zooms up to 1e45.
#[cfg(test)]
pub(crate) const DEEP_FOLDED: [(Formula, &str, &str); 4] = [
    (
        Formula::BurningShip,
        "-1.7493678091167193217733933634275980622151612325282980201",
        "-0.0062096834632717408110531122046844180263240240845342392",
    ),
    (
        Formula::Tricorn,
        "-1.1562688646647166385781065837295613083056012747296544698",
        "0.0759941236487618643159279563737639451647292452336857477",
    ),
    (
        Formula::Celtic,
        "-1.2733292962590813723264704787758355932258125669308039498",
        "-0.2091770901595274329269125795254851123795345490347035375",
    ),
    (
        Formula::Buffalo,
        "-1.1872171242324192662514086453322970657924843638573561459",
        "0.0494905777876486610892099184938832585923840450599786001",
    ),
];

#[cfg(test)]
mod tests {
    use super::*;

    fn iterations(outcome: Outcome) -> Option<usize> {
        match outcome {
            Outcome::Escaped(escape) => Some(escape.iterations),
            _ => None,
        }
    }

    fn assert_matches_exact(
        view: &Viewport,
        size: usize,
        max_iterations: usize,
        max_skip_mismatches: usize,
    ) {
        let orbit = ReferenceOrbit::compute(view, max_iterations, 1.0);
        let pixel = view.width().to_f64() / size as f64;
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
            "zoom {}: {skip_mismatches}/{} skipped mismatches",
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
            zoom: 1e30.into(),
            formula: Formula::Mandelbrot,
        };
        assert_matches_exact(&view, 24, 3000, 0);
    }

    #[test]
    fn matches_exact_iteration_at_extreme_zoom() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e100.into(),
            formula: Formula::Mandelbrot,
        };
        assert_matches_exact(&view, 16, 3000, 0);
    }

    #[test]
    fn matches_exact_iteration_when_reference_escapes_early() {
        // Just outside the cardioid cusp, the reference escapes first and pixels must rebase
        let view = Viewport {
            center_x: "0.2501".parse().unwrap(),
            center_y: "0".parse().unwrap(),
            zoom: 1e3.into(),
            formula: Formula::Mandelbrot,
        };
        assert!(ReferenceOrbit::compute(&view, 2000, 1.0).len() < 2000);
        assert_matches_exact(&view, 24, 2000, 0);
    }

    #[test]
    fn matches_exact_iteration_near_minibrot() {
        let view = Viewport::from_f64(-1.249559196, 0.030466443, 1.73e6);
        assert_matches_exact(&view, 24, 1500, 576 / 100);
    }

    /// Like [`assert_matches_exact`], but lets chaotic pixels differ: those whose exact
    /// iteration changes just as much when they move by about as much as rounding does.
    fn assert_matches_exact_up_to_rounding(view: &Viewport, size: usize, max_iterations: usize) {
        let orbit = ReferenceOrbit::compute(view, max_iterations, 1.0);
        let pixel = view.width().to_f64() / size as f64;
        let exact = |dx, dy| exact_escape(view, dx, dy, max_iterations);
        let mut chaotic = [0, 0];
        for i in 0..size * size {
            // Off the middle of the view, where nudging would do nothing
            let dx = ((i % size) as f64 - size as f64 / 2.0 + 0.3) * pixel;
            let dy = ((i / size) as f64 - size as f64 / 2.0 + 0.4) * pixel;
            let expected = exact(dx, dy);
            let plain =
                orbit.iterate::<true, false, false>(&mut Progress::start(), dx, dy, max_iterations);
            let skipped =
                orbit.iterate::<true, true, false>(&mut Progress::start(), dx, dy, max_iterations);
            for (kind, (outcome, rounding)) in
                [(plain, 1e-13), (skipped, 1e-5)].into_iter().enumerate()
            {
                let actual = iterations(outcome);
                if actual == expected {
                    continue;
                }
                let mut nudges = (1..=100).map(|k| {
                    let (y, x) = (k as f64).sin_cos();
                    let by = rounding * k as f64 / 100.0;
                    exact(dx * (1.0 + x * by), dy * (1.0 + y * by))
                });
                assert!(
                    nudges.any(|nudged| nudged != expected),
                    "{} at zoom {}, pixel {i}: {actual:?}, not {expected:?}",
                    view.formula,
                    view.zoom
                );
                chaotic[kind] += 1;
            }
        }
        eprintln!(
            "{} at zoom {}: {chaotic:?} chaotic pixels differ",
            view.formula, view.zoom
        );
    }

    #[test]
    fn folded_formulas_match_exact_iteration() {
        for formula in Formula::ALL {
            // Whole sets, whose points cross the creases all the time, and a part of the real
            // axis, where the orbit stays on one
            for (x, y, zoom) in [(-0.6, -0.4, 1.0), (-1.4, 0.0, 10.0)] {
                let view = Viewport {
                    formula,
                    ..Viewport::from_f64(x, y, zoom)
                };
                assert_matches_exact_up_to_rounding(&view, 24, 500);
            }
        }
    }

    #[test]
    fn folded_formulas_match_exact_iteration_at_deep_zoom() {
        for (formula, x, y) in DEEP_FOLDED {
            let view = Viewport {
                center_x: x.parse().unwrap(),
                center_y: y.parse().unwrap(),
                zoom: 1e40.into(),
                formula,
            };
            assert_matches_exact_up_to_rounding(&view, 16, 2000);
        }
    }

    #[test]
    fn repeating_orbits_stop_early_without_the_contraction_test() {
        let view = Viewport {
            center_x: "-1.75487766624669276004950889635852869189460661777279"
                .parse()
                .unwrap(),
            center_y: "0".parse().unwrap(),
            zoom: 1e12.into(),
            formula: Formula::Mandelbrot,
        };
        let orbit = ReferenceOrbit::compute(&view, 20000, 1.0);
        let outcome =
            orbit.iterate::<true, true, false>(&mut Progress::start(), 1e-13, -2e-13, 20000);
        assert!(matches!(outcome, Outcome::Interior));
    }

    #[test]
    fn steep_skips_do_not_look_interior() {
        let mut contraction = Contraction::<Complex>(Linear::ONE);
        assert!(!contraction.multiply((1e200, -1e200)));
        assert!(!contraction.multiply((0.5, 0.0)));
        assert!((0..400).any(|_| contraction.multiply((0.5, 0.0))));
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
            zoom: zoom.into(),
            formula: Formula::Mandelbrot,
        }
    }

    #[test]
    fn serves_nearby_views_with_the_same_points() {
        let view = seahorse(1e16);
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 500, 1.0));
        let serving = |view: &Viewport, aspect| orbit.serving(view, 500, aspect);

        assert!(Arc::ptr_eq(&serving(&view, 1.0).unwrap(), &orbit));
        assert!(Arc::ptr_eq(&serving(&view, 0.5).unwrap(), &orbit));
        assert!(Arc::ptr_eq(
            &orbit.serving(&view, 200, 1.0).unwrap(),
            &orbit
        ));

        let moved = serving(&view.pan(1.0 / 3.0, -1.0 / 5.0), 1.0).unwrap();
        assert_eq!(moved.points, orbit.points);
        assert_eq!(moved.last, orbit.last);
        assert!(moved.reach > orbit.reach);
        let further = view.pan(-1.0 / 3.0, 1.0 / 3.0);
        assert!(Arc::ptr_eq(
            &moved.serving(&further, 500, 1.0).unwrap(),
            &moved
        ));
        let deeper = moved
            .serving(&view.zoom_at(0.0, 0.0, 1e6), 500, 1.0)
            .unwrap();
        assert_eq!(deeper.points, orbit.points);
        assert!(deeper.reach < orbit.reach);

        assert!(serving(&view.pan(0.6, 0.0), 1.0).is_none());
        assert!(serving(&seahorse(1e40), 1.0).is_none());
        assert!(serving(&view.zoom_at(0.5, 0.0, 100.0), 1.0).is_none());
    }

    #[test]
    fn matches_exact_iteration_from_a_nearby_reference() {
        let view = Viewport {
            center_x: "0".parse().unwrap(),
            center_y: "1".parse().unwrap(),
            zoom: 1e30.into(),
            formula: Formula::Mandelbrot,
        };
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 3000, 1.0));
        for moved in [
            view.pan(1.0 / 3.0, 1.0 / 5.0),
            view.pan(-0.45, 0.1),
            view.zoom_at(0.2, 0.0, 2.5),
        ] {
            let orbit = orbit.serving(&moved, 3000, 1.0).unwrap();
            let (dx, dy) = orbit.offset_of(&moved);
            let (dx, dy) = (dx.to_f64(), dy.to_f64());
            let pixel = moved.width().to_f64() / 16.0;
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
            short.skips();
            let extended = short
                .extended(700, short.reach.into())
                .unwrap()
                .extended(3000, short.reach.into())
                .unwrap();
            let direct = ReferenceOrbit::compute(&view, 3000, 1.0);
            assert_eq!(extended.points, direct.points);
            assert_eq!(extended.last, direct.last);
            assert_eq!(extended.skips(), direct.skips());
        }
    }

    #[test]
    fn an_orbit_rebuilt_from_its_points_equals_the_original() {
        let view = seahorse(1e12);
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 400, 0.5));
        let rebuilt = Arc::new(ReferenceOrbit::from_points(
            view.formula,
            (view.center_x.clone(), view.center_y.clone()),
            orbit.frac_bits,
            orbit.reach,
            orbit.points.clone(),
            orbit.tiny.clone(),
        ));
        assert_eq!(rebuilt.points, orbit.points);
        assert_eq!(rebuilt.skips(), orbit.skips());
        assert!(rebuilt.serving(&view, 400, 0.5).is_some());
        assert!(rebuilt.serving(&view, 450, 0.5).is_none());
    }

    #[test]
    fn matches_exact_iteration_from_one_period() {
        let view = Viewport {
            center_x: "-1.75487766624669276004950889635852869189460661777279"
                .parse()
                .unwrap(),
            center_y: "0".parse().unwrap(),
            zoom: 60.0.into(),
            formula: Formula::Mandelbrot,
        };
        assert_eq!(ReferenceOrbit::compute(&view, 400, 1.0).len(), 4);
        assert_matches_exact(&view, 24, 400, 576 / 100);
    }

    #[test]
    fn an_orbit_closes_after_the_period_of_the_minibrot_in_view() {
        // Next to a minibrot of period 472, which the deeper view leaves behind
        let view = seahorse(1e12);
        let orbit = Arc::new(ReferenceOrbit::compute(&view, 3000, 1.0));
        assert_eq!(orbit.len(), 473);
        assert!(Arc::ptr_eq(
            &orbit.serving(&view, 100_000, 1.0).unwrap(),
            &orbit
        ));

        let deeper = Viewport {
            zoom: 1e18.into(),
            ..view.clone()
        };
        let extended = orbit.serving(&deeper, 3000, 1.0).unwrap();
        assert_eq!(extended.len(), 3001);
        assert_eq!(extended.points[..473], orbit.points);
        let direct = ReferenceOrbit::compute(&deeper, 3000, 1.0);
        for (a, b) in extended.points.iter().zip(&direct.points) {
            assert!((a.0 - b.0).hypot(a.1 - b.1) < 1e-12);
        }
        let rebuilt = Arc::new(ReferenceOrbit::from_points(
            view.formula,
            (view.center_x.clone(), view.center_y.clone()),
            orbit.frac_bits,
            orbit.reach,
            orbit.points.clone(),
            orbit.tiny.clone(),
        ));
        assert!(rebuilt.serving(&view, 100_000, 1.0).is_some());
        assert!(rebuilt.serving(&deeper, 3000, 1.0).is_none());
    }
}
