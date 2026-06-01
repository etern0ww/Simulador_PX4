/**
 * Store Zustand - Gerenciamento de estado global
 * Controla simulação, UI e interações
 */

import { create } from 'zustand';
import { SwarmManager } from '@/lib/drones/swarm';
import { DroneImpl } from '@/lib/drones/drone';
import { DroneConfig, Mission } from '@/types/drone';

interface SimulationState {
  // Simulação
  swarm: SwarmManager | null;
  isRunning: boolean;
  isPaused: boolean;
  simTime: number;
  deltaTime: number;
  fps: number;

  // UI
  selectedDroneId: string | null;
  codeEditorContent: string;
  selectedMissionPreset: string;
  isCodePanelExpanded: boolean;
  isInfoPanelExpanded: boolean;
  selectedTab: 'code' | 'infos';

  // Câmera
  cameraMode: 'free' | 'orbit' | 'follow' | 'firstperson' | 'satellite';
  selectedDroneForFollow: string | null;

  // Ações
  initializeSwarm: (configs: DroneConfig[]) => void;
  updateSimulation: (deltaTime: number) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;

  // Drone actions
  selectDrone: (droneId: string | null) => void;
  armDrone: (droneId: string) => void;
  disarmDrone: (droneId: string) => void;
  takeoffDrone: (droneId: string, altitude: number) => void;
  landDrone: (droneId: string) => void;
  gotoDrone: (droneId: string, x: number, y: number, z: number, speed: number) => void;

  // Código e missões
  setCodeEditorContent: (code: string) => void;
  setSelectedMissionPreset: (preset: string) => void;
  executeMissionCode: (code: string) => void;

  // Painéis
  toggleCodePanel: () => void;
  toggleInfoPanel: () => void;
  setSelectedTab: (tab: 'code' | 'infos') => void;

  // Câmera
  setCameraMode: (mode: SimulationState['cameraMode']) => void;
  setSelectedDroneForFollow: (droneId: string | null) => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  // Estado inicial
  swarm: null,
  isRunning: false,
  isPaused: false,
  simTime: 0,
  deltaTime: 0,
  fps: 60,
  selectedDroneId: null,
  codeEditorContent: '',
  selectedMissionPreset: 'matrix_patrol',
  isCodePanelExpanded: true,
  isInfoPanelExpanded: true,
  selectedTab: 'code',
  cameraMode: 'free',
  selectedDroneForFollow: null,

  // Inicializar swarm
  initializeSwarm: (configs: DroneConfig[]) => {
    const swarm = new SwarmManager();
    for (const config of configs) {
      swarm.addDrone(config);
    }
    set({ swarm, selectedDroneId: configs[0]?.id || null });
  },

  // Atualizar simulação
  updateSimulation: (deltaTime: number) => {
    const { swarm, isRunning, isPaused } = get();
    if (!swarm || !isRunning || isPaused) return;

    swarm.update(deltaTime);
    set((state) => ({
      simTime: state.simTime + deltaTime,
      deltaTime,
      fps: Math.round(1 / Math.max(deltaTime, 0.001)),
    }));
  },

  // Controles de simulação
  startSimulation: () => set({ isRunning: true, isPaused: false }),
  pauseSimulation: () => set({ isPaused: true }),
  stopSimulation: () => {
    const { swarm } = get();
    if (swarm) {
      swarm.disarmAll();
    }
    set({ isRunning: false, isPaused: false, simTime: 0 });
  },
  resetSimulation: () => {
    const { swarm } = get();
    if (swarm) {
      swarm.disarmAll();
    }
    set({ isRunning: false, isPaused: false, simTime: 0 });
  },

  // Ações de drone
  selectDrone: (droneId: string | null) => set({ selectedDroneId: droneId }),
  
  armDrone: (droneId: string) => {
    const { swarm } = get();
    const drone = swarm?.getDrone(droneId);
    drone?.arm();
  },

  disarmDrone: (droneId: string) => {
    const { swarm } = get();
    const drone = swarm?.getDrone(droneId);
    drone?.disarm();
  },

  takeoffDrone: (droneId: string, altitude: number) => {
    const { swarm } = get();
    const drone = swarm?.getDrone(droneId);
    if (drone && !drone.isArmed()) {
      drone.arm();
    }
    drone?.takeoff(altitude);
  },

