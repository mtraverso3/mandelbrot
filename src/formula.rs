//! The fractals: z² + c, and its relatives that fold or flip the parts of z² before adding c.
//!
//! Folds are linear on either side of a crease, so the same perturbation theory serves them all,
//! only with real 2x2 matrices in place of complex derivatives.

use crate::bla::{CurvedStep, Step, Tabled};
use crate::scaled::Scaled;
use num_bigint::BigInt;
use num_traits::Signed;
use std::fmt::{self, Display};
use std::str::FromStr;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[cfg_attr(feature = "cli", derive(clap::ValueEnum))]
pub enum Formula {
    #[default]
    Mandelbrot,
    BurningShip,
    Tricorn,
    Celtic,
    Buffalo,
}

/// What a formula does to one part of z².
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Fold {
    Keep,
    Flip,
    Abs,
}

impl Formula {
    pub const ALL: [Formula; 5] = [
        Formula::Mandelbrot,
        Formula::BurningShip,
        Formula::Tricorn,
        Formula::Celtic,
        Formula::Buffalo,
    ];

    pub fn name(self) -> &'static str {
        match self {
            Self::Mandelbrot => "mandelbrot",
            Self::BurningShip => "burning-ship",
            Self::Tricorn => "tricorn",
            Self::Celtic => "celtic",
            Self::Buffalo => "buffalo",
        }
    }

    /// Of the real and the imaginary part.
    pub(crate) fn folds(self) -> (Fold, Fold) {
        match self {
            Self::Mandelbrot => (Mandelbrot::REAL, Mandelbrot::IMAGINARY),
            Self::BurningShip => (BurningShip::REAL, BurningShip::IMAGINARY),
            Self::Tricorn => (Tricorn::REAL, Tricorn::IMAGINARY),
            Self::Celtic => (Celtic::REAL, Celtic::IMAGINARY),
            Self::Buffalo => (Buffalo::REAL, Buffalo::IMAGINARY),
        }
    }
}

impl Display for Formula {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str(self.name())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParseFormulaError;

impl Display for ParseFormulaError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str("unknown fractal")
    }
}

impl std::error::Error for ParseFormulaError {}

impl FromStr for Formula {
    type Err = ParseFormulaError;

    fn from_str(name: &str) -> Result<Self, Self::Err> {
        let mut all = Self::ALL.into_iter();
        all.find(|formula| formula.name() == name)
            .ok_or(ParseFormulaError)
    }
}

impl Fold {
    #[inline(always)]
    pub(crate) fn apply(self, value: f64) -> f64 {
        match self {
            Self::Keep => value,
            Self::Flip => -value,
            Self::Abs => value.abs(),
        }
    }

    pub(crate) fn apply_exact(self, value: BigInt) -> BigInt {
        match self {
            Self::Keep => value,
            Self::Flip => -value,
            Self::Abs => value.abs(),
        }
    }

    /// The slope at `value`.
    #[inline(always)]
    pub(crate) fn slope(self, value: f64) -> f64 {
        match self {
            Self::Keep => 1.0,
            Self::Flip => -1.0,
            Self::Abs => 1f64.copysign(value),
        }
    }

    /// `apply(value + change) - apply(value)`, without the cancellation.
    #[inline(always)]
    fn change(self, value: f64, change: f64) -> f64 {
        let (before, after) = (self.slope(value), self.slope(value + change));
        if before == after {
            before * change
        } else {
            after * (2.0 * value + change)
        }
    }

    /// [`Self::change`] for numbers past the range of f64.
    fn change_scaled(self, value: Scaled, change: Scaled) -> Scaled {
        let slope = |value: Scaled| match self {
            Self::Abs if value < Scaled::ZERO => -1.0,
            Self::Abs => 1.0,
            _ => self.slope(1.0),
        };
        let (before, after) = (slope(value), slope(value + change));
        if before == after {
            Scaled::from(before) * change
        } else {
            Scaled::from(after) * (value + value + change)
        }
    }

    /// How far `value` is from where the slope changes.
    fn room(self, value: f64) -> f64 {
        match self {
            Self::Keep | Self::Flip => f64::INFINITY,
            Self::Abs => value.abs(),
        }
    }
}

pub(crate) type Complex = (f64, f64);

#[inline(always)]
fn mul(x: Complex, y: Complex) -> Complex {
    (x.0 * y.0 - x.1 * y.1, x.0 * y.1 + x.1 * y.0)
}

#[inline(always)]
fn add(x: Complex, y: Complex) -> Complex {
    (x.0 + y.0, x.1 + y.1)
}

#[inline(always)]
fn dot(x: Complex, y: Complex) -> f64 {
    x.0 * y.0 + x.1 * y.1
}

