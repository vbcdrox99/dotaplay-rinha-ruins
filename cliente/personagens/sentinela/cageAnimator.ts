import * as THREE from 'three';
import { RUN_SPEED, WALK_SPEED } from './pace';
import type { CageAttackVariant, CageRig } from './cageTypes';

export interface CageAnimator {
  readonly isCastingPotion: boolean;
  readonly idleOrbIntensity: number;
  readonly isRunning: boolean;
  readonly stepPulse: number;
  resetToRestPose: () => void;
  triggerBasicAttack: (
    onRelease?: (variant: CageAttackVariant, origin: THREE.Vector3) => void,
    forcedVariant?: CageAttackVariant,
  ) => CageAttackVariant;
  triggerPotionCast: (onThrowRelease: (origin: THREE.Vector3) => void) => boolean;
  cancelPotionCast: () => void;
  update: (
    dt: number,
    elapsedSec: number,
    moveSpeed: number,
    forceDemoWalk: boolean,
    turnRate?: number,
  ) => void;
}

const ATTACK_DUR = 0.68;
const ATTACK_RELEASE_AT = 0.24;
const POTION_DUR = 2.55;
const POTION_RELEASE_AT = 0.36;
// Comprimentos entre os pivôs do sintético, em metros.
const HIP_SOCKET_DY = 0.04;
const L1 = 0.46;
const L2 = 0.36;
const MAX_LEG_REACH = L1 + L2 - 0.008;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const windowSmooth = (t: number, a: number, b: number, c: number, d: number) =>
  smooth((t - a) / Math.max(1e-4, b - a)) * (1 - smooth((t - c) / Math.max(1e-4, d - c)));

/** Interpolador cúbico periódico para curvas suaves de caminhada e corrida. */
function periodicSampler(times: number[], values: number[]) {
  const m = times.length;
  return (rawU: number) => {
    const u = ((rawU % 1) + 1) % 1;
    let i = m - 1;
    for (let k = 0; k < m - 1; k++) {
      if (u >= times[k] && u < times[k + 1]) {
        i = k;
        break;
      }
    }
    const next = (i + 1) % m;
    const prev = (i - 1 + m) % m;
    const next2 = (i + 2) % m;
    const t0 = times[i];
    const t1 = next > i ? times[next] : times[next] + 1;
    const tp = prev < i ? times[prev] : times[prev] - 1;
    const tn = next2 > next ? times[next2] : next2 > i ? times[next2] : times[next2] + 1;
    const uWrap = u < t0 ? u + 1 : u;
    const h = Math.max(1e-6, t1 - t0);
    const s = (uWrap - t0) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    const p0 = values[i];
    const p1 = values[next];
    const m0 = ((p1 - values[prev]) / Math.max(1e-6, t1 - tp)) * h;
    const m1 = ((values[next2] - p0) / Math.max(1e-6, (tn < t0 ? tn + 1 : tn) - t0)) * h;
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1;
  };
}

// Curvas de CAMINHADA SOLENE (Shift): apoio firme e flexão nítida do joelho (~55°) na fase de balanço
const walkInst = [0, 0.25, 0.5, 0.75];
const sampleWalkHipY = periodicSampler(walkInst, [1.075, 1.115, 1.075, 1.115]);
const sampleWalkTwist = periodicSampler(walkInst, [-0.11, 0.0, 0.11, 0.0]);
const sampleWalkLat = periodicSampler(walkInst, [0.028, 0.0, -0.028, 0.0]);
const walkFootPhases = [0, 0.25, 0.5, 0.68, 0.84, 0.94];
const sampleWalkFootAdv = periodicSampler(walkFootPhases, [0.4, 0.0, -0.4, -0.26, 0.12, 0.36]);
const sampleWalkFootH = periodicSampler(walkFootPhases, [0.105, 0.105, 0.115, 0.265, 0.24, 0.145]);

