// Draws the colors of a band, its own module as only it runs in a render pass

// The first of the compute passes' parameters
@group(0) @binding(0) var<uniform> width: u32;
@group(0) @binding(1) var<storage, read> pixels: array<u32>;

// One triangle that covers the target
@vertex
fn corner(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
    let position = vec2(f32((index << 1u) & 2u), f32(index & 2u));
    return vec4(position * 2.0 - 1.0, 0.0, 1.0);
}

@fragment
fn paint(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    let at = vec2<u32>(position.xy);
    return unpack4x8unorm(pixels[at.y * width + at.x]);
}
