use crate::bands::{ColorBands, MAX_PIECES};
use crate::render::RenderOptions;
use image::Rgb;
use std::fmt::{self, Display};
use std::str::FromStr;

const BUILT_IN_STOPS: usize = 16;

const CLASSIC: [[u8; 3]; BUILT_IN_STOPS] = [
    [66, 30, 15],
    [25, 7, 26],
    [9, 1, 47],
    [4, 4, 73],
    [0, 7, 100],
    [12, 44, 138],
    [24, 82, 177],
    [57, 125, 209],
    [134, 181, 229],
    [211, 236, 248],
    [241, 233, 191],
    [248, 201, 95],
    [255, 170, 0],
    [204, 128, 0],
    [153, 87, 0],
    [106, 52, 3],
];

const FIRE: [[u8; 3]; BUILT_IN_STOPS] = [
    [20, 0, 0],
    [60, 4, 0],
    [110, 10, 0],
    [160, 25, 0],
    [205, 50, 0],
    [235, 90, 5],
    [250, 135, 20],
    [255, 180, 50],
    [255, 220, 110],
    [255, 245, 190],
    [250, 210, 120],
    [235, 160, 50],
    [200, 100, 15],
    [150, 50, 5],
    [95, 20, 0],
    [50, 5, 0],
];

const OCEAN: [[u8; 3]; BUILT_IN_STOPS] = [
    [2, 10, 30],
    [4, 24, 58],
    [6, 42, 88],
    [8, 64, 116],
    [10, 90, 140],
    [18, 118, 160],
    [34, 148, 176],
    [64, 178, 190],
    [110, 206, 204],
    [170, 230, 220],
    [120, 200, 210],
    [70, 160, 190],
    [40, 120, 165],
    [22, 82, 130],
    [12, 50, 92],
    [6, 26, 56],
];

const MONO: [[u8; 3]; BUILT_IN_STOPS] = [
    [14, 14, 14],
    [23, 23, 23],
    [47, 47, 47],
    [84, 84, 84],
    [127, 127, 127],
    [170, 170, 170],
    [207, 207, 207],
    [231, 231, 231],
    [240, 240, 240],
    [231, 231, 231],
    [207, 207, 207],
    [170, 170, 170],
    [127, 127, 127],
    [84, 84, 84],
    [47, 47, 47],
    [23, 23, 23],
];

const SUNSET: [[u8; 3]; BUILT_IN_STOPS] = [
    [16, 8, 40],
    [40, 14, 72],
    [72, 20, 100],
    [110, 28, 120],
    [150, 36, 128],
    [192, 52, 122],
    [226, 80, 108],
    [246, 118, 94],
    [252, 160, 90],
    [254, 204, 120],
    [255, 236, 180],
    [236, 178, 140],
    [196, 120, 130],
    [140, 70, 120],
    [80, 36, 90],
    [36, 16, 58],
];

const THOUSANDTHS: f64 = 1000.0;

/// The interior's color unless another is chosen.
pub(crate) const WHITE: Rgb<u8> = Rgb([255, 255, 255]);

const LIGHT_HEIGHT: f64 = 1.0;
/// How much brighter the default light makes the points that face it, making up for its shadows.
const BRIGHTNESS_BOOST: f64 = 0.3;

/// Color bands in one cycle of a palette.
pub(crate) const CYCLE: f64 = 16.0;
/// Positions of [`Stop`]s in one cycle.
pub(crate) const STOP_UNITS: u16 = 10_000;
pub const MAX_STOPS: usize = 32;

/// A color of a gradient, and where it lies in the cycle, in ten-thousandths.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Stop {
    pub at: u16,
    pub color: [u8; 3],
}

/// Colors that escapes cycle through, by their position in the color bands: a gradient between
/// up to 32 stops, whose end runs into its start.
///
/// Its text form is a built-in palette's name, or the stops' colors in hex joined by dashes, as
/// in `000764-ffffff-ffaa00`. They are spread evenly unless followed by their positions, as in
/// `000764_0-ffffff_2500-ffaa00_9000`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Palette {
    stops: [Stop; MAX_STOPS],
    len: usize,
}

impl Default for Palette {
    fn default() -> Self {
        Self::CLASSIC
    }
}

impl Palette {
    pub const CLASSIC: Palette = Palette::evenly_spaced(&CLASSIC);
    pub const FIRE: Palette = Palette::evenly_spaced(&FIRE);
    pub const OCEAN: Palette = Palette::evenly_spaced(&OCEAN);
    pub const MONO: Palette = Palette::evenly_spaced(&MONO);
    pub const SUNSET: Palette = Palette::evenly_spaced(&SUNSET);

