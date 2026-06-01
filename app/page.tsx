'use client';

import { useEffect, useRef } from 'react';
import type { DroneConfig } from '@/types/drone';
import { FaPlay, FaPause, FaRedoAlt } from 'react-icons/fa';
import { useSimulationStore } from '@/store/simulation';
import { Viewport3D } from '@/components/3d/Viewport3D';
import { CodeEditor } from '@/components/panels/CodeEditor';
import { TelemetryPanel } from '@/components/panels/TelemetryPanel';

const DRONE_CONFIGS: DroneConfig[] = [
  {
    id: 'Dh1',
    displayName: 'Dh1',
    position: [0, 0, 0] as [number, number, number],
    color: [0.05, 0.72, 1.0] as [number, number, number],
    modules: ['camera', 'thermal', 'nitrogen', 'relay', 'magnetic_connector'],
  },
  {
    id: 'Dh2',
    displayName: 'Dh2',
    position: [-1.4, -1.2, 0] as [number, number, number],
    color: [1.0, 0.24, 0.18] as [number, number, number],
    modules: ['camera', 'relay', 'magnetic_connector'],
  },
  {
    id: 'Dh3',
    displayName: 'Dh3',
    position: [1.4, -1.2, 0] as [number, number, number],
    color: [0.0, 1.0, 0.34] as [number, number, number],
    modules: ['thermal', 'relay', 'magnetic_connector'],
  },
  {
    id: 'Dh4',
    displayName: 'Dh4',
    position: [-1.4, 1.2, 0] as [number, number, number],
    color: [1.0, 0.72, 0.12] as [number, number, number],
    modules: ['cargo', 'relay', 'magnetic_connector'],
  },
  {
    id: 'Dh5',
    displayName: 'Dh5',
    position: [1.4, 1.2, 0] as [number, number, number],
    color: [0.72, 0.36, 1.0] as [number, number, number],
    modules: ['nitrogen', 'relay', 'magnetic_connector'],
  },
];

export default function Home() {
  const {
    initializeSwarm,
    selectedDroneId,
    selectDrone,
    isRunning,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    executeMissionCode,
    simTime,
    fps,
  } = useSimulationStore();

  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    initializeSwarm(DRONE_CONFIGS);
    selectDrone(DRONE_CONFIGS[0].id);
  }, [initializeSwarm, selectDrone]);

  useEffect(() => {
    const animate = () => {
      const now = Date.now();
      const deltaTime = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      if (isRunning) {
        const { updateSimulation } = useSimulationStore.getState();
        updateSimulation(deltaTime);
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, [isRunning]);

  return (
    <main className="w-full h-screen bg-black text-white overflow-hidden">
      <div className="bg-gray-900 border-b border-cyan-500/30 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cyan-400">PX4 Drone Professional</h1>
          <p className="text-sm text-gray-400">Simulador Profissional de Missões</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => (isRunning ? pauseSimulation() : startSimulation())}
            className={`flex items-center gap-2 px-4 py-2 rounded font-medium transition-colors ${
              isRunning ? 'bg-yellow-600 hover:bg-yellow-500' : 'bg-green-600 hover:bg-green-500'
            } text-white`}
          >
            {isRunning ? <FaPause size={16} /> : <FaPlay size={16} />}
            {isRunning ? 'Pausar' : 'Iniciar'}
          </button>

          <button
            onClick={stopSimulation}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-medium transition-colors"
          >
            <FaRedoAlt size={16} />
            Parar
          </button>
        </div>
      </div>

      <div className="flex h-[calc(100vh-80px)] gap-4 p-4">
        <div className="w-1/3 bg-gray-900 border border-cyan-500/20 rounded p-4 overflow-hidden flex flex-col">
          <CodeEditor onExecute={(code) => executeMissionCode(code)} />
        </div>

        <div className="flex-1 bg-gray-900 border border-cyan-500/20 rounded overflow-hidden">
          <Viewport3D />
        </div>

        <div className="w-1/4 bg-gray-900 border border-cyan-500/20 rounded p-4 flex flex-col overflow-hidden">
          <div className="mb-4">
            <label className="text-sm text-gray-400 block mb-2">Drone Selecionado</label>
            <select
              value={selectedDroneId || ''}
              onChange={(e) => selectDrone(e.target.value)}
              className="w-full bg-gray-800 border border-cyan-500/20 text-cyan-300 px-3 py-2 rounded"
            >
              {DRONE_CONFIGS.map((drone) => (
                <option key={drone.id} value={drone.id}>
                  {drone.displayName}
                </option>
              ))}
            </select>
          </div>

          <TelemetryPanel selectedDroneId={selectedDroneId} />
        </div>
      </div>
    </main>
  );
}
