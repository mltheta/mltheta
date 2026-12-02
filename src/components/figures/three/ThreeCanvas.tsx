'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  resetCamera: () => void;
}

interface ThreeCanvasProps {
  onSetup: (ctx: ThreeSceneContext) => (() => void) | void;
  onFrame?: (ctx: ThreeSceneContext, deltaSec: number) => void;
  cameraPosition?: [number, number, number];
  target?: [number, number, number];
  height?: number;
  backgroundColor?: number;
  hint?: string;
}

/**
 * Reusable responsive Three.js WebGL canvas with OrbitControls,
 * ResizeObserver, camera reset, and automatic resource cleanup.
 */
export function ThreeCanvas({
  onSetup,
  onFrame,
  cameraPosition = [5.5, 4.4, 5.5],
  target = [0, 0.9, 0],
  height = 360,
  backgroundColor = 0xfcfaf2,
  hint = 'Drag to orbit · Scroll or pinch to zoom',
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<ThreeSceneContext | null>(null);
  const onSetupRef = useRef(onSetup);
  const onFrameRef = useRef(onFrame);
  onSetupRef.current = onSetup;
  onFrameRef.current = onFrame;

  const [webglError, setWebglError] = useState(false);

  const resetCamera = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.camera.position.set(...cameraPosition);
    ctx.controls.target.set(...target);
    ctx.controls.update();
  }, [cameraPosition, target]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 600;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = `${height}px`;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColor);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...cameraPosition);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.5;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Standard studio lighting for 3D math surfaces
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(6, 10, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0e7ff, 0.35);
    fillLight.position.set(-6, 4, -5);
    scene.add(fillLight);

    const ctx: ThreeSceneContext = {
      scene,
      camera,
      renderer,
      controls,
      resetCamera: () => {
        camera.position.set(...cameraPosition);
        controls.target.set(...target);
        controls.update();
      },
    };
    ctxRef.current = ctx;

    const cleanupSetup = onSetupRef.current(ctx);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      if (w <= 0) return;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    });
    ro.observe(container);

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const deltaSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      controls.update();
      onFrameRef.current?.(ctx, deltaSec);
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      if (typeof cleanupSetup === 'function') {
        cleanupSetup();
      }
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      ctxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, backgroundColor]);

  if (webglError) {
    return (
      <div
        style={{ height }}
        className="w-full flex flex-col items-center justify-center bg-[#fcfaf2] text-stone-600 px-6 text-center"
      >
        <p className="text-sm font-semibold text-stone-800">3D WebGL view unavailable</p>
        <p className="text-xs mt-1">
          Your browser or device does not currently support WebGL rendering.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full" style={{ height }}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-xs border border-[#ded5bd] text-[11px] text-stone-600 shadow-2xs">
          {hint}
        </span>
        <button
          type="button"
          onClick={resetCamera}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white border border-[#ded5bd] text-[11px] font-medium text-stone-700 shadow-2xs transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset View</span>
        </button>
      </div>
    </div>
  );
}
