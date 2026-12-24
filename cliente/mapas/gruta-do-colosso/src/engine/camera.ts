import { WALK_SPEED, RUN_SPEED } from '../../../../personagens/sentinela/pace';
import { createHoldMoveNavigation } from '../mechanics/navigation/holdMove';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as defaultTerrain from '../scene/buildTerrain';
import { clamp } from '../utils/noise';

export interface CameraSnapshot {
  x: number; z: number; angle: number; distance: number;
  eye: number[]; focus: number[]; inspect: boolean;
}

export interface CameraSystemCallbacks {
  terrain?: Pick<typeof defaultTerrain, 'getTerrainHeight' | 'clampToWalkable'>;
  onRightClick?: (clientX: number, clientY: number) => boolean;
  onUserMove?: () => void;
}

export interface CameraSystem {
  snapshot(): CameraSnapshot;
  restore(view: CameraSnapshot): void;
  camera: THREE.PerspectiveCamera;
  targetPosition: THREE.Vector3;
  readonly facingAngle: number;
  readonly currentSpeed: number;
  readonly turnRate: number;
  readonly walking: boolean;
  readonly sprinting: boolean;
  isInspectMode: boolean;
  setInspectMode: (enabled: boolean) => void;
  toggleInspectMode: () => boolean;
  resetTarget: () => void;
  setTargetDirect: (x: number, z: number) => void;
  setPoseDirect: (x: number, z: number, angle: number) => void;
  setMoveGoal: (x: number, z: number) => void;
  stopMovement: () => void;
  facePoint: (x: number, z: number, dt: number) => void;
  update: (dt: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const ARPG_FOV = 40;
// Fixed vertical pitch (radians) — Dota 2 / PoE 2 style locked isometric perspective.
const ARPG_PITCH = THREE.MathUtils.degToRad(37);
// Slight fixed horizontal yaw so side cliffs, ring thickness and SE water basin read in 3D depth.
const ARPG_YAW = THREE.MathUtils.degToRad(-5);
const DEFAULT_DISTANCE = 34;
const MIN_DISTANCE = 10;
const MAX_DISTANCE = 52;
const TARGET_HEIGHT_OFFSET = 1.1;


const INITIAL_TARGET = new THREE.Vector3(0, 0, 1.5);

export function createCameraSystem(
  domElement: HTMLElement,
  walkSurface: THREE.Object3D,
  showDestination?: (point: THREE.Vector3) => void,
  callbacks?: CameraSystemCallbacks,
): CameraSystem {
  const { getTerrainHeight, clampToWalkable } = callbacks?.terrain ?? defaultTerrain;
  const camera = new THREE.PerspectiveCamera(
    ARPG_FOV,
    window.innerWidth / window.innerHeight,
    0.5,
    200,
  );

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 1.4;
  controls.maxDistance = 80;
  controls.enabled = false;

  const targetPosition = new THREE.Vector3(
    INITIAL_TARGET.x,
    getTerrainHeight(INITIAL_TARGET.x, INITIAL_TARGET.z),
    INITIAL_TARGET.z,
  );
  const desiredPosition = targetPosition.clone();
  let facingAngle = Math.PI; // Facing north toward the Giant Ring.
  let currentSpeed = 0;
  let turnRate = 0;
  let currentDistance = DEFAULT_DISTANCE;
  let desiredDistance = DEFAULT_DISTANCE;
  let isInspectMode = false;

  const keys = new Set<string>();
  controls.mouseButtons.RIGHT = null;
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const moveInput = new THREE.Vector3();

  // Compute locked camera offset vector from yaw/pitch/distance.
  const computeArpgOffset = (dist: number, out: THREE.Vector3) => {
    const horiz = Math.cos(ARPG_PITCH) * dist;
    out.set(
      Math.sin(ARPG_YAW) * horiz,
      Math.sin(ARPG_PITCH) * dist,
      Math.cos(ARPG_YAW) * horiz,
    );
  };

  const applyArpgCameraImmediate = () => {
    const focus = new THREE.Vector3(
      targetPosition.x,
      targetPosition.y + TARGET_HEIGHT_OFFSET + (isInspectMode ? 0 : 2.3 * THREE.MathUtils.smoothstep(currentDistance, 10, 34)),
      targetPosition.z,
    );
    const offset = new THREE.Vector3();
    computeArpgOffset(currentDistance, offset);
    camera.position.copy(focus).add(offset);
    camera.lookAt(focus);
  };

  const updatePointerMoveTarget = (clientX: number, clientY: number, showPulse = true) => {
    camera.updateMatrixWorld();
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(walkSurface, false);
    if (hits.length > 0) {
      callbacks?.onUserMove?.();
      const clamped = clampToWalkable(hits[0].point, targetPosition);
      desiredPosition.copy(clamped);
      if (showPulse) showDestination?.(clamped);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'ShiftLeft' || code === 'ShiftRight' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      keys.add(code);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  const onWheel = (e: WheelEvent) => {
    if (isInspectMode) return;
    desiredDistance = clamp(desiredDistance + e.deltaY * 0.025, MIN_DISTANCE, MAX_DISTANCE);
  };

  const holdMove = createHoldMoveNavigation({
    domElement,
    onRightClick: callbacks?.onRightClick,
    onMovePoint: (clientX, clientY, showPulse) =>
      updatePointerMoveTarget(clientX, clientY, showPulse),
  });
  const release = () => keys.clear();
  window.addEventListener('blur', release);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  domElement.addEventListener('wheel', onWheel, { passive: true });

  const setInspectMode = (enabled: boolean) => {
    if (isInspectMode === enabled) return;
    isInspectMode = enabled;
    controls.enabled = enabled;
    if (enabled) {
      controls.target.set(
        targetPosition.x,
        targetPosition.y + TARGET_HEIGHT_OFFSET + (isInspectMode ? 0 : 2.3 * THREE.MathUtils.smoothstep(currentDistance, 10, 34)),
        targetPosition.z,
      );
      controls.update();
    } else {
      applyArpgCameraImmediate();
    }
  };

  const resetTarget = () => {
    desiredPosition.set(
      INITIAL_TARGET.x,
      getTerrainHeight(INITIAL_TARGET.x, INITIAL_TARGET.z),
      INITIAL_TARGET.z,
    );
    targetPosition.copy(desiredPosition);
    desiredDistance = DEFAULT_DISTANCE;
    currentDistance = DEFAULT_DISTANCE;
    facingAngle = Math.PI;
    turnRate = 0;
    if (isInspectMode) {
      controls.target.set(
        targetPosition.x,
        targetPosition.y + TARGET_HEIGHT_OFFSET + (isInspectMode ? 0 : 2.3 * THREE.MathUtils.smoothstep(currentDistance, 10, 34)),
        targetPosition.z,
      );
      controls.update();
    } else {
      applyArpgCameraImmediate();
    }
  };

  const setTargetDirect = (x: number, z: number) => {
    const y = getTerrainHeight(x, z);
    desiredPosition.set(x, y, z);
    targetPosition.set(x, y, z);
    if (isInspectMode) {
      controls.target.set(x, y + TARGET_HEIGHT_OFFSET, z);
      controls.update();
    } else {
      applyArpgCameraImmediate();
    }
  };

  const setPoseDirect = (x: number, z: number, angle: number) => {
    const prevX = targetPosition.x;
    const prevY = targetPosition.y;
    const prevZ = targetPosition.z;
    const y = getTerrainHeight(x, z);
    desiredPosition.set(x, y, z);
    targetPosition.set(x, y, z);
    facingAngle = angle;
    currentSpeed = 0;
    turnRate = 0;
    if (isInspectMode) {
      camera.position.x += x - prevX;
      camera.position.y += y - prevY;
      camera.position.z += z - prevZ;
      controls.target.x += x - prevX;
      controls.target.y += y - prevY;
      controls.target.z += z - prevZ;
      controls.update();
    } else {
      applyArpgCameraImmediate();
    }
  };

  applyArpgCameraImmediate();

  const tempOffset = new THREE.Vector3();
  const tempFocus = new THREE.Vector3();
  const prevPos = new THREE.Vector3();

  return {
    camera,
    targetPosition,
    get facingAngle() {
      return facingAngle;
    },
    get walking() {return !keys.has('ShiftLeft') && !keys.has('ShiftRight');},
    get sprinting() {return !this.walking;},
    get currentSpeed() {
      return currentSpeed;
    },
    get turnRate() {
      return turnRate;
    },
    get isInspectMode() {
      return isInspectMode;
    },
    setInspectMode,
    toggleInspectMode() {
      setInspectMode(!isInspectMode);
      return isInspectMode;
    },
    snapshot() {
      return {x: targetPosition.x, z: targetPosition.z, angle: facingAngle, distance: currentDistance,
        eye: camera.position.toArray(), focus: controls.target.toArray(), inspect: isInspectMode};
    },
    restore(view) {
      currentDistance = desiredDistance = view.distance;
      facingAngle = view.angle;
      setTargetDirect(view.x, view.z);
      if (view.inspect) {
        camera.position.fromArray(view.eye);
        setInspectMode(true);
        controls.target.copy(targetPosition);
        controls.target.y += TARGET_HEIGHT_OFFSET;
        controls.update();
      }
    },
    resetTarget,
    setTargetDirect,
    setPoseDirect,
    setMoveGoal(x: number, z: number) {
      const clamped = clampToWalkable(
        new THREE.Vector3(x, getTerrainHeight(x, z), z),
        targetPosition,
      );
      desiredPosition.copy(clamped);
    },
    stopMovement() {
      desiredPosition.copy(targetPosition);
    },
    facePoint(x: number, z: number, dt: number) {
      const dx = x - targetPosition.x;
      const dz = z - targetPosition.z;
      if (dx * dx + dz * dz < 1e-6) return;
      const targetAngle = Math.atan2(dx, dz);
      let diff = targetAngle - facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      facingAngle += diff * Math.min(1, safeDt * 14);
    },
    update(dt: number) {
      const safeDt = Math.min(dt, 0.1);
      holdMove.update(safeDt);

      const speed = this.walking ? WALK_SPEED : RUN_SPEED;
      // Keyboard movement relative to the active camera.
      moveInput.set(0, 0, 0);
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveInput.z -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveInput.z += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveInput.x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveInput.x += 1;

      if (moveInput.lengthSq() > 0) {
        callbacks?.onUserMove?.();
        moveInput.normalize();
        const yaw = isInspectMode ? controls.getAzimuthalAngle() : ARPG_YAW;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const worldDx = moveInput.x * cosY + moveInput.z * sinY;
        const worldDz = -moveInput.x * sinY + moveInput.z * cosY;

        const candidate = targetPosition.clone();
        candidate.x += worldDx * speed * safeDt;
        candidate.z += worldDz * speed * safeDt;
        desiredPosition.copy(clampToWalkable(candidate, targetPosition));
      }

      // Smoothly move player/focus dummy toward desired position.
      prevPos.copy(targetPosition);
      const distance = Math.hypot(desiredPosition.x-targetPosition.x,desiredPosition.z-targetPosition.z);
      const followAlpha = Math.min(1, speed*safeDt / Math.max(distance,1e-8));
      targetPosition.x = THREE.MathUtils.lerp(targetPosition.x, desiredPosition.x, followAlpha);
      targetPosition.z = THREE.MathUtils.lerp(targetPosition.z, desiredPosition.z, followAlpha);
      if (callbacks?.terrain) targetPosition.copy(clampToWalkable(targetPosition, prevPos));
      targetPosition.y = getTerrainHeight(targetPosition.x, targetPosition.z);

      const dx = targetPosition.x - prevPos.x;
      const dz = targetPosition.z - prevPos.z;
      const instSpeed = Math.hypot(dx, dz) / Math.max(1e-8,safeDt);
      currentSpeed = THREE.MathUtils.lerp(currentSpeed, instSpeed, 1 - Math.exp(-12 * safeDt));
      let curveTarget = 0;
      if (dx * dx + dz * dz > 1e-6) {
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingAngle += diff * Math.min(1, safeDt * 12);
        curveTarget = clamp(diff, -1, 1);
      }
      turnRate += (curveTarget - turnRate) * (1 - Math.exp(-14 * safeDt));

      if (isInspectMode) {
        tempOffset.subVectors(targetPosition, prevPos);
        camera.position.add(tempOffset);
        controls.target.copy(targetPosition);
        controls.target.y += TARGET_HEIGHT_OFFSET;
        controls.update();
        return;
      }
      currentDistance = THREE.MathUtils.lerp(
        currentDistance,
        desiredDistance,
        1 - Math.exp(-10 * safeDt),
      );

      tempFocus.set(
        targetPosition.x,
        targetPosition.y + TARGET_HEIGHT_OFFSET + (isInspectMode ? 0 : 2.3 * THREE.MathUtils.smoothstep(currentDistance, 10, 34)),
        targetPosition.z,
      );
      computeArpgOffset(currentDistance, tempOffset);
      camera.position.copy(tempFocus).add(tempOffset);
      camera.lookAt(tempFocus);
    },
    resize(width: number, height: number) {
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    },
    dispose() {
      window.removeEventListener('blur', release);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domElement.removeEventListener('wheel', onWheel);
      holdMove.dispose();
      controls.dispose();
    },
  };
}





