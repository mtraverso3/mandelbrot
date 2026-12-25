# Mandelbrot CLI

A command-line tool written in Rust to generate Mandelbrot set images. Choose from preset locations or specify custom coordinates.

Interactive web explorer at: https://mandelbrot.mtraverso.net/

## Example Outputs

|               Mandelbrot               |             Minibrot              |          Spirals          |
|:--------------------------------------:|:---------------------------------:|:-------------------------:|
| ![Mandelbrot](examples/mandelbrot.png) | ![Minibrot](examples/mini-mandelbrot.png) | ![Spirals](examples/spirals.png) |


## Features
- The Mandelbrot set and its relatives: Burning Ship, Tricorn, Celtic and Buffalo
- Preset locations or custom coordinates
- Deep zoom down to 10¹⁰⁰⁰, using perturbation theory past the limits of 64-bit floats
- Automatic iteration limits, normal-map or flat shading, and optional antialiasing
- Color palettes: classic, fire, ocean, mono and sunset, or your own gradients, with adjustable
  color density, light, outline and interior color
- GPU rendering with [wgpu](https://wgpu.rs), natively and through WebGPU in the browser

## Installation
With [Rust](https://rustup.rs/) installed:

```bash
cargo build --release                  # binary at target/release/mandelbrot
cargo build --release --features gpu   # with the GPU renderer
```

## Usage
```bash
# A preset location
mandelbrot preset -l spirals -o spirals.png

# Custom coordinates and zoom
mandelbrot custom -x -0.75 -y 0.0 -z 1.0

# A deep zoom, letting the view choose its iteration limit
mandelbrot custom -x -1.24949889563508492587065068503213228909045011806661 \
    -y 0.03033300303590165779311010118330780526875599532123 -z 4.7e16 --iterations auto

# Another fractal
mandelbrot custom --fractal burning-ship -x -1.755 -y -0.03 -z 40

# In another palette
mandelbrot --palette sunset preset -l spirals

# In your own colors, with positions from 0 to 9999 where they should not be spread evenly
mandelbrot --palette 000764-ffffff_2500-ffaa00_9000 --interior 140028 preset -l spirals

# On the GPU
mandelbrot --gpu preset -l spirals
```

Run `mandelbrot --help` for all options, including image size, shading, palette and timing output.

## How It Works
Deep views are rendered with perturbation theory: one reference orbit is computed at high
precision, and every pixel iterates only its small offset from it in ordinary floats, skipping
ahead with a series approximation. The other fractals fold the plane in
each step, so there the approximation multiplies by matrices instead of complex numbers. On the GPU
the pixels run in parallel, with offsets past the range of 32-bit floats carried with a separate
exponent.

## Web Viewer
[mandelbrot.mtraverso.net](https://mandelbrot.mtraverso.net) runs the same renderer compiled to
WebAssembly, on the GPU through WebGPU or across Web Workers otherwise. It supports panning by drag, zooming by
click, scroll, Shift+drag or pinch, supersampled anti-aliasing, an infinite auto zoom, flights to the nearest minibrot, sharing views by URL, saving places in the browser, a live preview of Julia sets, zoom videos, a color editor with
color cycling, and high-resolution PNG downloads.

To run it locally, see [`web/build.sh`](web/build.sh), then serve `dist/` with any static file
server. To test a build in Chromium, run `npm ci && npm test` in `web/tests`. Merges to `master` deploy automatically, and each pull request gets a preview URL.

## Benchmarks
```bash
cargo bench --bench render                                 # all scenarios, results in target/bench
cargo bench --features gpu --bench render -- --filter gpu  # the GPU scenarios
```

CI benchmarks every pull request against its base and reports timing changes and image diffs.

## License
MIT - see [LICENSE](LICENSE.txt).
