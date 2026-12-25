import { toColoring } from './colors.js';

// Colors a finished render again on every screen refresh, through WebGL, which every browser has
// even without WebGPU. `color.wgsl` and `recolor.rs` hold the same formulas.

const VERTEX = `#version 300 es
void main() {
    // One triangle over the whole canvas
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
    gl_Position = vec4(corner, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

const float CYCLE = 16.0;
const uint BLOCK_BITS = 12u;
const int COUNT_BIAS = 16;
const float COUNT_UNIT = 65536.0;
const float QUARTER = 1024.0;
const float OCTAVE = 256.0;
const float PIXEL_CODE = 2048.0;
const float LIGHT_HEIGHT = 1.0;
// Palette: the number of stops. Light: direction, ambient and boost.
// Outline: color and reach in pixels. Bands: start, 1 / scale, cycle and phase of each piece.
const int STOPS = 0, LIGHT = 1, INTERIOR = 2, OUTLINE = 3, PALETTE = 4, BANDS = 36, PIECES = 8;

uniform usampler2D escapes;
uniform vec4 colors[44];
uniform bool shaded;
uniform int height;
out vec4 color;

vec2 direction(uint bits) {
    float turn = float(int(bits << 20u) >> 20) / QUARTER;
    float y = min(abs(turn), 2.0 - abs(turn));
    return normalize(vec2(1.0 - abs(turn), turn < 0.0 ? -y : y));
}

vec3 palette(float position) {
    int stops = int(colors[STOPS].x);
    int next = 0;
    while (next < stops && colors[PALETTE + next].w <= position) next++;
    vec4 start = colors[PALETTE + (next + stops - 1) % stops];
    vec4 end = colors[PALETTE + next % stops];
    if (next == 0) start.w -= CYCLE;
    if (next == stops) end.w += CYCLE;
    return floor(start.rgb + (end.rgb - start.rgb) * ((position - start.w) / (end.w - start.w)));
}

void main() {
    ivec2 pixel = ivec2(gl_FragCoord.xy);
    uvec2 escape = texelFetch(escapes, ivec2(pixel.x, height - 1 - pixel.y), 0).xy;
    vec3 rgb = colors[INTERIOR].rgb;
    if (escape != uvec2(0xffffffffu)) {
        int count = int(escape.y >> 8u) - COUNT_BIAS;
        float fraction = float(((escape.y & 0xffu) << 8u) | (escape.x >> 24u)) / COUNT_UNIT;
        vec4 piece = colors[BANDS];
        // Starts are whole, and those of unused pieces past any count
        for (int i = 1; i < PIECES && count >= int(colors[BANDS + i].x); i++) piece = colors[BANDS + i];
        count -= int(piece.x);
        float rest = float(count & ((1 << BLOCK_BITS) - 1)) + fraction;
        float position = float(count >> BLOCK_BITS) * piece.z + rest * piece.y + piece.w;
        rgb = palette(position - CYCLE * floor(position / CYCLE));
        if (shaded) {
            vec4 light = colors[LIGHT];
            float facing = (dot(direction(escape.x & 0xfffu), light.xy) + LIGHT_HEIGHT) / (1.0 + LIGHT_HEIGHT);
            rgb = min(floor(rgb * clamp(facing * (1.0 - light.z) + light.z, 0.0, 1.0) * light.w), 255.0);
        }
        vec4 outline = colors[OUTLINE];
        if (outline.w > 0.0) {
            float away = exp2((float((escape.x >> 12u) & 0xfffu) - PIXEL_CODE) / OCTAVE);
            rgb = floor(outline.rgb + (rgb - outline.rgb) * smoothstep(0.0, outline.w, away));
        }
    }
    color = vec4(rgb / 255.0, 1.0);
}`;

/** Paints renders whose packed escapes the page keeps. */
export function createPainter() {
    const canvas = document.createElement('canvas');
    let gl = null;
    let uniforms = null;
    // The escapes in the texture
    let loaded = null;
    let failed = false;

    canvas.addEventListener('webglcontextlost', (event) => {
        // Asks for the context back
        event.preventDefault();
        gl = loaded = null;
    });

    function start() {
        gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
        if (!gl || gl.isContextLost()) {
            failed = !gl;
            gl = null;
            return;
        }
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn(`WebGL cannot recolor: ${gl.getProgramInfoLog(program)}`);
            failed = true;
            gl = null;
            return;
        }
        gl.useProgram(program);
        uniforms = Object.fromEntries(['colors', 'shaded', 'height']
            .map((name) => [name, gl.getUniformLocation(program, name)]));
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
            gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
        }
    }

    function load(escapes, width, height) {
        if (Math.max(width, height) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return false;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32UI, width, height, 0, gl.RG_INTEGER, gl.UNSIGNED_INT, escapes);
        gl.uniform1i(uniforms.height, height);
        if (gl.getError() !== gl.NO_ERROR) return false;
        loaded = escapes;
        return true;
    }

    /**
     * A canvas that shows a render in `colors` until the current task ends, or null if WebGL
     * cannot draw it.
     */
    function paint({ escapes, width, height }, bands, colors) {
        if (!gl && !failed) start();
        if (!gl || (loaded !== escapes && !load(escapes, width, height))) return null;
        gl.uniform4fv(uniforms.colors, toColoring(colors).uniforms(width, bands));
        gl.uniform1i(uniforms.shaded, colors.shading === 'normal' ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return gl.isContextLost() ? null : canvas;
    }

    return { paint };
}