// Curvas de CORRIDA DINÂMICA: inclinação de tronco, fase aérea e flexão forte de joelho (~95°–105°)
const runInst = [0, 0.11, 0.22, 0.4, 0.5, 0.61, 0.72, 0.9];
const sampleRunHipY = periodicSampler(runInst, [0.975, 0.995, 1.03, 1.085, 0.975, 0.995, 1.03, 1.085]);
const sampleRunLean = periodicSampler(runInst, [0.46, 0.51, 0.48, 0.43, 0.46, 0.51, 0.48, 0.43]);
const sampleRunTwist = periodicSampler(runInst, [-0.16, -0.1, 0.05, 0.16, 0.16, 0.1, -0.05, -0.16]);
const sampleRunLat = periodicSampler(runInst, [0.024, 0.032, 0.015, -0.018, -0.024, -0.032, -0.015, 0.018]);
const runFootPhases = [0, 0.12, 0.26, 0.39, 0.52, 0.65, 0.77, 0.88, 0.96];
const sampleRunFootAdv = periodicSampler(runFootPhases, [0.48, -0.08, -0.58, -0.72, -0.6, -0.3, 0.08, 0.39, 0.54]);
const sampleRunFootH = periodicSampler(runFootPhases, [0.11, 0.105, 0.25, 0.41, 0.58, 0.62, 0.51, 0.31, 0.17]);

/** IK analítico de 2 ossos: coxa negativa avança (+Z), joelho positivo dobra (-Z). */
function solveLegIK(hipY: number, footAdv: number, footH: number): [number, number] {
  const dy = Math.max(0.28, hipY * .85 - HIP_SOCKET_DY - footH);
  const dRaw = Math.hypot(dy, footAdv * .85);
  const d = Math.min(MAX_LEG_REACH, Math.max(0.22, dRaw));
  const cosHip = Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const cosKnee = Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
  const thighX = -(Math.atan2(footAdv * .85, dy) + Math.acos(cosHip));
  const shinX = Math.PI - Math.acos(cosKnee);
  return [thighX, shinX];
}

