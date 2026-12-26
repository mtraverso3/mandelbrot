use super::*;
use crate::bands::ColorBands;
use crate::deep::minibrot_near_the_tip;
use crate::perturbation::DEEP_FOLDED;
use crate::recolor::{PACKED_INTERIOR, count};
use crate::render::colorings;
use crate::{Formula, RenderOptions, Shading, Viewport, Zoom, preset, render};

/// A renderer of its own for each test, on a device they share: the Vulkan loader can crash when
/// one thread opens or closes a device while another uses its own.
fn gpu_renderer() -> GpuRenderer {
    static OPENED: OnceLock<GpuRenderer> = OnceLock::new();
    let opened = OPENED.get_or_init(|| GpuRenderer::new().unwrap());
    GpuRenderer::on(
        opened.device.clone(),
        opened.queue.clone(),
        opened.adapter_name.clone(),
    )
}

fn samples(
    gpu: &GpuRenderer,
    renderer: &Renderer,
    variant: Variant,
    chunking: Chunking,
) -> Vec<Sample> {
    let mut samples = Vec::new();
    let finished = pollster::block_on(gpu.run(
        renderer,
        variant,
        chunking,
        Output::Samples,
        &|| false,
        &mut |_, bytes| samples.extend(bytemuck::pod_collect_to_vec::<u8, Sample>(bytes)),
    ));
    assert!(finished.unwrap());
    samples
}

fn escapes(gpu: &GpuRenderer, renderer: &Renderer, variant: Variant) -> Vec<Option<usize>> {
    samples(gpu, renderer, variant, CHUNKING)
        .iter()
        .map(|s| (s.iterations < UNDECIDED).then_some(s.iterations as usize))
        .collect()
}

fn exact_escapes(renderer: &Renderer) -> Vec<Option<usize>> {
    let opts = renderer.options();
    let orbit = ReferenceOrbit::compute(renderer.view(), opts.max_iterations, 1.0);
    let pixel = renderer.pixel_size();
    let (left, top) = (opts.width as f64 / 2.0, opts.height as f64 / 2.0);
    (0..opts.height as usize * opts.width as usize)
        .map(|i| {
            let x = (i % opts.width as usize) as f64 - left;
            let y = (i / opts.width as usize) as f64 - top;
            orbit.escape_unskipped((x * pixel, y * pixel), renderer.unit(), opts.max_iterations)
        })
        .collect()
}

/// f32 rounding reshuffles iteration counts in chaotic texture, and can flip pixels that
/// escape right at the iteration limit, but must not change what is inside the set.
fn assert_close_to_exact(view: Viewport, max_iterations: usize, max_mismatch: f64) {
    assert_variant_close_to_exact(view, max_iterations, max_mismatch, false);
}

/// The same with offsets starting out with a separate exponent, whatever the zoom.
fn assert_deep_close_to_exact(view: Viewport, max_iterations: usize, max_mismatch: f64) {
    assert_variant_close_to_exact(view, max_iterations, max_mismatch, true);
}

fn assert_variant_close_to_exact(
    view: Viewport,
    max_iterations: usize,
    max_mismatch: f64,
    force_deep: bool,
) {
    let gpu = gpu_renderer();
    let opts = RenderOptions {
        width: 96,
        height: 64,
        max_iterations,
        shading: Shading::Normal,
        ..RenderOptions::default()
    };
    let renderer = Renderer::new(&view, &opts);
    let mut variant = Variant::new(&renderer);
    variant.deep |= force_deep;
    let actual = escapes(&gpu, &renderer, variant);
    let expected = exact_escapes(&renderer);
    assert!(
        expected.iter().any(|e| *e != expected[0]),
        "grid should not be uniform"
    );
    let pairs = || actual.iter().zip(&expected);
    let flipped = pairs().filter(|(a, e)| a.is_some() != e.is_some()).count();
    let mismatches = pairs().filter(|(a, e)| a != e).count();
    eprintln!(
        "{} at zoom {}{}: {mismatches}/{} differ, {flipped} flipped",
        view.formula,
        view.zoom,
        if variant.deep { " (deep)" } else { "" },
        expected.len()
    );
    let pixels = expected.len() as f64;
    assert!(flipped as f64 <= 0.001 * pixels, "{flipped} pixels flipped");
    assert!(
        mismatches as f64 <= max_mismatch * pixels,
        "{mismatches} pixels differ"
    );
}

