"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { useMemo, useRef, type RefObject } from "react";

function ChapterObjects({ progress }: { progress: RefObject<{ value: number }> }) {
  const passport = useRef<THREE.Group>(null);
  const visa = useRef<THREE.Group>(null);
  const globe = useRef<THREE.Group>(null);
  const kaaba = useRef<THREE.Group>(null);
  const madinah = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Group>(null);
  const flightPath = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.2, -0.2, 0), new THREE.Vector3(-2.1, 1, -0.2),
    new THREE.Vector3(0, 1.3, 0.2), new THREE.Vector3(2.2, 0.4, 0), new THREE.Vector3(3.1, 0, 0.3),
  ]), []);
  const trail = useMemo(() => new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(flightPath.getPoints(90)),
    new THREE.LineBasicMaterial({ color: "#e3a92f", transparent: true, opacity: 0.24 }),
  ), [flightPath]);
  const orbit = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const clamp = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
  const fade = (value: number, start: number, end: number) => clamp((value - start) / (end - start));

  useFrame((state, delta) => {
    const value = progress.current.value;
    const pScale = fade(value, 0, 0.06) * (1 - fade(value, 0.19, 0.31));
    const vScale = fade(value, 0.17, 0.24) * (1 - fade(value, 0.33, 0.43));
    const gScale = fade(value, 0.34, 0.43) * (1 - fade(value, 0.57, 0.67));
    const kScale = fade(value, 0.57, 0.66) * (1 - fade(value, 0.78, 0.86));
    const mScale = fade(value, 0.78, 0.86) * (1 - fade(value, 0.94, 1));
    if (passport.current) {
      passport.current.scale.setScalar(0.001 + pScale);
      passport.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.18;
      passport.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.07;
    }
    if (visa.current) { visa.current.scale.setScalar(0.001 + vScale); visa.current.rotation.z += delta * 0.32 * vScale; }
    if (globe.current) { globe.current.scale.setScalar(0.001 + gScale); globe.current.rotation.y += delta * 0.1 * gScale; }
    if (kaaba.current) { kaaba.current.scale.setScalar(0.001 + kScale); kaaba.current.position.y = -0.2 + Math.sin(state.clock.elapsedTime * 0.35) * 0.03; }
    if (madinah.current) madinah.current.scale.setScalar(0.001 + mScale);
    if (plane.current) {
      const flight = fade(value, 0.37, 0.59);
      const point = flightPath.getPointAt(flight);
      const next = flightPath.getPointAt(Math.min(0.999, flight + 0.006));
      plane.current.position.copy(point);
      plane.current.lookAt(next);
      plane.current.scale.setScalar(0.001 + flight * (1 - fade(value, 0.59, 0.67)));
    }
    if (orbit.current) {
      const particleCount = 280;
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2 + state.clock.elapsedTime * 0.12;
        const radius = 1.12 + (i % 4) * 0.075;
        dummy.position.set(Math.cos(angle) * radius, -0.35 + Math.sin(i * 1.8) * 0.025, Math.sin(angle) * radius);
        dummy.scale.setScalar(0.018);
        dummy.updateMatrix();
        orbit.current.setMatrixAt(i, dummy.matrix);
      }
      orbit.current.instanceMatrix.needsUpdate = true;
    }
  });

  return <>
    {/* Chapter 1: a simple travel document, with no national or sacred insignia. */}
    <group ref={passport} position={[0, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.05, 2.75, 0.16]} />
        <meshStandardMaterial color="#0f5c4d" roughness={0.48} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.35, 0.09]}>
        <torusGeometry args={[0.39, 0.018, 8, 36]} />
        <meshStandardMaterial color="#e3a92f" metalness={0.78} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.68, 0.09]}>
        <boxGeometry args={[1.05, 0.025, 0.025]} />
        <meshBasicMaterial color="#f3cc6b" />
      </mesh>
    </group>

    {/* Chapter 2: visa stamp pulse. */}
    <group ref={visa} position={[0, 0, 0.1]}>
      {[0.55, 0.72, 0.9].map((radius) => <mesh key={radius} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[radius, 0.018, 8, 64]} />
        <meshBasicMaterial color="#e3a92f" transparent opacity={0.72} />
      </mesh>)}
    </group>

    {/* Chapter 3: route and globe. */}
    <group ref={globe} position={[0.45, 0, 0]}>
      <mesh>
        <sphereGeometry args={[1.25, 32, 24]} />
        <meshStandardMaterial color="#153b49" roughness={0.85} metalness={0.06} />
      </mesh>
      <mesh rotation={[0.8, 0.3, -0.45]}>
        <torusGeometry args={[1.42, 0.012, 6, 96]} />
        <meshBasicMaterial color="#e3a92f" transparent opacity={0.65} />
      </mesh>
    </group>
    <primitive object={trail} />
    <group ref={plane} scale={0.001}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.86, 6]} />
        <meshStandardMaterial color="#f3cc6b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.08, 1.15, 0.2]} />
        <meshStandardMaterial color="#e3a92f" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>

    {/* Chapter 4: an abstract landmark and quiet orbit of light. */}
    <group ref={kaaba} position={[0.3, -0.2, 0]}>
      <mesh>
        <boxGeometry args={[1.4, 1.9, 1.4]} />
        <meshPhysicalMaterial color="#100d0d" roughness={0.38} metalness={0.22} clearcoat={0.3} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[1.415, 0.11, 1.415]} />
        <meshStandardMaterial color="#e3a92f" emissive="#8c5d13" emissiveIntensity={0.8} metalness={0.75} roughness={0.3} />
      </mesh>
      <instancedMesh ref={orbit} args={[undefined, undefined, 280]}>
        <sphereGeometry args={[1, 5, 5]} />
        <meshBasicMaterial color="#f3cc6b" />
      </instancedMesh>
    </group>

    {/* Chapter 5: a restrained emerald dome and minarets. */}
    <group ref={madinah} position={[0, -0.1, 0]}>
      <mesh position={[0, -0.45, 0]}><boxGeometry args={[2.5, 0.72, 1.2]} /><meshStandardMaterial color="#243c36" roughness={0.82} /></mesh>
      <mesh position={[0, 0.13, 0]}><sphereGeometry args={[0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#0f5c4d" roughness={0.54} metalness={0.12} /></mesh>
      <mesh position={[0, 0.69, 0]}><coneGeometry args={[0.07, 0.22, 8]} /><meshStandardMaterial color="#e3a92f" metalness={0.65} roughness={0.3} /></mesh>
      {[-0.9, 0.9].map((x) => <group key={x} position={[x, 0.15, 0]}>
        <mesh><cylinderGeometry args={[0.075, 0.1, 1.5, 8]} /><meshStandardMaterial color="#c1a76d" roughness={0.6} /></mesh>
        <mesh position={[0, 0.83, 0]}><coneGeometry args={[0.11, 0.28, 8]} /><meshStandardMaterial color="#e3a92f" metalness={0.65} roughness={0.36} /></mesh>
      </group>)}
    </group>
  </>;
}

export default function JourneyScene({ progress }: { progress: RefObject<{ value: number }> }) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.15, 7.2], fov: 42 }} gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}>
    <color attach="background" args={["#17121b"]} />
    <ambientLight intensity={0.75} color="#aebdd3" />
    <directionalLight position={[-4, 5, 3]} intensity={1.1} color="#d3dcec" />
    <pointLight position={[2.5, 2, 3]} intensity={14} distance={10} color="#e3a92f" />
    <Stars radius={55} depth={28} count={650} factor={2} saturation={0} fade speed={0.12} />
    <ChapterObjects progress={progress} />
  </Canvas>;
}
