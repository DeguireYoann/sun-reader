'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Html, Stars, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { orbitPath, writePositions, type TrackedSatellite } from '../../lib/orbit';

interface GlobeProps {
  satellites: TrackedSatellite[];
  color: string;
  getSimDate: () => Date;
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
}

export function Earth() {
  const texture = useTexture('/textures/earth_atmos_2048.jpg', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <meshStandardMaterial map={texture} roughness={0.9} metalness={0} />
      </mesh>
      {/* Atmosphere glow */}
      <mesh scale={1.04}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial
          color="#7cc4e8"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** Selected satellite: a solid core plus a halo that pulses like an LED. */
function PulseMarker() {
  const halo = useRef<THREE.Mesh>(null);
  const reduce = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  useFrame(({ clock }) => {
    const m = halo.current;
    if (!m) return;
    const p = reduce ? 0.4 : (clock.getElapsedTime() % 1.6) / 1.6;
    m.scale.setScalar(1 + p * 2.2);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - p);
  });
  return (
    <>
      <mesh>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshBasicMaterial color="#7cc4e8" />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.03, 16, 16]} />
        <meshBasicMaterial color="#7cc4e8" transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </>
  );
}

export function useDotTexture() {
  return useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }, []);
}

function SatellitePoints({ satellites, color, getSimDate, selectedIndex, onSelect }: GlobeProps) {
  const geomRef = useRef<THREE.BufferGeometry>(null);
  const markerRef = useRef<THREE.Group>(null);
  const lastUpdate = useRef(0);
  const dot = useDotTexture();
  const positions = useMemo(() => new Float32Array(satellites.length * 3), [satellites]);
  const [path, setPath] = useState<{ sat: TrackedSatellite; points: Float32Array } | null>(null);

  // Bigger constellations refresh less often to keep the frame rate smooth.
  const intervalMs = satellites.length > 500 ? 500 : 50;

  useFrame(() => {
    const now = performance.now();
    if (now - lastUpdate.current < intervalMs) return;
    lastUpdate.current = now;
    writePositions(satellites, getSimDate(), positions);
    const geom = geomRef.current;
    if (geom) {
      const attr = geom.getAttribute('position') as THREE.BufferAttribute | undefined;
      if (attr) attr.needsUpdate = true;
      geom.computeBoundingSphere();
    }
    if (markerRef.current && selectedIndex !== null) {
      markerRef.current.position.set(
        positions[selectedIndex * 3],
        positions[selectedIndex * 3 + 1],
        positions[selectedIndex * 3 + 2]
      );
    }
  });

  // Orbit trace for the selected satellite, refreshed every 10 s.
  useEffect(() => {
    const sat = selectedIndex !== null ? satellites[selectedIndex] : undefined;
    if (!sat) return;
    const update = () => setPath({ sat, points: new Float32Array(orbitPath(sat, getSimDate())) });
    update();
    const id = setInterval(update, 10_000);
    return () => clearInterval(id);
  }, [selectedIndex, satellites, getSimDate]);

  const selected = selectedIndex !== null ? satellites[selectedIndex] : null;

  const pathLine = useMemo(() => {
    if (!path || path.sat !== selected || path.points.length < 6) return null;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(path.points, 3));
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 });
    return new THREE.Line(geom, mat);
  }, [path, selected, color]);

  useEffect(() => () => {
    pathLine?.geometry.dispose();
    (pathLine?.material as THREE.Material | undefined)?.dispose();
  }, [pathLine]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (typeof e.index === 'number') onSelect(e.index);
  };

  return (
    <>
      <points key={satellites.length} onClick={handleClick}>
        <bufferGeometry ref={geomRef}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dot}
          alphaTest={0.1}
          transparent
          color={color}
          size={satellites.length > 500 ? 0.025 : 0.05}
          sizeAttenuation
        />
      </points>

      {pathLine && <primitive object={pathLine} />}

      {selected && (
        <group ref={markerRef}>
          <PulseMarker />
          <Html distanceFactor={4} style={{ pointerEvents: 'none' }}>
            <div className="ml-3 -mt-3 whitespace-nowrap rounded-[10px] bg-[#061620] px-2.5 py-1 text-xs text-[#7cc4e8] border border-[#1d3442]">
              {selected.omm.OBJECT_NAME}
            </div>
          </Html>
        </group>
      )}
    </>
  );
}

export default function SatelliteGlobe(props: GlobeProps) {
  return (
    <Canvas
      camera={{ position: [2.2, 1.6, 2.8], fov: 45, near: 0.01, far: 200 }}
      gl={{ antialias: true }}
      onCreated={({ raycaster }) => {
        raycaster.params.Points = { threshold: 0.03 };
      }}
      onPointerMissed={() => props.onSelect(null)}
    >
      <color attach="background" args={['#060b10']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 3, 5]} intensity={1.6} />
      <Stars radius={80} depth={40} count={3000} factor={3} fade />
      <Earth />
      <SatellitePoints {...props} />
      <OrbitControls enablePan={false} minDistance={1.3} maxDistance={20} autoRotate autoRotateSpeed={0.3} />
    </Canvas>
  );
}
