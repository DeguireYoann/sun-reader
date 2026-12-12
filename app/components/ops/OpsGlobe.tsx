'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Earth, useDotTexture } from '../satellites/SatelliteGlobe';
import { writePositions, type TrackedSatellite } from '../../lib/orbit';
import { latLonToScene, type Marker } from './types';

type OrbitControlsImpl = React.ComponentRef<typeof OrbitControls>;

interface OpsGlobeProps {
  markers: Marker[];
  satellites: TrackedSatellite[];
  issIndex: number | null;
  selected: Marker | null;
  onSelect: (m: Marker | null) => void;
}

/** One point cloud per weight bucket so dot size follows severity. */
function MarkerCloud({ markers, size, onSelect }: { markers: Marker[]; size: number; onSelect: (m: Marker) => void }) {
  const dot = useDotTexture();
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(markers.length * 3);
    const colors = new Float32Array(markers.length * 3);
    const c = new THREE.Color();
    markers.forEach((m, i) => {
      positions.set(latLonToScene(m.lat, m.lon), i * 3);
      c.set(m.color);
      colors.set([c.r, c.g, c.b], i * 3);
    });
    return { positions, colors };
  }, [markers]);
  if (!markers.length) return null;
  return (
    <points
      key={markers.length}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (typeof e.index === 'number' && markers[e.index]) onSelect(markers[e.index]);
      }}
    >
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot} alphaTest={0.1} transparent vertexColors size={size} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function PulseRing({ marker }: { marker: Marker }) {
  const ref = useRef<THREE.Mesh>(null);
  const pos = useMemo(() => new THREE.Vector3(...latLonToScene(marker.lat, marker.lon, 1.008)), [marker]);
  const reduce = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    ref.current?.lookAt(pos.clone().multiplyScalar(2));
  }, [pos]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const p = reduce ? 0.5 : (clock.getElapsedTime() % 2) / 2;
    m.scale.setScalar(1 + p * 2.5);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - p);
  });
  return (
    <mesh ref={ref} position={pos}>
      <ringGeometry args={[0.018, 0.024, 32]} />
      <meshBasicMaterial color={marker.color} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function Satellites({ satellites, issIndex }: { satellites: TrackedSatellite[]; issIndex: number | null }) {
  const geom = useRef<THREE.BufferGeometry>(null);
  const iss = useRef<THREE.Group>(null);
  const last = useRef(0);
  const dot = useDotTexture();
  const positions = useMemo(() => new Float32Array(satellites.length * 3), [satellites]);
  useFrame(() => {
    const now = performance.now();
    if (now - last.current < 200) return;
    last.current = now;
    writePositions(satellites, new Date(), positions);
    const attr = geom.current?.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (attr) attr.needsUpdate = true;
    geom.current?.computeBoundingSphere();
    if (iss.current && issIndex !== null) iss.current.position.fromArray(positions, issIndex * 3);
  });
  if (!satellites.length) return null;
  return (
    <>
      <points key={satellites.length} raycast={() => null}>
        <bufferGeometry ref={geom}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial map={dot} alphaTest={0.1} transparent color="#7cc4e8" size={0.03} sizeAttenuation depthWrite={false} />
      </points>
      {issIndex !== null && (
        <group ref={iss}>
          <mesh>
            <sphereGeometry args={[0.018, 16, 16]} />
            <meshBasicMaterial color="#7cc4e8" />
          </mesh>
          <Html distanceFactor={4} style={{ pointerEvents: 'none' }}>
            <div className="ml-3 -mt-3 whitespace-nowrap rounded-[8px] border border-[#1d3442] bg-[#061620] px-2 py-0.5 text-[11px] font-semibold text-[#7cc4e8]">
              ISS
            </div>
          </Html>
        </group>
      )}
    </>
  );
}

/** Turns the camera toward the selected marker, keeping the current zoom. */
function FlyTo({ target, controls }: { target: Marker | null; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const goal = useRef<THREE.Vector3 | null>(null);
  useEffect(() => {
    if (!target) return;
    const dist = camera.position.length();
    goal.current = new THREE.Vector3(...latLonToScene(target.lat, target.lon, 1)).normalize().multiplyScalar(dist);
  }, [target, camera]);
  useFrame(() => {
    if (!goal.current) return;
    camera.position.lerp(goal.current, 0.08);
    camera.position.setLength(goal.current.length());
    controls.current?.update();
    if (camera.position.distanceTo(goal.current) < 0.01) goal.current = null;
  });
  return null;
}

export default function OpsGlobe({ markers, satellites, issIndex, selected, onSelect }: OpsGlobeProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const buckets = useMemo(
    () => ({
      small: markers.filter((m) => m.weight < 1.5),
      medium: markers.filter((m) => m.weight >= 1.5 && m.weight < 2.5),
      large: markers.filter((m) => m.weight >= 2.5),
    }),
    [markers]
  );
  const pulses = useMemo(() => markers.filter((m) => m.pulse), [markers]);

  return (
    <Canvas
      camera={{ position: [0.6, 1.4, 3.1], fov: 45, near: 0.01, far: 200 }}
      gl={{ antialias: true }}
      onCreated={({ raycaster }) => {
        raycaster.params.Points = { threshold: 0.02 };
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={['#060b10']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 3, 5]} intensity={1.4} />
      <Stars radius={80} depth={40} count={2500} factor={3} fade />
      <Earth />
      <MarkerCloud markers={buckets.small} size={0.022} onSelect={onSelect} />
      <MarkerCloud markers={buckets.medium} size={0.04} onSelect={onSelect} />
      <MarkerCloud markers={buckets.large} size={0.065} onSelect={onSelect} />
      {pulses.map((m) => (
        <PulseRing key={`pulse-${m.id}`} marker={m} />
      ))}
      <Satellites satellites={satellites} issIndex={issIndex} />
      {selected && (
        <group position={latLonToScene(selected.lat, selected.lon, 1.01)}>
          <Html distanceFactor={4} style={{ pointerEvents: 'none' }}>
            <div className="ml-3 -mt-4 w-[240px] rounded-[10px] border border-[#4a2014] bg-[#1c0b07]/95 px-3 py-2 text-xs text-[#f6e9dc] shadow-lg">
              <p className="font-semibold leading-snug">{selected.label}</p>
              <p className="mt-0.5 text-[#d9b49a]">{selected.sub}</p>
            </div>
          </Html>
        </group>
      )}
      <FlyTo target={selected} controls={controls} />
      <OrbitControls ref={controls} enablePan={false} minDistance={1.3} maxDistance={8} autoRotate={!selected} autoRotateSpeed={0.25} />
    </Canvas>
  );
}
