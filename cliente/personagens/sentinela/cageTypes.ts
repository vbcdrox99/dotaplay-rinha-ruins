import * as THREE from 'three';

export type CageAttackVariant = 0 | 1 | 2;

/**
 * Rig articulado do Cage (Alquimista de Veneno).
 * Frente em +Z, direita do personagem em -X (cajado), esquerda em +X (poção/orbe/lanterna).
 */
export interface CageRig {
  root: THREE.Group;
  hips: THREE.Group;
  frontTabard: THREE.Group;
  backCoat: THREE.Group;
  coatL: THREE.Group;
  coatR: THREE.Group;
  chest: THREE.Group;
  backpack: THREE.Group;
  head: THREE.Group;
  upperArmR: THREE.Group;
  forearmR: THREE.Group;
  staff: THREE.Group;
  staffTip: THREE.Object3D;
  shoulderLanternTip: THREE.Object3D;
  backpackVentTip: THREE.Object3D;
  upperArmL: THREE.Group;
  forearmL: THREE.Group;
  handFlask: THREE.Group;
  handOrb: THREE.Group;
  thighR: THREE.Group;
  shinR: THREE.Group;
  thighL: THREE.Group;
  shinL: THREE.Group;
}

export interface CageCharacter {
  group: THREE.Group;
  rig: CageRig;
  meshes: THREE.Mesh[];
  markerMesh: THREE.Mesh;
  staffLight: THREE.PointLight;
  readonly isCastingPotion: boolean;
  setMode: (mode: 'c1' | 'c2' | 'c4') => void;
  update: (
    dt: number,
    elapsedSec: number,
    moveSpeed: number,
    forceDemoWalk: boolean,
    turnRate?: number,
    camera?: THREE.Camera,
  ) => void;
  triggerBasicAttack: (
    onRelease?: (variant: CageAttackVariant, origin: THREE.Vector3) => void,
    forcedVariant?: CageAttackVariant,
  ) => CageAttackVariant;
  triggerPotionCast: (onThrowRelease: (origin: THREE.Vector3) => void) => boolean;
  cancelPotionCast: () => void;
  getStaffTipWorld: (out: THREE.Vector3) => THREE.Vector3;
  getLeftHandWorld: (out: THREE.Vector3) => THREE.Vector3;
  getTriangleCount: () => number;
  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}
