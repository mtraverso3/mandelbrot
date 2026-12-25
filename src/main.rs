use clap::builder::PossibleValuesParser;
use clap::{Args, Parser, Subcommand};
use image::{ImageFormat, ImageResult, Rgb, RgbImage};
use mandelbrot::{
    Coordinate, Formula, Light, MAX_ZOOM, Outline, PRESETS, Palette, RenderOptions, Renderer,
    Shading, Viewport, Zoom, downsample, parse_color, preset, render,
};
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use std::time::Instant;

/// Mandelbrot Set Generator CLI
#[derive(Parser, Debug)]
#[command(author, version, about, long_about = None)]
struct Cli {
    #[command(subcommand)]
    command: Commands,

    /// Output file path
    #[arg(short, long, global = true, default_value = "output.png")]
    output: PathBuf,

    /// Also save a half-size, anti-aliased copy next to the output
    #[arg(short, long, global = true)]
    resize: bool,

    /// Show timing information
    #[arg(short, long, global = true)]
    verbose: bool,

    /// Image width in pixels
    #[arg(long, global = true, default_value_t = RenderOptions::default().width, value_parser = clap::value_parser!(u32).range(1..))]
    width: u32,

    /// Image height in pixels
    #[arg(long, global = true, default_value_t = RenderOptions::default().height, value_parser = clap::value_parser!(u32).range(1..))]
    height: u32,

    /// Maximum iterations per pixel, or "auto" to pick one from the view
    #[arg(long, global = true, default_value = "1500", value_parser = iterations)]
    iterations: Iterations,

    /// Shading mode
    #[arg(long, global = true, value_enum, default_value_t = RenderOptions::default().shading)]
    shading: Shading,

    /// Color palette: classic, fire, ocean, mono, sunset, or up to 32 hex colors to cycle through,
    /// like 000764-ffffff-ffaa00, each with an optional position from 0 to 9999, like ffffff_2500
    #[arg(long, global = true, default_value_t = RenderOptions::default().palette)]
    palette: Palette,

    /// How fast the colors change across the image, as a multiple of the usual
    #[arg(long, global = true, default_value_t = 1.0, value_parser = positive)]
    density: f64,

    /// How far to move the colors along the palette, where 1 is once around
    #[arg(long, global = true, default_value_t = 0.0, allow_negative_numbers = true, value_parser = finite)]
    shift: f64,

    /// Color of the points in the set, in hex
    #[arg(long, global = true, default_value = "ffffff", value_parser = color)]
    interior: Rgb<u8>,

    /// Direction the light comes from, in degrees clockwise from the right
    #[arg(long, global = true, default_value_t = Light::default().angle, allow_negative_numbers = true, value_parser = finite)]
    light_angle: f64,

    /// Strength of the light's shadows, from 0 to 1
    #[arg(long, global = true, default_value_t = Light::default().strength, value_parser = fraction)]
    light_strength: f64,

    /// Fade points near the set into the outline color: how far from it, in thousandths of the
    /// image's width
    #[arg(long, global = true, default_value_t = 0.0, value_parser = non_negative)]
    outline: f64,

    /// Color of the outline, in hex
    #[arg(long, global = true, default_value = "000000", value_parser = color)]
    outline_color: Rgb<u8>,

    /// Render on the GPU (requires the `gpu` feature)
    #[arg(long, global = true)]
    gpu: bool,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Use a predefined location
    Preset(PresetArgs),
    /// Use custom coordinates
    Custom(CustomArgs),
}

#[derive(Args, Debug)]
struct PresetArgs {
    /// Location to render
    #[arg(short, long, default_value = "mandelbrot", value_parser = PossibleValuesParser::new(PRESETS.map(|(name, ..)| name)))]
    location: String,

    /// Zoom multiplier applied to the preset
    #[arg(short, long, default_value = "1")]
    zoom: Zoom,
}

#[derive(Args, Debug)]
struct CustomArgs {
    /// Real coordinate of the image center, to any number of decimal places
    #[arg(short, allow_negative_numbers = true)]
    x: Coordinate,

    /// Imaginary coordinate of the image center, to any number of decimal places
    #[arg(short, allow_negative_numbers = true)]
    y: Coordinate,

    /// Zoom factor, where 1 shows the whole set (up to 1e1000)
    #[arg(short)]
    zoom: Zoom,

    /// Which fractal the coordinates are in
    #[arg(short, long, value_enum, default_value_t = Formula::Mandelbrot)]
    fractal: Formula,
}

#[derive(Clone, Copy, Debug)]
enum Iterations {
    Auto,
    Fixed(usize),
}

fn iterations(value: &str) -> Result<Iterations, String> {
    match value {
        "auto" => Ok(Iterations::Auto),
        _ => match value.parse::<usize>() {
            Ok(0) => Err("must be at least 1".into()),
            Ok(n) => Ok(Iterations::Fixed(n)),
            Err(_) => Err("expected a number or \"auto\"".into()),
        },
    }
}

fn positive(value: &str) -> Result<f64, String> {
    match value.parse::<f64>() {
        Ok(v) if v > 0.0 && v.is_finite() => Ok(v),
        Ok(_) => Err("must be a positive number".into()),
        Err(e) => Err(e.to_string()),
    }
}

fn finite(value: &str) -> Result<f64, String> {
    match value.parse::<f64>() {
        Ok(v) if v.is_finite() => Ok(v),
        Ok(_) => Err("must be finite".into()),
        Err(e) => Err(e.to_string()),
    }
}

