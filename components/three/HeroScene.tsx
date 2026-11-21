"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Stars } from "@react-three/drei";
import Image from "next/image";
import * as THREE from "three";
import { Component, Suspense, useMemo, useRef, type ErrorInfo, type PointerEvent, type ReactNode } from "react";

type SceneProps = { active: boolean; motionAllowed: boolean };
const pointerTarget = new THREE.Vector2();

function seededValue(index: number, salt: number) {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function OrbitalParticles({ motionAllowed }: { motionAllowed: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count = typeof window !== "undefined" && window.innerWidth < 640 ? 900 : 2600;
  const particles = useMemo(() => Array.from({ length: count }, (_, index) => {
    const ring = index % 7;
    return {
      radius: 2.05 + ring * 0.23 + seededValue(index, 1) * 0.1,
      angle: seededValue(index, 2) * Math.PI * 2,
      speed: (0.045 + seededValue(index, 3) * 0.035) * (index % 2 ? 1 : -1),
      y: (seededValue(index, 4) - 0.5) * 0.11,
      size: 0.012 + seededValue(index, 5) * 0.017,
    };
  }), [count]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    particles.forEach((particle, index) => {
      if (motionAllowed) particle.angle += particle.speed * Math.min(delta, 0.05);
      dummy.position.set(Math.cos(particle.angle) * particle.radius, particle.y, Math.sin(particle.angle) * particle.radius);
      dummy.scale.setScalar(particle.size);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
    <sphereGeometry args={[1, 5, 5]} />
    <meshBasicMaterial color="#f3cc6b" toneMapped={false} />
  </instancedMesh>;
}

function PilgrimageLandmark({ motionAllowed }: { motionAllowed: boolean }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const bandMaterial = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state, delta) => {
    if (group.current && motionAllowed) {
      group.current.rotation.y += delta * 0.045;
      group.current.position.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.065;
    }
    if (halo.current && motionAllowed) {
      halo.current.rotation.y += delta * 0.14;
      halo.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.32) * 0.08;
    }
    if (bandMaterial.current && motionAllowed) {
      bandMaterial.current.emissiveIntensity = 1.45 + Math.sin(state.clock.elapsedTime * 1.1) * 0.45;
    }
  });

  return <group ref={group}>
    <mesh position={[0, 0.15, 0]} castShadow>
      <boxGeometry args={[1.7, 2.2, 1.7]} />
      <meshPhysicalMaterial color="#211910" roughness={0.3} metalness={0.24} clearcoat={0.55} clearcoatRoughness={0.22} />
    </mesh>
    <mesh position={[0, 1.0, 0]}>
      <boxGeometry args={[1.72, 0.17, 1.72]} />
      <meshStandardMaterial ref={bandMaterial} color="#e3a92f" emissive="#a66e12" emissiveIntensity={1.45} metalness={0.78} roughness={0.24} />
    </mesh>
    <mesh position={[0, -0.82, 0]}>
      <boxGeometry args={[2.42, 0.14, 2.42]} />
      <meshStandardMaterial color="#49301d" emissive="#9a6720" emissiveIntensity={0.42} metalness={0.55} roughness={0.46} />
    </mesh>
    <group ref={halo} position={[0, -0.78, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.62, 0.018, 8, 96]} />
        <meshBasicMaterial color="#f3cc6b" toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2 + 0.18, 0.24, 0]}>
        <torusGeometry args={[1.82, 0.009, 6, 96]} />
        <meshBasicMaterial color="#e3a92f" transparent opacity={0.55} toneMapped={false} />
      </mesh>
    </group>
    <pointLight position={[1, 2.1, 2.8]} color="#e3a92f" intensity={11} distance={8} />
    <pointLight position={[-2.5, 1.2, -1.5]} color="#f3cc6b" intensity={4} distance={7} />
  </group>;
}

function Crescent() {
  return <group position={[-3.8, 2.4, -1.8]} rotation={[0.1, 0, -0.3]}>
    <mesh>
      <torusGeometry args={[0.34, 0.035, 10, 48, Math.PI * 1.55]} />
      <meshBasicMaterial color="#f3cc6b" toneMapped={false} />
    </mesh>
  </group>;
}

