import { useRef, useEffect, useMemo, useState, Component, ReactNode, Suspense } from 'react';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { TextureLoader } from 'three';
import { ColorRGBA, gameColorToVec3 } from './skinGenerator';

/** 3D preview stays fully opaque; negative game alpha (glitch shimmer) is 2D-only. */
const PREVIEW_MESH_OPACITY = 1;
import { getMeshUrl, getPatternUrl, getDetailMaskUrl, getRacUrl, getNormalUrl, isDinoAssetsConfigured } from './dinoAssets';
import type { PreviewBackground } from './DinoPreview';

const BG_3D: Record<PreviewBackground, string> = {
  dark: '#0a0e17',
  grass: '#3d6b28',
  swamp: '#1e3a28',
  desert: '#a67c50',
  night: '#0a1020',
};

class ModelErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center h-full text-slate-400 text-sm text-center p-4">
          3D model unavailable — assets could not be loaded
        </div>
      );
    }
    return this.props.children;
  }
}

interface Props {
  dinoName: string;
  skinVariation: number;
  patternIndex: number;
  bodyColor: ColorRGBA;
  flankColor: ColorRGBA;
  underbellyColor: ColorRGBA;
  markingsColor: ColorRGBA;
  detail1Color: ColorRGBA;
  eyesColor: ColorRGBA;
  displayColor: ColorRGBA;
  background: PreviewBackground;
  isGlitch: boolean;
}

function vec3FromColor(color: ColorRGBA): THREE.Vector3 {
  const [r, g, b] = gameColorToVec3(color);
  return new THREE.Vector3(r, g, b);
}

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vTangentNormal;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    vTangentNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uPattern;
  uniform sampler2D uDetailMask;
  uniform sampler2D uRac;
  uniform sampler2D uNormal;
  uniform bool uHasNormal;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  uniform vec3 uColor4;
  uniform vec3 uColor5;
  uniform vec3 uMouthColor;
  uniform vec3 uClawColor;
  uniform vec3 uEyeColor;
  uniform bool uHasDetail;
  uniform float uGlitch;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 pat = texture2D(uPattern, vUv);
    vec4 rac = texture2D(uRac, vUv);

    vec3 col = vec3(rac.g);
    col = mix(col, uColor1, pat.r);
    col = mix(col, uColor2, pat.g);
    col = mix(col, uColor3, pat.b);
    col = mix(col, uColor4, pat.g * pat.b);
    col = mix(col, uColor5, pat.r * pat.b);

    if (uHasDetail) {
      vec4 det = texture2D(uDetailMask, vUv);
      col = mix(col, uMouthColor, det.r);
      col = mix(col, uClawColor, det.g);
      col = mix(col, uEyeColor, det.b);
    }

    col *= mix(0.6, 1.0, rac.b);

    vec3 N = normalize(vNormal);
    if (uHasNormal) {
      vec3 nSample = texture2D(uNormal, vUv).xyz * 2.0 - 1.0;
      N = normalize(N + nSample * 0.35);
    }

    vec3 lightDir = normalize(vec3(1.0, 2.0, 1.5));
    float diff = max(dot(N, lightDir), 0.0);
    float rim = pow(1.0 - max(dot(N, vViewDir), 0.0), 2.5) * 0.18;
    col = col * (0.35 + diff * 0.65) + rim;

    if (uGlitch > 0.0) {
      float line = mod(floor(vUv.y * 180.0), 2.0);
      col = mix(col, col * vec3(0.0, 1.0, 1.0) + 0.05, uGlitch * line * 0.25);
    }

    gl_FragColor = vec4(col, uOpacity);
  }
