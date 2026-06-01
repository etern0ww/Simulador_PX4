/**
 * Gerenciador de Enxame de Drones
 * Migrado de SwarmManager.js com suporte a coordenação avançada
 */

import { DroneImpl } from './drone';
import { Vec3 } from '../physics/math3d';
import { DroneConfig, Vector3 } from '@/types/drone';

export type FormationType = 'line' | 'triangle' | 'square' | 'diamond' | 'patrol' | 'dynamic';

interface CargoObject {
  id: string;
  type: 'ball' | 'dock' | 'container';
  position: Vector3;
  radius: number;
  color: [number, number, number];
  carriedBy: string[];
}

interface Obstacle {
  id: string;
  type: 'pillar' | 'panel' | 'wall' | 'building';
  position: Vector3;
  size: Vector3;
  color: [number, number, number];
}

export class SwarmManager {
  private drones: Map<string, DroneImpl> = new Map();
  private leaderDroneId?: string;
  cargoObjects: CargoObject[] = [];
  obstacles: Obstacle[] = [];
  private formationType: FormationType = 'triangle';
  private communicationRange: number = 100; // metros

  addDrone(config: DroneConfig): DroneImpl {
    const drone = new DroneImpl(config.id, config);
    this.drones.set(config.id, drone);

    if (!this.leaderDroneId) {
      this.leaderDroneId = config.id;
    }

    return drone;
  }

  removeDrone(droneId: string): boolean {
    return this.drones.delete(droneId);
  }

  getDrone(droneId: string): DroneImpl | undefined {
    return this.drones.get(droneId);
  }

  getAllDrones(): DroneImpl[] {
    return Array.from(this.drones.values());
  }

  getLeaderDrone(): DroneImpl | undefined {
    return this.leaderDroneId ? this.drones.get(this.leaderDroneId) : undefined;
  }

  setLeader(droneId: string): boolean {
    if (this.drones.has(droneId)) {
      this.leaderDroneId = droneId;
      return true;
    }
    return false;
  }

  /**
   * Calcula formação linear
   */
  private calculateLineFormation(drones: DroneImpl[], leaderPos: Vector3): Map<string, Vector3> {
    const formation = new Map<string, Vector3>();
    const spacing = 2; // metros entre drones
    let index = 0;

    for (const drone of drones) {
      const offset = index * spacing;
      formation.set(drone.id, {
        x: leaderPos.x + offset,
        y: leaderPos.y,
        z: leaderPos.z,
      });
      index++;
    }

    return formation;
  }

  /**
   * Calcula formação triangular
   */
  private calculateTriangleFormation(drones: DroneImpl[], leaderPos: Vector3): Map<string, Vector3> {
    const formation = new Map<string, Vector3>();
    formation.set(drones[0].id, leaderPos);

    if (drones.length > 1) {
      const spacing = 1.5;
      formation.set(drones[1].id, {
        x: leaderPos.x - spacing,
        y: leaderPos.y - spacing,
        z: leaderPos.z,
      });
    }

    if (drones.length > 2) {
      const spacing = 1.5;
      formation.set(drones[2].id, {
        x: leaderPos.x + spacing,
        y: leaderPos.y - spacing,
        z: leaderPos.z,
      });
    }

    return formation;
  }

  /**
   * Calcula formação quadrada
   */
  private calculateSquareFormation(drones: DroneImpl[], leaderPos: Vector3): Map<string, Vector3> {
    const formation = new Map<string, Vector3>();
    const spacing = 2;

    const positions = [
      { dx: 0, dy: 0 },
      { dx: spacing, dy: 0 },
      { dx: spacing, dy: spacing },
      { dx: 0, dy: spacing },
    ];

    for (let i = 0; i < drones.length && i < positions.length; i++) {
      formation.set(drones[i].id, {
        x: leaderPos.x + positions[i].dx,
        y: leaderPos.y + positions[i].dy,
        z: leaderPos.z,
      });
    }

    return formation;
  }

  /**
   * Obtém formação baseada no tipo configurado
   */
  getFormation(leaderPos: Vector3): Map<string, Vector3> {
    const drones = this.getAllDrones();

    switch (this.formationType) {
      case 'line':
        return this.calculateLineFormation(drones, leaderPos);
      case 'triangle':
        return this.calculateTriangleFormation(drones, leaderPos);
      case 'square':
        return this.calculateSquareFormation(drones, leaderPos);
      case 'diamond':
      case 'patrol':
      case 'dynamic':
      default:
        return this.calculateTriangleFormation(drones, leaderPos);
    }
  }

  /**
   * Define tipo de formação
   */
  setFormation(type: FormationType): void {
    this.formationType = type;
  }

