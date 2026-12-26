//! Iteration of points in views too small for the range of f64.
//!
//! Offsets from the reference orbit and derivatives have an exponent of their own there. Offsets
//! soon outgrow the need for it, and only return to it where the orbit passes close to 0. The
//! skips are those of any view: none is longer than f64 can hold, and a few more in a row lead
//! as far.

use crate::Zoom;
use crate::bla::{Skip, Tabled};
use crate::formula::{Complex, Linear, Map, Matrix, with_map};
use crate::perturbation::{INTERIOR_CONTRACTION, ReferenceOrbit};
use crate::render::{CYCLE_CHECK_START, ESCAPE_RADIUS_SQR, Escape, Outcome};
use crate::scaled::{Scaled, ldexp};

/// Closely before f64 runs out of range. Pixels here are apart by less than f64 could tell of any
/// offset from [`PLAIN`] up.
const DEEP_ZOOM: Zoom = Zoom::from_f64(1e180);
/// Offsets below this have their own exponent. The squares of larger ones are normal numbers.
const PLAIN: f64 = f64::from_bits((1023 - 500) << 52);
/// Mantissas stay between this and its inverse, so no skip takes them out of range.
const MANTISSA_RANGE: f64 = f64::from_bits((1023 - 100) << 52);

/// The exponent of the unit that offsets in a view are measured in, a power of 2. It is 1 where
/// f64 can hold them as they are.
pub(crate) fn unit_exponent(zoom: Zoom) -> i32 {
    if zoom > DEEP_ZOOM {
        -zoom.log2() as i32
    } else {
        0
    }
}

/// `mantissa * 2^exponent`, for vectors and linear maps.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Big<L> {
    mantissa: L,
    exponent: i32,
}

impl<L: Linear> Big<L> {
    pub(crate) fn new(mantissa: L, exponent: i32) -> Self {
        const RANGE_SQR: f64 = MANTISSA_RANGE * MANTISSA_RANGE;
        if (RANGE_SQR..=1.0 / RANGE_SQR).contains(&mantissa.norm_sqr()) {
            return Self { mantissa, exponent };
        }
        let size = mantissa.norm();
        if size == 0.0 {
            // Less than anything it may be added to
            return Self {
                mantissa,
                exponent: i32::MIN / 4,
            };
        }
        let shift = size.log2().floor() as i32;
        // In two steps, as the inverse of a subnormal number is infinite
        let half = shift / 2;
        Self {
            mantissa: mantissa
                .scale(ldexp(1.0, -half))
                .scale(ldexp(1.0, half - shift)),
            exponent: exponent + shift,
        }
    }

    pub(crate) fn plus(self, other: Self) -> Self {
        let (large, small) = if self.exponent >= other.exponent {
            (self, other)
        } else {
            (other, self)
        };
        let by = ldexp(1.0, small.exponent - large.exponent);
        Self::new(
            large.mantissa.plus(small.mantissa.scale(by)),
            large.exponent,
        )
    }

    /// `map`, times 2^`exponent`, after this one.
    pub(crate) fn then(self, map: L, exponent: i32) -> Self {
        Self::new(map.after(self.mantissa), self.exponent + exponent)
    }

    /// In multiples of 2^`unit`.
    fn in_units(self, unit: i32) -> L {
        self.mantissa.scale(ldexp(1.0, self.exponent - unit))
    }
}

/// `parts` as `mantissa * 2^exponent`.
pub(crate) fn with_shared_exponent((x, y): (Scaled, Scaled)) -> (Complex, i32) {
    let exponent = x.exponent().max(y.exponent());
    let part = |part: Scaled| (part * Scaled::pow2(-exponent)).to_f64();
    ((part(x), part(y)), exponent)
}

impl Big<Matrix> {
    /// The least it stretches any vector.
    pub(crate) fn least_stretch(self) -> Scaled {
        Scaled::new(self.mantissa.least_stretch(), self.exponent)
    }
}

impl Big<Complex> {
    fn from_parts(parts: (Scaled, Scaled)) -> Self {
        let (mantissa, exponent) = with_shared_exponent(parts);
        Self::new(mantissa, exponent)
    }

    fn parts(self) -> (Scaled, Scaled) {
        let part = |part| Scaled::new(part, self.exponent);
        (part(self.mantissa.0), part(self.mantissa.1))
    }

    fn mapped<L: Linear>(self, map: L) -> Self {
        Self::new(map.apply(self.mantissa), self.exponent)
    }
}

