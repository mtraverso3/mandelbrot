mod bands;
mod bla;
mod color;
mod coordinate;
mod deep;
mod fill;
mod formula;
#[cfg(feature = "gpu")]
mod gpu;
mod julia;
mod nucleus;
mod perturbation;
mod probe;
mod recolor;
mod render;
mod resample;
mod scaled;
mod weight;
mod zoom;

pub use bands::ColorBands;
pub use color::{
    Light, MAX_STOPS, Outline, Palette, ParsePaletteError, ShaderColors, Stop, parse_color,
};
pub use coordinate::{Coordinate, ParseCoordinateError};
pub use formula::{Formula, ParseFormulaError};
#[cfg(all(feature = "gpu", target_arch = "wasm32"))]
pub use gpu::GpuCanvas;
#[cfg(feature = "gpu")]
pub use gpu::{GpuError, GpuRenderer};
pub use julia::render_julia;
pub use nucleus::{Minibrot, find_minibrot};
pub use perturbation::{ReferenceOrbit, TinyPoint};
pub use probe::{Samples, Tally};
pub use recolor::{PackedEscape, recolor};
pub use render::{
    MAX_AUTO_ITERATIONS, MAX_ZOOM, PERTURBATION_ZOOM, RenderOptions, Renderer, Shading, Viewport,
    auto_iterations, render, render_rows,
};
pub use resample::resize_lanczos3;
pub use scaled::Scaled;
pub use weight::{INTERIOR_POINT, point_weight};
pub use zoom::Zoom;

pub fn downsample(img: &image::RgbImage) -> image::RgbImage {
    resize_lanczos3(img, img.width() / 2, img.height() / 2)
}

pub const PRESETS: [(&str, Formula, &str, &str, f64); 16] = [
    ("mandelbrot", Formula::Mandelbrot, "-0.75", "0", 1.0),
    (
        "mini-mandelbrot",
        Formula::Mandelbrot,
        "-1.249559196",
        "0.030466443",
        1.73e6,
    ),
    (
        "spirals",
        Formula::Mandelbrot,
        "-1.2494989",
        "0.0303330",
        7.437e7,
    ),
    (
        "quad-spiral",
        Formula::Mandelbrot,
        "-0.4621603",
        "-0.5823998",
        2.633507e7,
    ),
    (
        "elephant-valley",
        Formula::Mandelbrot,
        "0.2855",
        "0.0114",
        400.0,
    ),
    (
        "seahorse-spiral",
        Formula::Mandelbrot,
        "-0.7436438870",
        "0.1318259042",
        5e4,
    ),
    (
        "triple-spiral",
        Formula::Mandelbrot,
        "-0.0886",
        "0.6547",
        3000.0,
    ),
    (
        "double-spiral",
        Formula::Mandelbrot,
        "-0.774680610627",
        "-0.137416885604",
        1e6,
    ),
    (
        "julia-island",
        Formula::Mandelbrot,
        "-1.768778833",
        "-0.001738996",
        3e6,
    ),
    ("tendrils", Formula::Mandelbrot, "-0.1011", "0.9563", 1000.0),
    ("burning-ship", Formula::BurningShip, "-0.5", "-0.5", 0.8),
    ("tricorn", Formula::Tricorn, "-0.25", "0", 0.65),
    ("celtic", Formula::Celtic, "-0.6", "0", 0.65),
    ("buffalo", Formula::Buffalo, "-0.4", "-0.3", 0.7),
    (
        "little-ship",
        Formula::BurningShip,
        "-1.755",
        "-0.035",
        20.0,
    ),
    (
        "tall-masts",
        Formula::BurningShip,
        "-1.861",
        "-0.0045",
        200.0,
    ),
];

pub fn preset(name: &str) -> Option<Viewport> {
    PRESETS
        .iter()
        .find(|(n, ..)| *n == name)
        .map(|(_, formula, x, y, zoom)| Viewport {
            center_x: x.parse().expect("valid preset"),
            center_y: y.parse().expect("valid preset"),
            zoom: Zoom::from(*zoom),
            formula: *formula,
        })
}
