"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useMemo, useRef, type RefObject } from "react";
import { masjidWalkPath } from "@/lib/masjid-viewpoints";

type Props = {
  active: boolean;
  progress: RefObject<{ value: number }>;
  look: RefObject<{ yaw: number; pitch: number }>;
};

function Minaret({ position, height = 7.3 }: { position: [number, number, number]; height?: number }) {
  return <group position={position}>
    <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.55, 0.78, 1.3, 12]} /><meshStandardMaterial color="#d6c4a4" roughness={0.72} /></mesh>
    <mesh position={[0, height * 0.52, 0]}><cylinderGeometry args={[0.29, 0.42, height * 0.76, 12]} /><meshStandardMaterial color="#eee3ce" roughness={0.65} /></mesh>
    {[height * 0.28, height * 0.6, height * 0.81].map((y, index) => <group key={y} position={[0, y, 0]}>
      <mesh><cylinderGeometry args={[0.38 - index * 0.035, 0.4 - index * 0.03, 0.16, 12]} /><meshStandardMaterial color="#c1a36b" metalness={0.25} roughness={0.48} /></mesh>
      <mesh position={[0, 0.12, 0]}><torusGeometry args={[0.37 - index * 0.04, 0.025, 6, 20]} /><meshStandardMaterial color="#e3a92f" metalness={0.55} roughness={0.35} /></mesh>
    </group>)}
    <mesh position={[0, height * 0.94, 0]}><coneGeometry args={[0.34, 0.75, 10]} /><meshStandardMaterial color="#d5bd8c" roughness={0.5} /></mesh>
    <mesh position={[0, height + 0.43, 0]}><sphereGeometry args={[0.12, 8, 8]} /><meshStandardMaterial color="#e3a92f" metalness={0.6} roughness={0.3} /></mesh>
  </group>;
}