/// Like `hypot`, which is slow in wasm, except where the squares leave f64's range.
#[inline(always)]
fn length(x: f64, y: f64) -> f64 {
    let sum = x * x + y * y;
    if (1e-280..=f64::MAX).contains(&sum) {
        sum.sqrt()
    } else {
        x.hypot(y)
    }
}

/// A linear map of the plane: how a point of the orbit follows an earlier one, or c.
pub(crate) trait Linear: Copy + Send + Sync + PartialEq + std::fmt::Debug {
    const ONE: Self;
    /// Applies this map to a vector.
    fn apply(self, vector: Complex) -> Complex;
    /// This map after `first`.
    fn after(self, first: Self) -> Self;
    fn plus(self, other: Self) -> Self;
    fn scale(self, by: f64) -> Self;
    /// The most it stretches any vector.
    fn norm(self) -> f64;
    /// The sum of the squares of its entries, at least [`Self::norm`] squared.
    fn norm_sqr(self) -> f64;
    /// The gradient of |z| as c moves, if this maps changes of c to changes of z.
    fn gradient(self, z: Complex) -> Complex;
    fn matrix(self) -> Matrix;
    /// Undoes [`Self::matrix`].
    fn from_matrix(matrix: Matrix) -> Self;
}

/// Multiplication by a complex number, which is all that analytic formulas need.
impl Linear for Complex {
    const ONE: Self = (1.0, 0.0);

    #[inline(always)]
    fn apply(self, vector: Complex) -> Complex {
        mul(self, vector)
    }

    #[inline(always)]
    fn after(self, first: Self) -> Self {
        mul(self, first)
    }

    #[inline(always)]
    fn plus(self, other: Self) -> Self {
        add(self, other)
    }

    #[inline(always)]
    fn scale(self, by: f64) -> Self {
        (self.0 * by, self.1 * by)
    }

    #[inline(always)]
    fn norm(self) -> f64 {
        length(self.0, self.1)
    }

    #[inline(always)]
    fn norm_sqr(self) -> f64 {
        dot(self, self)
    }

    #[inline(always)]
    fn gradient(self, z: Complex) -> Complex {
        let z = z.scale(1.0 / z.norm());
        mul(z, (self.0, -self.1))
    }

    fn matrix(self) -> Matrix {
        Matrix(self, (-self.1, self.0))
    }

    fn from_matrix(matrix: Matrix) -> Self {
        matrix.0
    }
}

/// A real matrix, by columns.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Matrix(pub(crate) Complex, pub(crate) Complex);

impl Matrix {
    pub(crate) const ZERO: Self = Self((0.0, 0.0), (0.0, 0.0));

    /// How much it scales vectors as a rotation, and as a reflection: it is the sum of both.
    #[inline(always)]
    fn parts(self) -> (f64, f64) {
        let Self((a, b), (c, d)) = self;
        (
            length(0.5 * (a + d), 0.5 * (b - c)),
            length(0.5 * (a - d), 0.5 * (b + c)),
        )
    }

    /// The least it stretches any vector.
    pub(crate) fn least_stretch(self) -> f64 {
        let (rotation, reflection) = self.parts();
        (rotation - reflection).abs()
    }
}

impl Linear for Matrix {
    const ONE: Self = Self((1.0, 0.0), (0.0, 1.0));

    #[inline(always)]
    fn apply(self, vector: Complex) -> Complex {
        add(self.0.scale(vector.0), self.1.scale(vector.1))
    }

    #[inline(always)]
    fn after(self, first: Self) -> Self {
        Self(self.apply(first.0), self.apply(first.1))
    }

    #[inline(always)]
    fn plus(self, other: Self) -> Self {
        Self(add(self.0, other.0), add(self.1, other.1))
    }

    #[inline(always)]
    fn scale(self, by: f64) -> Self {
        Self(self.0.scale(by), self.1.scale(by))
    }

    /// The larger singular value: the matrix is the sum of a rotation and a reflection, each
    /// scaled, and some vector is stretched by both in the same direction.
    #[inline(always)]
    fn norm(self) -> f64 {
        let (rotation, reflection) = self.parts();
        rotation + reflection
    }

    #[inline(always)]
    fn norm_sqr(self) -> f64 {
        dot(self.0, self.0) + dot(self.1, self.1)
    }

    #[inline(always)]
    fn gradient(self, z: Complex) -> Complex {
        let z = z.scale(1.0 / z.norm());
        (dot(self.0, z), dot(self.1, z))
    }

    fn matrix(self) -> Matrix {
        self
    }

    fn from_matrix(matrix: Matrix) -> Self {
        matrix
    }
}

