import { Suspense, useRef, useImperativeHandle, forwardRef, useState, useEffect, Component, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Preload } from '@react-three/drei';
import * as THREE from 'three';
import { Earth } from './Earth';
import { CountryMarker } from './CountryMarker';
import { countries, Country } from '@/data/countries';

interface GlobeContentProps {
  selectedCountry: Country | null;
  onSelectCountry: (country: Country | null) => void;
  isPaused: boolean;
}

const GlobeContent = ({ selectedCountry, onSelectCountry, isPaused }: GlobeContentProps) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current && !selectedCountry && !isPaused) {
      groupRef.current.rotation.y += 0.001;
    }
  });

  return (
    <group ref={groupRef}>
      <Earth />
      {countries.map((country) => (
        <CountryMarker
          key={country.name}
          country={country}
          onSelect={onSelectCountry}
          isSelected={selectedCountry?.name === country.name}
        />
      ))}
    </group>
  );
};

const LoadingFallback = () => (
  <mesh>
    <sphereGeometry args={[1, 32, 32]} />
    <meshBasicMaterial color="#0a1a2e" wireframe />
  </mesh>
);

// Some environments (sandboxed previews, GPU-blocked browsers) cannot create a
// WebGL context. Detect that up-front so the Canvas never throws and blanks the app.
// We try several context types / attribute combos so low-end devices, older
// browsers and software renderers still get the globe.
const detectWebGL = (): boolean => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const attempts: Array<[string, WebGLContextAttributes]> = [
      ['webgl2', { failIfMajorPerformanceCaveat: false }],
      ['webgl', { failIfMajorPerformanceCaveat: false }],
      ['experimental-webgl', { failIfMajorPerformanceCaveat: false }],
      ['webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' }],
    ];
    for (const [type, attrs] of attempts) {
      try {
        if (canvas.getContext(type as 'webgl', attrs)) return true;
      } catch {
        /* try next */
      }
    }
    return false;
  } catch {
    return false;
  }
};


const GlobeUnavailable = () => (
  <div className="w-full h-full flex items-center justify-center p-8 text-center">
    <div className="glass-panel px-6 py-5 max-w-sm">
      <p className="text-sm font-medium text-foreground">
        3D globe unavailable
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Your browser or device can&apos;t create a WebGL context. You can still browse and
        watch channels by country using the menu and search.
      </p>
    </div>
  </div>
);

// Catches any WebGL/three error thrown while mounting the Canvas so the whole
// app never blanks out — we show the graceful fallback instead.
class GlobeErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    /* swallow: fallback UI is enough */
  }
  render() {
    if (this.state.failed) return <GlobeUnavailable />;
    return this.props.children;
  }
}


export interface SceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  pauseRotation: () => void;
}

interface SceneProps {
  selectedCountry: Country | null;
  onSelectCountry: (country: Country | null) => void;
}

const ControlsWrapper = forwardRef<any, { selectedCountry: Country | null }>(
  ({ selectedCountry }, ref) => {
    const controlsRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        if (controlsRef.current) {
          const currentDistance = controlsRef.current.getDistance();
          controlsRef.current.object.position.multiplyScalar(
            Math.max(currentDistance * 0.8, 1.5) / currentDistance
          );
          controlsRef.current.update();
        }
      },
      zoomOut: () => {
        if (controlsRef.current) {
          const currentDistance = controlsRef.current.getDistance();
          controlsRef.current.object.position.multiplyScalar(
            Math.min(currentDistance * 1.2, 4) / currentDistance
          );
          controlsRef.current.update();
        }
      },
      reset: () => {
        if (controlsRef.current) {
          controlsRef.current.reset();
        }
      },
    }));

    return (
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={true}
        minDistance={1.5}
        maxDistance={4}
        rotateSpeed={0.5}
        zoomSpeed={0.5}
        autoRotate={!selectedCountry}
        autoRotateSpeed={0.5}
      />
    );
  }
);

ControlsWrapper.displayName = 'ControlsWrapper';

export const Scene = forwardRef<SceneHandle, SceneProps>(
  ({ selectedCountry, onSelectCountry }, ref) => {
    const controlsRef = useRef<any>(null);
    const [isPaused, setIsPaused] = useState(false);
    // Detected after mount only: the server has no WebGL, so deciding during
    // render would make the SSR HTML differ from the first client render.
    const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
    useEffect(() => {
      setWebglSupported(detectWebGL());
    }, []);
    const containerRef = useRef<HTMLDivElement>(null);

    // In embedded/iframe contexts the initial resize observation can be missed,
    // leaving the WebGL canvas at its default 300x150 and the globe invisible.
    // Nudge the measurement a few times after mount until the canvas is sized.
    useEffect(() => {
      if (!webglSupported) return;
      let tries = 0;
      const kick = () => {
        const canvas = containerRef.current?.querySelector('canvas');
        const sized = canvas ? canvas.width > 320 : false;
        if (!sized) window.dispatchEvent(new Event('resize'));
        if (++tries > 12 || sized) {
          window.clearInterval(id);
        }
      };
      const id = window.setInterval(kick, 250);
      const raf = requestAnimationFrame(kick);
      return () => {
        window.clearInterval(id);
        cancelAnimationFrame(raf);
      };
    }, [webglSupported]);

    const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const pauseRotation = () => {
      setIsPaused(true);
      // Clear any existing timeout
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
      // Resume rotation after 5 seconds of inactivity
      pauseTimeoutRef.current = setTimeout(() => {
        setIsPaused(false);
      }, 5000);
    };

    useImperativeHandle(ref, () => ({
      zoomIn: () => controlsRef.current?.zoomIn(),
      zoomOut: () => controlsRef.current?.zoomOut(),
      reset: () => controlsRef.current?.reset(),
      pauseRotation,
    }));

    if (webglSupported === null) {
      return <div className="w-full h-full" />;
    }

    if (!webglSupported) {
      return <GlobeUnavailable />;
    }

    return (
      <GlobeErrorBoundary>
      <div ref={containerRef} className="w-full h-full">
      <Canvas

        camera={{ position: [0, 0, 2.5], fov: 45 }}
        dpr={[1, 2]}
        frameloop="always"
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
          preserveDrawingBuffer: false,
        }}
        fallback={<GlobeUnavailable />}
        style={{ background: 'transparent' }}
        onPointerDown={pauseRotation}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
        }}
      >


        <Suspense fallback={<LoadingFallback />}>
          {/* Lighting */}
          <ambientLight intensity={0.3} />
          <directionalLight position={[5, 3, 5]} intensity={1.5} />
          <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4fc3f7" />
          
          {/* Stars background */}
          <Stars 
            radius={100} 
            depth={50} 
            count={5000} 
            factor={4} 
            saturation={0} 
            fade 
            speed={1}
          />

          {/* Main globe content */}
          <GlobeContent 
            selectedCountry={selectedCountry} 
            onSelectCountry={onSelectCountry}
            isPaused={isPaused}
          />

          {/* Controls */}
          <ControlsWrapper ref={controlsRef} selectedCountry={selectedCountry} />
          
          <Preload all />
        </Suspense>
      </Canvas>
      </div>
      </GlobeErrorBoundary>


    );
  }
);

Scene.displayName = 'Scene';