    pub const BUILT_IN: [(&str, Palette); 5] = [
        ("classic", Palette::CLASSIC),
        ("fire", Palette::FIRE),
        ("ocean", Palette::OCEAN),
        ("mono", Palette::MONO),
        ("sunset", Palette::SUNSET),
    ];

    const fn evenly_spaced(colors: &[[u8; 3]; BUILT_IN_STOPS]) -> Self {
        let mut stops = [Stop {
            at: 0,
            color: [0; 3],
        }; MAX_STOPS];
        let mut i = 0;
        while i < BUILT_IN_STOPS {
            stops[i] = Stop {
                at: even_position(i, BUILT_IN_STOPS),
                color: colors[i],
            };
            i += 1;
        }
        Self {
            stops,
            len: BUILT_IN_STOPS,
        }
    }

    /// Orders the stops by position. Two at the same one make a sharp edge.
    pub fn from_stops(stops: &[Stop]) -> Result<Self, ParsePaletteError> {
        if stops.is_empty() || stops.len() > MAX_STOPS {
            return Err(ParsePaletteError::Count(stops.len()));
        }
        if let Some(stop) = stops.iter().find(|stop| stop.at >= STOP_UNITS) {
            return Err(ParsePaletteError::Position(stop.at.to_string()));
        }
        let mut palette = Self {
            stops: [Stop::default(); MAX_STOPS],
            len: stops.len(),
        };
        palette.stops[..stops.len()].copy_from_slice(stops);
        palette.stops[..stops.len()].sort_by_key(|stop| stop.at);
        Ok(palette)
    }

    pub fn stops(&self) -> &[Stop] {
        &self.stops[..self.len]
    }

    pub(crate) fn color(&self, position: f64) -> Rgb<u8> {
        // Exact for a power of two, like `rem_euclid`, which is far slower
        let position = position - (position / CYCLE).floor() * CYCLE;
        let at = position * (STOP_UNITS as f64 / CYCLE);
        let stops = self.stops();
        let next = stops
            .iter()
            .position(|stop| stop.at as f64 > at)
            .unwrap_or(stops.len());
        let units = STOP_UNITS as f64;
        // Around the end of the cycle, the last stop runs into the first
        let last = stops.len() - 1;
        let (from, start) = match next {
            0 => (stops[last], stops[last].at as f64 - units),
            _ => (stops[next - 1], stops[next - 1].at as f64),
        };
        let (to, end) = match stops.get(next) {
            Some(stop) => (*stop, stop.at as f64),
            None => (stops[0], stops[0].at as f64 + units),
        };
        let t = (at - start) / (end - start);
        Rgb(std::array::from_fn(|i| {
            let (from, to) = (from.color[i] as f64, to.color[i] as f64);
            // Exact between equal colors
            (from + (to - from) * t) as u8
        }))
    }
}

/// Where stop `i` of `count` lies when they are spread evenly.
const fn even_position(i: usize, count: usize) -> u16 {
    (i * STOP_UNITS as usize / count) as u16
}

impl Display for Palette {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if let Some((name, _)) = Self::BUILT_IN.iter().find(|(_, p)| p == self) {
            return f.write_str(name);
        }
        let stops = self.stops();
        let even = stops
            .iter()
            .enumerate()
            .all(|(i, stop)| stop.at == even_position(i, stops.len()));
        for (i, stop) in stops.iter().enumerate() {
            let [r, g, b] = stop.color;
            let dash = if i > 0 { "-" } else { "" };
            write!(f, "{dash}{r:02x}{g:02x}{b:02x}")?;
            if !even {
                write!(f, "_{}", stop.at)?;
            }
        }
        Ok(())
    }
}

impl FromStr for Palette {
    type Err = ParsePaletteError;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        if let Some((_, palette)) = Self::BUILT_IN.iter().find(|(name, _)| *name == text) {
            return Ok(*palette);
        }
        let count = text.split('-').count();
        let stops = text
            .split('-')
            .enumerate()
            .map(|(i, stop)| {
                let (color, at) = match stop.split_once('_') {
                    Some((color, at)) => {
                        let error = || ParsePaletteError::Position(at.to_string());
                        (color, at.parse().map_err(|_| error())?)
                    }
                    None => (stop, even_position(i, count)),
                };
                let color = parse_color(color)
                    .ok_or_else(|| ParsePaletteError::Color(color.to_string()))?;
                Ok(Stop { at, color: color.0 })
            })
            .collect::<Result<Vec<_>, _>>()?;
        Self::from_stops(&stops)
    }
}

