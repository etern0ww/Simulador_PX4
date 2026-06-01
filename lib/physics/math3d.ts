/**
 * Utilitários de Matemática 3D
 * Migrado de Math3D.js do projeto original
 */

import { Vector3, Rotation } from '@/types/drone';

export class Vec3 {
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0
  ) {}

  static from(v: Vector3): Vec3 {
    return new Vec3(v.x, v.y, v.z);
  }

  toVector3(): Vector3 {
    return { x: this.x, y: this.y, z: this.z };
  }

  add(v: Vec3): Vec3 {
    return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z);
  }

  subtract(v: Vec3): Vec3 {
    return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  multiply(scalar: number): Vec3 {
    return new Vec3(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  divide(scalar: number): Vec3 {
    return scalar === 0 ? new Vec3() : new Vec3(this.x / scalar, this.y / scalar, this.z / scalar);
  }

  dot(v: Vec3): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  cross(v: Vec3): Vec3 {
    return new Vec3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }

  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  normalize(): Vec3 {
    const mag = this.magnitude();
    return mag === 0 ? new Vec3() : this.divide(mag);
  }

  distance(v: Vec3): number {
    return this.subtract(v).magnitude();
  }

  clone(): Vec3 {
    return new Vec3(this.x, this.y, this.z);
  }

  lerp(v: Vec3, t: number): Vec3 {
    t = Math.max(0, Math.min(1, t));
    return new Vec3(
      this.x + (v.x - this.x) * t,
      this.y + (v.y - this.y) * t,
      this.z + (v.z - this.z) * t
    );
  }
}

export class Rot {
  constructor(
    public roll: number = 0,
    public pitch: number = 0,
    public yaw: number = 0
  ) {}

  static from(r: Rotation): Rot {
    return new Rot(r.roll, r.pitch, r.yaw);
  }

  toRotation(): Rotation {
    return { roll: this.roll, pitch: this.pitch, yaw: this.yaw };
  }

  normalize(): Rot {
    return new Rot(
      ((this.roll % 360) + 360) % 360,
      ((this.pitch % 360) + 360) % 360,
      ((this.yaw % 360) + 360) % 360
    );
  }

  add(r: Rot): Rot {
    return new Rot(this.roll + r.roll, this.pitch + r.pitch, this.yaw + r.yaw).normalize();
  }

  multiply(scalar: number): Rot {
    return new Rot(this.roll * scalar, this.pitch * scalar, this.yaw * scalar);
  }

  clone(): Rot {
    return new Rot(this.roll, this.pitch, this.yaw);
  }

  toRadians(): Rot {
    const deg2rad = Math.PI / 180;
    return new Rot(this.roll * deg2rad, this.pitch * deg2rad, this.yaw * deg2rad);
  }

  static fromRadians(roll: number, pitch: number, yaw: number): Rot {
    const rad2deg = 180 / Math.PI;
    return new Rot(roll * rad2deg, pitch * rad2deg, yaw * rad2deg);
  }

  // Converter para matriz de rotação para operações 3D
  toMatrix(): number[][] {
    const r = this.toRadians();
    const cr = Math.cos(r.roll);
    const sr = Math.sin(r.roll);
    const cp = Math.cos(r.pitch);
    const sp = Math.sin(r.pitch);
    const cy = Math.cos(r.yaw);
    const sy = Math.sin(r.yaw);

    return [
      [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
      [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
      [-sp, cp * sr, cp * cr],
    ];
  }
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function distance2D(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}