export function createCageAnimator(rig: CageRig): CageAnimator {
  const restHipY = rig.hips.position.y;
  const restChestY = rig.chest.position.y;

  // Mede vértices das solas para cravar os pés em y = 0.00
  const neutral = new THREE.Quaternion();
  const legMatrix = new THREE.Matrix4();
  const supports = [rig.shinR, rig.shinL].map((shin) => {
    const foot = shin.getObjectByName(shin.name + '_Foot')!;
    const mesh = foot.getObjectByName(foot.name + '_Mesh') as THREE.Mesh | undefined;
    const points: number[] = [];
    if (mesh) {
      const pos = mesh.geometry.attributes.position;
      let minY = Infinity;
      for (let i = 0; i < pos.count; i++) minY = Math.min(minY, pos.getY(i));
      const cutoff = minY + 0.05;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) <= cutoff) points.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      }
    }
    return { foot, shin, thigh: shin.parent!, points };
  });

  function groundFeet(flightOffset: number) {
    rig.hips.updateMatrix();
    let low = Infinity;
    for (const { foot, shin, thigh, points } of supports) {
      thigh.updateMatrix();
      shin.updateMatrix();
      // Compensa a rotação da canela durante o apoio.
      foot.quaternion.copy(rig.hips.quaternion).multiply(thigh.quaternion)
        .multiply(shin.quaternion).invert().slerp(neutral,walkBlend*.68);
      foot.updateMatrix();
      const m = legMatrix.multiplyMatrices(rig.hips.matrix, thigh.matrix)
        .multiply(shin.matrix).multiply(foot.matrix).elements;
      for (let i = 0; i < points.length; i += 3) {
        const y = m[1] * points[i] + m[5] * points[i + 1] + m[9] * points[i + 2] + m[13];
        if (y < low) low = y;
      }
    }
    if (Number.isFinite(low)) {
      rig.hips.position.y += flightOffset - low;
    }
  }

  let walkPhase = 0;
  let walkBlend = 0;
  let runBlend = 0;
  let runningNow = false;
  let stepPulseVal = 0;

  let orbIntensity = 0;

  // Ataque básico alternando 0 -> 1 -> 2
  let nextVariant: CageAttackVariant = 0;
  let activeVariant: CageAttackVariant = 0;
  let attackTime = ATTACK_DUR;
  let attackReleased = true;
  let attackCallback: ((variant: CageAttackVariant, origin: THREE.Vector3) => void) | undefined;

  // Habilidade Poção de Veneno
  let potionTime = POTION_DUR;
  let potionReleased = true;
  let potionCallback: ((origin: THREE.Vector3) => void) | undefined;

  const originScratch = new THREE.Vector3();

  // Distribui o peso sem somar deslocamento à posição navegável.
  function guard(t:number, mix:number) {
    const sway = Math.sin(t * 1.83);
    const breath = Math.sin(t * 2.72);
    const blend = (a:number,b:number)=>THREE.MathUtils.lerp(a,b,mix);
    function pose(joint:THREE.Group,x:number,y:number,z:number) {
      const rot=joint.rotation;
      rot.set(blend(rot.x,x),blend(rot.y,y),blend(rot.z,z),'YXZ');
    }
    rig.hips.position.x=blend(rig.hips.position.x,.035*sway);
    rig.hips.position.z=blend(rig.hips.position.z,.024*breath);
    rig.chest.position.y=blend(rig.chest.position.y,restChestY+.012*breath);
    pose(rig.hips,0,0,0);
    pose(rig.chest,.22+.037*breath,-.32+.09*sway,-.05*sway);
    pose(rig.head,-.19+.036*Math.sin(t*1.6),.31+.065*Math.sin(t),.04*sway);
    pose(rig.upperArmR,.08+.06*sway,.04,-.32);
    pose(rig.forearmR,-.84-.08*breath,0,-.07);
    pose(rig.upperArmL,-.33+.08*breath,-.15,.31);
    pose(rig.forearmL,-1.03+.09*sway,-.31,-.28);
    // Alvos fixos nos tornozelos, em base escalonada.
    for(const side of [-1,1]){
      const dx=side*.13-.035*sway, dz=side*.205-.024*breath;
      const dy=.695+.014*breath;
      const vertical=Math.hypot(dx,dy);
      const [hip,knee]=solveLegIK((vertical+HIP_SOCKET_DY)/.85,dz/.85,0);
      const thigh=side<0?rig.thighR:rig.thighL;
      const shin=side<0?rig.shinR:rig.shinL;
      pose(thigh,hip,0,Math.atan2(dx,dy));
      thigh.rotation.order='ZXY';
      pose(shin,knee,0,0);
    }
  }

  const carryAxis=new THREE.Vector3();
  const parentRotation=new THREE.Quaternion();
  const up=new THREE.Vector3(0,1,0);
  const roll=new THREE.Quaternion();
  function carry(run:number,move:number,t:number){
    // Lâmina baixa na frente, estendida para trás na corrida.
    const trail=run*move;
    const arm=rig.upperArmR;
    const loose=.22+.055*Math.sin(t*1.86)+move*.055*Math.sin(walkPhase);
    arm.rotation.set(THREE.MathUtils.lerp(loose,.99+.048*Math.sin(walkPhase),trail),
      .025,-.18+.105*trail,'YXZ');
    rig.forearmR.rotation.set(-.25+.11*trail,0,-.035);
    rig.upperArmL.rotation.x+=trail*(.28+.23*Math.sin(walkPhase));
    rig.forearmL.rotation.x+=trail*.24*Math.cos(walkPhase);
    carryAxis.set(-.105,-.60+.36*trail+.023*Math.sin(t*2),-.79-.18*trail).normalize();
    parentRotation.copy(rig.hips.quaternion).multiply(rig.chest.quaternion)
      .multiply(arm.quaternion).multiply(rig.forearmR.quaternion).invert();
    rig.staff.quaternion.setFromUnitVectors(up,carryAxis)
      .multiply(roll.setFromAxisAngle(up,.54)).premultiply(parentRotation);
  }
  function applyIdleAlive(t:number){
    guard(t,1);
    carry(0,0,t);
  }

  /** Caminhada e corrida dirigidas por IK analítico de 2 ossos com pés apoiados no chão. */
  const applyLocomotionIK = (t: number, speed: number, turnRate: number) => {
    const w = walkBlend;
    const idleW = 1 - w;
    const run = smooth((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED));
    runningNow = run > 0.35 && w > 0.25;

    const cycleBase = (((walkPhase / (2 * Math.PI)) % 1) + 1) % 1;
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const lift = Math.abs(c);
    stepPulseVal = Math.max(0, (Math.abs(s) - 0.85) / 0.15) * run * w;

    // Amostra caminhada e corrida nas duas curvas independentes
    const wHipY = sampleWalkHipY(cycleBase);
    const wTwist = sampleWalkTwist(cycleBase);
    const wLat = sampleWalkLat(cycleBase);
    const wFootR = [sampleWalkFootAdv(cycleBase), sampleWalkFootH(cycleBase)];
    const wFootL = [sampleWalkFootAdv(cycleBase + 0.5), sampleWalkFootH(cycleBase + 0.5)];

    const rHipY = sampleRunHipY(cycleBase);
    const rLean = sampleRunLean(cycleBase);
    const rTwist = sampleRunTwist(cycleBase);
    const rLat = sampleRunLat(cycleBase);
    const rFootR = [sampleRunFootAdv(cycleBase), sampleRunFootH(cycleBase)];
    const rFootL = [sampleRunFootAdv(cycleBase + 0.5), sampleRunFootH(cycleBase + 0.5)];

    // Mistura suave entre Caminhada (Shift) e Corrida (normal)
    const hipYTarget = wHipY + (rHipY - wHipY) * run;
    const latTarget = wLat + (rLat - wLat) * run;
    const twistTarget = wTwist + (rTwist - wTwist) * run;

    const breath = Math.sin(t * 1.95);
    const idleHipY = restHipY - 0.036 + breath * 0.016;
    const blendedHipY = idleHipY * idleW + hipYTarget * w;

    rig.hips.position.set(latTarget * w, blendedHipY, 0);
    rig.hips.rotation.set(
      0.04 * run * w,
      twistTarget * 0.55 * w,
      0.038 * c * w,
    );

    const chestLean = (0.095 + (rLean - 0.095) * run) * w;
    const chestTwist = -twistTarget * 1.25 * w;
    rig.chest.position.y = restChestY + breath * 0.014 * idleW;
    rig.chest.rotation.set(
      0.045 * idleW + breath * 0.03 * idleW + chestLean,
      chestTwist,
      -0.16 * turnRate * w,
      'YXZ',
    );
    rig.head.rotation.set(
      -chestLean * (0.76 + run * 0.14),
      -chestTwist * 0.55,
      0.1 * turnRate * w,
      'YXZ',
    );

    // Resolve IK real de 2 ossos para as duas pernas!
    const advR = wFootR[0] + (rFootR[0] - wFootR[0]) * run;
    const hR = wFootR[1] + (rFootR[1] - wFootR[1]) * run;
    const advL = wFootL[0] + (rFootL[0] - wFootL[0]) * run;
    const hL = wFootL[1] + (rFootL[1] - wFootL[1]) * run;

    const [ikThighR, ikShinR] = solveLegIK(hipYTarget, advR, hR);
    const [ikThighL, ikShinL] = solveLegIK(hipYTarget, advL, hL);

    const idleKnee = 0.21;
    const idleThigh = -idleKnee * 0.56;
    rig.thighR.rotation.set(idleThigh * idleW + ikThighR * w, -0.04 * idleW, -0.045);
    rig.shinR.rotation.set(idleKnee * idleW + ikShinR * w, 0, 0);
    rig.thighL.rotation.set(idleThigh * idleW + ikThighL * w, 0.04 * idleW, 0.045);
    rig.shinL.rotation.set(idleKnee * idleW + ikShinL * w, 0, 0);

    // Braço direito: cajado vertical andando -> diagonal firme e bombeado na corrida
    const rSwing = -advR * (0.35 + run * 0.35) * w;
    rig.upperArmR.rotation.set(
      -0.08 + rSwing - run * 0.42 * w,
      0.08 - run * 0.15 * w,
      -0.17 - run * 0.12 * w,
      'YXZ',
    );
    rig.forearmR.rotation.set(
      -0.56 - (0.12 + run * 0.42) * w,
      -0.05 + run * 0.12 * w,
      0.04,
    );
    rig.staff.rotation.set(
      0.92 + (0.08 + run * 0.58) * w,
      0,
      0.14 + run * 0.2 * w,
    );

    // Braço esquerdo: balanço natural dobrado -> bomba forte na corrida
    const lSwing = -advL * (0.65 + run * 0.42) * w;
    rig.upperArmL.rotation.set(
      0.06 + lSwing - run * 0.12 * w,
      0,
      0.19 + run * 0.12 * w,
      'YXZ',
    );
    rig.forearmL.rotation.set(
      -0.28 - (0.28 + run * 0.62) * w,
      0,
      0,
    );

    // Abas do sobretudo abrem generosamente acompanhando as pernas para mostrar os joelhos!
    const forwardKick = Math.max(0, -Math.min(ikThighR, ikThighL));
    rig.frontTabard.rotation.set(-0.08 - (0.24 + forwardKick * 0.62 + run * 0.22) * w, 0, 0);
    rig.backCoat.rotation.set(0.1 + (0.26 + run * 0.56 + lift * 0.18) * w, 0, 0);
    rig.coatL.rotation.set((0.12 + run * 0.28) * w, 0, 0.08 + (0.2 + forwardKick * 0.26 + run * 0.16) * w);
    rig.coatR.rotation.set((0.12 + run * 0.28) * w, 0, -0.08 - (0.2 + forwardKick * 0.26 + run * 0.16) * w);
    rig.backpack.rotation.set((0.04 + 0.03 * Math.sin(walkPhase * 2)) * w, 0, 0.04 * turnRate * w);

    if (idleW > .001) guard(t, idleW);
    carry(runBlend, w, t);
    // Fase aérea nítida apenas na corrida
    const flight = run * w * Math.max(0, (Math.abs(s) - 0.7) / 0.3) * 0.125;
    groundFeet(flight);
  };

  const applyBasicAttack = (dt: number) => {
    if (attackTime >= ATTACK_DUR) return;
    attackTime += dt;
    const t = attackTime;

    if (!attackReleased && t >= ATTACK_RELEASE_AT) {
      attackReleased = true;
      if (attackCallback) {
        rig.root.updateWorldMatrix(true, true);
        if (activeVariant === 0) rig.handFlask.getWorldPosition(originScratch);
        else rig.staffTip.getWorldPosition(originScratch);
        attackCallback(activeVariant, originScratch.clone());
      }
    }

    if (activeVariant === 0) {
      // Frasco verde lançado com a mão esquerda
      const grab = windowSmooth(t, 0.0, 0.1, 0.14, 0.26);
      const whip = windowSmooth(t, 0.12, 0.24, 0.36, 0.62);
      rig.chest.rotation.y += -0.4 * grab + 0.64 * whip;
      rig.chest.rotation.x += 0.18 * whip;
      rig.head.rotation.y += 0.24 * grab - 0.42 * whip;

      rig.upperArmL.rotation.x += 0.48 * grab - 1.62 * whip;
      rig.upperArmL.rotation.y += -0.28 * grab + 0.35 * whip;
      rig.upperArmL.rotation.z += 0.36 * grab + 0.24 * whip;
      rig.forearmL.rotation.x += -0.58 * grab + 0.12 * whip;

      rig.upperArmR.rotation.x += 0.15 * whip;
      rig.staff.rotation.x += -0.1 * whip;
      if (!attackReleased) {
        rig.handFlask.visible = true;
        rig.handFlask.scale.setScalar(1.08);
      }
    } else if (activeVariant === 1) {
      // Estocada frontal do cajado
      const wind = windowSmooth(t, 0.0, 0.13, 0.16, 0.26);
      const thrust = windowSmooth(t, 0.13, 0.25, 0.4, 0.66);
      rig.chest.rotation.y += -0.5 * wind + 0.46 * thrust;
      rig.chest.rotation.x += 0.24 * thrust;
      rig.head.rotation.y += 0.36 * wind - 0.34 * thrust;

      rig.upperArmR.rotation.x += 0.38 * wind - 1.38 * thrust;
      rig.upperArmR.rotation.y += -0.34 * wind + 0.2 * thrust;
      rig.upperArmR.rotation.z += -0.4 * wind - 0.1 * thrust;
      rig.forearmR.rotation.x += -0.32 * wind + 0.52 * thrust;
      rig.staff.rotation.x += 0.24 * wind + 0.98 * thrust;

      rig.upperArmL.rotation.x += 0.36 * thrust;
      rig.upperArmL.rotation.z += 0.3 * thrust;
    } else {
      // Arco alto do cajado
      const raise = windowSmooth(t, 0.0, 0.17, 0.2, 0.32);
      const slam = windowSmooth(t, 0.18, 0.28, 0.42, 0.66);
      rig.chest.rotation.y += -0.46 * raise + 0.72 * slam;
      rig.chest.rotation.x += -0.22 * raise + 0.36 * slam;
      rig.head.rotation.x += 0.12 * raise - 0.14 * slam;

      rig.upperArmR.rotation.x += -2.12 * raise - 0.9 * slam;
      rig.upperArmR.rotation.y += -0.26 * raise + 0.24 * slam;
      rig.upperArmR.rotation.z += -0.6 * raise + 0.26 * slam;
      rig.forearmR.rotation.x += -0.44 * raise + 0.48 * slam;
      rig.staff.rotation.x += -0.15 * raise + 1.08 * slam;

      rig.upperArmL.rotation.x += 0.28 * raise + 0.46 * slam;
      rig.upperArmL.rotation.z += 0.36 * (raise + slam);
    }
  };

  /** Arremesso expressivo + agachamento profundo tapando os ouvidos com estremecimento na explosão. */
  const applyPotionCast = (dt: number) => {
    if (potionTime >= POTION_DUR) return false;
    potionTime += dt;
    const t = potionTime;

    if (!potionReleased && t >= POTION_RELEASE_AT) {
      potionReleased = true;
      if (potionCallback) {
        rig.root.updateWorldMatrix(true, true);
        rig.handFlask.getWorldPosition(originScratch);
        potionCallback(originScratch.clone());
      }
    }

    const wind = windowSmooth(t, 0.0, 0.18, 0.22, 0.38);
    const toss = windowSmooth(t, 0.18, 0.36, 0.42, 0.65);
    const cower = windowSmooth(t, 0.38, 0.62, 1.98, 2.48);
    // Estremecimento rápido sincronizado com o impacto/explosão da poção (t ≈ 0.88s)
    const blastFlinch = windowSmooth(t, 0.84, 0.92, 0.98, 1.24);

    rig.hips.position.y -= 0.1 * wind + 0.3 * cower + 0.045 * blastFlinch;
    rig.chest.rotation.x += 0.24 * wind + 0.42 * toss + 0.58 * cower + 0.16 * blastFlinch;
    rig.chest.rotation.y += -0.46 * wind + 0.52 * toss;
    rig.head.rotation.x += 0.2 * cower + 0.12 * blastFlinch - 0.15 * toss;
    rig.head.rotation.y += 0.28 * wind - 0.3 * toss;

    // Agachamento real profundo com joelhos fortemente flexionados
    rig.thighR.rotation.x += -0.3 * wind - 0.88 * cower - 0.12 * blastFlinch;
    rig.shinR.rotation.x += 0.56 * wind + 1.52 * cower + 0.2 * blastFlinch;
    rig.thighL.rotation.x += -0.3 * wind - 0.88 * cower - 0.12 * blastFlinch;
    rig.shinL.rotation.x += 0.56 * wind + 1.52 * cower + 0.2 * blastFlinch;

    // Mão esquerda arremessa e depois tampa o ouvido esquerdo
    rig.upperArmL.rotation.x += 0.68 * wind - 1.82 * toss - 1.58 * cower;
    rig.upperArmL.rotation.y += -0.36 * wind + 0.25 * toss - 0.52 * cower;
    rig.upperArmL.rotation.z += 0.34 * wind + 0.22 * toss + 0.32 * cower;
    rig.forearmL.rotation.x += -0.4 * wind + 0.1 * toss - 1.48 * cower;
    rig.forearmL.rotation.z += -0.46 * cower;

    // Mão direita tampa o ouvido direito apoiando o cajado em diagonal
    rig.upperArmR.rotation.x += 0.18 * wind - 1.44 * cower;
    rig.upperArmR.rotation.y += 0.44 * cower;
    rig.upperArmR.rotation.z += -0.32 * cower;
    rig.forearmR.rotation.x += -1.38 * cower;
    rig.forearmR.rotation.z += 0.42 * cower;
    rig.staff.rotation.x += 0.4 * cower;
    rig.staff.rotation.z += 0.26 * cower;

    // Abas abrem no agachamento
    rig.frontTabard.rotation.x -= 0.52 * cower;
    rig.backCoat.rotation.x += 0.46 * cower;
    rig.coatL.rotation.z += 0.28 * cower;
    rig.coatR.rotation.z -= 0.28 * cower;

    if (!potionReleased) {
      rig.handFlask.visible = true;
      rig.handFlask.scale.setScalar(1.38);
    }

    groundFeet(0);
    return true;
  };

  const resetToRestPose = () => {
    walkBlend = 0;
    walkPhase = 0;
    runningNow = false;
    stepPulseVal = 0;
    orbIntensity = 0;
    attackTime = ATTACK_DUR;
    attackReleased = true;
    potionTime = POTION_DUR;
    potionReleased = true;
    rig.handFlask.visible = false;
    rig.handOrb.visible = false;
    applyIdleAlive(0);
    groundFeet(0);
  };

  const triggerBasicAttack = (
    onRelease?: (variant: CageAttackVariant, origin: THREE.Vector3) => void,
    forcedVariant?: CageAttackVariant,
  ): CageAttackVariant => {
    const chosen = forcedVariant ?? nextVariant;
    nextVariant = ((chosen + 1) % 3) as CageAttackVariant;
    activeVariant = chosen;
    attackTime = 0;
    attackReleased = false;
    attackCallback = onRelease;
    rig.handOrb.visible = false;
    return chosen;
  };

  const triggerPotionCast = (onThrowRelease: (origin: THREE.Vector3) => void): boolean => {
    if (potionTime < POTION_DUR) return false;
    potionTime = 0;
    potionReleased = false;
    potionCallback = onThrowRelease;
    attackTime = ATTACK_DUR;
    attackReleased = true;
    rig.handOrb.visible = false;
    return true;
  };

  const cancelPotionCast = () => {
    potionTime = POTION_DUR;
    potionReleased = true;
    potionCallback = undefined;
    rig.handFlask.visible = false;
  };

  const update = (
    dt: number,
    elapsedSec: number,
    moveSpeed: number,
    forceDemoWalk: boolean,
    turnRate = 0,
  ) => {
    const safeDt = Math.min(dt, 0.1);
    rig.handFlask.visible = false;
    rig.handOrb.visible = false;
    orbIntensity = 0;
    runningNow = false;
    stepPulseVal = 0;

    const casting = potionTime < POTION_DUR;
    const speed = casting ? 0 : forceDemoWalk ? Math.max(WALK_SPEED, moveSpeed) : moveSpeed;
    const targetBlend = Math.min(1, speed / 2.2);
    walkBlend += (targetBlend - walkBlend) * (1 - Math.exp(-15 * safeDt));

    const running = smooth((speed - WALK_SPEED) / (RUN_SPEED - WALK_SPEED));
    runBlend += (running-runBlend)*(1-Math.exp(-10*safeDt));
    const strideLen = 2.22 + 1.31 * running;
    walkPhase = (walkPhase + Math.max(0, speed) * safeDt * ((2 * Math.PI) / strideLen)) % (2 * Math.PI);

    if (casting) {
      applyIdleAlive(elapsedSec);
      applyPotionCast(safeDt);
    } else if (walkBlend > 0.005) {
      applyLocomotionIK(elapsedSec, speed, turnRate);
      applyBasicAttack(safeDt);
    } else {
      applyIdleAlive(elapsedSec);
      applyBasicAttack(safeDt);
      groundFeet(0);
    }
    // Três feixes presos à cabeça, com atraso e balanço independentes.
    const flow = walkBlend * (.22 + running * .24);
    const sway = Math.sin(elapsedSec * 2.1) * .034 + turnRate * .09;
    rig.backCoat.rotation.set(.14 + flow, sway, sway);
    rig.coatL.rotation.set(.11 + flow + .035 * Math.sin(walkPhase), sway, .045 + sway);
    rig.coatR.rotation.set(.16 + flow - .035 * Math.sin(walkPhase), sway, -.04 + sway);
  };

  resetToRestPose();

  return {
    get isCastingPotion() {
      return potionTime < POTION_DUR;
    },
    get idleOrbIntensity() {
      return orbIntensity;
    },
    get isRunning() {
      return runningNow;
    },
    get stepPulse() {
      return stepPulseVal;
    },
    resetToRestPose,
    triggerBasicAttack,
    triggerPotionCast,
    cancelPotionCast,
    update,
  };
}