  /**
   * Verifica se dois drones podem se comunicar
   */
  canCommunicate(drone1Id: string, drone2Id: string): boolean {
    const drone1 = this.drones.get(drone1Id);
    const drone2 = this.drones.get(drone2Id);

    if (!drone1 || !drone2) return false;

    const pos1 = Vec3.from(drone1.getPosition());
    const pos2 = Vec3.from(drone2.getPosition());
    const distance = pos1.distance(pos2);

    return distance <= this.communicationRange;
  }

  /**
   * Arma todos os drones
   */
  armAll(): void {
    for (const drone of this.drones.values()) {
      drone.arm();
    }
  }

  /**
   * Desarma todos os drones
   */
  disarmAll(): void {
    for (const drone of this.drones.values()) {
      drone.disarm();
    }
  }

  /**
   * Decola todos os drones até uma altitude
   */
  takeoffAll(altitude: number): void {
    for (const drone of this.drones.values()) {
      if (drone.isArmed()) {
        drone.takeoff(altitude);
      }
    }
  }

  /**
   * Pousa todos os drones
   */
  landAll(): void {
    for (const drone of this.drones.values()) {
      drone.land();
    }
  }

  /**
   * Enxame segue o líder
   */
  followLeader(offset: Vector3 = { x: 0, y: 0, z: 0 }): void {
    const leader = this.getLeaderDrone();
    if (!leader) return;

    const leaderPos = Vec3.from(leader.getPosition()).add(Vec3.from(offset));
    const formation = this.getFormation(leaderPos.toVector3());

    for (const [droneId, targetPos] of formation) {
      if (droneId !== this.leaderDroneId) {
        const drone = this.drones.get(droneId);
        if (drone) {
          drone.goto(targetPos, 5);
        }
      }
    }
  }

  /**
   * Atualiza todos os drones
   */
  update(deltaTime: number): void {
    for (const drone of this.drones.values()) {
      drone.update(deltaTime);
    }

    // Verificar colisões entre drones
    this.checkSwarmCollisions();

    // Verificar colisões com obstáculos
    this.checkObstacleCollisions();
  }

  /**
   * Detecta possíveis colisões entre drones
   */
  private checkSwarmCollisions(): void {
    const droneArray = Array.from(this.drones.values());
    const minDistance = 1.0; // metros

    for (let i = 0; i < droneArray.length; i++) {
      for (let j = i + 1; j < droneArray.length; j++) {
        const pos1 = Vec3.from(droneArray[i].getPosition());
        const pos2 = Vec3.from(droneArray[j].getPosition());
        const distance = pos1.distance(pos2);

        if (distance < minDistance) {
          // Aplicar força de afastamento simples
          const direction = pos1.subtract(pos2).normalize();
          droneArray[i].state.velocity = direction.multiply(5).toVector3();
          droneArray[j].state.velocity = direction.multiply(-5).toVector3();
        }
      }
    }
  }

  /**
   * Detecta colisões com obstáculos
   */
  private checkObstacleCollisions(): void {
    for (const drone of this.drones.values()) {
      const dronePos = Vec3.from(drone.getPosition());
      const droneRadius = 0.5;

      for (const obstacle of this.obstacles) {
        const obstaclePos = Vec3.from(obstacle.position);
        const halfSize = Vec3.from(obstacle.size).multiply(0.5);

        // Teste AABB simples
        if (
          Math.abs(dronePos.x - obstaclePos.x) < halfSize.x + droneRadius &&
          Math.abs(dronePos.y - obstaclePos.y) < halfSize.y + droneRadius &&
          Math.abs(dronePos.z - obstaclePos.z) < halfSize.z + droneRadius
        ) {
          // Aplica corção física de colisão
          const direction = dronePos.subtract(obstaclePos).normalize();
          drone.state.velocity = direction.multiply(3).toVector3();
        }
      }
    }
  }

  /**
   * Obtém estatísticas do enxame
   */
  getSwarmStats(): {
    totalDrones: number;
    armedDrones: number;
    averageBattery: number;
    averageAltitude: number;
    totalDistance: number;
  } {
    const drones = Array.from(this.drones.values());
    let totalBattery = 0;
    let totalAltitude = 0;
    let armedCount = 0;
    let totalDistance = 0;

    for (const drone of drones) {
      totalBattery += drone.getBattery();
      totalAltitude += drone.getAltitude();
      if (drone.isArmed()) armedCount++;

      const velocity = Vec3.from(drone.getVelocity());
      totalDistance += velocity.magnitude();
    }

    return {
      totalDrones: drones.length,
      armedDrones: armedCount,
      averageBattery: drones.length > 0 ? totalBattery / drones.length : 0,
      averageAltitude: drones.length > 0 ? totalAltitude / drones.length : 0,
      totalDistance,
    };
  }
}