function Airplane({ motionAllowed }: { motionAllowed: boolean }) {
  const plane = useRef<THREE.Group>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.3, 1.1, 0.5), new THREE.Vector3(-2.2, 1.7, -0.9),
    new THREE.Vector3(-0.7, 1.5, -2), new THREE.Vector3(1.8, 1.3, -1.1),
    new THREE.Vector3(3.5, 1.8, 0.7),
  ]), []);
  const trail = useMemo(() => new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(100)),
    new THREE.LineBasicMaterial({ color: "#f3cc6b", transparent: true, opacity: 0.34 }),
  ), [curve]);
  const progress = useRef(0);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    if (!motionAllowed) return;
    progress.current = (progress.current + delta * 0.055) % 1;
    const point = curve.getPointAt(progress.current);
    const next = curve.getPointAt((progress.current + 0.003) % 1);
    if (plane.current) {
      plane.current.position.copy(point);
      plane.current.lookAt(next);
      plane.current.rotateZ(Math.sin(progress.current * Math.PI * 2) * 0.004);
    }
    if (sparks.current) {
      const sparkCount = 42;
      for (let index = 0; index < sparkCount; index++) {
        const age = index / sparkCount;
        const sparkProgress = (progress.current - age * 0.075 + 1) % 1;
        dummy.position.copy(curve.getPointAt(sparkProgress));
        dummy.scale.setScalar(0.06 * (1 - age) + 0.008);
        dummy.updateMatrix();
        sparks.current.setMatrixAt(index, dummy.matrix);
      }
      sparks.current.instanceMatrix.needsUpdate = true;
    }
  });

  return <>
    <primitive object={trail} />
    <instancedMesh ref={sparks} args={[undefined, undefined, 42]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#f3cc6b" toneMapped={false} />
    </instancedMesh>
    <group ref={plane} scale={0.4}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.24, 1.2, 6]} />
        <meshStandardMaterial color="#e3a92f" metalness={0.72} roughness={0.25} emissive="#a66e12" emissiveIntensity={0.8} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]}>
        <boxGeometry args={[0.12, 2, 0.34]} />
        <meshStandardMaterial color="#f3cc6b" emissive="#8c5d13" emissiveIntensity={0.32} metalness={0.72} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.37, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.1, 0.7, 0.24]} />
        <meshStandardMaterial color="#d8a33d" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  </>;
}

function CameraDrift({ motionAllowed }: { motionAllowed: boolean }) {
  const camera = useThree((state) => state.camera);
  const cameraRef = useRef(camera);
  useFrame((state, delta) => {
    if (!motionAllowed) return;
    const elapsed = state.clock.elapsedTime;
    const targetX = pointerTarget.x * 0.32 + Math.sin(elapsed * 0.18) * 0.04;
    const targetY = 0.15 + pointerTarget.y * 0.2 + Math.sin(elapsed * 0.15) * 0.025;
    const camera = cameraRef.current;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 1.1, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 1.1, delta);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function Scene({ motionAllowed }: { motionAllowed: boolean }) {
  return <>
    <color attach="background" args={["#17121b"]} />
    <fog attach="fog" args={["#17121b", 8, 18]} />
    <ambientLight intensity={0.7} color="#93a8c7" />
    <directionalLight position={[-4, 5, 3]} intensity={1.2} color="#c7d2e4" />
    <pointLight position={[3, 2, 4]} intensity={20} distance={14} color="#d89b35" />
    <spotLight position={[2.5, 3.5, 4.5]} angle={0.55} penumbra={0.8} intensity={32} distance={14} color="#f3cc6b" />
    <Stars radius={70} depth={35} count={900} factor={2.4} saturation={0} fade speed={0.15} />
    <Crescent />
    <group position={[1.5, -0.2, -1.1]} scale={1.08}>
      <PilgrimageLandmark motionAllowed={motionAllowed} />
      <OrbitalParticles motionAllowed={motionAllowed} />
      <Airplane motionAllowed={motionAllowed} />
    </group>
    <CameraDrift motionAllowed={motionAllowed} />
    <EffectComposer multisampling={0}>
      <Bloom intensity={0.45} luminanceThreshold={0.65} luminanceSmoothing={0.35} mipmapBlur />
      <Vignette eskil={false} offset={0.2} darkness={0.55} />
    </EffectComposer>
  </>;
}

type BoundaryState = { failed: boolean };
class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.warn("Hero WebGL scene unavailable; showing the static fallback.", error, info.componentStack); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function HeroScene({ active, motionAllowed }: SceneProps) {
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    pointerTarget.set((event.clientX / window.innerWidth) * 2 - 1, -((event.clientY / window.innerHeight) * 2 - 1));
  };
  const fallback = <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,rgba(227,169,47,0.22),transparent_35%),linear-gradient(135deg,#2b1810,#17121b,#2b1810)]">
    <Image src="/romfawz-logo-original.png" alt="" width={360} height={120} className="absolute right-[8%] top-1/2 hidden w-[min(26vw,360px)] -translate-y-1/2 opacity-[0.07] lg:block" />
  </div>;
  return <div className="absolute inset-0" onPointerMove={onPointerMove}>
    <SceneErrorBoundary fallback={fallback}>
      <Canvas
        dpr={[1, 1.75]}
        frameloop={active && motionAllowed ? "always" : "demand"}
        camera={{ position: [0, 0.15, 7.6], fov: 38 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        fallback={fallback}
        onCreated={({ gl }) => { gl.setClearColor("#17121b", 0); }}
      >
        <Suspense fallback={null}><Scene motionAllowed={motionAllowed} /></Suspense>
      </Canvas>
    </SceneErrorBoundary>
  </div>;
}