  landDrone: (droneId: string) => {
    const { swarm } = get();
    const drone = swarm?.getDrone(droneId);
    drone?.land();
  },

  gotoDrone: (droneId: string, x: number, y: number, z: number, speed: number) => {
    const { swarm } = get();
    const drone = swarm?.getDrone(droneId);
    if (drone && !drone.isArmed()) {
      drone.arm();
    }
    drone?.goto({ x, y, z }, speed);
  },

  // Código e missões
  setCodeEditorContent: (code: string) => set({ codeEditorContent: code }),
  setSelectedMissionPreset: (preset: string) => set({ selectedMissionPreset: preset }),

  executeMissionCode: (code: string) => {
    const { swarm, selectedDroneId } = get();
    if (!swarm) return;

    const parseNumber = (value: string, fallback = 0) => {
      const parsed = Number(value.trim());
      return Number.isFinite(parsed) ? parsed : fallback;
    };

    const executeCommand = (drone: DroneImpl | undefined, command: string, args: string[]) => {
      if (!drone) return;
      const target = drone;

      switch (command) {
        case 'arm':
          target.arm();
          break;
        case 'disarm':
          target.disarm();
          break;
        case 'takeoff': {
          const altitude = parseNumber(args[0], target.state.position.z + 2);
          target.takeoff(altitude);
          break;
        }
        case 'land':
          target.land();
          break;
        case 'goto': {
          const x = parseNumber(args[0], target.state.position.x);
          const y = parseNumber(args[1], target.state.position.y);
          const z = parseNumber(args[2], target.state.position.z);
          const speed = parseNumber(args[3], 3);
          target.goto({ x, y, z }, speed);
          break;
        }
        case 'mode': {
          const mode = args[0]?.replace(/['"\s]/g, '') as any;
          target.setFlightMode(mode);
          break;
        }
        case 'rtl': {
          const home = target.config.position;
          target.goto({ x: home[0], y: home[1], z: home[2] }, 3);
          break;
        }
        case 'orbit': {
          const radius = parseNumber(args[0], 3);
          const degrees = parseNumber(args[1], 0) * (Math.PI / 180);
          const altitude = parseNumber(args[2], target.state.position.z);
          const speed = parseNumber(args[3], 2);
          const cx = target.state.position.x + radius * Math.cos(degrees);
          const cy = target.state.position.y + radius * Math.sin(degrees);
          target.goto({ x: cx, y: cy, z: altitude }, speed);
          break;
        }
        default:
          break;
      }
    };

    const lines = code
      .split(/\r?\n/)
      .map((line) => line.replace(/\/\/.*$/, '').trim())
      .filter(Boolean);

    for (const line of lines) {
      const match = line.match(/^([A-Za-z0-9_]+\.)?([A-Za-z_][A-Za-z0-9_]*)\((.*)\)$/);
      if (!match) continue;

      const prefix = match[1] ? match[1].slice(0, -1) : undefined;
      const command = match[2];
      const argString = match[3] || '';
      const args = argString
        .split(',')
        .map((arg) => arg.trim())
        .filter(Boolean);

      if (prefix) {
        const drone = swarm.getDrone(prefix);
        executeCommand(drone, command, args);
      } else if (selectedDroneId) {
        const drone = swarm.getDrone(selectedDroneId);
        executeCommand(drone, command, args);
      } else {
        switch (command) {
          case 'arm':
            swarm.armAll();
            break;
          case 'disarm':
            swarm.disarmAll();
            break;
          case 'takeoff': {
            const altitude = parseNumber(args[0], 3);
            swarm.takeoffAll(altitude);
            break;
          }
          case 'land':
            swarm.landAll();
            break;
          default:
            break;
        }
      }
    }

    set({ isRunning: true, isPaused: false });
  },

  // Painéis
  toggleCodePanel: () => set((state) => ({ isCodePanelExpanded: !state.isCodePanelExpanded })),
  toggleInfoPanel: () => set((state) => ({ isInfoPanelExpanded: !state.isInfoPanelExpanded })),
  setSelectedTab: (tab: 'code' | 'infos') => set({ selectedTab: tab }),

  // Câmera
  setCameraMode: (mode: SimulationState['cameraMode']) => set({ cameraMode: mode }),
  setSelectedDroneForFollow: (droneId: string | null) => set({ selectedDroneForFollow: droneId }),
}));
