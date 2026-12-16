import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";

interface ShaderHeroPageProps {
  onEnterChats: () => void;
  onTryNiexAI: () => void;
}

const VERTEX_SHADER_SOURCE = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Custom GLSL Fragment Shader: Interactive OLED Aurora / Neural Flow field
const FRAGMENT_SHADER_SOURCE = `
  precision highp float;

  // Core uniforms passed from the host React canvas loop:
  // u_resolution -> viewport pixel dimensions for aspect-ratio-safe coordinates
  // u_time       -> elapsed seconds driving continuous fluid motion
  // u_mouse      -> normalized pointer coordinates (0..1) with smooth easing
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;

  // Lightweight 2D hash for soft film grain and noise octaves
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Smooth value noise used to layer organic aurora ribbons
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    // 1. uv: Normalize pixel position and correct aspect ratio so circles/waves never stretch
    vec2 st = gl_FragCoord.xy / max(u_resolution.xy, vec2(1.0));
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 uv = (st - 0.5) * vec2(aspect, 1.0);

    // Normalize pointer coordinates into the same centered aspect-corrected space
    vec2 mouseUv = (u_mouse - 0.5) * vec2(aspect, 1.0);
    float mouseDist = length(uv - mouseUv);

    // 2. u_mouse warp: Gently pull neural flow lines toward the cursor/touch point
    float mousePull = exp(-mouseDist * 2.1);
    vec2 warpedUv = uv + (mouseUv - uv) * (0.14 * mousePull);

    // 3. u_time flow: Layered trigonometric + noise phase drift for calm OLED aurora motion
    float t = u_time * 0.24;
    float waveA = sin(warpedUv.x * 2.3 + t + valueNoise(warpedUv * 1.8 + t * 0.6) * 2.4);
    float waveB = cos(warpedUv.y * 2.7 - t * 1.15 + waveA * 0.9);
    float ribbon = smoothstep(-0.35, 0.85, (waveA * 0.55 + waveB * 0.45));

    // Secondary neural filament crest driven by slow diagonal phase offset
    float filament = exp(-abs(warpedUv.y + 0.22 * sin(warpedUv.x * 2.8 + t * 1.4)) * 3.6);
    float glowCore = exp(-dot(warpedUv, warpedUv) * 1.45);

    // 4. Palette mixing: Deep obsidian base + indigo, cyan, and subtle violet accents
    vec3 obsidian = vec3(0.0196, 0.0196, 0.0314); // #050508
    vec3 indigo   = vec3(0.3098, 0.2745, 0.8980); // #4f46e5
    vec3 cyan     = vec3(0.0235, 0.7137, 0.8314); // #06b6d4
    vec3 violet   = vec3(0.5765, 0.2000, 0.9176); // #9333ea

    vec3 color = obsidian;
    color = mix(color, indigo, ribbon * 0.52 * (0.55 + 0.45 * glowCore));
    color = mix(color, violet, smoothstep(0.15, 0.95, waveB * 0.5 + 0.5) * 0.32 * glowCore);
    color += cyan * filament * (0.28 + 0.42 * mousePull);
    color += mix(indigo, cyan, 0.65) * (mousePull * 0.26);

    // Gentle edge vignette keeps focus centered and guarantees high contrast behind hero copy
    float vignette = smoothstep(1.35, 0.22, length(uv));
    color *= mix(0.45, 1.0, vignette);

    // 5. Film grain pass: Subtle dithering prevents 8-bit color banding on OLED panels
    float grain = (hash21(gl_FragCoord.xy + fract(u_time) * 17.3) - 0.5) * 0.032;
    color = clamp(color + grain, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function canAttemptWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) {
    return false;
  }
  return true;
}

export const ShaderHeroPage: React.FC<ShaderHeroPageProps> = ({
  onEnterChats,
  onTryNiexAI,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(() => !canAttemptWebGL());

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setPrefersReducedMotion(media.matches);
    handleChange();
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", handleChange);
      return () => media.removeEventListener("change", handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  const showStaticFallback = prefersReducedMotion || webglUnavailable;

  useEffect(() => {
    if (showStaticFallback) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglUnavailable(true);
      return undefined;
    }

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vertexShader || !fragmentShader) {
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      setWebglUnavailable(true);
      return undefined;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      setWebglUnavailable(true);
      return undefined;
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      setWebglUnavailable(true);
      return undefined;
    }

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLocation = gl.getAttribLocation(program, "a_position");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const mouseLocation = gl.getUniformLocation(program, "u_mouse");

    const syncViewportSize = () => {
      if (!canvas || !gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    syncViewportSize();

    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let currentMouseX = 0.5;
    let currentMouseY = 0.5;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetMouseX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      targetMouseY = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        updatePointer(touch.clientX, touch.clientY);
      }
    };

    let rafId: number | null = null;
    let accumulatedSeconds = 0;
    let lastTimestamp = performance.now();

    const renderFrame = (now: number) => {
      const deltaSeconds = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;
      accumulatedSeconds += deltaSeconds;

      currentMouseX += (targetMouseX - currentMouseX) * 0.08;
      currentMouseY += (targetMouseY - currentMouseY) * 0.08;

      syncViewportSize();
      if (!gl) return;

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      if (resolutionLocation) {
        gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      }
      if (timeLocation) {
        gl.uniform1f(timeLocation, accumulatedSeconds);
      }
      if (mouseLocation) {
        gl.uniform2f(mouseLocation, currentMouseX, currentMouseY);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!document.hidden) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (document.hidden || rafId !== null) return;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setWebglUnavailable(true);
    };

    window.addEventListener("resize", syncViewportSize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    canvas.addEventListener("webglcontextlost", handleContextLost);

    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener("resize", syncViewportSize);
      window.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, [showStaticFallback]);

  return (
    <section
      aria-label="Niexcord Signature Shader Hero"
      className="relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-[#050508] text-white select-none"
    >
      {showStaticFallback ? (
        <div
          role="img"
          aria-label="Static OLED Aurora hero backdrop"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: "#050508",
            backgroundImage:
              "radial-gradient(62% 54% at 24% 30%, rgba(79, 70, 229, 0.42), transparent 72%), radial-gradient(56% 52% at 76% 64%, rgba(6, 182, 212, 0.34), transparent 72%), radial-gradient(48% 48% at 54% 24%, rgba(147, 51, 234, 0.28), transparent 70%)",
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Subtle radial contrast veil so hero typography always meets WCAG AA */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050508]/35 via-[#050508]/45 to-[#050508]/75"
      />

      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-6 text-center">
        <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl md:text-7xl">
          Niexcord
        </h1>

        <p className="mt-4 max-w-lg text-base font-medium text-neutral-100 sm:text-xl">
          An element of connection.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onEnterChats}
            aria-label="Enter Chats"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#050508] transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Enter Chats</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTryNiexAI}
            aria-label="Try Niex AI"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-[#050508]/80 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white/60 hover:bg-[#12121a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Try Niex AI</span>
          </button>
        </div>
      </div>
    </section>
  );
};