#[test]
fn close_to_exact_on_full_view() {
    assert_close_to_exact(preset("mandelbrot").unwrap(), 1500, 0.01);
}

#[test]
fn close_to_exact_in_chaotic_spirals() {
    assert_close_to_exact(preset("spirals").unwrap(), 6000, 0.25);
}

#[test]
fn close_to_exact_when_reference_escapes_early() {
    assert_close_to_exact(Viewport::from_f64(0.2501, 0.0, 1e3), 2000, 0.01);
}

#[test]
fn close_to_exact_around_a_minibrot() {
    assert_close_to_exact(preset("mini-mandelbrot").unwrap(), 24000, 0.25);
}

fn deep_seahorse() -> Viewport {
    Viewport {
        center_x: "-1.24949889563508492587065068503213228909045011806661"
            .parse()
            .unwrap(),
        center_y: "0.03033300303590165779311010118330780526875599532123"
            .parse()
            .unwrap(),
        zoom: 4.7374e16.into(),
        formula: Formula::Mandelbrot,
    }
}

#[test]
fn close_to_exact_when_skipping_at_deep_zoom() {
    assert_close_to_exact(deep_seahorse(), 24000, 0.15);
}

#[test]
fn close_to_exact_at_the_edge_of_f32_range() {
    assert_close_to_exact(misiurewicz_i(DEEP_ZOOM), 3000, 0.01);
}

#[test]
fn bands_and_slices_match_a_single_dispatch() {
    let gpu = gpu_renderer();
    let opts = RenderOptions {
        width: 37,
        height: 23,
        max_iterations: 400,
        shading: Shading::Normal,
        ..RenderOptions::default()
    };
    let renderer = Renderer::new(&Viewport::from_f64(-0.7453, 0.1127, 150.0), &opts);
    let whole = Chunking {
        band_pixels: usize::MAX,
        slice_steps: u32::MAX,
    };
    let split = Chunking {
        band_pixels: 37 * 5,
        slice_steps: 7,
    };
    let variant = Variant::new(&renderer);
    let (whole, split) = (
        samples(&gpu, &renderer, variant, whole),
        samples(&gpu, &renderer, variant, split),
    );
    assert_eq!(
        bytemuck::cast_slice::<_, u8>(&whole),
        bytemuck::cast_slice::<_, u8>(&split)
    );
}