/// The product of the slopes along an orbit, as [`crate::perturbation::Contraction`].
struct Contraction<L> {
    product: Big<L>,
    /// The exponent of the most it grows to. Orbits that repeat within the view shrink again by
    /// up to its size each time, which must not look like settling.
    cap: i32,
}

impl<L: Linear> Contraction<L> {
    fn multiply(&mut self, slope: L, exponent: i32) -> bool {
        self.product = self.product.then(slope, exponent);
        self.product.exponent = self.product.exponent.min(self.cap);
        self.product.exponent < 0
            && self.product.in_units(0).norm_sqr() < INTERIOR_CONTRACTION * INTERIOR_CONTRACTION
    }
}

impl ReferenceOrbit {
    /// What becomes of the point `dc` away from the reference, in units of 2^`unit`. The
    /// gradient of an escape is per unit as well.
    pub(crate) fn follow_deep<const TRACK_DERIVATIVE: bool, const DETECT_INTERIOR: bool>(
        &self,
        dc: Complex,
        unit: i32,
        max_iterations: usize,
    ) -> Outcome {
        with_map!(self.formula(), M => self
            .follow_map::<M, TRACK_DERIVATIVE, true, DETECT_INTERIOR>(dc, unit, max_iterations))
    }

    #[cfg(all(test, feature = "gpu"))]
    pub(crate) fn follow_unskipped(
        &self,
        dc: Complex,
        unit: i32,
        max_iterations: usize,
    ) -> Outcome {
        with_map!(self.formula(), M => self
            .follow_map::<M, false, false, false>(dc, unit, max_iterations))
    }

    fn follow_map<
        M: Map,
        const TRACK_DERIVATIVE: bool,
        const SKIP: bool,
        const DETECT_INTERIOR: bool,
    >(
        &self,
        dc: Complex,
        unit: i32,
        max_iterations: usize,
    ) -> Outcome {
        let table = M::Skip::table(self.skips());
        let orbit = self.points_within(usize::MAX);
        let last = orbit.len() - 1;
        let dc = Big::new(dc, unit);
        let one = Big::new(M::Linear::ONE, 0);
        let mut derivative = one;
        let mut contraction = Contraction {
            product: one,
            cap: 64 - unit,
        };
        // Offsets from `PLAIN` up, or a smaller one
        let mut delta = (0.0, 0.0);
        let mut small = Some(Big::new(delta, 0));
        let mut checkpoint = (f64::NAN, f64::NAN, f64::NAN, f64::NAN);
        let mut next_checkpoint = CYCLE_CHECK_START;
        let mut m = 0;
        let mut n = 0;

        while n < max_iterations {
            let d = small.map_or(delta, |small| small.in_units(0));
            let skip = SKIP
                .then(|| table.lookup(m, d.norm_sqr(), max_iterations - n))
                .flatten();
            let exact = |delta: Option<Big<Complex>>| delta.unwrap_or(Big::new(d, 0));
            if let Some((skip, length)) = skip {
                // Next to offsets this large, that of the pixel is far below rounding
                let step = skip.linear();
                let linear = step.a.apply(d);
                delta = skip.bent(linear);
                if small.is_some() || is_small(delta) {
                    let next = exact(small).mapped(step.a).mapped(skip.turn(linear));
                    (small, delta) = stored(next.plus(dc.mapped(step.b)));
                }
                let slope = skip.slope(linear);
                if TRACK_DERIVATIVE {
                    derivative = derivative.then(slope, 0).plus(Big::new(step.b, 0));
                }
                if DETECT_INTERIOR && contraction.multiply(slope, 0) {
                    return Outcome::Interior;
                }
                m += length;
                n += length;
                continue;
            }

            let z = orbit[m].plus(d);
            let norm_sqr = z.norm_sqr();
            if norm_sqr > ESCAPE_RADIUS_SQR {
                return Outcome::Escaped(Escape {
                    iterations: n,
                    norm_sqr,
                    gradient: derivative.in_units(-unit).gradient(z),
                });
            }
            let full = is_small(z).then(|| {
                let ((x, y), (dx, dy)) = (self.point(m), exact(small).parts());
                (x + dx, y + dy)
            });
            if TRACK_DERIVATIVE || DETECT_INTERIOR {
                let z = full.map_or(Big::new(z, 0), Big::from_parts);
                let slope = M::slope(z.mantissa);
                if DETECT_INTERIOR && n > 0 && contraction.multiply(slope, z.exponent) {
                    return Outcome::Interior;
                }
                derivative = derivative.then(slope, z.exponent).plus(one);
            }
            if small.is_none() {
                // An exactly repeated state means the orbit is periodic and can never escape
                let state = (orbit[m].0, orbit[m].1, d.0, d.1);
                if state == checkpoint {
                    return Outcome::Interior;
                }
                if n >= next_checkpoint {
                    checkpoint = state;
                    next_checkpoint *= 2;
                }
            }

            // Rebasing onto the start of the orbit avoids glitches with a single reference
            let closer = match full {
                Some(z) => size_sqr(z) < size_sqr(exact(small).parts()),
                None => norm_sqr < d.norm_sqr(),
            };
            let mut from = small;
            let mut start = d;
            if m == last || closer {
                start = z;
                from = full.map(Big::from_parts);
                m = 0;
            }
            delta = M::step(orbit[m], start);
            if from.is_some() || is_small(delta) {
                let from = from.unwrap_or(Big::new(start, 0));
                let next = Big::from_parts(M::step_scaled(self.point(m), from.parts()));
                (small, delta) = stored(next.plus(dc));
            } else {
                small = None;
            }
            m += 1;
            n += 1;
        }
        Outcome::Undecided
    }
}

