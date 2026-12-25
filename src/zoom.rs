use crate::coordinate::{ParseCoordinateError, parse_decimal, pow10};
use crate::scaled::Scaled;
use num_bigint::BigInt;
use std::fmt;
use std::ops::Mul;
use std::str::FromStr;

/// How many times a view is magnified, which goes deeper than an f64 can hold. As text it is a
/// decimal number that parses to exactly the same zoom.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct Zoom(Scaled);

impl Zoom {
    /// Zooming out ends here, which is also the smallest number that parses as a zoom.
    pub const MIN: Self = Self(Scaled::from_f64(5e-324));

    pub const fn from_f64(zoom: f64) -> Self {
        assert!(
            zoom > 0.0 && zoom.is_finite(),
            "zooms must be positive and finite"
        );
        Self(Scaled::from_f64(zoom))
    }

    /// The deepest zoom there is support for, 1e1000.
    pub(crate) const MAX: Self = Self(Scaled::new(8569276860180406.0, 3269));

    /// The zoom that is 2 to the power of `log2`.
    pub fn from_log2(log2: f64) -> Self {
        Self::at_least_min(Scaled::exp2(log2))
    }

    pub(crate) fn at_least_min(zoom: Scaled) -> Self {
        Self(zoom).max(Self::MIN)
    }

    pub fn scaled(self) -> Scaled {
        self.0
    }

    pub fn log2(self) -> f64 {
        self.0.log2()
    }

    /// How many times as deep as `other` this is, or infinity or 0 past the range of f64.
    pub fn ratio(self, other: Self) -> f64 {
        (self.0 / other.0).to_f64()
    }
}

impl From<f64> for Zoom {
    fn from(zoom: f64) -> Self {
        Self::from_f64(zoom)
    }
}

impl<T: Into<Zoom>> Mul<T> for Zoom {
    type Output = Self;
    fn mul(self, factor: T) -> Self {
        Self::at_least_min(self.0 * factor.into().0)
    }
}

impl FromStr for Zoom {
    type Err = ParseCoordinateError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let s = s.trim();
        let zoom = match s.parse::<f64>() {
            Ok(zoom) if zoom.is_finite() => Scaled::from(zoom),
            _ => {
                let (digits, scale) = parse_decimal(s)?;
                let power = pow10(scale.unsigned_abs() as u32);
                if scale < 0 {
                    Scaled::from_ratio(&(digits * power), &BigInt::from(1))
                } else {
                    Scaled::from_ratio(&digits, &power)
                }
            }
        };
        if zoom <= Scaled::ZERO {
            return Err(ParseCoordinateError("must be a positive number"));
        }
        Ok(Self(zoom))
    }
}

impl fmt::Display for Zoom {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let zoom = self.0.to_f64();
        if zoom.is_infinite() {
            f.write_str(&format_past_f64(*self))
        } else if (1e-6..1e21).contains(&zoom) {
            write!(f, "{zoom}")
        } else {
            write!(f, "{zoom:e}")
        }
    }
}