/// A formula known at compile time, for the loops that iterate it.
pub(crate) trait Map: Copy + Send + Sync {
    const REAL: Fold;
    const IMAGINARY: Fold;
    const FORMULA: Formula;
    type Linear: Linear;
    type Skip: Tabled<Linear = Self::Linear>;

    /// The derivative of a step at z.
    fn slope(z: Complex) -> Self::Linear;

    /// How far from z a step is still linear but for the square of the distance.
    fn crease_distance(z: Complex) -> f64;

    /// Folds z².
    #[inline(always)]
    fn fold(square: Complex) -> Complex {
        (Self::REAL.apply(square.0), Self::IMAGINARY.apply(square.1))
    }

    /// How much a step from z + delta ends up from one from z, where both add the same c.
    #[inline(always)]
    fn step(z: Complex, delta: Complex) -> Complex {
        let change = (
            2.0 * (z.0 * delta.0 - z.1 * delta.1) + (delta.0 * delta.0 - delta.1 * delta.1),
            2.0 * (z.0 * delta.1 + z.1 * delta.0) + 2.0 * delta.0 * delta.1,
        );
        let square = square(z);
        (
            Self::REAL.change(square.0, change.0),
            Self::IMAGINARY.change(square.1, change.1),
        )
    }

    /// [`Self::step`] for numbers past the range of f64.
    fn step_scaled((x, y): (Scaled, Scaled), (dx, dy): (Scaled, Scaled)) -> (Scaled, Scaled) {
        let twice = |value: Scaled| value + value;
        let change = (
            twice(x * dx - y * dy) + (dx * dx - dy * dy),
            twice(x * dy + y * dx + dx * dy),
        );
        (
            Self::REAL.change_scaled((x - y) * (x + y), change.0),
            Self::IMAGINARY.change_scaled(twice(x * y), change.1),
        )
    }
}

#[inline(always)]
fn square(z: Complex) -> Complex {
    ((z.0 - z.1) * (z.0 + z.1), 2.0 * z.0 * z.1)
}

#[derive(Clone, Copy)]
pub(crate) struct Mandelbrot;

impl Map for Mandelbrot {
    const REAL: Fold = Fold::Keep;
    const IMAGINARY: Fold = Fold::Keep;
    const FORMULA: Formula = Formula::Mandelbrot;
    type Linear = Complex;
    type Skip = CurvedStep;

    #[inline(always)]
    fn slope(z: Complex) -> Complex {
        (2.0 * z.0, 2.0 * z.1)
    }

    fn crease_distance(_: Complex) -> f64 {
        f64::INFINITY
    }
}

macro_rules! folded {
    ($($name:ident: $real:ident, $imaginary:ident;)+) => {$(
        #[derive(Clone, Copy)]
        pub(crate) struct $name;

        impl Map for $name {
            const REAL: Fold = Fold::$real;
            const IMAGINARY: Fold = Fold::$imaginary;
            const FORMULA: Formula = Formula::$name;
            type Linear = Matrix;
            type Skip = Step<Matrix>;

            #[inline(always)]
            fn slope((x, y): Complex) -> Matrix {
                let square = square((x, y));
                let real = 2.0 * Self::REAL.slope(square.0);
                let imaginary = 2.0 * Self::IMAGINARY.slope(square.1);
                Matrix((real * x, imaginary * y), (-real * y, imaginary * x))
            }

            fn crease_distance(z: Complex) -> f64 {
                let square = square(z);
                let room = Self::REAL.room(square.0).min(Self::IMAGINARY.room(square.1));
                // Moving z by d moves z² by little more than 2 |z| d, as d is far below |z|
                0.99 * room / (2.0 * z.norm())
            }
        }
    )+};
}

folded! {
    BurningShip: Keep, Abs;
    Tricorn: Keep, Flip;
    Celtic: Abs, Keep;
    Buffalo: Abs, Abs;
}

/// Runs `$body` with `$map` standing for the [`Map`] of a [`Formula`].
macro_rules! with_map {
    ($formula:expr, $map:ident => $body:expr) => {
        match $formula {
            $crate::Formula::Mandelbrot => {
                type $map = $crate::formula::Mandelbrot;
                $body
            }
            $crate::Formula::BurningShip => {
                type $map = $crate::formula::BurningShip;
                $body
            }
            $crate::Formula::Tricorn => {
                type $map = $crate::formula::Tricorn;
                $body
            }
            $crate::Formula::Celtic => {
                type $map = $crate::formula::Celtic;
                $body
            }
            $crate::Formula::Buffalo => {
                type $map = $crate::formula::Buffalo;
                $body
            }
        }
    };
}
pub(crate) use with_map;