fn non_negative(value: &str) -> Result<f64, String> {
    match finite(value)? {
        v if v >= 0.0 => Ok(v),
        _ => Err("must not be negative".into()),
    }
}

fn fraction(value: &str) -> Result<f64, String> {
    match value.parse::<f64>() {
        Ok(v) if (0.0..=1.0).contains(&v) => Ok(v),
        Ok(_) => Err("must be from 0 to 1".into()),
        Err(e) => Err(e.to_string()),
    }
}

fn color(value: &str) -> Result<Rgb<u8>, String> {
    parse_color(value).ok_or_else(|| "expected six hex digits, like ffaa00".into())
}

fn resized_path(output: &Path) -> PathBuf {
    let stem = output.file_stem().unwrap_or_default().to_string_lossy();
    let name = match output.extension() {
        Some(ext) => format!("{stem}_resized.{}", ext.to_string_lossy()),
        None => format!("{stem}_resized"),
    };
    output.with_file_name(name)
}

fn save(img: &RgbImage, path: &Path) -> ImageResult<()> {
    let format = ImageFormat::from_path(path).unwrap_or(ImageFormat::Png);
    img.save_with_format(path, format)
}

fn save_outputs(img: &RgbImage, output: &Path, resize: bool) -> ImageResult<()> {
    save(img, output)?;
    if resize {
        save(&downsample(img), &resized_path(output))?;
    }
    Ok(())
}

/// Where the image is computed, so the rest of the CLI need not know about the `gpu` feature.
enum Backend {
    Cpu,
    #[cfg(feature = "gpu")]
    Gpu(Box<mandelbrot::GpuRenderer>),
}

impl Backend {
    fn new(gpu: bool, verbose: bool) -> Result<Self, String> {
        if !gpu {
            return Ok(Self::Cpu);
        }
        #[cfg(feature = "gpu")]
        {
            let gpu = mandelbrot::GpuRenderer::new().map_err(|e| e.to_string())?;
            if verbose {
                println!("Rendering on {}", gpu.adapter_name());
            }
            Ok(Self::Gpu(Box::new(gpu)))
        }
        #[cfg(not(feature = "gpu"))]
        {
            let _ = verbose;
            Err("this build has no GPU support; rebuild with `--features gpu`".into())
        }
    }

    fn render(&self, view: &Viewport, opts: &RenderOptions) -> Result<RgbImage, String> {
        match self {
            Self::Cpu => Ok(render(view, opts)),
            #[cfg(feature = "gpu")]
            Self::Gpu(gpu) => gpu.render(view, opts).map_err(|e| e.to_string()),
        }
    }

    /// Renders with the iteration limit the view needs, returning it too.
    fn render_choosing_iterations(
        &self,
        view: &Viewport,
        opts: &RenderOptions,
    ) -> Result<(RgbImage, usize), String> {
        match self {
            Self::Cpu => {
                let renderer = Renderer::choosing_iterations(view, opts, None, None);
                Ok((renderer.render(), renderer.max_iterations()))
            }
            #[cfg(feature = "gpu")]
            Self::Gpu(gpu) => gpu
                .render_choosing_iterations(view, opts)
                .map_err(|e| e.to_string()),
        }
    }
}

fn run(cli: &Cli, view: &Viewport, start: Instant) -> Result<(), String> {
    let backend = Backend::new(cli.gpu, cli.verbose)?;
    let mut opts = RenderOptions {
        width: cli.width,
        height: cli.height,
        shading: cli.shading,
        palette: cli.palette,
        interior: cli.interior,
        light: Light {
            angle: cli.light_angle,
            strength: cli.light_strength,
        },
        density: cli.density,
        shift: cli.shift,
        outline: Outline {
            width: cli.outline,
            color: cli.outline_color,
        },
        ..RenderOptions::default()
    };
    let (img, iterations) = match cli.iterations {
        Iterations::Fixed(n) => {
            opts.max_iterations = n;
            (backend.render(view, &opts)?, n)
        }
        Iterations::Auto => backend.render_choosing_iterations(view, &opts)?,
    };
    if cli.verbose {
        println!(
            "Rendered {}x{} with {} iterations in {:.3?}",
            img.width(),
            img.height(),
            iterations,
            start.elapsed()
        );
    }

    let save_start = Instant::now();
    save_outputs(&img, &cli.output, cli.resize)
        .map_err(|e| format!("failed to save image: {e}"))?;
    if cli.verbose {
        println!("Saved in {:.3?}", save_start.elapsed());
        println!("Total: {:.3?}", start.elapsed());
    }
    Ok(())
}

fn main() -> ExitCode {
    let cli = Cli::parse();
    let start = Instant::now();

    let view = match &cli.command {
        Commands::Preset(args) => {
            let base = preset(&args.location).expect("validated by clap");
            Viewport {
                zoom: base.zoom * args.zoom,
                ..base
            }
        }
        Commands::Custom(args) => Viewport {
            center_x: args.x.clone(),
            center_y: args.y.clone(),
            zoom: args.zoom,
            formula: args.fractal,
        },
    };
    if view.zoom > MAX_ZOOM {
        eprintln!(
            "Error: zoom {} is past the deepest supported zoom of {MAX_ZOOM}",
            view.zoom
        );
        return ExitCode::FAILURE;
    }
    match run(&cli, &view, start) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("Error: {e}");
            ExitCode::FAILURE
        }
    }
}