/// The fewest digits that parse to the same zoom.
fn format_past_f64(zoom: Zoom) -> String {
    let mut exponent = zoom.0.log10().floor() as u32;
    // The logarithm may round up to the next power of 10
    if Scaled::from_ratio(&pow10(exponent), &BigInt::from(1)) > zoom.0 {
        exponent -= 1;
    }
    let with_digits = |digits: u32| {
        // The integer nearest to zoom / 10^(exponent + 1 - digits)
        let unit = pow10(exponent + 1 - digits);
        let twice: BigInt = zoom.0.times_rounded(&BigInt::from(2));
        let nearest: BigInt = (twice + &unit) / (unit * 2);
        let text = nearest.to_string();
        // Rounding up may have added a digit
        let exponent = exponent + text.len() as u32 - digits;
        let (first, rest) = text.split_at(1);
        match rest.trim_end_matches('0') {
            "" => format!("{first}e{exponent}"),
            rest => format!("{first}.{rest}e{exponent}"),
        }
    };
    // Any f64 mantissa is told apart by 17 digits
    (1..17)
        .map(with_digits)
        .find(|text| text.parse() == Ok(zoom))
        .unwrap_or_else(|| with_digits(17))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn z(text: &str) -> Zoom {
        text.parse().unwrap()
    }

    #[test]
    fn parses_what_f64_holds_as_f64_does() {
        for text in [
            "1",
            "0.1",
            ".5",
            "7.",
            "+3",
            "1.0025e2",
            "4.7374E16",
            "26335070",
            "1e250",
            "1.7976931348623157e308",
            "123456789012345678901234567890.12345678901234567890",
            "5e-324",
        ] {
            assert_eq!(z(text), Zoom::from(text.parse::<f64>().unwrap()), "{text}");
        }
        assert_eq!(z(" 2 "), Zoom::from(2.0));
    }

    #[test]
    fn rejects_what_is_no_zoom() {
        for text in [
            "", "0", "-1", "-1e400", "1e-400", "inf", "Infinity", "NaN", "1e", "1e5x", "0x10",
            "1e99999", "1,5",
        ] {
            assert!(text.parse::<Zoom>().is_err(), "{text}");
        }
    }

    #[test]
    fn formats_briefly() {
        for text in [
            "1",
            "0.0625",
            "0.000001",
            "1e-7",
            "26335070",
            "123456789012345680000",
            "1e21",
            "4.7374e30",
            "1e250",
            "1.7976931348623157e308",
            "1e309",
            "2.5e400",
            "9.999999999999999e999",
            "1e1000",
        ] {
            assert_eq!(z(text).to_string(), text);
        }
    }

    #[test]
    fn text_parses_to_the_same_zoom() {
        let mut zoom = z("1.2345e-20");
        while zoom < z("1e1010") {
            assert_eq!(z(&zoom.to_string()), zoom, "{zoom}");
            let next = zoom * 1.3337;
            assert!((next.ratio(zoom) - 1.3337).abs() < 1e-15);
            zoom = next;
        }
        for exponent in (300..1000).step_by(9) {
            for zoom in [z(&format!("1e{exponent}")), z(&format!("9.999e{exponent}"))] {
                for near in [
                    zoom,
                    zoom * (1.0 + f64::EPSILON),
                    zoom * (1.0 - f64::EPSILON),
                ] {
                    assert_eq!(z(&near.to_string()), near, "{near}");
                }
            }
        }
    }

    #[test]
    fn parses_correctly_rounded_past_f64() {
        // 2^1100, the middle between it and the next number, and just past that
        let power: BigInt = BigInt::from(1) << 1100usize;
        let half: BigInt = BigInt::from(1) << 1047usize;
        let exact = Zoom::from_log2(1100.0);
        assert_eq!(z(&power.to_string()), exact);
        assert_eq!(z(&(&power + &half).to_string()), exact);
        let past: BigInt = &power + &half + 1;
        assert!(z(&past.to_string()) > exact);
    }

    #[test]
    fn compares_zooms_across_the_range_of_f64() {
        let deep = z("1e1000");
        assert!(deep > Zoom::from(f64::MAX));
        assert!((deep.ratio(z("2e999")) - 5.0).abs() < 1e-14);
        assert_eq!(deep.ratio(z("1")), f64::INFINITY);
        assert_eq!(z("1").ratio(deep), 0.0);
        assert!((deep.log2() - 1000.0 * std::f64::consts::LOG2_10).abs() < 1e-9);
        assert!((Zoom::from_log2(deep.log2()).ratio(deep) - 1.0).abs() < 1e-11);
        assert_eq!(z("1e-300") * 1e-300, Zoom::MIN);
        let back = z("1e600") * z("1e-300") * 1e-300;
        assert!((back.ratio(z("1")) - 1.0).abs() < 1e-15);
    }
}