`;

function CanvasLoader() {
  const { progress, active } = useProgress();
  if (!active) return null;
  return (
    <Html center>
      <div className="flex flex-col items-center gap-2 min-w-[140px] pointer-events-none select-none">
        <span className="text-xs text-white/70 font-medium">Loading 3D… {progress.toFixed(0)}%</span>
        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-cyan-400 transition-all duration-200" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </Html>
  );
}

function LoadTimeout() {
  const { active } = useProgress();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (!active) {
      setTimedOut(false);
      return;
    }
    const t = window.setTimeout(() => setTimedOut(true), 45000);
    return () => window.clearTimeout(t);
  }, [active]);
  if (!timedOut) return null;
  return (
    <Html center>
      <div className="text-xs text-red-300/90 text-center max-w-[200px] pointer-events-none">
        3D assets timed out — check network or set VITE_DINO_ASSET_BASE
      </div>
    </Html>
  );
}

function DinoModel({ dinoName, skinVariation, patternIndex, bodyColor, flankColor, underbellyColor,
  markingsColor, detail1Color, eyesColor, displayColor, isGlitch }: Omit<Props, 'background'>) {

  const meshUrl = getMeshUrl(dinoName);
  const patternUrl = getPatternUrl(dinoName, skinVariation, patternIndex);
  const detailUrl = getDetailMaskUrl(dinoName);
  const racUrl = getRacUrl(dinoName);
  const normalUrl = getNormalUrl(dinoName);

  if (!meshUrl || !patternUrl || !racUrl) {
    return (
      <Html center>
        <div className="text-xs text-slate-400 text-center max-w-[200px] pointer-events-none">
          {!isDinoAssetsConfigured
            ? '3D preview not configured — set VITE_DINO_ASSET_BASE in .env'
            : '3D assets unavailable for this species'}
        </div>
      </Html>
    );
  }

  return (
    <DinoModelLoaded
      meshUrl={meshUrl}
      patternUrl={patternUrl}
      detailUrl={detailUrl}
      racUrl={racUrl}
      normalUrl={normalUrl}
      bodyColor={bodyColor}
      flankColor={flankColor}
      underbellyColor={underbellyColor}
      markingsColor={markingsColor}
      detail1Color={detail1Color}
      eyesColor={eyesColor}
      displayColor={displayColor}
      isGlitch={isGlitch}
    />
  );
}

interface DinoModelLoadedProps {
  meshUrl: string;
  patternUrl: string;
  detailUrl: string | null;
  racUrl: string;
  normalUrl: string | null;
  bodyColor: ColorRGBA;
  flankColor: ColorRGBA;
  underbellyColor: ColorRGBA;
  markingsColor: ColorRGBA;
  detail1Color: ColorRGBA;
  eyesColor: ColorRGBA;
  displayColor: ColorRGBA;
  isGlitch: boolean;
}

function DinoModelLoaded({
  meshUrl, patternUrl, detailUrl, racUrl, normalUrl,
  bodyColor, flankColor, underbellyColor, markingsColor, detail1Color, eyesColor, displayColor, isGlitch,
}: DinoModelLoadedProps) {

  const invalidate = useThree(s => s.invalidate);
  const { scene } = useGLTF(meshUrl);

  const textureUrls = useMemo(() => {
    const urls = [patternUrl, racUrl];
    if (detailUrl) urls.push(detailUrl);
    if (normalUrl) urls.push(normalUrl);
    return urls;
  }, [patternUrl, detailUrl, racUrl, normalUrl]);

  const loadedTextures = useLoader(TextureLoader, textureUrls, (loader) => {
    (loader as THREE.TextureLoader).crossOrigin = 'anonymous';
  });

  const patternTex = loadedTextures[0];
  const racTex = loadedTextures[1];
  const detailTex = detailUrl ? loadedTextures[2] : null;
  const normalTex = normalUrl ? loadedTextures[detailUrl ? 3 : 2] : null;

  useEffect(() => {
    [patternTex, detailTex, racTex, normalTex].filter(Boolean).forEach(t => {
      if (t) { t.flipY = false; t.needsUpdate = true; }
    });
  }, [patternTex, detailTex, racTex, normalTex]);

  const hasDetail = !!detailUrl && !!detailTex;

  const colors = useMemo(() => ({
    c1: vec3FromColor(bodyColor),
    c2: vec3FromColor(flankColor),
    c3: vec3FromColor(markingsColor),
    c4: vec3FromColor(underbellyColor),
    c5: vec3FromColor(detail1Color),
    mouth: vec3FromColor(displayColor),
    claw: vec3FromColor(detail1Color),
    eyes: vec3FromColor(eyesColor),
    opacity: PREVIEW_MESH_OPACITY,
  }), [bodyColor, flankColor, markingsColor, underbellyColor, detail1Color, displayColor, eyesColor]);

  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!patternTex || !racTex) return;

    const mat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: false,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
      uniforms: {
        uPattern:    { value: patternTex },
        uDetailMask: { value: detailTex ?? patternTex },
        uRac:        { value: racTex },
        uNormal:     { value: normalTex ?? patternTex },
        uHasNormal:  { value: !!normalTex },
        uColor1:     { value: colors.c1.clone() },
        uColor2:     { value: colors.c2.clone() },
        uColor3:     { value: colors.c3.clone() },
        uColor4:     { value: colors.c4.clone() },
        uColor5:     { value: colors.c5.clone() },
        uMouthColor: { value: colors.mouth.clone() },
        uClawColor:  { value: colors.claw.clone() },
        uEyeColor:   { value: colors.eyes.clone() },
        uHasDetail:  { value: hasDetail },
        uGlitch:     { value: isGlitch ? 1.0 : 0.0 },
        uOpacity:    { value: colors.opacity },
      },
    });

    materialRef.current = mat;

    scene.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).material = mat;
      }
    });

    return () => mat.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- colors updated in uniform effect below
  }, [scene, patternTex, detailTex, racTex, normalTex, hasDetail]);

  useEffect(() => {
    if (!materialRef.current) return;
    const u = materialRef.current.uniforms;
    u.uColor1.value = colors.c1;
    u.uColor2.value = colors.c2;
    u.uColor3.value = colors.c3;
    u.uColor4.value = colors.c4;
    u.uColor5.value = colors.c5;
    u.uMouthColor.value = colors.mouth;
    u.uClawColor.value = colors.claw;
    u.uEyeColor.value = colors.eyes;
    u.uGlitch.value = isGlitch ? 1.0 : 0.0;
    u.uOpacity.value = PREVIEW_MESH_OPACITY;
    materialRef.current.transparent = false;
    materialRef.current.depthWrite = true;
    invalidate();
  }, [colors, isGlitch, invalidate]);

  const box = useMemo(() => new THREE.Box3().setFromObject(scene), [scene]);
  const center = useMemo(() => { const c = new THREE.Vector3(); box.getCenter(c); return c; }, [box]);
  const scale = useMemo(() => {
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    return maxDim > 0 ? 3.5 / maxDim : 1;
  }, [box]);

  return (
    <group ref={groupRef} scale={scale} position={[-center.x * scale, -center.y * scale, -center.z * scale]}>
      <primitive object={scene} />
    </group>
  );
}

function SceneControls() {
  const invalidate = useThree(s => s.invalidate);
  return (
    <OrbitControls
      enablePan
      enableDamping
      dampingFactor={0.08}
      minDistance={2}
      maxDistance={12}
      onChange={() => invalidate()}
    />
  );
}

export function DinoPreview3D({ dinoName, skinVariation, patternIndex, bodyColor, flankColor,
  underbellyColor, markingsColor, detail1Color, eyesColor, displayColor,
  background, isGlitch }: Props) {

  // Preload GLB only — textures load once via useLoader (avoid duplicate fetch)
  useEffect(() => {
    const url = getMeshUrl(dinoName);
    if (url) useGLTF.preload(url);
  }, [dinoName]);

  const meshUrl = getMeshUrl(dinoName);
  if (!meshUrl) return (
    <div className="flex items-center justify-center h-full text-slate-400 text-sm">
      No model for {dinoName}
    </div>
  );

  const bgColor = BG_3D[background];

  return (
    <ModelErrorBoundary>
      <div className="relative w-full h-full">
        <Canvas
          frameloop="demand"
          camera={{ position: [1.5, 0.5, 5], fov: 40 }}
          style={{ background: bgColor }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 8, 5]} intensity={1.2} />
          <directionalLight position={[-3, 2, -3]} intensity={0.3} color="#8bb4d8" />
          <CanvasLoader />
          <LoadTimeout />
          <Suspense fallback={null}>
            <DinoModel
              dinoName={dinoName}
              skinVariation={skinVariation}
              patternIndex={patternIndex}
              bodyColor={bodyColor}
              flankColor={flankColor}
              underbellyColor={underbellyColor}
              markingsColor={markingsColor}
              detail1Color={detail1Color}
              eyesColor={eyesColor}
              displayColor={displayColor}
              isGlitch={isGlitch}
            />
          </Suspense>
          <SceneControls />
        </Canvas>
        {isGlitch && (
          <div className="pointer-events-none absolute top-2 right-2 text-[10px] font-bold tracking-wider text-red-400/90 bg-red-950/60 border border-red-500/30 px-2 py-0.5 rounded-full animate-pulse">
            GLITCH
          </div>
        )}
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/40 select-none">
          drag to rotate · right-drag to pan · scroll to zoom
        </div>
      </div>
    </ModelErrorBoundary>
  );
}
