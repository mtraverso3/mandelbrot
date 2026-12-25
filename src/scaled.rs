use num_bigint::{BigInt, Sign};
use num_traits::{Signed, ToPrimitive, Zero};
use std::cmp::Ordering;
use std::ops::{Add, Div, Mul, Neg, Sub};

const MANTISSA_BITS: i32 = 53;

/// `mantissa * 2^exponent`: a number as precise as an f64, but of any size. Operations round just
/// as those of f64 do wherever that has normal numbers.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Scaled {
    /// From 0.5 up to 1 without the sign, or 0, which has the exponent 0
    mantissa: f64,
    exponent: i32,
}

impl Scaled {
    pub const ZERO: Self = Self {
        mantissa: 0.0,
        exponent: 0,
    };

    pub const fn from_f64(value: f64) -> Self {
        assert!(value.is_finite(), "scaled numbers must be finite");
        Self::new(value, 0)
    }

    /// `mantissa * 2^exponent` for any finite mantissa.
    pub(crate) const fn new(mantissa: f64, exponent: i32) -> Self {
        if mantissa == 0.0 {
            return Self::ZERO;
        }
        // Subnormal numbers have no exponent bits of their own
        let (mantissa, exponent) = if mantissa.is_subnormal() {
            (mantissa * pow2(64), exponent - 64)
        } else {
            (mantissa, exponent)
        };
        let bits = mantissa.to_bits();
        let biased = ((bits >> 52) & 0x7ff) as i32;
        Self {
            mantissa: f64::from_bits(bits & !(0x7ff << 52) | 1022 << 52),
            exponent: exponent + biased - 1022,
        }
    }

    pub(crate) fn pow2(exponent: i32) -> Self {
        Self::new(1.0, exponent)
    }

    pub(crate) fn parts(self) -> (f64, i32) {
        (self.mantissa, self.exponent)
    }

    /// The power of 2 just above its size.
    pub(crate) fn exponent(self) -> i32 {
        if self.mantissa == 0.0 {
            i32::MIN / 4
        } else {
            self.exponent
        }
    }

    /// Of a fixed point number, but for its last bits.
    pub(crate) fn from_fixed(value: &BigInt, frac_bits: u32) -> Self {
        let shift = value.bits().saturating_sub(64);
        let top = (value >> shift as usize).to_f64();
        Self::new(
            top.expect("64-bit values fit in f64"),
            shift as i32 - frac_bits as i32,
        )
    }

    /// The nearest number to `numerator / denominator`, which has to have a positive denominator.
    pub(crate) fn from_ratio(numerator: &BigInt, denominator: &BigInt) -> Self {
        // Quotients of at least 64 bits, whose last one also stands for all that would follow it,
        // round as the exact ones do
        let shift = 65 + denominator.bits() as i64 - numerator.bits() as i64;
        let left = |value: &BigInt, by: i64| value << by.max(0) as usize;
        let (dividend, divisor) = (left(&numerator.abs(), shift), left(denominator, -shift));
        let quotient = &dividend / &divisor;
        let inexact = &quotient * &divisor != dividend;
        let quotient = quotient.to_u128().expect("66 bits at most") | inexact as u128;
        let magnitude = Self::new(quotient as f64, -shift as i32);
        if numerator.sign() == Sign::Minus {
            -magnitude
        } else {
            magnitude
        }
    }

    /// The nearest integer to this times `factor`, with halves away from 0.
    pub(crate) fn times_rounded(self, factor: &BigInt) -> BigInt {
        let integer = (self.mantissa * pow2(MANTISSA_BITS)) as i64;
        let product = BigInt::from(integer) * factor;
        let shift = self.exponent - MANTISSA_BITS;
        if shift >= 0 {
            return product << shift as usize;
        }
        let shift = -shift as u64;
        if product.bits() < shift {
            return BigInt::zero();
        }
        let half = BigInt::from(1) << (shift - 1);
        let magnitude = (product.abs() + half) >> shift;
        if self.mantissa < 0.0 {
            -magnitude
        } else {
            magnitude
        }
    }

    /// The nearest f64, which is infinite or 0 for numbers past its range.
    pub fn to_f64(self) -> f64 {
        match self.exponent {
            1025.. => self.mantissa * f64::INFINITY,
            // Only the last multiplication can round
            -900..=1024 => self.mantissa * pow2(self.exponent - 1) * 2.0,
            -1100..-900 => self.mantissa * pow2(self.exponent + 200) * pow2(-200),
            _ => self.mantissa * 0.0,
        }
    }