function ArcadeRow({ axis }: { axis: "north" | "east" | "south" | "west" }) {
  const entries = useMemo(() => Array.from({ length: 15 }, (_, index) => {
    const offset = (index - 7) * 1.35;
    if (axis === "north") return { x: offset, z: -4.7, rotation: 0 };
    if (axis === "south") return { x: offset, z: 4.7, rotation: 0 };
    if (axis === "east") return { x: 4.7, z: offset, rotation: Math.PI / 2 };
    return { x: -4.7, z: offset, rotation: Math.PI / 2 };
  }), [axis]);

  return <group>
    {entries.map(({ x, z, rotation }, index) => <group key={`${axis}-${index}`} position={[x, 0, z]}>
      <mesh position={[0, 1.45, 0]}><cylinderGeometry args={[0.14, 0.2, 2.9, 10]} /><meshStandardMaterial color="#e9ddc6" roughness={0.65} /></mesh>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.26, 0.28, 0.24, 10]} /><meshStandardMaterial color="#c3a978" roughness={0.56} /></mesh>
      <mesh position={[0, 2.93, 0]}><boxGeometry args={[0.48, 0.18, 0.48]} /><meshStandardMaterial color="#d7c5a1" roughness={0.58} /></mesh>
      {index < entries.length - 1 && <mesh position={[axis === "north" || axis === "south" ? 0.675 : 0, 2.47, axis === "east" || axis === "west" ? 0.675 : 0]} rotation={[0, rotation, 0]}>
        <torusGeometry args={[0.67, 0.055, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#d8c6a6" roughness={0.58} />
      </mesh>}
      <mesh position={[0, 4.75, 0]}><cylinderGeometry args={[0.11, 0.15, 2.4, 10]} /><meshStandardMaterial color="#e7dcc7" roughness={0.63} /></mesh>
      <mesh position={[0, 3.45, 0]}><cylinderGeometry args={[0.22, 0.24, 0.18, 10]} /><meshStandardMaterial color="#c3a978" roughness={0.56} /></mesh>
      <mesh position={[0, 5.96, 0]}><boxGeometry args={[0.42, 0.16, 0.42]} /><meshStandardMaterial color="#d7c5a1" roughness={0.58} /></mesh>
      {index < entries.length - 1 && <mesh position={[axis === "north" || axis === "south" ? 0.675 : 0, 5.48, axis === "east" || axis === "west" ? 0.675 : 0]} rotation={[0, rotation, 0]}>
        <torusGeometry args={[0.67, 0.05, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#d8c6a6" roughness={0.58} />
      </mesh>}
    </group>)}
    {axis === "north" || axis === "south" ? <>
      <mesh position={[0, 3.15, axis === "north" ? -4.7 : 4.7]}><boxGeometry args={[20, 0.42, 1.15]} /><meshStandardMaterial color="#f3ead9" roughness={0.65} /></mesh>
      <mesh position={[0, 6.12, axis === "north" ? -4.7 : 4.7]}><boxGeometry args={[20, 0.38, 1.15]} /><meshStandardMaterial color="#f3ead9" roughness={0.65} /></mesh>
      <mesh position={[0, 3.65, axis === "north" ? -9.15 : 9.15]}><boxGeometry args={[20, 0.52, 0.42]} /><meshStandardMaterial color="#e5d8c1" roughness={0.7} /></mesh>
      <mesh position={[0, 6.48, axis === "north" ? -9.15 : 9.15]}><boxGeometry args={[20, 0.42, 0.42]} /><meshStandardMaterial color="#e5d8c1" roughness={0.7} /></mesh>
    </> : <>
      <mesh position={[axis === "east" ? 4.7 : -4.7, 3.15, 0]}><boxGeometry args={[1.15, 0.42, 20]} /><meshStandardMaterial color="#f3ead9" roughness={0.65} /></mesh>
      <mesh position={[axis === "east" ? 4.7 : -4.7, 6.12, 0]}><boxGeometry args={[1.15, 0.38, 20]} /><meshStandardMaterial color="#f3ead9" roughness={0.65} /></mesh>
      <mesh position={[axis === "east" ? 9.15 : -9.15, 3.65, 0]}><boxGeometry args={[0.42, 0.52, 20]} /><meshStandardMaterial color="#e5d8c1" roughness={0.7} /></mesh>
      <mesh position={[axis === "east" ? 9.15 : -9.15, 6.48, 0]}><boxGeometry args={[0.42, 0.42, 20]} /><meshStandardMaterial color="#e5d8c1" roughness={0.7} /></mesh>
    </>}
  </group>;
}

function Dome({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh><sphereGeometry args={[0.68, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e4d6bd" roughness={0.48} metalness={0.08} /></mesh>
    <mesh position={[0, 0.69, 0]}><coneGeometry args={[0.07, 0.24, 8]} /><meshStandardMaterial color="#e3a92f" metalness={0.65} roughness={0.34} /></mesh>
  </group>;
}

function Gateway({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[-2.65, 2.55, 0]}><boxGeometry args={[1.05, 5.1, 0.9]} /><meshStandardMaterial color="#e4d6bd" roughness={0.65} /></mesh>
    <mesh position={[2.65, 2.55, 0]}><boxGeometry args={[1.05, 5.1, 0.9]} /><meshStandardMaterial color="#e4d6bd" roughness={0.65} /></mesh>
    <mesh position={[-5.45, 2.45, 0]}><boxGeometry args={[4.6, 4.9, 0.8]} /><meshStandardMaterial color="#e8ddc9" roughness={0.68} /></mesh>
    <mesh position={[5.45, 2.45, 0]}><boxGeometry args={[4.6, 4.9, 0.8]} /><meshStandardMaterial color="#e8ddc9" roughness={0.68} /></mesh>
    <mesh position={[0, 5.05, 0]}><boxGeometry args={[6.6, 0.85, 1.25]} /><meshStandardMaterial color="#dcc9a5" roughness={0.62} /></mesh>
    <mesh position={[0, 4.15, 0]}><torusGeometry args={[1.65, 0.18, 10, 28, Math.PI]} /><meshStandardMaterial color="#c9a86b" roughness={0.55} /></mesh>
    <mesh position={[0, 5.65, 0]}><coneGeometry args={[0.46, 1.1, 8]} /><meshStandardMaterial color="#d5bd8c" roughness={0.5} /></mesh>
    <mesh position={[0, 6.2, 0]}><sphereGeometry args={[0.11, 8, 8]} /><meshStandardMaterial color="#e3a92f" metalness={0.55} roughness={0.35} /></mesh>
  </group>;
}

function SurroundingDistrict() {
  const buildings = useMemo(() => [
    [-21, -20, 9, 5, 5], [-12, -22, 13, 6, 5], [0, -23, 10, 6, 5], [14, -22, 12, 6, 5], [22, -17, 8, 5, 5],
    [-23, -5, 11, 5, 6], [23, 4, 13, 6, 5], [-21, 18, 8, 5, 5], [-9, 22, 12, 6, 5], [8, 23, 9, 6, 5], [21, 18, 14, 6, 5],
  ] as const, []);
  return <group>
    {buildings.map(([x, z, height, width, depth], index) => <group key={`${x}-${z}`} position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}><boxGeometry args={[width, height, depth]} /><meshStandardMaterial color={index % 2 ? "#d1c2aa" : "#c8b99f"} roughness={0.82} /></mesh>
      <mesh position={[0, height + 0.18, 0]}><boxGeometry args={[width + 0.35, 0.36, depth + 0.35]} /><meshStandardMaterial color="#bba98a" roughness={0.76} /></mesh>
      {Array.from({ length: Math.floor(height / 2.4) }, (_, floor) => <mesh key={floor} position={[0, 1.15 + floor * 2.4, depth / 2 + 0.012]}>
        <boxGeometry args={[width * 0.62, 0.42, 0.025]} /><meshStandardMaterial color="#8d816f" roughness={0.58} />
      </mesh>)}
    </group>)}
  </group>;
}

function CentralSanctuary() {
  return <group position={[0, 0, 0]}>
    <mesh position={[0, 1.4, 0]} castShadow><boxGeometry args={[1.9, 2.8, 1.9]} /><meshPhysicalMaterial color="#17110e" roughness={0.32} metalness={0.18} clearcoat={0.38} /></mesh>
    <mesh position={[0, 2.25, 0]}><boxGeometry args={[1.92, 0.2, 1.92]} /><meshStandardMaterial color="#e3a92f" emissive="#986114" emissiveIntensity={0.52} metalness={0.64} roughness={0.32} /></mesh>
    {[2.6, 3.4, 4.2].map((radius, index) => <mesh key={radius} position={[0, 0.03 + index * 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.018, 6, 112]} /><meshBasicMaterial color={index === 0 ? "#e3a92f" : "#c9b58e"} transparent opacity={index === 0 ? 0.75 : 0.36} />
    </mesh>)}
  </group>;
}

function MosqueArchitecture() {
  const courtyard = useMemo(() => new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#e8dfd0", roughness: 0.82 })), []);
  return <>
    <primitive object={courtyard} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow />
    <mesh position={[0, -0.16, 0]}><boxGeometry args={[60, 0.24, 60]} /><meshStandardMaterial color="#cdbb98" roughness={0.8} /></mesh>
    <group>
      <ArcadeRow axis="north" /><ArcadeRow axis="south" /><ArcadeRow axis="east" /><ArcadeRow axis="west" />
      <Dome position={[-3.8, 6.32, -7.2]} scale={0.8} /><Dome position={[0, 6.32, -7.2]} scale={0.8} /><Dome position={[3.8, 6.32, -7.2]} scale={0.8} />
      <Dome position={[-3.8, 6.32, 7.2]} scale={0.8} /><Dome position={[0, 6.32, 7.2]} scale={0.8} /><Dome position={[3.8, 6.32, 7.2]} scale={0.8} />
      <Dome position={[-7.2, 6.32, -3.8]} scale={0.8} /><Dome position={[-7.2, 6.32, 0]} scale={0.8} /><Dome position={[-7.2, 6.32, 3.8]} scale={0.8} />
      <Dome position={[7.2, 6.32, -3.8]} scale={0.8} /><Dome position={[7.2, 6.32, 0]} scale={0.8} /><Dome position={[7.2, 6.32, 3.8]} scale={0.8} />
      <Minaret position={[-9, 0, -9]} /><Minaret position={[0, 0, -9]} height={8.1} /><Minaret position={[9, 0, -9]} />
      <Minaret position={[-9, 0, 9]} /><Minaret position={[0, 0, 9]} height={8.1} /><Minaret position={[9, 0, 9]} />
      <Minaret position={[-9, 0, 0]} height={7.7} /><Minaret position={[9, 0, 0]} height={7.7} />
      <Gateway position={[0, 0, -10.2]} /><Gateway position={[0, 0, 10.2]} rotation={Math.PI} />
      <Gateway position={[-10.2, 0, 0]} rotation={Math.PI / 2} /><Gateway position={[10.2, 0, 0]} rotation={-Math.PI / 2} />
      <CentralSanctuary />
    </group>
    <SurroundingDistrict />
  </>;
}

function WalkthroughCamera({ progress, look, active }: Props) {
  const camera = useThree((state) => state.camera);
  const cameraRef = useRef(camera);
  const destination = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  useFrame((state, delta) => {
    if (!active) return;
    const routeProgress = THREE.MathUtils.clamp(progress.current.value, 0, 1) * (masjidWalkPath.length - 1);
    const fromIndex = Math.min(Math.floor(routeProgress), masjidWalkPath.length - 2);
    const toIndex = fromIndex + 1;
    const mix = routeProgress >= masjidWalkPath.length - 1 ? 1 : routeProgress - fromIndex;
    const from = masjidWalkPath[fromIndex];
    const to = masjidWalkPath[toIndex];
    destination.current.set(
      THREE.MathUtils.lerp(from[0], to[0], mix),
      THREE.MathUtils.lerp(from[1], to[1], mix),
      THREE.MathUtils.lerp(from[2], to[2], mix),
    );
    const currentCamera = cameraRef.current;
    currentCamera.position.lerp(destination.current, Math.min(1, delta * 2.8));

    const fromYaw = Math.atan2(-from[0], from[2]);
    const toYaw = Math.atan2(-to[0], to[2]);
    const yaw = fromYaw + THREE.MathUtils.euclideanModulo(toYaw - fromYaw + Math.PI, Math.PI * 2) - Math.PI;
    const routeYaw = fromYaw + (yaw - fromYaw) * mix + look.current.yaw;
    const pitch = THREE.MathUtils.clamp(look.current.pitch, -0.4, 0.55);
    const distance = 8;
    target.current.set(
      currentCamera.position.x + Math.sin(routeYaw) * Math.cos(pitch) * distance,
      currentCamera.position.y + Math.sin(pitch) * distance,
      currentCamera.position.z - Math.cos(routeYaw) * Math.cos(pitch) * distance,
    );
    currentCamera.lookAt(target.current);
  });
  return null;
}

function Scene({ active, progress, look }: Props) {
  return <>
    <color attach="background" args={["#f3ecdf"]} />
    <fog attach="fog" args={["#f3ecdf", 34, 78]} />
    <hemisphereLight intensity={1.6} color="#fff5e4" groundColor="#b6a284" />
    <directionalLight position={[-9, 14, 8]} intensity={2.5} color="#fff1d7" />
    <pointLight position={[0, 7, 0]} intensity={8} distance={28} color="#f3cc6b" />
    <MosqueArchitecture />
    <WalkthroughCamera active={active} progress={progress} look={look} />
  </>;
}

export default function MasjidAlHaramScene({ active, progress, look }: Props) {
  return <Canvas dpr={[1, 1.25]} camera={{ position: [0, 1.65, 8.8], fov: 74 }} gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}>
    <Scene active={active} progress={progress} look={look} />
  </Canvas>;
}
