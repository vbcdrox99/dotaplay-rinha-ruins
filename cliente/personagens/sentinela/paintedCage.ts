import * as T from 'three';
import type { CageRig } from './cageTypes';

export function createCageRig(): CageRig {
  const mk = (name: string) => {
    const g = new T.Group();
    g.name = name;
    return g;
  };
  const root = mk('CageRoot');
  const hips = mk('CageHips');
  const frontTabard = mk('CageFrontTabard');
  const backCoat = mk('CageBackCoat');
  const coatL = mk('CageCoatL');
  const coatR = mk('CageCoatR');
  const chest = mk('CageChest');
  const backpack = mk('CageBackpack');
  const head = mk('CageHead');
  const upperArmR = mk('CageUpperArmR');
  const forearmR = mk('CageForearmR');
  const staff = mk('CageStaff');
  const staffTip = mk('CageStaffTip');
  const shoulderLanternTip = mk('CageShoulderLanternTip');
  const backpackVentTip = mk('CageBackpackVentTip');
  const upperArmL = mk('CageUpperArmL');
  const forearmL = mk('CageForearmL');
  const handFlask = mk('CageHandFlask');
  const handOrb = mk('CageHandOrb');
  const thighR = mk('CageThighR');
  const shinR = mk('CageShinR');
  const thighL = mk('CageThighL');
  const shinL = mk('CageShinL');

  root.add(hips);
  hips.add(frontTabard, backCoat, coatL, coatR, chest, thighR, thighL);
  chest.add(backpack, head, upperArmR, upperArmL);
  backpack.add(shoulderLanternTip, backpackVentTip);
  upperArmR.add(forearmR);
  forearmR.add(staff);
  staff.add(staffTip);
  upperArmL.add(forearmL);
  forearmL.add(handFlask, handOrb);
  thighR.add(shinR);
  thighL.add(shinL);

  return {
    root,
    hips,
    frontTabard,
    backCoat,
    coatL,
    coatR,
    chest,
    backpack,
    head,
    upperArmR,
    forearmR,
    staff,
    staffTip,
    shoulderLanternTip,
    backpackVentTip,
    upperArmL,
    forearmL,
    handFlask,
    handOrb,
    thighR,
    shinR,
    thighL,
    shinL,
  };
}

