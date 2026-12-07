import {
  flutedGlassFragmentShader,
  flutedGlassVertexShader,
} from "./fluted-glass-shaders";

export type FlutedGlassRenderer = {
  setPaused: (paused: boolean) => void;
  dispose: () => void;
};

export type FlutedGlassGeometryScale = "surface" | "viewport";

export type FlutedGlassRendererOptions = {
  accentColor?: string;
  geometryScale?: FlutedGlassGeometryScale;
};

const DEFAULT_ACCENT = [0.012, 0.065, 0.95] as const;

function parseAccentColor(value?: string): readonly [number, number, number] {
  const match = value?.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (!match) return DEFAULT_ACCENT;
  return [
    Number.parseInt(match[1], 16) / 255,
    Number.parseInt(match[2], 16) / 255,
    Number.parseInt(match[3], 16) / 255,
  ];
}

/** Owns GPU resources and pointer/animation work, without rerendering React. */
export function createFlutedGlassRenderer(
  canvas: HTMLCanvasElement,
  surface: HTMLElement,
  {
    accentColor,
    geometryScale = "surface",
  }: FlutedGlassRendererOptions = {},
): FlutedGlassRenderer | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  function compile(type: number, source: string) {
    const shader = gl!.createShader(type);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
      gl!.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, flutedGlassVertexShader);
  const fragment = compile(gl.FRAGMENT_SHADER, flutedGlassFragmentShader);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const releaseResources = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
  };
  if (!vertex || !fragment || !program || !buffer) {
    releaseResources();
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    releaseResources();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const time = gl.getUniformLocation(program, "u_time");
  const pointer = gl.getUniformLocation(program, "u_pointer");
  const strength = gl.getUniformLocation(program, "u_pointerStrength");
  const accent = gl.getUniformLocation(program, "u_accent");
  const sceneSize = gl.getUniformLocation(program, "u_sceneSize");
  const [red, green, blue] = parseAccentColor(accentColor);
  gl.uniform3f(accent, red, green, blue);
  const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
  const maxRenderSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let motionReduced = reducedMotion.matches;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let paused = false;
  let visible = true;
  let lost = false;
  let disposed = false;
  let targetX = 0.5;
  let targetY = 0.5;
  let currentX = 0.5;
  let currentY = 0.5;
  let targetStrength = 0;
  let currentStrength = 0;
  let sceneWidth = 1;
  let sceneHeight = 1;

  const canAnimate = () =>
    !paused && !motionReduced && visible && !document.hidden && !lost && !disposed;

  function draw() {
    if (lost || disposed) return;
    gl!.uniform2f(resolution, canvas.width, canvas.height);
    gl!.uniform1f(time, elapsed);
    gl!.uniform2f(pointer, currentX, currentY);
    gl!.uniform1f(strength, currentStrength);
    gl!.uniform2f(sceneSize, sceneWidth, sceneHeight);
    gl!.drawArrays(gl!.TRIANGLES, 0, 6);
    canvas.dataset.ready = "true";
  }

  function animate(now: number) {
    frame = 0;
    if (!canAnimate()) return;
    const elapsedDelta = previousTime ? (now - previousTime) / 1000 : 0;
    previousTime = now;
    elapsed += elapsedDelta;
    const delta = Math.min(elapsedDelta, 0.25);
    const ease = 1 - Math.exp(-delta * 1.2);
    currentX += (targetX - currentX) * ease;
    currentY += (targetY - currentY) * ease;
    const strengthRate = targetStrength ? 1.5 : 1.25;
    currentStrength +=
      (targetStrength - currentStrength) * (1 - Math.exp(-delta * strengthRate));
    draw();
    frame = requestAnimationFrame(animate);
  }

  function syncAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    if (canAnimate()) frame = requestAnimationFrame(animate);
  }

  function resize() {
    if (lost || disposed) return;
    const { width, height } = surface.getBoundingClientRect();
    const referenceHeight = geometryScale === "viewport"
      ? Math.max(window.innerHeight, 1)
      : Math.max(height, 1);
    sceneWidth = width / referenceHeight;
    sceneHeight = height / referenceHeight;
    const scale = Math.min(
      window.devicePixelRatio || 1,
      Math.min(maxViewport[0], maxRenderSize) / Math.max(width, 1),
      Math.min(maxViewport[1], maxRenderSize) / Math.max(height, 1),
    );
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === "touch" || motionReduced || paused) return;
    const rect = surface.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (rect.width <= 0 || rect.height <= 0 || x < 0 || x > 1 || y < 0 || y > 1) {
      targetStrength = 0;
      return;
    }
    targetX = x;
    targetY = 1 - y;
    targetStrength = 1;
  }
  function onPointerLeave() {
    targetStrength = 0;
  }
  function onPointerOut(event: PointerEvent) {
    if (!event.relatedTarget) onPointerLeave();
  }
  function onMotionChange(event: MediaQueryListEvent) {
    motionReduced = event.matches;
    targetStrength = 0;
    if (motionReduced) {
      currentStrength = 0;
      draw();
    }
    syncAnimation();
  }
  function onContextLost() {
    lost = true;
    canvas.dataset.ready = "false";
    syncAnimation();
  }

  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  });
  resizeObserver.observe(surface);
  intersectionObserver.observe(surface);
  document.addEventListener("pointermove", onPointerMove, { passive: true, capture: true });
  document.addEventListener("pointerout", onPointerOut, { passive: true, capture: true });
  window.addEventListener("blur", onPointerLeave);
  window.addEventListener("scroll", onPointerLeave, { passive: true });
  canvas.addEventListener("webglcontextlost", onContextLost);
  reducedMotion.addEventListener("change", onMotionChange);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", syncAnimation);
  resize();
  syncAnimation();

  return {
    setPaused(value) {
      paused = value;
      syncAnimation();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("pointerout", onPointerOut, true);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("scroll", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      reducedMotion.removeEventListener("change", onMotionChange);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncAnimation);
      canvas.dataset.ready = "false";
      releaseResources();
    },
  };
}
