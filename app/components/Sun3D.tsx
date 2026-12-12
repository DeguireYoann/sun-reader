'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';



// Soleil principal avec plasma
function PsychedelicSun() {
  const coronaRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const sunRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    coronaRef.current?.rotation.set(0, -t * 0.03, t * 0.05);
    glowRef.current?.rotation.set(Math.cos(t * 0.15) * 0.1, -t * 0.08, 0);
    sunRef.current?.rotation.set(0, t * 0.1, Math.sin(t * 0.2) * 0.1);

    const pulse = 1 + Math.sin(t * 3) * 0.05;
    coreRef.current?.scale.setScalar(pulse);
  });

  return (
    <group>
      {/* CORONA #2 */}
      <mesh ref={coronaRef} renderOrder={1}>
        <Sphere args={[5, 64, 64]}>
          <MeshDistortMaterial
            color="#ff06eaff"
            emissive="#ff0593ff"
            emissiveIntensity={0.35}
            transparent
            opacity={0.18}
            distort={0.5}
            speed={1}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </Sphere>
      </mesh>
      
      {/* CORONA */}
      <mesh ref={coronaRef} renderOrder={1}>
        <Sphere args={[2.3, 64, 64]}>
          <MeshDistortMaterial
            color="#9933ff"
            emissive="#ff6b9d"
            emissiveIntensity={0.35}
            transparent
            opacity={0.18}
            distort={0.5}
            speed={4}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </Sphere>
      </mesh>

      {/* GLOW */}
      <mesh ref={glowRef} renderOrder={2}>
        <Sphere args={[1.95, 64, 64]}>
          <MeshDistortMaterial
            color="#cc66ff"
            emissive="#ff00aa"
            emissiveIntensity={0.45}
            transparent
            opacity={0.22}
            distort={0.4}
            speed={3}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </Sphere>
      </mesh>

      {/* MAIN PLASMA */}
      <mesh ref={sunRef} renderOrder={3}>
        <Sphere args={[1.5, 64, 64]}>
          <MeshDistortMaterial
            color="#ff6b35"
            emissive="#ffc107"
            emissiveIntensity={0.6}
            distort={0.5}
            speed={2}
            transparent
            opacity={0.25}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </Sphere>
      </mesh>

      {/* CORE */}
      <mesh ref={coreRef} renderOrder={4}>
        <Sphere args={[0.8, 32, 32]}>
          <meshStandardMaterial
            color="#ffdd00"
            emissive="#ffcc00"
            emissiveIntensity={0.7}
            metalness={0.1}
            roughness={0.2}
          />
        </Sphere>
      </mesh>

      {/* HOT CENTER */}
      <mesh renderOrder={5}>
        <Sphere args={[0.4, 32, 32]}>
          <meshStandardMaterial
            color="#fff6c9"
            emissive="#fff2a8"
            emissiveIntensity={0.8}
          />
        </Sphere>
      </mesh>
    </group>
  );
}



// Particules
// Random layout generated once at module load (keeps render pure).
function buildPositions(particleCount: number) {
  const pos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const radius = 3 + Math.random() * 4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    pos[i * 3 + 2] = radius * Math.cos(phi);
  }
  return pos;
}

function buildColors(particleCount: number) {
  const cols = new Float32Array(particleCount * 3);
  const colorOptions = [
    new THREE.Color('#ff6b9d'),
    new THREE.Color('#cc66ff'),
    new THREE.Color('#ffc107'),
    new THREE.Color('#ff6b35'),
    new THREE.Color('#ff00ff'),
  ];

  for (let i = 0; i < particleCount; i++) {
    const color = colorOptions[Math.floor(Math.random() * colorOptions.length)];
    cols[i * 3] = color.r;
    cols[i * 3 + 1] = color.g;
    cols[i * 3 + 2] = color.b;
  }
  return cols;
}

const PARTICLE_COUNT = 200;
const PARTICLES = {
  positions: buildPositions(PARTICLE_COUNT),
  colors: buildColors(PARTICLE_COUNT),
};

function Particles() {
  const particlesRef = useRef<THREE.Points>(null);

  const circleTexture = useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );

    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    return new THREE.CanvasTexture(canvas);
  }, []);


  const { positions, colors } = PARTICLES;

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.1;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={circleTexture}
        alphaMap={circleTexture}
        transparent
        opacity={0.35}
        depthWrite={false}
        vertexColors
        size={0.08}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function Sun3D() {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 0, 0]} intensity={2.5} color="#ffc107" />
        <pointLight position={[5, 5, 5]} intensity={0.6} color="#ff6b9d" />
        <pointLight position={[-5, -5, -5]} intensity={0.4} color="#cc66ff" />

        <PsychedelicSun />
        <Particles />
      </Canvas>
    </div>
  );
}
