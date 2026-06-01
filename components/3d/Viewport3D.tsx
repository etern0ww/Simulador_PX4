/**
 * Viewport 3D principal com Three.js e React Three Fiber
 */

'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/simulation';

function Scene() {
  const { swarm, simTime } = useSimulationStore();
  const groupRef = useRef<THREE.Group>(null);
  const droneGeometries = useRef<Map<string, THREE.Group>>(new Map());

  // Criar geometrias dos drones
  useEffect(() => {
    if (!swarm) return;

    const drones = swarm.getAllDrones();
    
    for (const drone of drones) {
      if (!droneGeometries.current.has(drone.id)) {
        // Criar geometria triangular do drone (será substituída por modelo 3D)
        const geometry = new THREE.BufferGeometry();
        const vertices = new Float32Array([
          -0.5, -0.5, 0, // base
          0.5, -0.5, 0,
          0, 0.5, 0.3, // topo
          0, 0, 0, // centro
        ]);

        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setIndex([0, 1, 2, 0, 1, 3, 1, 2, 3]);

        const material = new THREE.MeshPhongMaterial({
          color: new THREE.Color(
            drone.config.color[0],
            drone.config.color[1],
            drone.config.color[2]
          ),
          emissive: new THREE.Color(0x00ff00).multiplyScalar(0.2),
        });

        const mesh = new THREE.Mesh(geometry, material);
        const group = new THREE.Group();
        group.add(mesh);

        // Adicionar trailing
        const trailGeometry = new THREE.BufferGeometry();
        const material2 = new THREE.LineBasicMaterial({
          color: new THREE.Color(
            drone.config.color[0],
            drone.config.color[1],
            drone.config.color[2]
          ).multiplyScalar(0.5),
          linewidth: 1,
        });
        const line = new THREE.Line(trailGeometry, material2);
        group.add(line);

        droneGeometries.current.set(drone.id, group);
        groupRef.current?.add(group);
      }
    }
  }, [swarm]);

  // Atualizar posições em cada frame
  useFrame(() => {
    if (!swarm) return;

    for (const drone of swarm.getAllDrones()) {
      const droneGeom = droneGeometries.current.get(drone.id);
      if (droneGeom) {
        const pos = drone.state.position;
        droneGeom.position.set(pos.x, pos.y, pos.z);

        // Rotação baseada em yaw
        droneGeom.rotation.z = (drone.state.rotation.yaw * Math.PI) / 180;
      }
    }
  });

  const axesHelper = useMemo(() => new THREE.AxesHelper(20), []);

  return (
    <group ref={groupRef}>
      {/* Grid */}
      <Grid
        args={[36, 36]}
        cellSize={1}
        cellColor="#0080ff"
        sectionSize={5}
        sectionColor="#0080ff"
        fadeDistance={100}
        fadeStrength={1}
        infiniteGrid
      />

      {/* Eixos */}
      <primitive object={axesHelper} />

      {/* Controles de câmera */}
      <OrbitControls
        autoRotate={false}
        autoRotateSpeed={2}
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={200}
      />
    </group>
  );
}

export function Viewport3D() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="w-full h-full bg-black" />;

  return (
    <Canvas
      camera={{
        position: [20, 20, 20],
        fov: 75,
        near: 0.1,
        far: 1000,
      }}
      dpr={Math.min(window.devicePixelRatio, 2)}
      gl={{
        antialias: true,
      }}
    >
      <color attach="background" args={['#000000']} />
      <Scene />
    </Canvas>
  );
}
