import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Grid,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";

interface ThreeDLabPageProps {
  onBackToNiexAI: () => void;
  onOpenMotionLab?: () => void;
  onOpenShaderHero?: () => void;
}

type AccentPresetId = "violet" | "cyan" | "emerald" | "amber";

interface AccentPreset {
  id: AccentPresetId;
  label: string;
  hex: string;
  swatchClass: string;
}

const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: "violet",
    label: "OLED Violet",
    hex: "#8b5cf6",
    swatchClass: "bg-violet-500",
  },
  {
    id: "cyan",
    label: "Cyan",
    hex: "#06b6d4",
    swatchClass: "bg-cyan-500",
  },
  {
    id: "emerald",
    label: "Emerald",
    hex: "#10b981",
    swatchClass: "bg-emerald-500",
  },
  {
    id: "amber",
    label: "Amber",
    hex: "#f59e0b",
    swatchClass: "bg-amber-500",
  },
];

// Pre-allocated math helpers outside the render loop (zero per-frame GC)
const _targetColor = new THREE.Color();

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.24)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectEnvironmentCapabilities(): {
  webglSupported: boolean;
  isSoftwareGl: boolean;
} {
  if (
    typeof document === "undefined" ||
    (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent))
  ) {
    return { webglSupported: false, isSoftwareGl: true };
  }
  try {
    const probeCanvas = document.createElement("canvas");
    const gl =
      probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) {
      return { webglSupported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { webglSupported: true, isSoftwareGl };
  } catch {
    return { webglSupported: false, isSoftwareGl: true };
  }
}

