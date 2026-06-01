/**
 * Motor de Física para Drones
 * Migrado de PhysicsEngine.js com melhorias
 */

import { Vec3, Rot, clamp } from './math3d';
import { DroneState, Vector3, Rotation } from '@/types/drone';

const GRAVITY = 9.81;
const MAX_VELOCITY = 25;
const DRAG_COEFFICIENT = 0.1;
const DAMPING = 0.95;

export class PhysicsEngine {
  private gravity: Vec3;
  private dragCoefficient: number;
  private damping: number;

  constructor() {
    this.gravity = new Vec3(0, 0, -GRAVITY);
    this.dragCoefficient = DRAG_COEFFICIENT;
    this.damping = DAMPING;
  }

  /**
   * Atualiza a física de um drone
   */
  updateDrone(
    state: DroneState,
    thrust: number,
    mass: number,
    maxThrust: number,
    deltaTime: number
  ): void {
    // Limitar delta time para evitar explosões de simulação
    const dt = clamp(deltaTime, 0, 0.016); // Max 16ms

    // Calcular thrust em m/s²
    const thrustAccel = (thrust / 100) * (maxThrust / mass);
    const thrustVector = new Vec3(0, 0, thrustAccel);

    // Aplicar aceleração de gravidade
    let acc = Vec3.from(state.acceleration).add(this.gravity).add(thrustVector);

    // Aplicar drag (resistência do ar)
    const vel = Vec3.from(state.velocity);
    const velMagnitude = vel.magnitude();
    if (velMagnitude > 0) {
      const dragForce = vel
        .normalize()
        .multiply(-this.dragCoefficient * velMagnitude * velMagnitude);
      acc = acc.add(dragForce.divide(mass));
    }

    // Integração de aceleração para velocidade
    let newVel = vel.add(acc.multiply(dt));

    // Limitar velocidade máxima
    const maxVel = MAX_VELOCITY;
    if (newVel.magnitude() > maxVel) {
      newVel = newVel.normalize().multiply(maxVel);
    }

    // Aplicar damping
    newVel = newVel.multiply(this.damping);

    // Integração de velocidade para posição
    const newPos = Vec3.from(state.position).add(newVel.multiply(dt));

    // Colisão com o solo
    if (newPos.z < 0) {
      newPos.z = 0;
      newVel.z = 0;
      acc.z = 0;
    }

    // Atualizar estado
    state.position = newPos.toVector3();
    state.velocity = newVel.toVector3();
    state.acceleration = acc.toVector3();
    state.speed = newVel.magnitude();
    state.altitude = newPos.z;
  }

  /**
   * Calcula interpolação linear entre duas rotações
   */
  lerpRotation(
    from: Rotation,
    to: Rotation,
    t: number
  ): Rotation {
    t = clamp(t, 0, 1);
    const f = Rot.from(from);
    const toRot = Rot.from(to);

    return new Rot(
      f.roll + (toRot.roll - f.roll) * t,
      f.pitch + (toRot.pitch - f.pitch) * t,
      f.yaw + (toRot.yaw - f.yaw) * t
    ).toRotation();
  }

  /**
   * Calcula distância até um alvo
   */
  distanceToTarget(current: Vector3, target: Vector3): number {
    const curr = Vec3.from(current);
    const tgt = Vec3.from(target);
    return curr.distance(tgt);
  }

  /**
   * Calcula direção para um alvo
   */
  directionToTarget(current: Vector3, target: Vector3): Vector3 {
    const curr = Vec3.from(current);
    const tgt = Vec3.from(target);
    return tgt.subtract(curr).normalize().toVector3();
  }

  /**
   * Simula movimento orbital
   */
  calculateOrbitPosition(
    center: Vector3,
    radius: number,
    angle: number,
    altitude: number
  ): Vector3 {
    const rad = (angle * Math.PI) / 180;
    return {
      x: center.x + radius * Math.cos(rad),
      y: center.y + radius * Math.sin(rad),
      z: altitude,
    };
  }

  /**
   * Detecta colisão simples entre dois pontos e raio
   */
  checkCollision(
    position: Vector3,
    otherPosition: Vector3,
    minDistance: number
  ): boolean {
    const pos = Vec3.from(position);
    const other = Vec3.from(otherPosition);
    return pos.distance(other) < minDistance;
  }

  /**
   * Calcula limite de altitude baseado em energia
   */
  calculateMaxAltitude(battery: number, mass: number, maxThrust: number): number {
    // Aproximação: altura máxima baseada em bateria
    // Assumindo que 100% bateria = 100 segundos de voo
    const flightTime = (battery / 100) * 100; // segundos
    const maxAltitude = (flightTime * maxThrust) / (mass * GRAVITY * 2);
    return maxAltitude;
  }
}