fn is_small(z: Complex) -> bool {
    z.0.abs().max(z.1.abs()) < PLAIN
}

fn size_sqr((x, y): (Scaled, Scaled)) -> Scaled {
    x * x + y * y
}

/// An offset as either small or plain.
fn stored(offset: Big<Complex>) -> (Option<Big<Complex>>, Complex) {
    let plain = offset.in_units(0);
    (is_small(plain).then_some(offset), plain)
}

/// The minibrot of a period that lies closest to -2, whose size is about the square of its
/// distance from there.
#[cfg(test)]
pub(crate) fn minibrot_near_the_tip(period: u32) -> crate::Viewport {
    let frac_bits = 8 * period;
    let shift = frac_bits as usize;
    let fixed = |value: Scaled| value.times_rounded(&(num_bigint::BigInt::from(1) << shift));
    let mut c = fixed(Scaled::from(-2.0))
        + fixed(Scaled::from(0.9253) * Scaled::pow2(4 - 2 * period as i32));
    let mut size = Scaled::ZERO;
    for _ in 0..20 {
        let (mut z, mut slope) = (c.clone(), num_bigint::BigInt::from(1) << shift);
        // As for `size_of` in nucleus.rs
        let (mut product, mut sum) = (Scaled::from(1.0), Scaled::from(1.0));
        for _ in 1..period {
            product = product * Scaled::from(2.0) * Scaled::from_fixed(&z, frac_bits);
            sum = sum + Scaled::from(1.0) / product;
            slope = ((&z * &slope) >> (shift - 1)) + (num_bigint::BigInt::from(1) << shift);
            z = ((&z * &z) >> shift) + &c;
        }
        c -= (z << shift) / slope;
        size = Scaled::from(1.0) / (sum * product * product);
    }
    let digits = (frac_bits as f64 * std::f64::consts::LOG10_2) as u32;
    let ten = num_bigint::BigInt::from(10).pow(digits);
    let center: crate::Coordinate = format!("{}e-{digits}", (c * ten) >> shift).parse().unwrap();
    let size = if size < Scaled::ZERO { -size } else { size };
    crate::Viewport {
        center_x: center.offset(size * Scaled::from(-0.75), digits),
        center_y: "0".parse().unwrap(),
        zoom: Zoom::at_least_min(Scaled::from(1.0) / size),
        formula: crate::Formula::Mandelbrot,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::perturbation::exact_escape;
    use crate::{Formula, Viewport};

    fn view(formula: Formula, x: &str, y: &str, zoom: &str) -> Viewport {
        Viewport {
            center_x: x.parse().unwrap(),
            center_y: y.parse().unwrap(),
            zoom: zoom.parse().unwrap(),
            formula,
        }
    }

    fn iterations(outcome: Outcome) -> Option<usize> {
        match outcome {
            Outcome::Escaped(escape) => Some(escape.iterations),
            _ => None,
        }
    }

    /// Every pixel that differs from exact iteration has to be one that does so too when it moves
    /// by about as much as numbers are rounded.
    fn assert_exact_up_to_rounding(view: &Viewport, size: usize, max_iterations: usize) {
        let orbit = ReferenceOrbit::compute(view, max_iterations, 1.0);
        let unit = unit_exponent(view.zoom);
        assert!(unit < 0);
        let scale = Scaled::pow2(unit);
        let pixel = (view.width() / scale).to_f64() / size as f64;
        let exact = |(dx, dy): Complex| {
            let offset = |d| Scaled::from(d) * scale;
            exact_escape(view, offset(dx), offset(dy), max_iterations)
        };
        let mut distinct = std::collections::HashSet::new();
        let mut chaotic = [0, 0];
        for i in 0..size * size {
            let dx = ((i % size) as f64 - size as f64 / 2.0 + 0.3) * pixel;
            let dy = ((i / size) as f64 - size as f64 / 2.0 + 0.4) * pixel;
            let expected = exact((dx, dy));
            distinct.insert(expected);
            let (plain, skipped) = with_map!(view.formula, M => (
                orbit.follow_map::<M, true, false, false>((dx, dy), unit, max_iterations),
                orbit.follow_map::<M, true, true, false>((dx, dy), unit, max_iterations),
            ));
            let found = orbit.follow_deep::<false, true>((dx, dy), unit, max_iterations);
            assert!(
                !matches!(found, Outcome::Interior) || expected.is_none(),
                "pixel {i} wrongly classified as interior, not {expected:?}"
            );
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
                    exact((dx * (1.0 + x * by), dy * (1.0 + y * by)))
                });
                assert!(
                    nudges.any(|nudged| nudged != expected),
                    "{} at zoom {}, pixel {i}, {kind}: {actual:?}, not {expected:?}",
                    view.formula,
                    view.zoom
                );
                chaotic[kind] += 1;
            }
        }
        eprintln!(
            "{} at zoom {}: {chaotic:?} chaotic pixels differ, {} distinct",
            view.formula,
            view.zoom,
            distinct.len()
        );
        assert!(distinct.len() > 1, "grid should not be uniform");
    }

    #[test]
    fn matches_exact_iteration() {
        for zoom in ["1e181", "1e300", "1e600", "1e1000"] {
            let view = view(Formula::Mandelbrot, "0", "1", zoom);
            assert_exact_up_to_rounding(&view, 8, 6000);
        }
    }

    /// Whose orbit passes by 0 closer than f64 can tell, once a period.
    #[test]
    fn matches_exact_iteration_around_minibrots() {
        let view = minibrot_near_the_tip(270);
        assert!(view.zoom > "1e310".parse().unwrap());
        assert_exact_up_to_rounding(&view, 12, 270 * 15);
        let orbit = ReferenceOrbit::compute(&view, 270 * 15, 1.0);
        assert!(!orbit.tiny_points_within(270 * 15).is_empty());
        assert_eq!(orbit.len(), 271, "one period is enough");
    }

    /// Whose orbit comes close to 0 once a period, but then goes on.
    #[test]
    fn matches_exact_iteration_next_to_minibrots() {
        let minibrot = minibrot_near_the_tip(190);
        for shift in [2.0, 20.0] {
            let view = minibrot.pan(shift, 0.3).zoom_at(0.0, 0.0, 4.0);
            assert_exact_up_to_rounding(&view, 12, 190 * 15);
            assert!(ReferenceOrbit::compute(&view, 190 * 15, 1.0).len() > 191);
        }
    }

    /// At the tip of the real axis of every set, where orbits stay on the crease.
    #[test]
    fn matches_exact_iteration_of_every_formula() {
        for formula in Formula::ALL {
            assert_exact_up_to_rounding(&view(formula, "-2", "0", "1e400"), 8, 3000);
        }
    }

    #[test]
    fn agrees_with_plain_offsets_where_those_suffice() {
        for formula in Formula::ALL {
            let view = view(formula, "-2", "0", "1e180");
            let orbit = ReferenceOrbit::compute(&view, 3000, 1.0);
            let unit = -600;
            for i in 0..64 {
                let c = (
                    ((i % 8) as f64 - 3.7) * 2f64.powi(-600),
                    ((i / 8) as f64 - 3.6) * 2f64.powi(-600),
                );
                let plain = orbit.escape::<true>(c.0, c.1, 3000);
                let units = (c.0 * 2f64.powi(600), c.1 * 2f64.powi(600));
                let deep = match orbit.follow_deep::<true, false>(units, unit, 3000) {
                    Outcome::Escaped(escape) => Some(escape),
                    _ => None,
                };
                let (plain, deep) = (plain.unwrap(), deep.unwrap());
                assert_eq!(plain.iterations, deep.iterations, "{formula}, {i}");
                let expected = plain.gradient.scale(2f64.powi(-600));
                let error = expected.plus(deep.gradient.scale(-1.0)).norm();
                assert!(
                    error < 1e-3 * expected.norm(),
                    "{formula}, {i}: {deep:?}, not {expected:?}"
                );
            }
        }
    }
}
