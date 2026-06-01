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
  const { swarm } = useSimulationStore();
  const groupRef = useRef<THREE.Group>(null);
  const droneGeometries = useRef<Map<string, THREE.Group>>(new Map());

  useEffect(() => {
    if (!swarm) return;

    const drones = swarm.getAllDrones();
    for (const drone of drones) {
      if (!droneGeometries.current.has(drone.id)) {
        const geometry = new THREE.BufferGeometry();
        const vertices = new Float32Array([
          -0.4, -0.4, 0.0,
           0.4, -0.4, 0.0,
           0.4,  0.4, 0.0,
           0.0,  0.0, 0.6,
        ]);
        const indices = [
          0, 1, 2,
          0, 1, 3,
          1, 2, 3,
          2, 0, 3,
        ];
        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(drone.config.color[0], drone.config.color[1], drone.config.color[2]),
          emissive: new THREE.Color(0x111111),
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const indicator = new THREE.Mesh(
          new THREE.SphereGeometry(0.10, 12, 12),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(drone.config.color[0], drone.config.color[1], drone.config.color[2]),
            emissive: new THREE.Color(drone.config.color[0], drone.config.color[1], drone.config.color[2]).multiplyScalar(0.4),
          })
        );
        indicator.position.set(0, 0.1, 0.25);

        const group = new THREE.Group();
        group.add(mesh);
        group.add(indicator);

        const trailMaterial = new THREE.LineBasicMaterial({
          color: new THREE.Color(drone.config.color[0], drone.config.color[1], drone.config.color[2]).multiplyScalar(0.7),
          linewidth: 2,
        });
        const trailPositions = new Float32Array([0, 0, 0, 0, 0, -1]);
        const trailGeometry = new THREE.BufferGeometry();
        trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
        const line = new THREE.Line(trailGeometry, trailMaterial);
        line.position.z = 0.1;
        group.add(line);

        droneGeometries.current.set(drone.id, group);
        groupRef.current?.add(group);
      }
    }
  }, [swarm]);

  useFrame(() => {
    if (!swarm) return;

    for (const drone of swarm.getAllDrones()) {
      const droneGeom = droneGeometries.current.get(drone.id);
      if (droneGeom) {
        const pos = drone.state.position;
        droneGeom.position.set(pos.x, pos.y, Math.max(pos.z, 0) + 0.5);
        droneGeom.rotation.z = (drone.state.rotation.yaw * Math.PI) / 180;
      }
    }
  });

  const axesHelper = useMemo(() => new THREE.AxesHelper(12), []);

  return (
    <group ref={groupRef}>
      <hemisphereLight args={[ '#88aaff', '#222222', 0.45 ]} />
      <directionalLight position={[10, 10, 20]} intensity={1.0} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[-10, -10, 15]} intensity={0.5} />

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

      <primitive object={axesHelper} />

      <OrbitControls
        autoRotate={false}
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={200}
        makeDefault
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
        position: [12, 12, 12],
        fov: 60,
        near: 0.1,
        far: 1000,
      }}
      dpr={Math.min(window.devicePixelRatio, 2)}
      shadows
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#000000']} />
      <Scene />
    </Canvas>
  );
}
