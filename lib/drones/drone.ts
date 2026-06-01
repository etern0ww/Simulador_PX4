/**
 * Classe Drone - Entidade principal de simulação
 * Migrada e modernizada de Drone.js
 */

import { Vec3, Rot } from '../physics/math3d';
import { PhysicsEngine } from '../physics/engine';
import { 
  Drone as IDrone,
  DroneConfig, 
  DroneState, 
  Vector3, 
  Rotation,
  FlightMode 
} from '@/types/drone';

export class DroneImpl implements IDrone {
  id: string;
  config: DroneConfig;
  state: DroneState;
  mass: number;
  maxThrust: number;
  maxSpeed: number;

  private physicsEngine: PhysicsEngine;
  private flightControllerSimTime: number = 0;
  private targetSpeed: number = 0;
  private targetPosition?: Vec3;
  private targetRotation?: Rot;
  private targetDuration: number = 0;
  private commandStartTime: number = 0;

  constructor(id: string, config: DroneConfig) {
    this.id = id;
    this.config = config;
    this.mass = config.mass || 1.3; // kg
    this.maxThrust = config.maxThrust || 20; // N
    this.maxSpeed = config.maxSpeed || 25; // m/s

    this.physicsEngine = new PhysicsEngine();

    // Inicializar estado
    this.state = {
      position: { x: config.position[0], y: config.position[1], z: config.position[2] },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      rotation: { roll: 0, pitch: 0, yaw: 0 },
      angularVelocity: { roll: 0, pitch: 0, yaw: 0 },
      battery: 100,
      temperature: 25,
      altitude: config.position[2],
      speed: 0,
      status: 'idle',
      armed: false,
      flightMode: 'DISARMED',
      damage: 0,
    };
  }

  arm(): void {
    if (!this.state.armed) {
      this.state.armed = true;
      this.state.flightMode = 'ARMED';
      this.state.status = 'idle';
    }
  }

  disarm(): void {
    this.state.armed = false;
    this.state.flightMode = 'DISARMED';
    this.state.status = 'idle';
    this.state.velocity = { x: 0, y: 0, z: 0 };
  }

  setFlightMode(mode: FlightMode): void {
    if (this.state.armed || mode === 'DISARMED') {
      this.state.flightMode = mode;
    }
  }

  takeoff(altitude: number): void {
    if (this.state.armed && this.state.status !== 'flying') {
      const target = Vec3.from(this.state.position);
      target.z = Math.max(altitude, 1);
      this.targetPosition = target;
      this.targetSpeed = 2; // m/s
      this.state.status = 'flying';
      this.state.flightMode = 'OFFBOARD';
    }
  }

  land(): void {
    const target = Vec3.from(this.state.position);
    target.z = 0;
    this.targetPosition = target;
    this.targetSpeed = 1; // m/s
    this.state.status = 'landing';
  }

  goto(target: Vector3, speed: number): void {
    if (this.state.armed) {
      this.targetPosition = Vec3.from(target);
      this.targetSpeed = Math.min(speed, this.maxSpeed);
      this.state.status = 'flying';
      this.state.flightMode = 'OFFBOARD';
    }
  }

  setVelocity(velocity: Vector3, duration: number): void {
    if (this.state.armed) {
      const vel = Vec3.from(velocity);
      if (vel.magnitude() > this.maxSpeed) {
        this.state.velocity = vel.normalize().multiply(this.maxSpeed).toVector3();
      } else {
        this.state.velocity = velocity;
      }
      this.targetDuration = duration;
      this.commandStartTime = this.flightControllerSimTime;
    }
  }

  rotate(rotation: Rotation, duration: number): void {
    if (this.state.armed) {
      this.targetRotation = Rot.from(rotation);
      this.targetDuration = duration;
      this.commandStartTime = this.flightControllerSimTime;
    }
  }

  /**
   * Atualiza a simulação do drone
   */
  update(deltaTime: number): void {
    // Consumir bateria (aproximadamente 0.2% por segundo em voo)
    if (this.state.armed && this.state.status === 'flying') {
      this.state.battery = Math.max(0, this.state.battery - 0.002 * 100 * deltaTime);
    }

    // Aumentar temperatura em voo
    if (this.state.armed) {
      this.state.temperature = Math.min(85, this.state.temperature + deltaTime * 2);
    } else {
      this.state.temperature = Math.max(25, this.state.temperature - deltaTime * 1);
    }

    // Atualizar tempo simulado
    this.flightControllerSimTime += deltaTime;

    // Calcular thrust necessário
    let thrust = 50; // Hover aproximadamente

    // Se temos um alvo de posição
    if (this.targetPosition && this.state.status !== 'idle') {
      const currentPos = Vec3.from(this.state.position);
      const distance = currentPos.distance(this.targetPosition);

      if (distance < 0.5) {
        // Chegou ao destino
        this.targetPosition = undefined;
        if (this.state.status === 'landing') {
          this.land_internal();
        } else {
          this.state.status = 'idle';
        }
      } else {
        // Mover em direção ao alvo
        const direction = this.targetPosition.subtract(currentPos).normalize();
        const newVelocity = direction.multiply(this.targetSpeed);
        this.state.velocity = newVelocity.toVector3();
        thrust = 70; // Aumentar thrust para voo
      }
    }

    // Atualizar rotação se houver alvo
    if (this.targetRotation) {
      const elapsed = this.flightControllerSimTime - this.commandStartTime;
      const progress = Math.min(1, elapsed / Math.max(this.targetDuration, 0.1));

      this.state.rotation = this.physicsEngine.lerpRotation(
        this.state.rotation,
        this.targetRotation.toRotation(),
        progress
      );

      if (progress >= 1) {
        this.targetRotation = undefined;
      }
    }

    // Aplicar física
    this.physicsEngine.updateDrone(
      this.state,
      thrust,
      this.mass,
      this.maxThrust,
      deltaTime
    );

    // Limpar alvo de duração se expirado
    if (this.targetDuration > 0 && this.flightControllerSimTime - this.commandStartTime >= this.targetDuration) {
      this.targetDuration = 0;
    }
  }

  private land_internal(): void {
    this.state.velocity = { x: 0, y: 0, z: 0 };
    this.state.status = 'idle';
    if (this.state.position.z <= 0.1) {
      this.disarm();
    }
  }

  // Getters para compatibilidade
  getPosition(): Vector3 {
    return this.state.position;
  }

  getVelocity(): Vector3 {
    return this.state.velocity;
  }

  getBattery(): number {
    return this.state.battery;
  }

  getStatus(): string {
    return this.state.status;
  }

  isArmed(): boolean {
    return this.state.armed;
  }

  getAltitude(): number {
    return this.state.altitude;
  }
}
