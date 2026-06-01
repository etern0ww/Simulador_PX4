/**
 * Tipos para o sistema de drones
 * Migrado e modernizado do projeto original
 */

export type DroneModule = 'camera' | 'thermal' | 'nitrogen' | 'relay' | 'magnetic_connector' | 'cargo';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Rotation {
  roll: number;
  pitch: number;
  yaw: number;
}

export type FlightMode = 'DISARMED' | 'ARMED' | 'OFFBOARD' | 'GUIDED' | 'MANUAL' | 'RTL' | 'LAND';

export interface DroneState {
  position: Vector3;
  velocity: Vector3;
  acceleration: Vector3;
  rotation: Rotation;
  angularVelocity: Rotation;
  battery: number; // 0-100
  temperature: number; // celsius
  altitude: number; // metros
  speed: number; // m/s
  status: 'idle' | 'flying' | 'landing' | 'charging' | 'error';
  armed: boolean;
  flightMode: FlightMode;
  target?: Vector3;
  damage: number; // 0-100
}

export interface DroneConfig {
  id: string;
  displayName: string;
  position: [number, number, number];
  color: [number, number, number];
  modules: DroneModule[];
  mass?: number;
  maxThrust?: number;
  maxSpeed?: number;
}

export interface Drone {
  id: string;
  config: DroneConfig;
  state: DroneState;
  mass: number;
  maxThrust: number;
  maxSpeed: number;
  update(deltaTime: number): void;
  arm(): void;
  disarm(): void;
  setFlightMode(mode: FlightMode): void;
  takeoff(altitude: number): void;
  land(): void;
  goto(target: Vector3, speed: number): void;
  setVelocity(velocity: Vector3, duration: number): void;
  rotate(rotation: Rotation, duration: number): void;
}

export interface MissionCommand {
  type: string;
  params: Record<string, any>;
  duration: number;
}

export interface Mission {
  id: string;
  name: string;
  commands: MissionCommand[];
  drones: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SimulationState {
  running: boolean;
  paused: boolean;
  time: number;
  deltaTime: number;
  drones: Record<string, Drone>;
  selectedDroneId?: string;
}