#[test]
fn points_on_the_grid_match_the_render() {
    let gpu = gpu_renderer();
    for zoom in [150.0, 1e12] {
        let opts = RenderOptions {
            width: 37,
            height: 23,
            max_iterations: 400,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let view = Viewport {
            zoom: zoom.into(),
            ..preset("spirals").unwrap()
        };
        let renderer = Renderer::new(&view, &opts);
        let whole = gpu.render(&view, &opts).unwrap();
        let points: Vec<[f32; 2]> = (0..23 * 37)
            .rev()
            .map(|i| [(i % 37) as f32, (i / 37) as f32])
            .collect();
        let mut colors = vec![0; points.len() * 4];
        let finished = pollster::block_on(gpu.render_points(
            &renderer,
            points.iter().copied(),
            || false,
            |start, rgba| colors[start * 4..][..rgba.len()].copy_from_slice(rgba),
        ));
        assert!(finished.unwrap());
        let (pixels, _) = colors.as_chunks::<4>();
        let rgb: Vec<u8> = pixels
            .iter()
            .rev()
            .flat_map(|&[r, g, b, _]| [r, g, b])
            .collect();
        assert_eq!(rgb, whole.into_raw(), "zoom {zoom}");
    }
}

#[test]
fn points_weigh_as_on_the_cpu() {
    let gpu = gpu_renderer();
    for shading in [Shading::Flat, Shading::Normal] {
        let opts = RenderOptions {
            width: 40,
            height: 30,
            shading,
            ..RenderOptions::default()
        };
        let renderer = Renderer::new(&preset("seahorse-spiral").unwrap(), &opts);
        let points: Vec<[f32; 2]> = (0..40 * 30)
            .map(|i| [(i % 40) as f32, (i / 40) as f32])
            .collect();
        let mut colors = Vec::new();
        pollster::block_on(gpu.render_points(
            &renderer,
            points.iter().copied(),
            || false,
            |_, rgba| colors.extend_from_slice(rgba),
        ))
        .unwrap();
        let expected = renderer.render_points(&points);
        let near = |(a, b): (&[u8; 4], &[u8; 4])| a[3].abs_diff(b[3]) <= 1;
        let agreeing = colors
            .as_chunks()
            .0
            .iter()
            .zip(&expected)
            .filter(|&p| near(p));
        // Rounding moves points that lie very close to the set
        assert!(agreeing.count() >= 1200 * 97 / 100, "{shading:?}");
        assert!(expected.iter().any(|c| c[3] == 0) && expected.iter().any(|c| c[3] > 50));
    }
}

#[test]
fn views_too_large_for_the_gpu_are_refused() {
    let gpu = gpu_renderer();
    let points = gpu.device.limits().max_storage_buffer_binding_size / 8 + 1;
    if points > 20_000_000 {
        return;
    }
    let opts = RenderOptions {
        width: 8,
        height: 8,
        max_iterations: points as usize,
        shading: Shading::Flat,
        ..RenderOptions::default()
    };
    let result = gpu.render(&Viewport::from_f64(-0.1, 0.1, 1e3), &opts);
    assert!(matches!(result, Err(GpuError::TooLarge(_))));
}

fn misiurewicz_i(zoom: impl Into<Zoom>) -> Viewport {
    Viewport {
        center_x: "0".parse().unwrap(),
        center_y: "1".parse().unwrap(),
        zoom: zoom.into(),
        formula: Formula::Mandelbrot,
    }
}

// The real nucleus of the period 3 minibrot, where the reference orbit falls to about 1e-80
// every third iteration
const PERIOD_3_NUCLEUS: &str =
    "-1.7548776662466927600495088963585286918946066177727931439892839706460806551280810";

#[test]
fn close_to_exact_past_f32_range() {
    for zoom in [
        1e40.into(),
        1e100.into(),
        "1e500".parse().unwrap(),
        crate::MAX_ZOOM,
    ] {
        assert_close_to_exact(misiurewicz_i(zoom), 6000, 0.01);
    }
}

#[test]
fn close_to_exact_around_minibrots_past_f64_range() {
    assert_close_to_exact(minibrot_near_the_tip(270), 270 * 15, 0.05);
}

#[test]
fn folded_formulas_are_exact_up_to_rounding_past_f64_range() {
    for formula in Formula::ALL {
        let view = Viewport {
            zoom: "1e400".parse().unwrap(),
            formula,
            ..Viewport::from_f64(-2.0, 0.0, 1.0)
        };
        assert_exact_up_to_rounding(&view, 3000, false);
    }
}

/// Around a minibrot, offsets grow large and then shrink back past f32 range each period.
#[test]
fn close_to_exact_around_deep_minibrots() {
    let reported = Viewport {
        center_x: "-0.08838737776273218893028400962618056135738284475"
            .parse()
            .unwrap(),
        center_y: "0.654575735382384482097983996380796959871583151918"
            .parse()
            .unwrap(),
        zoom: 5.719660313152768e37.into(),
        formula: Formula::Mandelbrot,
    };
    // Its texture is chaotic, but the minibrot's shape is not
    assert_close_to_exact(reported, 96000, 0.7);
    // Each lies about twice as deep as the view it is found in
    for zoom in [1e8, 1e11, 1e14, 1e20, 1e50] {
        let minibrot = crate::find_minibrot(&misiurewicz_i(zoom), 0.75, 24000).unwrap();
        assert_close_to_exact(minibrot.view, 24000, 0.05);
    }
}

/// Folds make for chaos nearly everywhere, so there every pixel that differs from exact iteration
/// has to be one that does so too when it moves by about as much as f32 rounds.
fn assert_exact_up_to_rounding(view: &Viewport, max_iterations: usize, force_deep: bool) {
    const ROUNDING: f64 = 1e-4;
    let gpu = gpu_renderer();
    let opts = RenderOptions {
        width: 95,
        height: 63,
        max_iterations,
        shading: Shading::Normal,
        ..RenderOptions::default()
    };
    let renderer = Renderer::new(view, &opts);
    let mut variant = Variant::new(&renderer);
    variant.deep |= force_deep;
    let actual = escapes(&gpu, &renderer, variant);
    let expected = exact_escapes(&renderer);
    let orbit = ReferenceOrbit::compute(view, max_iterations, 1.0);
    let pixel = renderer.pixel_size();
    let mut chaotic = 0;
    for (i, (actual, expected)) in actual.iter().zip(&expected).enumerate() {
        if actual == expected {
            continue;
        }
        let dx = ((i % 95) as f64 - 47.5) * pixel;
        let dy = ((i / 95) as f64 - 31.5) * pixel;
        let mut nudges = (1..=200).map(|k| {
            let (y, x) = (k as f64).sin_cos();
            let by = ROUNDING * k as f64 / 200.0;
            let nudged = (dx * (1.0 + x * by), dy * (1.0 + y * by));
            orbit.escape_unskipped(nudged, renderer.unit(), max_iterations)
        });
        assert!(
            nudges.any(|nudged| nudged != *expected),
            "{} at zoom {}, pixel {i}: {actual:?}, not {expected:?}",
            view.formula,
            view.zoom
        );
        chaotic += 1;
    }
    eprintln!(
        "{} at zoom {}: {chaotic}/{} pixels differ, all chaotic",
        view.formula,
        view.zoom,
        expected.len()
    );
}

#[test]
fn folded_formulas_are_exact_up_to_rounding() {
    for formula in Formula::ALL {
        let view = Viewport {
            formula,
            ..Viewport::from_f64(-0.6, -0.4, 0.8)
        };
        assert_exact_up_to_rounding(&view, 1000, false);
        assert_exact_up_to_rounding(&view, 1000, true);
    }
}

#[test]
fn folded_formulas_are_exact_up_to_rounding_at_deep_zoom() {
    for (formula, x, y) in DEEP_FOLDED {
        for zoom in [1e15, 1e40] {
            let view = Viewport {
                center_x: x.parse().unwrap(),
                center_y: y.parse().unwrap(),
                zoom: zoom.into(),
                formula,
            };
            assert_exact_up_to_rounding(&view, 3000, false);
        }
    }
}

#[test]
fn deep_path_close_to_exact_at_shallow_zoom() {
    assert_deep_close_to_exact(preset("mandelbrot").unwrap(), 1500, 0.01);
    assert_deep_close_to_exact(preset("spirals").unwrap(), 6000, 0.25);
    assert_deep_close_to_exact(Viewport::from_f64(0.2501, 0.0, 1e3), 2000, 0.01);
    assert_deep_close_to_exact(misiurewicz_i(1e20), 3000, 0.01);
    let nucleus = Viewport {
        center_x: PERIOD_3_NUCLEUS.parse().unwrap(),
        center_y: "0".parse().unwrap(),
        zoom: 40.0.into(),
        formula: Formula::Mandelbrot,
    };
    assert_deep_close_to_exact(nucleus, 3000, 0.01);
}

#[test]
fn deep_view_inside_a_minibrot_stays_interior() {
    let gpu = gpu_renderer();
    let view = Viewport {
        center_x: PERIOD_3_NUCLEUS.parse().unwrap(),
        center_y: format!("0.{}1", "0".repeat(44)).parse().unwrap(),
        zoom: 1e40.into(),
        formula: Formula::Mandelbrot,
    };
    let opts = RenderOptions {
        width: 32,
        height: 24,
        max_iterations: 3000,
        shading: Shading::Normal,
        ..RenderOptions::default()
    };
    let renderer = Renderer::new(&view, &opts);
    assert!(exact_escapes(&renderer).iter().all(Option::is_none));
    let escaped = escapes(&gpu, &renderer, Variant::new(&renderer));
    assert!(escaped.iter().all(Option::is_none), "{escaped:?}");
}

#[test]
fn shading_does_not_change_escapes() {
    let gpu = gpu_renderer();
    for view in [preset("spirals").unwrap(), deep_seahorse()] {
        let [normal, flat] = [Shading::Normal, Shading::Flat].map(|shading| {
            let opts = RenderOptions {
                width: 64,
                height: 48,
                max_iterations: 4000,
                shading,
                ..RenderOptions::default()
            };
            let renderer = Renderer::new(&view, &opts);
            escapes(&gpu, &renderer, Variant::new(&renderer))
        });
        assert_eq!(normal, flat, "zoom {}", view.zoom);
    }
}

#[test]
fn render_produces_requested_dimensions() {
    let gpu = gpu_renderer();
    for (width, height) in [(21, 9), (0, 5)] {
        let opts = RenderOptions {
            width,
            height,
            max_iterations: 50,
            shading: Shading::Normal,
            ..RenderOptions::default()
        };
        let img = gpu.render(&Viewport::from_f64(-0.75, 0.0, 1.0), &opts);
        assert_eq!(img.unwrap().dimensions(), (width, height));
    }
}

/// Outside chaotic texture, where f32 reshuffles iteration counts, colors match the CPU's to
/// within rounding.
#[test]
fn colors_match_the_cpu() {
    let gpu = gpu_renderer();
    let views = [
        preset("mandelbrot").unwrap(),
        Viewport::from_f64(0.2501, 0.0, 1e3),
    ];
    let opts = RenderOptions {
        width: 96,
        height: 64,
        max_iterations: 1500,
        ..RenderOptions::default()
    };
    for opts in colorings(opts) {
        for view in &views {
            let (cpu, gpu) = (render(view, &opts), gpu.render(view, &opts).unwrap());
            let differing = cpu
                .pixels()
                .zip(gpu.pixels())
                .filter(|(a, b)| a.0.iter().zip(b.0).any(|(x, y)| x.abs_diff(y) > 2))
                .count();
            let pixels = (opts.width * opts.height) as usize;
            assert!(
                differing * 100 <= pixels,
                "{differing}/{pixels} pixels differ at zoom {}, {}, {:?}",
                view.zoom,
                opts.palette,
                opts.shading
            );
        }
    }
}

#[test]
fn auto_iterations_match_the_cpu() {
    let gpu = gpu_renderer();
    let nucleus = |zoom: f64| Viewport {
        center_x: PERIOD_3_NUCLEUS.parse().unwrap(),
        center_y: "0".parse().unwrap(),
        zoom: zoom.into(),
        formula: Formula::Mandelbrot,
    };
    for view in [
        preset("mandelbrot").unwrap(),
        preset("spirals").unwrap(),
        nucleus(40.0),
        nucleus(1e12),
        misiurewicz_i(1e40),
        deep_seahorse(),
    ] {
        for (width, height) in [(400, 300), (1920, 1080)] {
            assert_eq!(
                gpu.auto_iterations(&view, width, height).unwrap(),
                crate::auto_iterations(&view, width, height),
                "zoom {} at {width}x{height}",
                view.zoom
            );
        }
    }
}

#[test]
fn bands_probed_on_the_gpu_are_close_to_the_cpu() {
    let gpu = gpu_renderer();
    for (view, max_iterations, max_shift) in [
        (preset("mandelbrot").unwrap(), 1500, 0.2),
        (preset("spirals").unwrap(), 6000, 0.2),
        // Escapes here depend on rounding, and with them the probe: a picture one pixel wider
        // shifts the CPU's own bands by 0.6
        (deep_seahorse(), 24000, 2.0),
        (misiurewicz_i(1e40), 1500, 0.2),
    ] {
        let opts = RenderOptions {
            width: 400,
            height: 300,
            max_iterations,
            ..RenderOptions::default()
        };
        let on_gpu = pollster::block_on(gpu.continuing(&view, &opts, None, None, || false));
        let actual = on_gpu.unwrap().unwrap().color_bands().values();
        let expected = Renderer::new(&view, &opts).color_bands().values();
        eprintln!("zoom {}: {actual:?}, on the CPU {expected:?}", view.zoom);
        assert!((actual[0] / expected[0] - 1.0).abs() < 0.05);
        assert!((actual[1] - expected[1]).abs() < max_shift);
    }
}

/// A view is probed once: its preview, full render and refinement take over the bands and the
/// orbit of the renderer that chose its iterations.
#[test]
fn renders_of_a_view_share_its_setup() {
    let gpu = gpu_renderer();
    for view in [preset("mini-mandelbrot").unwrap(), deep_seahorse()] {
        let opts = RenderOptions {
            width: 390,
            height: 844,
            ..RenderOptions::default()
        };
        let chosen =
            pollster::block_on(gpu.choosing_iterations(&view, &opts, None, None, || false));
        let chosen = chosen.unwrap().unwrap();
        let opts = *chosen.options();
        let again = pollster::block_on(gpu.continuing(&view, &opts, Some(&chosen), None, || false));
        let again = again.unwrap().unwrap();
        assert_eq!(again.color_bands(), chosen.color_bands());
        let preview = RenderOptions {
            width: 98,
            height: 211,
            ..opts
        };
        let preview = Renderer::for_gpu(&view, &preview, Some(&chosen), chosen.color_bands());
        assert_eq!(preview.color_bands(), chosen.color_bands());
        let orbit = |r: &Renderer| r.reference_orbit().unwrap().clone();
        assert!(Arc::ptr_eq(&orbit(&preview), &orbit(&chosen)));
        assert!(Arc::ptr_eq(&orbit(&again), &orbit(&chosen)));
    }
}

/// Including at zooms where the bulb test runs, which measures from the reference too.
#[test]
fn a_nearby_reference_is_as_exact_as_a_central_one() {
    let gpu = gpu_renderer();
    let opts = RenderOptions {
        width: 96,
        height: 64,
        ..RenderOptions::default()
    };
    for view in [
        preset("mandelbrot").unwrap(),
        Viewport::from_f64(-0.75, 0.05, 40.0),
        misiurewicz_i(1e20),
        misiurewicz_i(1e40),
    ] {
        let first = Renderer::unprobed_for_gpu(&view, &opts, None);
        for moved in [
            view.pan(1.0 / 3.0, 1.0 / 5.0),
            view.zoom_at(-0.25, 0.25, 2.0),
        ] {
            let exact = exact_escapes(&Renderer::new(&moved, &opts));
            let [central, nearby] = [None, Some(&first)].map(|previous| {
                let renderer = Renderer::unprobed_for_gpu(&moved, &opts, previous);
                let (x, _) = renderer.reference_orbit().unwrap().center();
                assert_eq!(*x == view.center_x, previous.is_some());
                let escapes = escapes(&gpu, &renderer, Variant::new(&renderer));
                escapes.iter().zip(&exact).filter(|(a, e)| a != e).count()
            });
            eprintln!(
                "zoom {}: {nearby} differ, {central} from a central one",
                moved.zoom
            );
            assert!(nearby <= central + 10, "zoom {}", moved.zoom);
        }
    }
}

/// Buffers left over from other views, limits, sizes and outputs change nothing.
#[test]
fn kept_buffers_draw_the_same_picture() {
    let gpu = gpu_renderer();
    let small = RenderOptions {
        width: 37,
        height: 23,
        max_iterations: 3000,
        ..RenderOptions::default()
    };
    let large = RenderOptions {
        width: 96,
        height: 64,
        ..small
    };
    let fewer = RenderOptions {
        max_iterations: 500,
        ..small
    };
    let deep = deep_seahorse();
    let first = Renderer::unprobed_for_gpu(&deep, &small, None);
    let moved = deep.pan(1.0 / 3.0, 0.0);
    let renderers = [
        Renderer::unprobed_for_gpu(&deep, &large, Some(&first)),
        Renderer::unprobed_for_gpu(&deep, &fewer, Some(&first)),
        Renderer::unprobed_for_gpu(&preset("spirals").unwrap(), &small, None),
        Renderer::unprobed_for_gpu(&moved, &small, Some(&first)),
        Renderer::unprobed_for_gpu(&misiurewicz_i(1e40), &large, None),
        first,
    ];
    for renderer in &renderers {
        gpu.release();
        let fresh = gpu.draw(renderer).unwrap();
        for before in &renderers {
            gpu.draw(before).unwrap();
            assert!(gpu.draw(renderer).unwrap() == fresh);
            let points = [[3.0, 4.0], [20.5, 11.25]];
            let mut colors = [Vec::new(), Vec::new()];
            for colors in &mut colors {
                pollster::block_on(gpu.render_points(
                    renderer,
                    points.into_iter(),
                    || false,
                    |_, rgba| colors.extend_from_slice(rgba),
                ))
                .unwrap();
                gpu.release();
            }
            assert_eq!(colors[0], colors[1]);
        }
    }
}

/// With one iteration, only the main cardioid and bulb test can make a pixel interior.
#[test]
fn bulb_test_matches_the_cpu_on_their_boundaries() {
    let gpu = gpu_renderer();
    let points = [
        (
            "0.37418786207085545544986036109667884930765540307786",
            "0.19341113569752782947724619433721328913571778753720",
        ),
        (
            "-0.86492442353296507064976584813925584906692239484552",
            "0.21036774620197412666312558040757474990564076519959",
        ),
    ];
    for (x, y) in points {
        for zoom in [1e4, 1e7, 1e9] {
            let view = Viewport {
                center_x: x.parse().unwrap(),
                center_y: y.parse().unwrap(),
                zoom: zoom.into(),
                formula: Formula::Mandelbrot,
            };
            let opts = RenderOptions {
                width: 64,
                height: 48,
                max_iterations: 1,
                shading: Shading::Flat,
                ..RenderOptions::default()
            };
            let renderer = Renderer::unprobed_for_gpu(&view, &opts, None).of_probe();
            let actual = samples(&gpu, &renderer, Variant::new(&renderer), CHUNKING);
            let size = renderer.pixel_size();
            let (cx, cy) = (view.center_x.to_f64(), view.center_y.to_f64());
            let (left, top) = renderer.origin();
            let mut inside = 0;
            for (i, sample) in actual.iter().enumerate() {
                let dx = ((i % 64) as f64 - left) * size;
                let dy = ((i / 64) as f64 - top) * size;
                let expected = crate::render::in_main_cardioid_or_bulb(cx + dx, cy + dy);
                assert_eq!(
                    sample.iterations == u32::MAX,
                    expected,
                    "pixel {i} at zoom {zoom:e}"
                );
                inside += expected as usize;
            }
            assert!(
                (1..actual.len()).contains(&inside),
                "boundary should cross the view"
            );
        }
    }
}

/// Recoloring runs on the CPU from what the GPU packed.
#[test]
fn recolored_escapes_match_a_fresh_render() {
    let gpu = gpu_renderer();
    let views = [
        (preset("mandelbrot").unwrap(), 1500),
        (preset("spirals").unwrap(), 6000),
        (deep_seahorse(), 24000),
        (misiurewicz_i(1e40), 3000),
        // Around 300,000 iterations, where f32 keeps little of the fraction
        (Viewport::from_f64(-0.75, 1e-5, 1e10), 400_000),
    ];
    for (view, max_iterations) in views {
        let opts = RenderOptions {
            width: 37,
            height: 23,
            max_iterations,
            ..RenderOptions::default()
        };
        let renderer = Renderer::new(&view, &opts);
        let mut escapes = Vec::new();
        let finished = pollster::block_on(gpu.render_rows_and_escapes(
            &renderer,
            || false,
            |_, _, packed| escapes.extend_from_slice(packed),
        ));
        assert!(finished.unwrap());
        assert_eq!(escapes.len(), 37 * 23);
        let escaped = escapes.iter().filter(|&&e| e != PACKED_INTERIOR).count();
        assert!(escaped * 4 > escapes.len(), "zoom {}", view.zoom);

        let mut counts: Vec<_> = escapes.iter().filter_map(|&e| count(e)).collect();
        counts.sort_by(f64::total_cmp);
        let (low, high) = (counts[counts.len() / 3], counts[counts.len() * 2 / 3]);
        let mut bent = renderer.color_bands().values();
        bent.extend([
            low.floor(),
            bent[0] * 3.0,
            high.floor() + 1.0,
            bent[0] / 2.0,
        ]);
        let bent = ColorBands::from_values(&bent).unwrap();
        let every_bands = [renderer.color_bands(), bent];
        for (opts, bands) in colorings(opts)
            .into_iter()
            .flat_map(|opts| every_bands.map(|bands| (opts, bands)))
        {
            let renderer = Renderer::for_gpu(&view, &opts, Some(&renderer), bands);
            let mut fresh = Vec::new();
            let finished = pollster::block_on(gpu.render_rows(
                &renderer,
                || false,
                |_, rows| fresh.extend_from_slice(rows),
            ));
            assert!(finished.unwrap());
            let recolored = crate::recolor(&escapes, bands, &opts);
            for (i, (a, b)) in fresh.chunks(4).zip(recolored.chunks(4)).enumerate() {
                let close = a.iter().zip(b).all(|(a, b)| a.abs_diff(*b) <= 2);
                assert!(
                    close,
                    "pixel {i} at zoom {}, {}, {:?}: {a:?}, {b:?}",
                    view.zoom, opts.palette, opts.shading
                );
            }
        }
    }
}

#[test]
fn painted_bands_match_the_ones_read_back() {
    let gpu = gpu_renderer();
    // As wide as the padding of a texture's rows asks for
    let opts = RenderOptions {
        width: 128,
        height: 50,
        max_iterations: 500,
        ..RenderOptions::default()
    };
    let renderer = Renderer::unprobed_for_gpu(&preset("elephant-valley").unwrap(), &opts, None);
    let variant = Variant::new(&renderer);
    let chunking = Chunking {
        band_pixels: 128 * 20,
        ..CHUNKING
    };
    let mut expected = Vec::new();
    let mut read = |_, rows: &[u8]| expected.extend_from_slice(rows);
    let run = gpu.run(
        &renderer,
        variant,
        chunking,
        Output::Rgba,
        &|| false,
        &mut read,
    );
    assert!(pollster::block_on(run).unwrap());

    let format = wgpu::TextureFormat::Rgba8Unorm;
    let painter = paint::Painter::new(&gpu.device, format);
    let mut painted = Vec::new();
    let paint = async |buffers: &Buffers, params: &Params, _: Readback| {
        let size = wgpu::Extent3d {
            width: params.width,
            height: params.rows,
            depth_or_array_layers: 1,
        };
        let usage = wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC;
        let texture = gpu.device.create_texture(&wgpu::TextureDescriptor {
            label: None,
            size,
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format,
            usage,
            view_formats: &[],
        });
        painter.paint(&gpu, buffers, &texture);
        let mut encoder = gpu.device.create_command_encoder(&Default::default());
        encoder.copy_texture_to_buffer(
            texture.as_image_copy(),
            wgpu::TexelCopyBufferInfo {
                buffer: &buffers.targets.readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(params.width * 4),
                    rows_per_image: None,
                },
            },
            size,
        );
        gpu.queue.submit([encoder.finish()]);
        let bytes = (params.width * params.rows * 4) as u64;
        gpu.read(Readback::new(&buffers.targets.readback, bytes), |rows| {
            painted.extend_from_slice(rows)
        })
        .await
    };
    let run = gpu.run_bands(
        &renderer,
        variant,
        chunking,
        Output::Drawn,
        &|| false,
        paint,
    );
    assert!(pollster::block_on(run).unwrap());
    assert!(painted == expected);
}
