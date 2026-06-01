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
    // Parse e executa código de missão
    // Implementação básica - será expandida
    console.log('Executando código:', code);
  },

  // Painéis
  toggleCodePanel: () => set((state) => ({ isCodePanelExpanded: !state.isCodePanelExpanded })),
  toggleInfoPanel: () => set((state) => ({ isInfoPanelExpanded: !state.isInfoPanelExpanded })),
  setSelectedTab: (tab: 'code' | 'infos') => set({ selectedTab: tab }),

  // Câmera
  setCameraMode: (mode: SimulationState['cameraMode']) => set({ cameraMode: mode }),
  setSelectedDroneForFollow: (droneId: string | null) => set({ selectedDroneForFollow: droneId }),
}));
