//! Finds minibrots: the small copies of the whole set around which every deep view is arranged.
//!
//! The orbit of a minibrot's center, its nucleus, returns to 0 after as many steps as the
//! minibrot's period. The lowest period in a disc shows when the disc's image under iteration
//! first contains 0, and Newton's method then leads from the disc's center to the nucleus.

use crate::perturbation::fixed_to_f64;
use crate::render::{ESCAPE_RADIUS_SQR, MAX_AUTO_ITERATIONS};
use crate::{Formula, ReferenceOrbit, Scaled, Viewport, Zoom};
use num_bigint::BigInt;
use rayon::prelude::*;
use std::cmp::Ordering;
use std::ops::{Add, Mul, Neg, Sub};

/// Views are searched in grids of 1, 2, 4 ... cells a side, down to this many levels.
const LEVELS: u32 = 5;
/// The largest minibrots worth going to, as a fraction of the view's width.
const LARGEST: f64 = 1.0 / 8.0;
/// How strongly the search prefers minibrots near the center to larger ones: one this fraction
/// of the view's width away counts as half its size.
const NEAR: f64 = 0.15;
/// Where nothing is in view, the search widens by this factor.
const WIDEN: f64 = 4.0;
const WIDEST_ZOOM: Zoom = Zoom::from_f64(1.0 / 16.0);
/// Minibrots take many times their period to show, which limits those worth finding.
const MAX_PERIOD: usize = MAX_AUTO_ITERATIONS / 16;
/// The search is done in f64, whose range ends at not much more than this.
const DEEPEST_ZOOM: Zoom = Zoom::from_f64(1e250);
const MAX_NEWTON_STEPS: usize = 40;
/// Newton's method stops when its steps are shorter than this fraction of the view's width.
const CONVERGED: f64 = 1e-14;
/// Points to follow through all candidates' orbits before settling for the best so far.
const MAX_WORK: usize = 400_000_000;
/// Precision of the final center beyond the minibrot's size.
const EXTRA_BITS: u32 = 64;
/// How much of the view's shorter side is left around a minibrot.
const FRAMING: f64 = 1.1;

#[derive(Clone, Debug, PartialEq)]
pub struct Minibrot {
    pub period: usize,
    /// The view that shows it as zoom 1 shows the whole set.
    pub view: Viewport,
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Complex(f64, f64);

impl Complex {
    const ZERO: Self = Self(0.0, 0.0);
    const ONE: Self = Self(1.0, 0.0);

    fn norm(self) -> f64 {
        self.0.hypot(self.1)
    }

    fn norm_sqr(self) -> f64 {
        self.0 * self.0 + self.1 * self.1
    }

    fn scale(self, by: f64) -> Self {
        Self(self.0 * by, self.1 * by)
    }

    fn recip(self) -> Self {
        // Dividing twice keeps the squared norm from overflowing
        let norm = self.norm();
        Self(self.0 / norm / norm, -self.1 / norm / norm)
    }

    fn is_finite(self) -> bool {
        self.0.is_finite() && self.1.is_finite()
    }
}

impl Add for Complex {
    type Output = Self;
    fn add(self, other: Self) -> Self {
        Self(self.0 + other.0, self.1 + other.1)
    }
}

impl Sub for Complex {
    type Output = Self;
    fn sub(self, other: Self) -> Self {
        Self(self.0 - other.0, self.1 - other.1)
    }
}

impl Mul for Complex {
    type Output = Self;
    fn mul(self, other: Self) -> Self {
        Self(
            self.0 * other.0 - self.1 * other.1,
            self.0 * other.1 + self.1 * other.0,
        )
    }
}

impl Neg for Complex {
    type Output = Self;
    fn neg(self) -> Self {
        Self(-self.0, -self.1)
    }
}

/// A nucleus in a view, by its offset from the view's center.
#[derive(Clone, Copy, Debug)]
struct Nucleus {
    offset: Complex,
    period: usize,
    /// The minibrot's size and rotation: it is about the whole set times this.
    size: Complex,
}

/// The points z_1, z_2 ... of the orbit `offset` away from a reference orbit.
struct Orbit<'a> {
    reference: &'a [(f64, f64)],
    offset: Complex,
    delta: Complex,
    index: usize,
}

impl<'a> Orbit<'a> {
    fn new(reference: &'a [(f64, f64)], offset: Complex) -> Self {
        Self {
            reference,
            offset,
            delta: Complex::ZERO,
            index: 0,
        }
    }