/// Reads a color written as six hex digits.
pub fn parse_color(text: &str) -> Option<Rgb<u8>> {
    if text.len() != 6 || !text.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    let [_, r, g, b] = u32::from_str_radix(text, 16).ok()?.to_be_bytes();
    Some(Rgb([r, g, b]))
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ParsePaletteError {
    Count(usize),
    Color(String),
    Position(String),
}

impl Display for ParsePaletteError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Self::Count(count) => write!(f, "{count} colors, but a palette has 1 to {MAX_STOPS}"),
            Self::Color(text) => write!(
                f,
                "\"{text}\" is neither a palette nor a color of six hex digits"
            ),
            Self::Position(text) => write!(
                f,
                "\"{text}\" is not a position from 0 to {}",
                STOP_UNITS - 1
            ),
        }
    }
}

impl std::error::Error for ParsePaletteError {}

/// The light that [`Shading::Normal`](crate::Shading::Normal) shades with.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Light {
    /// Where the light comes from, in degrees clockwise from the right.
    pub angle: f64,
    /// How dark the shadows are, from 0 for none to 1 for black.
    pub strength: f64,
}

impl Default for Light {
    fn default() -> Self {
        Self {
            angle: 45.0,
            strength: 0.7,
        }
    }
}

impl Light {
    pub(crate) fn shader(self) -> Shader {
        let (y, x) = self.angle.to_radians().sin_cos();
        Shader {
            direction: (x, y),
            ambient: 1.0 - self.strength,
            boost: 1.0 + BRIGHTNESS_BOOST * self.strength / Self::default().strength,
        }
    }
}

/// Fades escapes near the set into a color, which draws its thinnest filaments as smooth lines.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Outline {
    /// How far from the set it reaches, in thousandths of the image's width. 0 for no outline.
    pub width: f64,
    pub color: Rgb<u8>,
}

impl Default for Outline {
    fn default() -> Self {
        Self {
            width: 0.0,
            color: Rgb([0, 0, 0]),
        }
    }
}

impl Outline {
    /// Its reach in pixels of an image `image_width` pixels wide.
    pub(crate) fn reach(&self, image_width: f64) -> f64 {
        self.width / THOUSANDTHS * image_width
    }

    /// Fades `rgb`, at `distance` from the set, in the unit of `reach`.
    pub(crate) fn fade(&self, rgb: Rgb<u8>, distance: f64, reach: f64) -> Rgb<u8> {
        if distance >= reach {
            return rgb;
        }
        let t = distance / reach;
        let t = t * t * (3.0 - 2.0 * t);
        Rgb(std::array::from_fn(|i| {
            let (from, to) = (self.color[i] as f64, rgb[i] as f64);
            (from + (to - from) * t) as u8
        }))
    }
}

/// The coloring of a render as shaders take it, with the position of whole blocks of iterations
/// worked out beforehand, as f32 is too coarse for it.
#[derive(Clone, Copy, Debug)]
pub struct ShaderColors {
    /// The pieces of the bands: where each starts, 1 / its scale, how far [`ITERATION_BLOCK`]
    /// iterations move its colors, within one cycle, and its phase. Unused ones start past any
    /// count.
    pub bands: [[f32; 4]; MAX_PIECES],
    pub light: [f32; 2],
    pub ambient_light: f32,
    pub light_boost: f32,
    /// How many entries of `palette` are used.
    pub stops: u32,
    pub interior: [f32; 4],
    /// Its color, then its reach in pixels.
    pub outline: [f32; 4],
    /// Each stop's color, then its position in color bands.
    pub palette: [[f32; 4]; MAX_STOPS],
}

const ITERATION_BLOCK: f64 = 4096.0;
const UNUSED: [f32; 4] = [1e9, 0.0, 0.0, 0.0];

impl RenderOptions {
    /// How to draw a render whose bands are `bands`, or part of one, `image_width` pixels wide as a
    /// whole.
    pub fn shader_colors(&self, bands: ColorBands, image_width: f64) -> ShaderColors {
        let bands = self.drawn_bands(bands);
        let shader = self.light.shader();
        let (x, y) = shader.direction;
        let [red, green, blue] = self.interior.0.map(f32::from);
        let [outline_red, outline_green, outline_blue] = self.outline.color.0.map(f32::from);
        let reach = self.outline.reach(image_width) as f32;
        let mut palette = [[0.0; 4]; MAX_STOPS];
        for (entry, stop) in palette.iter_mut().zip(self.palette.stops()) {
            let [r, g, b] = stop.color.map(f32::from);
            *entry = [r, g, b, stop.at as f32 * (CYCLE as f32 / STOP_UNITS as f32)];
        }
        let mut pieces = [UNUSED; MAX_PIECES];
        for (entry, piece) in pieces.iter_mut().zip(bands.pieces()) {
            *entry = [
                piece.start as f32,
                (1.0 / piece.scale) as f32,
                (ITERATION_BLOCK / piece.scale).rem_euclid(CYCLE) as f32,
                piece.phase.rem_euclid(CYCLE) as f32,
            ];
        }
        ShaderColors {
            bands: pieces,
            light: [x as f32, y as f32],
            ambient_light: shader.ambient as f32,
            light_boost: shader.boost as f32,
            stops: self.palette.stops().len() as u32,
            interior: [red, green, blue, 0.0],
            outline: [outline_red, outline_green, outline_blue, reach],
            palette,
        }
    }
}

