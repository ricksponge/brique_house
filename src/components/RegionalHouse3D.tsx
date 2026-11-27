import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Download, Eye, Layers, RotateCcw } from 'lucide-react';
import { RegionalSetId } from '../data/sets';
import { createBrickPalette } from '../three/brickMaterials';
import { CameraPreset, buildRegionalHouse } from '../three/buildRegionalHouse';

interface RegionalHouse3DProps {
  setId: RegionalSetId;
  onExportStudio?: () => void;
}

export function RegionalHouse3D({ setId, onExportStudio }: RegionalHouse3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [presets, setPresets] = useState<CameraPreset[]>([]);
  const [activePreset, setActivePreset] = useState<string>('front');
  const [roofOpen, setRoofOpen] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [webglLost, setWebglLost] = useState(false);

  const roofOpenRef = useRef(false);
  const triggerPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    roofOpenRef.current = roofOpen;
    requestRenderRef.current?.();
  }, [roofOpen]);

  // Reset roof state when switching houses
  useEffect(() => {
    setRoofOpen(false);
    roofOpenRef.current = false;
  }, [setId]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 480;
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Warm seamless studio cyclorama backdrop matching all 5 brick product photos
    const scene = new THREE.Scene();
    const studioHex = '#dcd6cb';
    scene.background = new THREE.Color(studioHex);
    scene.fog = new THREE.Fog(studioHex, 46, 94);

    // Mandatory Studio RoomEnvironment for crisp glossy ABS plastic highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Soft 3-point photographic studio lighting rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0xf9f7f2, 0xd1c5b0, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e9, 1.85);
    keyLight.position.set(-16, 27, 21);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 68;
    keyLight.shadow.camera.left = -19;
    keyLight.shadow.camera.right = 19;
    keyLight.shadow.camera.top = 19;
    keyLight.shadow.camera.bottom = -19;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef3ff, 0.78);
    rimLight.position.set(18, 17, -20);
    scene.add(rimLight);

    // Build selected regional brick house
    const root = new THREE.Group();
    scene.add(root);
    const palette = createBrickPalette(
      renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl,
    );
    const built = buildRegionalHouse(setId, root, palette, isSoftwareGl);

    setPresets(built.presets);
    const initialPreset = built.presets[0];
    setActivePreset(initialPreset.id);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.2, 160);
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 10.5;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minPolarAngle = 0.14;
    controls.enablePan = false;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let transitionActive = false;
    const goalCamPos = new THREE.Vector3(...initialPreset.position);
    const goalTarget = new THREE.Vector3(...initialPreset.target);
    let lastTime = performance.now();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth roof lift / close animation
        const targetRoofY = roofOpenRef.current ? built.roofLiftHeight : 0;
        if (Math.abs(built.roofGroup.position.y - targetRoofY) > 0.012) {
          built.roofGroup.position.y = THREE.MathUtils.damp(
            built.roofGroup.position.y,
            targetRoofY,
            7.5,
            dt,
          );
          needsMoreFrames = true;
        } else {
          built.roofGroup.position.y = targetRoofY;
        }

        // Smooth camera preset transition
        if (transitionActive) {
          const alpha = 1 - Math.exp(-7.0 * dt);
          camera.position.lerp(goalCamPos, alpha);
          controls.target.lerp(goalTarget, alpha);
          if (
            camera.position.distanceTo(goalCamPos) < 0.06 &&
            controls.target.distanceTo(goalTarget) < 0.06
          ) {
            camera.position.copy(goalCamPos);
            controls.target.copy(goalTarget);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        if (controls.update()) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    triggerPresetRef.current = (preset: CameraPreset) => {
      goalCamPos.set(...preset.position);
      goalTarget.set(...preset.target);
      transitionActive = true;
      lastTime = performance.now();
      requestRender();
    };

    const onControlStart = () => {
      transitionActive = false;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = 'grab';
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);
    controls.addEventListener('change', onControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(mount);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      palette.disposeAll();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      requestRenderRef.current = null;
      triggerPresetRef.current = null;
    };
  }, [setId]);

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    triggerPresetRef.current?.(preset);
  };

  const handleReset = () => {
    setRoofOpen(false);
    if (presets[0]) {
      setActivePreset(presets[0].id);
      triggerPresetRef.current?.(presets[0]);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#dcd6cb] select-none">
      {/* Dedicated empty WebGL mount container */}
      <div ref={containerRef} className="h-full w-full" />

      {webglLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141820] p-6 text-center">
          <p className="text-sm font-medium text-white">
            Aperçu 3D temporairement indisponible sur ce navigateur.
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Utilisez l’onglet photo studio pour visualiser la maquette en haute
            définition.
          </p>
        </div>
      )}

      {/* Minimal top-left studio hint (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-black/10 bg-[#141820]/90 px-3 py-1.5 text-[11px] font-medium text-zinc-200">
        Glissez pour pivoter à 360° · Molette pour zoomer
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none absolute right-0 bottom-3 left-0 z-10 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockExpanded((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#141820]/92 px-3 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
        >
          {dockExpanded ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Masquer les commandes</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Commandes 3D</span>
            </>
          )}
        </button>

        {dockExpanded && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#141820]/94 p-1.5 shadow-xl">
            <div className="flex flex-wrap items-center justify-center gap-1">
              {presets.map((preset) => {
                const isActive = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                      isActive
                        ? 'bg-[#d4a359] text-[#0c0e12]'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <span
              className="hidden h-5 w-px bg-white/15 sm:inline-block"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setRoofOpen((prev) => !prev)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                roofOpen
                  ? 'bg-[#eab96e]/20 text-[#eab96e] ring-1 ring-[#eab96e]/50'
                  : 'text-zinc-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{roofOpen ? 'Fermer le toit' : 'Ouvrir le toit'}</span>
            </button>

            {onExportStudio && (
              <button
                type="button"
                onClick={onExportStudio}
                title="Exporter au format LDraw (.ldr) pour BrickLink Studio 2.0"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d4a359]/45 bg-[#d4a359]/12 px-2.5 py-1 text-xs font-medium text-[#eab96e] whitespace-nowrap transition-colors hover:bg-[#d4a359]/25 focus-visible:outline-2 focus-visible:outline-[#d4a359]"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Studio 2.0 (.ldr)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              title="Réinitialiser la vue 3D"
              aria-label="Réinitialiser la vue 3D"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#d4a359]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