    pub fn log2(self) -> f64 {
        let value = self.to_f64();
        if value.is_normal() {
            value.log2()
        } else {
            self.mantissa.log2() + self.exponent as f64
        }
    }

    pub fn log10(self) -> f64 {
        let value = self.to_f64();
        if value.is_normal() {
            value.log10()
        } else {
            self.mantissa.log10() + self.exponent as f64 * std::f64::consts::LOG10_2
        }
    }

    /// 2 to the power of `exponent`.
    pub fn exp2(exponent: f64) -> Self {
        let whole = exponent.floor();
        Self::new((exponent - whole).exp2(), whole as i32)
    }
}

/// `mantissa * 2^exponent`, which rounds twice if it is subnormal.
#[inline(always)]
pub(crate) fn ldexp(mantissa: f64, exponent: i32) -> f64 {
    match exponent {
        -1022..=1023 => mantissa * pow2(exponent),
        1024.. => mantissa * pow2(1023) * pow2((exponent - 1023).min(1023)),
        _ => mantissa * pow2(-1022) * pow2((exponent + 1022).max(-1022)),
    }
}

const fn pow2(exponent: i32) -> f64 {
    assert!(-1022 <= exponent && exponent <= 1023);
    f64::from_bits(((exponent + 1023) as u64) << 52)
}

impl From<f64> for Scaled {
    fn from(value: f64) -> Self {
        Self::from_f64(value)
    }
}

impl Eq for Scaled {}