export const ThreeDLabPage: React.FC<ThreeDLabPageProps> = ({
  onBackToNiexAI,
  onOpenMotionLab,
  onOpenShaderHero,
}) => {
  const [accentId, setAccentId] = useState<AccentPresetId>("violet");
  const [wireframe, setWireframe] = useState(false);
  const [metalness, setMetalness] = useState(0.78);
  const [roughness, setRoughness] = useState(0.22);
  const [autoRotateSpeed, setAutoRotateSpeed] = useState(1.4);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hudExpanded, setHudExpanded] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [webglStatus, setWebglStatus] = useState<{
    supported: boolean;
    softwareGl: boolean;
  }>(() => {
    const caps = detectEnvironmentCapabilities();
    return { supported: caps.webglSupported, softwareGl: caps.isSoftwareGl };
  });

  const activePreset =
    ACCENT_PRESETS.find((p) => p.id === accentId) ?? ACCENT_PRESETS[0];

  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const materialConfigRef = useRef({
    hex: activePreset.hex,
    wireframe,
    metalness,
    roughness,
    autoRotateSpeed,
    isPlaying,
  });

  materialConfigRef.current = {
    hex: activePreset.hex,
    wireframe,
    metalness,
    roughness,
    autoRotateSpeed,
    isPlaying,
  };

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    setPrefersReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const showStaticFallback = prefersReducedMotion || !webglStatus.supported;

  useEffect(() => {
    if (showStaticFallback) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = webglStatus.softwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglStatus((prev) => ({ ...prev, supported: false }));
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "block h-full w-full touch-none outline-none";
    renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 3D Niexcord Core Artifact viewport"
    );

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.45, 4.7);

    // Procedural Studio Environment Map (zero external asset downloads)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.2);
    keyLight.position.set(4, 5.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.35);
    rimLight.position.set(-4.5, -1.5, -3.5);
    scene.add(rimLight);

    // Composite 8-part Procedural "Niexcord Core Artifact" Group
    const artifactGroup = new THREE.Group();
    scene.add(artifactGroup);

    // 1. Primary faceted crystal shell
    const shellGeo = new THREE.IcosahedronGeometry(1.08, 1);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(materialConfigRef.current.hex),
      metalness: materialConfigRef.current.metalness,
      roughness: materialConfigRef.current.roughness,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      flatShading: true,
      wireframe: materialConfigRef.current.wireframe,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.castShadow = !isSoftwareGl;
    shellMesh.receiveShadow = !isSoftwareGl;
    artifactGroup.add(shellMesh);

    // 2. Inner luminescent energy core (distinct roughness contrast)
    const coreGeo = new THREE.OctahedronGeometry(0.54, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(materialConfigRef.current.hex),
      emissive: new THREE.Color(materialConfigRef.current.hex),
      emissiveIntensity: 0.65,
      metalness: 0.25,
      roughness: 0.55,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    artifactGroup.add(coreMesh);

    // 3. Outer anodized orbital ring
    const outerRingGeo = new THREE.TorusGeometry(1.68, 0.04, 24, 96);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xe5e5e5,
      metalness: 0.92,
      roughness: 0.2,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.36;
    outerRing.rotation.y = -Math.PI * 0.16;
    artifactGroup.add(outerRing);

    // 4. Inner precision gimbal ring
    const innerRingGeo = new THREE.TorusGeometry(1.4, 0.024, 18, 84);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(materialConfigRef.current.hex),
      metalness: 0.85,
      roughness: 0.28,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI * 0.28;
    innerRing.rotation.z = Math.PI * 0.22;
    artifactGroup.add(innerRing);

    // 5-8. Four orbiting faceted satellite nodes
    const satellitePivot = new THREE.Group();
    const nodeGeo = new THREE.OctahedronGeometry(0.11, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(materialConfigRef.current.hex),
      emissiveIntensity: 0.4,
      metalness: 0.65,
      roughness: 0.25,
    });
    const nodeOffsets: [number, number, number][] = [
      [1.68, 0, 0],
      [-1.68, 0, 0],
      [0, 0, 1.68],
      [0, 0, -1.68],
    ];
    for (const [nx, ny, nz] of nodeOffsets) {
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeMesh.position.set(nx, ny, nz);
      satellitePivot.add(nodeMesh);
    }
    satellitePivot.rotation.x = Math.PI * 0.36;
    satellitePivot.rotation.y = -Math.PI * 0.16;
    artifactGroup.add(satellitePivot);

    // Contact shadow grounding plane
    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.72;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.5;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      const nextW = Math.max(container.clientWidth, 320);
      const nextH = Math.max(container.clientHeight, 320);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);
    window.addEventListener("resize", handleResize);

    const handlePointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      pointerTargetRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTargetRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const cfg = materialConfigRef.current;
      _targetColor.set(cfg.hex);
      shellMat.color.lerp(_targetColor, 1 - Math.exp(-10 * delta));
      shellMat.metalness = cfg.metalness;
      shellMat.roughness = cfg.roughness;
      if (shellMat.wireframe !== cfg.wireframe) {
        shellMat.wireframe = cfg.wireframe;
      }

      coreMat.color.copy(shellMat.color);
      coreMat.emissive.copy(shellMat.color);
      innerRingMat.color.copy(shellMat.color);
      nodeMat.emissive.copy(shellMat.color);

      if (cfg.isPlaying && cfg.autoRotateSpeed > 0) {
        const rate = cfg.autoRotateSpeed * 0.45 * delta;
        shellMesh.rotation.y += rate;
        shellMesh.rotation.x += rate * 0.32;
        coreMesh.rotation.y -= rate * 1.3;
        outerRing.rotation.z += rate * 0.45;
        innerRing.rotation.y -= rate * 0.65;
        satellitePivot.rotation.z += rate * 0.8;
      }

      // Smooth pointer parallax using exponential damping
      artifactGroup.position.x = THREE.MathUtils.damp(
        artifactGroup.position.x,
        pointerTargetRef.current.x * 0.16,
        5,
        delta
      );
      artifactGroup.position.y = THREE.MathUtils.damp(
        artifactGroup.position.y,
        pointerTargetRef.current.y * 0.12,
        5,
        delta
      );

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
      controls.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [showStaticFallback, webglStatus.softwareGl]);

  const handleResetView = () => {
    setAccentId("violet");
    setWireframe(false);
    setMetalness(0.78);
    setRoughness(0.22);
    setAutoRotateSpeed(1.4);
    setIsPlaying(true);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-white text-neutral-950 dark:bg-black dark:text-neutral-50">
      {/* Top-Left Spec Badge & Back Link */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-[#262626] dark:bg-[#121212]">
          <button
            type="button"
            onClick={onBackToNiexAI}
            aria-label="Back to Niex AI"
            className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 transition-colors hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-300 dark:hover:text-white dark:focus-visible:outline-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Niex AI</span>
          </button>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">
            /
          </span>
          <h1 className="font-display text-xs font-bold text-neutral-950 dark:text-white sm:text-sm">
            Niexcord Core Artifact · 3D Lab
          </h1>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {onOpenMotionLab && (
            <button
              type="button"
              onClick={onOpenMotionLab}
              aria-label="Open Motion Lab"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-200 dark:hover:bg-[#191919] dark:focus-visible:outline-white"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Motion Lab</span>
            </button>
          )}
          {onOpenShaderHero && (
            <button
              type="button"
              onClick={onOpenShaderHero}
              aria-label="Open Shader Hero"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-200 dark:hover:bg-[#191919] dark:focus-visible:outline-white"
            >
              <span>Shader Hero</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset 3D artifact settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-200 dark:hover:bg-[#191919] dark:focus-visible:outline-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Unobstructed Central 3D Viewport OR Static Accessible Fallback */}
      <div className="relative flex-1 min-h-0 w-full">
        {showStaticFallback ? (
          <div
            role="region"
            aria-label="Static 3D artifact fallback preview"
            className="flex h-full w-full flex-col items-center justify-center px-6 pb-36 pt-16 text-center"
          >
            <div className="relative flex h-56 w-56 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#121212]">
              <svg
                viewBox="0 0 220 220"
                className="h-44 w-44"
                role="img"
                aria-label={`Static Niexcord Core Artifact preview in ${activePreset.label}`}
              >
                <ellipse
                  cx="110"
                  cy="110"
                  rx="88"
                  ry="32"
                  fill="none"
                  stroke="#a3a3a3"
                  strokeWidth="2.5"
                  transform="rotate(-24 110 110)"
                />
                <ellipse
                  cx="110"
                  cy="110"
                  rx="72"
                  ry="26"
                  fill="none"
                  stroke={activePreset.hex}
                  strokeWidth="2"
                  transform="rotate(28 110 110)"
                />
                <polygon
                  points="110,42 162,74 162,146 110,178 58,146 58,74"
                  fill={wireframe ? "none" : activePreset.hex}
                  fillOpacity={wireframe ? 0 : 0.25 + metalness * 0.55}
                  stroke={activePreset.hex}
                  strokeWidth="2.5"
                />
                <polygon
                  points="110,72 138,110 110,148 82,110"
                  fill={activePreset.hex}
                  fillOpacity={1 - roughness * 0.4}
                />
              </svg>
            </div>
            <p className="mt-4 text-xs font-semibold text-neutral-950 dark:text-white">
              Static Preview Mode Active
            </p>
            <p className="mt-1 max-w-md text-xs text-neutral-600 dark:text-neutral-400">
              {prefersReducedMotion
                ? "Reduced motion preference is enabled — displaying static SVG/CSS Core Artifact."
                : "WebGL context unavailable in this environment — displaying static SVG/CSS Core Artifact."}
            </p>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="h-full w-full touch-none select-none"
          />
        )}
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero Center Occlusion) */}
      <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setHudExpanded((prev) => !prev)}
          aria-expanded={hudExpanded}
          aria-label={hudExpanded ? "Hide 3D controls" : "Show 3D controls"}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-200 dark:hover:bg-[#191919] dark:focus-visible:outline-white"
        >
          {hudExpanded ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {hudExpanded && (
          <section
            aria-label="3D Artifact Configurator"
            className="pointer-events-auto w-full max-w-[920px] rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
              {/* 1. Material Accent Swatches */}
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                  Material Accent
                </p>
                <div
                  role="group"
                  aria-label="Material accent color"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {ACCENT_PRESETS.map((preset) => {
                    const selected = preset.id === accentId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAccentId(preset.id)}
                        aria-label={`Select ${preset.label} accent`}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                          selected
                            ? "border-neutral-950 bg-neutral-100 text-neutral-950 dark:border-white dark:bg-[#1f1f1f] dark:text-white"
                            : "border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-black"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${preset.swatchClass}`}
                        />
                        <span>{preset.label.replace("OLED ", "")}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Surface Finish (Metalness & Roughness) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="artifact-metalness"
                    className="font-semibold text-neutral-600 dark:text-neutral-400"
                  >
                    Metalness
                  </label>
                  <span className="font-mono-tabular text-neutral-950 dark:text-white">
                    {metalness.toFixed(2)}
                  </span>
                </div>
                <input
                  id="artifact-metalness"
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={metalness}
                  onChange={(e) => setMetalness(Number(e.target.value))}
                  aria-label="Metalness"
                  className="w-full accent-neutral-950 dark:accent-white"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="artifact-roughness"
                    className="font-semibold text-neutral-600 dark:text-neutral-400"
                  >
                    Roughness
                  </label>
                  <span className="font-mono-tabular text-neutral-950 dark:text-white">
                    {roughness.toFixed(2)}
                  </span>
                </div>
                <input
                  id="artifact-roughness"
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.02}
                  value={roughness}
                  onChange={(e) => setRoughness(Number(e.target.value))}
                  aria-label="Roughness"
                  className="w-full accent-neutral-950 dark:accent-white"
                />
              </div>

              {/* 3. Auto-Rotate Speed */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="artifact-rotate-speed"
                    className="font-semibold text-neutral-600 dark:text-neutral-400"
                  >
                    Auto-Rotate Speed
                  </label>
                  <span className="font-mono-tabular text-neutral-950 dark:text-white">
                    {autoRotateSpeed.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="artifact-rotate-speed"
                  type="range"
                  min={0}
                  max={4}
                  step={0.1}
                  value={autoRotateSpeed}
                  onChange={(e) => setAutoRotateSpeed(Number(e.target.value))}
                  aria-label="Auto-rotate speed"
                  className="w-full accent-neutral-950 dark:accent-white"
                />
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  Drag to orbit · Scroll/pinch to zoom
                </p>
              </div>

              {/* 4. Wireframe & Pause/Play */}
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setWireframe((prev) => !prev)}
                  aria-pressed={wireframe}
                  aria-label="Toggle wireframe"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
                    wireframe
                      ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-neutral-200 dark:hover:bg-[#191919]"
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Wireframe</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  aria-pressed={isPlaying}
                  aria-label={isPlaying ? "Pause auto-rotation" : "Play auto-rotation"}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:bg-white dark:text-black dark:hover:bg-neutral-200 dark:focus-visible:outline-white"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