    fn next(&mut self) -> Complex {
        let at = |index: usize| Complex(self.reference[index].0, self.reference[index].1);
        self.delta = (at(self.index).scale(2.0) + self.delta) * self.delta + self.offset;
        self.index += 1;
        let z = at(self.index) + self.delta;
        // As in `ReferenceOrbit::escape`
        if self.index == self.reference.len() - 1 || z.norm_sqr() < self.delta.norm_sqr() {
            self.delta = z;
            self.index = 0;
        }
        z
    }
}

/// The lowest period of a nucleus that the disc of `radius` around `center` may contain.
fn period_in_disc(
    reference: &[(f64, f64)],
    center: Complex,
    radius: f64,
    max_period: usize,
) -> Option<usize> {
    let mut orbit = Orbit::new(reference, center);
    // The disc's image after n steps is its center's plus `linear` times the offsets in the
    // disc, up to an error of at most `error`
    let mut linear = Complex::ZERO;
    let mut error = 0.0;
    let mut z = Complex::ZERO;
    for period in 1..=max_period {
        let spread = linear.norm() + error;
        error = 2.0 * z.norm() * error + spread * spread;
        linear = (z * linear).scale(2.0) + Complex(radius, 0.0);
        z = orbit.next();
        let distance = z.norm();
        let spread = linear.norm() + error;
        if distance <= spread {
            return Some(period);
        }
        if distance - spread > ESCAPE_RADIUS_SQR.sqrt() {
            return None;
        }
    }
    None
}

/// The nucleus of `period` that Newton's method leads to from `start`, if it stays within
/// `max_distance` of it.
fn nucleus_from(
    reference: &[(f64, f64)],
    start: Complex,
    period: usize,
    tolerance: f64,
    max_distance: f64,
) -> Option<Nucleus> {
    let mut offset = start;
    for _ in 0..MAX_NEWTON_STEPS {
        let mut orbit = Orbit::new(reference, offset);
        let mut z = Complex::ZERO;
        let mut derivative = Complex::ZERO;
        for _ in 0..period {
            derivative = (z * derivative).scale(2.0) + Complex::ONE;
            z = orbit.next();
        }
        let step = z * derivative.recip();
        offset = offset - step;
        if !offset.is_finite() || (offset - start).norm() > max_distance {
            return None;
        }
        if step.norm() <= tolerance {
            let size = size_of(reference, offset, period)?;
            return Some(Nucleus {
                offset,
                period,
                size,
            });
        }
    }
    None
}

/// The size of the minibrot around a nucleus, or `None` for a disc attached to another part of
/// the set. Both follow Claude Heiland-Allen's estimates at <https://mathr.co.uk>.
fn size_of(reference: &[(f64, f64)], nucleus: Complex, period: usize) -> Option<Complex> {
    let mut orbit = Orbit::new(reference, nucleus);
    let mut product = Complex::ONE;
    let mut sum = Complex::ONE;
    for _ in 1..period {
        product = (product * orbit.next()).scale(2.0);
        sum = sum + product.recip();
    }
    let size = product.recip() * product.recip() * sum.recip();
    let scale = size.norm();
    if !(size.is_finite() && scale > 0.0) {
        return None;
    }

    // Derivatives by c are kept times the size, and second ones times its square, so they fit
    let mut orbit = Orbit::new(reference, nucleus);
    let mut z = orbit.next();
    let (mut dc, mut dz) = (Complex(scale, 0.0), Complex::ONE);
    let (mut dc_dc, mut dc_dz) = (Complex::ZERO, Complex::ZERO);
    for _ in 1..period {
        dc_dc = (z * dc_dc + dc * dc).scale(2.0);
        dc_dz = (z * dc_dz + dc * dz).scale(2.0);
        dc = (z * dc).scale(2.0) + Complex(scale, 0.0);
        dz = (z * dz).scale(2.0);
        z = orbit.next();
    }
    let bend = (dc_dc * dc.recip()).scale(0.5) + dc_dz * dz.recip();
    // Near 0 for cardioids and 1 for discs
    let shape = -(bend * dc.recip() * dz.recip());
    (shape.norm() < (shape - Complex::ONE).norm()).then_some(size)
}

