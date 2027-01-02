/**
 * Draws thousands of dots with plain WebGL, without three.js, so sections that
 * only need dots do not have to download a 3D engine.
 *
 * How it works: every dot has a few numbers (its attributes) that are sent to
 * the graphics card once. Each frame only sends the uniforms, such as the time,
 * and the vertex shader works out where every dot goes.
 */

/** Values that change per frame: one number, or a vector of 2 to 4. */
export type Uniforms = Record<string, number | readonly number[]>;

export interface DotRenderer {
  /** Share is the part of the dots to draw, 0..1. Put them in mixed order. */
  draw: (uniforms: Uniforms, share?: number) => void;
  /** Empties the canvas. Does nothing when it is empty already. */
  clear: () => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

interface DotRendererOptions {
  /** Has to set gl_Position, gl_PointSize and the varying vec4 dot_ (rgba). */
  vertexShader: string;
  /** Four numbers per dot for every attribute, all of the same length. */
  attributes: Record<string, Float32Array>;
}

/** Turns each square point into a soft round dot. */
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec4 dot_;
  void main() {
    float edge = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = dot_.a * smoothstep(1.0, 0.35, edge);
    gl_FragColor = vec4(dot_.rgb * alpha, alpha);
  }
`;

const ITEMS = 4;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  // A lost context also fails here, and then there is nothing to report.
  const isCompiled: unknown = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (isCompiled || gl.isContextLost()) return shader;
  throw new Error(`Dot shader: ${gl.getShaderInfoLog(shader)}`);
}

/**
 * Gives the graphics memory of canvases back as soon as they have left the page.
 * Browsers only allow a few of them at once. In development React starts
 * everything twice, on the same canvas, so this waits to see if it is gone.
 */
export function releaseCanvases(...canvases: readonly HTMLCanvasElement[]) {
  window.setTimeout(() => {
    for (const canvas of canvases) {
      if (canvas.isConnected) continue;
      canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  });
}

/** Returns null when the browser has no WebGL, so callers can show a still. */
export function createDotRenderer(
  canvas: HTMLCanvasElement,
  { vertexShader, attributes }: DotRendererOptions,
): DotRenderer | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  const shaders = [
    compile(gl, gl.VERTEX_SHADER, vertexShader),
    compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER),
  ];
  for (const shader of shaders) if (shader) gl.attachShader(program, shader);
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffers = Object.entries(attributes).map(([name, data]) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const location = gl.getAttribLocation(program, name);
    // The compiler drops attributes that the shader does not use.
    if (location !== -1) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, ITEMS, gl.FLOAT, false, 0, 0);
    }
    return buffer;
  });
  const count = Math.min(
    ...Object.values(attributes).map((data) => data.length / ITEMS),
  );

  // Colours are multiplied by their alpha already.
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const locations = new Map<string, WebGLUniformLocation | null>();
  const setUniform = (name: string, value: number | readonly number[]) => {
    if (!locations.has(name)) {
      locations.set(name, gl.getUniformLocation(program, name));
    }
    const location = locations.get(name) ?? null;
    if (typeof value === "number") gl.uniform1f(location, value);
    else if (value.length === 2) gl.uniform2fv(location, value);
    else if (value.length === 3) gl.uniform3fv(location, value);
    else gl.uniform4fv(location, value);
  };

  let isEmpty = true;

  return {
    draw(uniforms, share = 1) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const [name, value] of Object.entries(uniforms)) {
        setUniform(name, value);
      }
      gl.drawArrays(gl.POINTS, 0, Math.floor(count * share));
      isEmpty = false;
    },
    clear() {
      if (isEmpty) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      isEmpty = true;
    },
    resize(width, height, pixelRatio) {
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      isEmpty = true;
    },
    dispose() {
      for (const buffer of buffers) gl.deleteBuffer(buffer);
      for (const shader of shaders) if (shader) gl.deleteShader(shader);
      gl.deleteProgram(program);
    },
  };
}