impl PartialOrd for Scaled {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Scaled {
    fn cmp(&self, other: &Self) -> Ordering {
        // Exponents only compare between numbers of the same sign
        let key = |x: &Self| {
            let sign = if x.mantissa == 0.0 {
                0
            } else {
                x.mantissa.signum() as i64
            };
            (sign, sign * x.exponent as i64)
        };
        key(self)
            .cmp(&key(other))
            .then(self.mantissa.total_cmp(&other.mantissa))
    }
}

impl Neg for Scaled {
    type Output = Self;
    fn neg(self) -> Self {
        Self::new(-self.mantissa, self.exponent)
    }
}

impl Add for Scaled {
    type Output = Self;
    fn add(self, other: Self) -> Self {
        if self.mantissa == 0.0 {
            return other;
        }
        if other.mantissa == 0.0 {
            return self;
        }
        let (large, small) = if self.exponent >= other.exponent {
            (self, other)
        } else {
            (other, self)
        };
        let distance = large.exponent as i64 - small.exponent as i64;
        if distance > 64 {
            return large;
        }
        let sum = large.mantissa + small.mantissa * pow2(-distance as i32);
        Self::new(sum, large.exponent)
    }
}

impl Sub for Scaled {
    type Output = Self;
    fn sub(self, other: Self) -> Self {
        self + -other
    }
}

impl Mul for Scaled {
    type Output = Self;
    fn mul(self, other: Self) -> Self {
        Self::new(
            self.mantissa * other.mantissa,
            self.exponent + other.exponent,
        )
    }
}

impl Div for Scaled {
    type Output = Self;
    fn div(self, other: Self) -> Self {
        assert!(other.mantissa != 0.0, "division by zero");
        Self::new(
            self.mantissa / other.mantissa,
            self.exponent - other.exponent,
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(value: f64) -> Scaled {
        Scaled::from(value)
    }

    fn pow10(exponent: u32) -> BigInt {
        BigInt::from(10).pow(exponent)
    }

    /// Numbers of all sizes, that arithmetic on two of keeps within the range of f64.
    fn numbers() -> Vec<f64> {
        let mut state = 1u64;
        let mut values = vec![0.0, 1.0, -1.0, 0.5, 3.0, -0.1, 1e-150, 1e150];
        values.extend((0..200).map(|_| {
            state = state
                .wrapping_mul(6364136223846793005)
                .wrapping_add(1442695040888963407);
            let exponent = (state >> 32) as i32 % 400;
            let sign = if state & 1 == 0 { 1.0 } else { -1.0 };
            sign * (1.0 + (state >> 12) as f64 * pow2(-52)) * pow2(exponent / 4)
        }));
        values
    }

    #[test]
    fn converts_every_f64_exactly() {
        for value in
            numbers()
                .into_iter()
                .chain([f64::MAX, f64::MIN, f64::MIN_POSITIVE, 5e-324, -1.5e-310])
        {
            let scaled = s(value);
            assert_eq!(scaled.to_f64(), value);
            let mantissa = scaled.mantissa.abs();
            assert!((0.5..1.0).contains(&mantissa) || scaled == Scaled::ZERO);
        }
        assert_eq!(s(-0.0), Scaled::ZERO);
    }

    #[test]
    fn numbers_past_f64_become_infinite_or_zero() {
        let huge = s(1e200) * s(1e200);
        assert_eq!(huge.to_f64(), f64::INFINITY);
        assert_eq!((-huge).to_f64(), f64::NEG_INFINITY);
        assert_eq!((s(1.0) / huge).to_f64(), 0.0);
        assert_eq!((s(f64::MAX) * s(2.0)).to_f64(), f64::INFINITY);
        assert_eq!((s(5e-324) * s(0.75)).to_f64(), 5e-324);
        assert_eq!((s(5e-324) * s(0.25)).to_f64(), 0.0);
    }

    #[test]
    fn computes_and_orders_as_f64_does() {
        let numbers = numbers();
        for &a in &numbers {
            for &b in &numbers {
                assert_eq!((s(a) + s(b)).to_f64(), a + b, "{a:e} + {b:e}");
                assert_eq!((s(a) - s(b)).to_f64(), a - b, "{a:e} - {b:e}");
                assert_eq!((s(a) * s(b)).to_f64(), a * b, "{a:e} * {b:e}");
                if b != 0.0 {
                    assert_eq!((s(a) / s(b)).to_f64(), a / b, "{a:e} / {b:e}");
                }
                assert_eq!(s(a).partial_cmp(&s(b)), a.partial_cmp(&b), "{a:e}, {b:e}");
            }
        }
    }

    #[test]
    fn computes_past_the_range_of_f64() {
        let deep = Scaled::from_ratio(&BigInt::from(1), &pow10(1000));
        let deeper = deep * s(0.5);
        assert!(Scaled::ZERO < deeper && deeper < deep && -deep < -deeper);
        assert_eq!(deep - deeper, deeper);
        assert_eq!(((deep + deeper) / deep).to_f64(), 1.5);
        assert_eq!(deep + s(1.0), s(1.0));
        assert!((deep.log10() + 1000.0).abs() < 1e-9);
        assert!((deep.log2() + 1000.0 * std::f64::consts::LOG2_10).abs() < 1e-9);
        assert!(((Scaled::exp2(deep.log2()) / deep).to_f64() - 1.0).abs() < 1e-11);
        assert_eq!(Scaled::exp2(-3.0), s(0.125));
    }

    #[test]
    fn rounds_ratios_as_parsing_does() {
        for text in [
            "1",
            "-3",
            "9007199254740993",
            "9007199254740995",
            "1797693134862315708",
        ] {
            for scale in [0, 1, 17, 40, 300] {
                let numerator: BigInt = text.parse().unwrap();
                let expected: f64 = format!("{text}e-{scale}").parse().unwrap();
                let actual = Scaled::from_ratio(&numerator, &pow10(scale));
                assert_eq!(actual, s(expected), "{text}e-{scale}");
            }
        }
        assert_eq!(Scaled::from_ratio(&BigInt::ZERO, &pow10(5)), Scaled::ZERO);
        // Above the middle of two numbers by far less than a quotient shows
        let middle: BigInt = (BigInt::from((1u64 << 53) + 1) << 400usize) + 1;
        let above = Scaled::from_ratio(&middle, &(BigInt::from(1) << 400usize));
        assert_eq!(above.to_f64(), 9007199254740994.0);
    }

    #[test]
    fn rounds_products_to_integers() {
        let times = |value: f64, factor: i64| s(value).times_rounded(&BigInt::from(factor));
        assert_eq!(times(0.25, 10), BigInt::from(3));
        assert_eq!(times(-0.25, 10), BigInt::from(-3));
        assert_eq!(times(0.24, 10), BigInt::from(2));
        assert_eq!(times(3e20, 10), BigInt::from(3) * pow10(21));
        assert_eq!(times(1e-300, 10), BigInt::ZERO);
        let deep = Scaled::from_ratio(&BigInt::from(7), &pow10(1000));
        assert_eq!(deep.times_rounded(&pow10(1005)), BigInt::from(700_000));
    }
}