/// A [`Light`] as the shading formula uses it.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Shader {
    pub(crate) direction: (f64, f64),
    pub(crate) ambient: f64,
    pub(crate) boost: f64,
}

impl Shader {
    pub(crate) fn shade(&self, base: Rgb<u8>, normal: (f64, f64)) -> Rgb<u8> {
        let t = normal.0 * self.direction.0 + normal.1 * self.direction.1 + LIGHT_HEIGHT;
        let t = t / (1.0 + LIGHT_HEIGHT);
        let light = (t * (1.0 - self.ambient) + self.ambient).clamp(0.0, 1.0) * self.boost;
        Rgb(base
            .0
            .map(|channel| ((channel as f64 * light) as u32).min(255) as u8))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_round_trips() {
        for (name, palette) in Palette::BUILT_IN {
            assert_eq!(name.parse(), Ok(palette));
            assert_eq!(palette.to_string(), name);
        }
        for text in [
            "102030",
            "000764-ffffff-ffaa00",
            "000764_0-ffffff_2500-ffaa00_9999",
        ] {
            let palette: Palette = text.parse().unwrap();
            assert_eq!(palette.to_string(), text);
        }
        let unordered: Palette = "ffaa00_9000-ffffff_2500".parse().unwrap();
        assert_eq!(unordered.to_string(), "ffffff_2500-ffaa00_9000");
    }

    #[test]
    fn rejects_malformed_text() {
        let too_many = vec!["000000"; MAX_STOPS + 1].join("-");
        for text in [
            "",
            "plaid",
            "00076",
            "+00764",
            "000764-",
            "000764_10000",
            "000764_-1",
            "000764_x",
            "é0764",
            &too_many,
        ] {
            assert!(text.parse::<Palette>().is_err(), "{text}");
        }
    }

    #[test]
    fn palettes_cycle_through_their_colors() {
        for (_, palette) in Palette::BUILT_IN {
            for (i, stop) in palette.stops().iter().enumerate() {
                assert_eq!(palette.color(i as f64).0, stop.color);
                assert_eq!(palette.color(i as f64 + CYCLE).0, stop.color);
            }
            assert_eq!(palette.color(-0.5), palette.color(CYCLE - 0.5));
        }
    }

    #[test]
    fn gradients_run_between_their_stops() {
        let gray = |text: &str, at: f64| text.parse::<Palette>().unwrap().color(at * CYCLE).0[0];
        let ramp = "000000_2500-c80000_7500";
        for (at, expected) in [(0.25, 0), (0.5, 100), (0.75, 200), (0.0, 100), (0.875, 150)] {
            assert_eq!(gray(ramp, at), expected, "at {at}");
        }
        let edge = "000000_0-000000_5000-c80000_5000-c80000_9000";
        assert_eq!(gray(edge, 0.4999), 0);
        assert_eq!(gray(edge, 0.5), 200);
        assert_eq!(gray("c80000_300", 0.0), 200);
    }

    #[test]
    fn light_without_strength_leaves_colors_alone() {
        let color = Rgb([10, 100, 250]);
        let light = |angle, strength| Light { angle, strength }.shader();
        assert_eq!(light(30.0, 0.0).shade(color, (0.6, -0.8)), color);
        // Clockwise, as y points down
        let from_below = light(90.0, 1.0);
        assert_eq!(from_below.shade(color, (0.0, -1.0)), Rgb([0, 0, 0]));
        assert_eq!(from_below.shade(color, (0.0, 1.0)), Rgb([14, 142, 255]));
    }

    #[test]
    fn outlines_fade_in_towards_the_set() {
        let outline = Outline {
            width: 2.0,
            color: Rgb([0, 100, 200]),
        };
        let reach = outline.reach(1500.0);
        assert_eq!(reach, 3.0);
        let color = Rgb([200, 100, 0]);
        assert_eq!(outline.fade(color, 0.0, reach), outline.color);
        assert_eq!(outline.fade(color, 1.5, reach), Rgb([100, 100, 100]));
        assert_eq!(outline.fade(color, 3.0, reach), color);
        assert_eq!(Outline::default().fade(color, 0.0, 0.0), color);
    }
}