/// The most prominent minibrot in `view` that is much smaller than it.
fn nucleus_in_view(view: &Viewport, aspect: f64, max_period: usize) -> Option<Nucleus> {
    let orbit = ReferenceOrbit::compute(view, max_period, aspect);
    let reference = orbit.points_within(max_period);
    let width = view.width().to_f64();
    let height = width * aspect;

    let cells: Vec<(Complex, f64)> = (0..LEVELS)
        .flat_map(|level| {
            let cells = 1 << level;
            let (w, h) = (width / cells as f64, height / cells as f64);
            (0..cells * cells).map(move |i| {
                let x = ((i % cells) as f64 + 0.5) * w - width / 2.0;
                let y = ((i / cells) as f64 + 0.5) * h - height / 2.0;
                (Complex(x, y), w.hypot(h) / 2.0)
            })
        })
        .collect();
    let mut candidates: Vec<(usize, Complex, f64)> = cells
        .into_par_iter()
        .filter_map(|(center, radius)| {
            let period = period_in_disc(reference, center, radius, max_period)?;
            Some((period, center, radius))
        })
        .collect();
    // Lower periods tend to be larger minibrots, and take less time
    candidates.sort_by(|a, b| a.0.cmp(&b.0).then(b.2.total_cmp(&a.2)));
    let mut work = 0;
    candidates.retain(|&(period, ..)| {
        let affordable = work < MAX_WORK;
        work += period * MAX_NEWTON_STEPS / 4;
        affordable
    });

    let prominence =
        |nucleus: &Nucleus| nucleus.size.norm() / (1.0 + nucleus.offset.norm() / (NEAR * width));
    candidates
        .into_par_iter()
        .filter_map(|(period, center, radius)| {
            nucleus_from(reference, center, period, CONVERGED * width, 4.0 * radius)
        })
        .filter(|nucleus| {
            let Complex(x, y) = nucleus.offset;
            let size = nucleus.size.norm();
            x.abs() <= width / 2.0
                && y.abs() <= height / 2.0
                && size <= LARGEST * width
                && framed_zoom(size, aspect) <= DEEPEST_ZOOM
        })
        .max_by(|a, b| {
            prominence(a)
                .total_cmp(&prominence(b))
                // Starting points that lead to one nucleus differ by rounding
                .then(
                    b.offset
                        .0
                        .partial_cmp(&a.offset.0)
                        .unwrap_or(Ordering::Equal),
                )
        })
}

fn framed_zoom(size: f64, aspect: f64) -> Zoom {
    Zoom::at_least_min(Scaled::from(FRAMING * aspect.min(1.0)) / size.into())
}

/// Finds the center of a minibrot exactly enough to show it, from a nucleus in `view`.
fn resolve(view: &Viewport, aspect: f64, nucleus: &Nucleus) -> Minibrot {
    let size = nucleus.size.norm();
    let bits = (-size.log2()).ceil().max(0.0) as u32 + EXTRA_BITS;
    let digits = (bits as f64 * std::f64::consts::LOG10_2).ceil() as u32;
    let mut x = view.center_x.offset(nucleus.offset.0.into(), digits);
    let mut y = view.center_y.offset(nucleus.offset.1.into(), digits);
    let frac_bits = bits + EXTRA_BITS;
    let shift = frac_bits as usize;
    for _ in 0..MAX_NEWTON_STEPS {
        let (cr, ci) = (x.to_fixed(frac_bits), y.to_fixed(frac_bits));
        let (mut zr, mut zi) = (BigInt::ZERO, BigInt::ZERO);
        let mut z = Complex::ZERO;
        let mut derivative = Complex::ZERO;
        for _ in 0..nucleus.period {
            derivative = (z * derivative).scale(2.0) + Complex::ONE;
            let zri = (&zr * &zi) >> (shift - 1);
            zr = ((&zr * &zr - &zi * &zi) >> shift) + &cr;
            zi = zri + &ci;
            z = Complex(fixed_to_f64(&zr, frac_bits), fixed_to_f64(&zi, frac_bits));
        }
        let step = z * derivative.recip();
        if !step.is_finite() {
            break;
        }
        x = x.offset((-step.0).into(), digits);
        y = y.offset((-step.1).into(), digits);
        if step.norm() < size * 1e-12 {
            break;
        }
    }
    // The whole set is centered at -0.75, not at its nucleus
    let view = Viewport {
        center_x: x,
        center_y: y,
        zoom: framed_zoom(size, aspect),
        formula: Formula::Mandelbrot,
    };
    let Complex(dx, dy) = nucleus.size.scale(-0.75 / view.width().to_f64());
    Minibrot {
        period: nucleus.period,
        view: view.pan(dx, dy),
    }
}

/// The nearest minibrot to the center of a view of `height / width` = `aspect` that is much
/// smaller than it, with larger ones counting as nearer. Periods go up to `max_iterations`. Only for the Mandelbrot set.
pub fn find_minibrot(view: &Viewport, aspect: f64, max_iterations: usize) -> Option<Minibrot> {
    // The search relies on complex derivatives
    if view.formula != Formula::Mandelbrot || view.zoom > DEEPEST_ZOOM {
        return None;
    }
    let max_period = max_iterations.clamp(1, MAX_PERIOD);
    let mut searched = view.clone();
    loop {
        if let Some(nucleus) = nucleus_in_view(&searched, aspect, max_period) {
            return Some(resolve(&searched, aspect, &nucleus));
        }
        if searched.zoom <= WIDEST_ZOOM {
            return None;
        }
        searched.zoom = (searched.zoom * (1.0 / WIDEN)).max(WIDEST_ZOOM);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{PRESETS, RenderOptions, auto_iterations, preset, render};

    fn size_at(x: f64, y: f64, period: usize) -> Option<Nucleus> {
        let view = Viewport::from_f64(x, y, 100.0);
        let orbit = ReferenceOrbit::compute(&view, 100, 1.0);
        nucleus_from(orbit.points_within(100), Complex::ZERO, period, 1e-16, 0.1)
    }

    #[test]
    fn measures_known_minibrots() {
        let nucleus = size_at(-1.76, 0.0, 3).unwrap();
        assert!((nucleus.offset.0 - 1.76 + 1.7548776662466927).abs() < 1e-14);
        assert!((nucleus.size.0 - 0.01903).abs() < 1e-4, "{nucleus:?}");
        // At the tip of an antenna, turned towards the main cardioid
        let nucleus = size_at(-0.157, 1.032, 4).unwrap();
        assert!((nucleus.offset.0 - 0.157 + 0.1565201668).abs() < 1e-9);
        assert!(nucleus.size.norm() < 0.02, "{nucleus:?}");
        // The discs left of and above the main cardioid
        assert!(size_at(-1.01, 0.0, 2).is_none());
        assert!(size_at(-0.12, 0.74, 3).is_none());
    }

    #[test]
    fn finds_the_whole_set_from_far_out() {
        let view = Viewport::from_f64(3.0, 2.0, 0.1);
        let found = find_minibrot(&view, 0.75, 1500).unwrap();
        assert_eq!(found.period, 1);
        assert!((found.view.center_x.to_f64() + 0.75).abs() < 1e-9);
    }

    /// Whether `found` shows a copy of the set, with a nucleus that returns to 0 and escapes
    /// at the edges.
    fn assert_shows_the_set(name: &str, found: &Minibrot) {
        let opts = RenderOptions {
            width: 64,
            height: 48,
            max_iterations: auto_iterations(&found.view, 64, 48),
            shading: crate::Shading::Flat,
            ..RenderOptions::default()
        };
        let img = render(&found.view, &opts);
        let inside = |x: u32, y: u32| *img.get_pixel(x, y) == opts.interior;
        let count = (0..64 * 48).filter(|i| inside(i % 64, i / 64)).count();
        let share = count as f64 / (64.0 * 48.0);
        eprintln!(
            "{name}: period {}, zoom {}, {share:.3} inside",
            found.period, found.view.zoom
        );
        assert!((0.10..0.25).contains(&share), "{name}: {share} is inside");
        let edge = (0..64).filter(|&x| inside(x, 0) || inside(x, 47)).count();
        assert!(edge < 4, "{name}: cut off");
    }

    #[test]
    fn finds_minibrots_from_every_preset() {
        for (name, ..) in PRESETS {
            let view = preset(name).unwrap();
            if view.formula != Formula::Mandelbrot || view.zoom > DEEPEST_ZOOM {
                assert_eq!(find_minibrot(&view, 0.75, 1500), None);
                continue;
            }
            let limit = auto_iterations(&view, 64, 48);
            let found = find_minibrot(&view, 0.75, limit).unwrap();
            assert!(found.view.zoom > view.zoom, "{name}");
            assert_shows_the_set(name, &found);
        }
    }

    #[test]
    fn finds_ever_deeper_minibrots() {
        let mut view = preset("seahorse-spiral").unwrap();
        for depth in 0..4 {
            let limit = auto_iterations(&view, 64, 48);
            let Some(found) = find_minibrot(&view, 0.75, limit) else {
                panic!("nothing at depth {depth}, zoom {}", view.zoom);
            };
            assert!(found.view.zoom > view.zoom);
            assert_shows_the_set(&format!("depth {depth}"), &found);
            // Beside the minibrot, so that the next is not on its antenna
            view = found.view.zoom_at(0.3, 0.3, 20.0);
        }
    }

    #[test]
    fn widens_the_search_from_inside_the_set() {
        let view = Viewport::from_f64(-0.1, 0.1, 1e6);
        let found = find_minibrot(&view, 0.75, 1500).unwrap();
        assert_shows_the_set("inside", &found);
    }
}
