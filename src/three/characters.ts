import * as THREE from 'three';
import type { CharacterAction } from '../types/experience';

export interface CharacterRig {
  name: 'Emaan' | 'Shehar';
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  labelAnchor: THREE.Object3D;
  speechAnchor: THREE.Object3D;
  action: CharacterAction;
  actionTimer: number;
  baseBlinkOffset: number;
  homePos: THREE.Vector3;
  homeYaw: number;
  targetPos: THREE.Vector3;
  isMoving: boolean;
}

function createCuteCharacter(
  name: 'Emaan' | 'Shehar',
  shadowTex: THREE.Texture,
): CharacterRig {
  // Exact cozy chibi winter outfits inspired directly by the reference video:
  // Emaan: tan/beige winter coat, knit rosy-burgundy beanie with pom-pom, matching scarf, wavy chestnut hair
  // Shehar: emerald-teal winter parka jacket, warm tan scarf, tousled espresso hair, dark trousers
  const isEmaan = name === 'Emaan';

  const root = new THREE.Group();
  root.name = `character_${name}`;
  root.userData = { interactType: 'character', characterName: name };

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Hit proxy for effortless mobile touch
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.25, 0.95),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.y = 1.1;
  hitBox.userData = { interactType: 'character', characterName: name };
  root.add(hitBox);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinColor = '#F7D2BB';
  const hairColor = isEmaan ? '#3E2520' : '#2D1D1A';
  const coatColor = isEmaan ? '#C9A992' : '#0F766E';
  const scarfColor = isEmaan ? '#9F4660' : '#D9B17C';
  const pantsColor = isEmaan ? '#4A2C2A' : '#252B3B';
  const bootColor = '#3A2322';
  const beanieColor = '#D46E8C';

  // --- Chubby Little Legs & Boots ---
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.48, 0);
  const lLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.24, 6, 10),
    new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 }),
  );
  lLeg.position.y = -0.18;
  lLeg.castShadow = true;
  leftLeg.add(lLeg);
  const lBoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.3),
    new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.55 }),
  );
  lBoot.position.set(0, -0.4, 0.04);
  leftLeg.add(lBoot);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.48, 0);
  const rLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.24, 6, 10),
    new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 }),
  );
  rLeg.position.y = -0.18;
  rLeg.castShadow = true;
  rightLeg.add(rLeg);
  const rBoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.3),
    new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.55 }),
  );
  rBoot.position.set(0, -0.4, 0.04);
  rightLeg.add(rBoot);
  bodyPivot.add(rightLeg);

  // --- Cute Rounded Winter Coat Torso ---
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, isEmaan ? 0.44 : 0.38, 0.68, 12),
    new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 }),
  );
  torso.position.y = 0.78;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Cozy neck scarf wrap
  const scarfRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.095, 10, 18),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.88 }),
  );
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.1;
  bodyPivot.add(scarfRing);

  const scarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.88 }),
  );
  scarfTail.position.set(isEmaan ? -0.16 : 0.16, 0.9, 0.31);
  scarfTail.rotation.z = isEmaan ? 0.14 : -0.14;
  bodyPivot.add(scarfTail);

  // --- Arms ---
  const armMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
  const handMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 1.04, 0);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 6, 10), armMat);
  lSleeve.position.y = -0.2;
  lSleeve.castShadow = true;
  leftArm.add(lSleeve);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), handMat);
  lHand.position.y = -0.44;
  leftArm.add(lHand);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 1.04, 0);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 6, 10), armMat);
  rSleeve.position.y = -0.2;
  rSleeve.castShadow = true;
  rightArm.add(rSleeve);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), handMat);
  rHand.position.y = -0.44;
  rightArm.add(rHand);
  bodyPivot.add(rightArm);

  // --- Adorable Oversized Chibi Head ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 22, 18),
    handMat,
  );
  head.scale.set(1.06, 0.94, 0.98);
  head.position.y = 0.38;
  head.castShadow = true;
  headPivot.add(head);

  // Big sparkly eyes with specular white catchlights
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1A111D', roughness: 0.1, metalness: 0.2 });
  const eyeGeo = new THREE.SphereGeometry(0.072, 12, 12);

  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.scale.set(0.9, 1.25, 0.55);
  leftEye.position.set(-0.16, 0.37, 0.42);
  headPivot.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.scale.set(0.9, 1.25, 0.55);
  rightEye.position.set(0.16, 0.37, 0.42);
  headPivot.add(rightEye);

  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), glintMat);
  g1.position.set(0.022, 0.028, 0.05);
  leftEye.add(g1);
  const g2 = g1.clone();
  rightEye.add(g2);

  // Cute rosy cheeks
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#F08CA0', transparent: true, opacity: 0.65 });
  const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), cheekMat);
  lCheek.scale.set(1.2, 0.65, 0.3);
  lCheek.position.set(-0.26, 0.27, 0.39);
  headPivot.add(lCheek);
  const rCheek = lCheek.clone();
  rCheek.position.x = 0.26;
  headPivot.add(rCheek);

  // Tiny warm smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.015, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#7D323A' }),
  );
  smile.position.set(0, 0.24, 0.44);
  smile.rotation.z = Math.PI;
  headPivot.add(smile);

  // Hair & Knit Beanie (Emaan) / Fluffy Hair (Shehar)
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });

  if (isEmaan) {
    // Flowing dark wavy hair around cheeks and back
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 14), hairMat);
    hairBack.scale.set(1.08, 1.02, 0.96);
    hairBack.position.set(0, 0.38, -0.1);
    headPivot.add(hairBack);

    for (const side of [-1, 1]) {
      const curl = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.38, 6, 10), hairMat);
      curl.position.set(side * 0.38, 0.22, 0.06);
      curl.rotation.z = side * -0.12;
      headPivot.add(curl);
    }

    // Iconic cozy rosy-pink knit beanie with pom-pom from the video!
    const beanieMat = new THREE.MeshStandardMaterial({ color: beanieColor, roughness: 0.92 });
    const beanieCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
      beanieMat,
    );
    beanieCap.position.set(0, 0.54, -0.02);
    beanieCap.rotation.x = -0.18;
    beanieCap.castShadow = true;
    headPivot.add(beanieCap);

    const beanieRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.105, 10, 22),
      new THREE.MeshStandardMaterial({ color: '#E28BA3', roughness: 0.95 }),
    );
    beanieRim.position.set(0, 0.58, -0.01);
    beanieRim.rotation.x = Math.PI / 2 - 0.18;
    headPivot.add(beanieRim);

    const pomPom = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#E28BA3', roughness: 0.96 }),
    );
    pomPom.position.set(0, 0.98, -0.2);
    headPivot.add(pomPom);
  } else {
    // Tousled cute dark hair puffs for Shehar matching the video's adorable protagonist!
    const baseCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat,
    );
    baseCap.position.set(0, 0.45, -0.04);
    baseCap.rotation.x = -0.15;
    headPivot.add(baseCap);

    const tufts: Array<[number, number, number, number]> = [
      [-0.22, 0.72, 0.2, 0.19],
      [0.05, 0.8, 0.14, 0.22],
      [0.26, 0.68, 0.22, 0.18],
      [-0.36, 0.54, 0.12, 0.17],
      [0.36, 0.52, 0.12, 0.17],
      [0, 0.62, -0.35, 0.22],
    ];
    tufts.forEach(([tx, ty, tz, tr]) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(tr, 10, 10), hairMat);
      tuft.position.set(tx, ty, tz);
      headPivot.add(tuft);
    });
  }

  // Name label anchor & Speech bubble anchor
  const labelAnchor = new THREE.Object3D();
  labelAnchor.position.set(0, isEmaan ? 2.48 : 2.34, 0);
  root.add(labelAnchor);

  const speechAnchor = new THREE.Object3D();
  speechAnchor.position.set(0, isEmaan ? 2.88 : 2.74, 0);
  root.add(speechAnchor);

  return {
    name,
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEye,
    rightEye,
    labelAnchor,
    speechAnchor,
    action: 'idle',
    actionTimer: 0,
    baseBlinkOffset: isEmaan ? 0 : 1.7,
    homePos: new THREE.Vector3(),
    homeYaw: 0,
    targetPos: new THREE.Vector3(),
    isMoving: false,
  };
}

export function createEmaanAndShehar(shadowTex: THREE.Texture): {
  emaan: CharacterRig;
  shehar: CharacterRig;
} {
  return {
    emaan: createCuteCharacter('Emaan', shadowTex),
    shehar: createCuteCharacter('Shehar', shadowTex),
  };
}

export function updateCharacterAnimation(
  rig: CharacterRig,
  elapsed: number,
  delta: number,
): void {
  const t = elapsed + rig.baseBlinkOffset;

  // Natural blinking
  const blinkCycle = t % 3.8;
  const eyeScaleY = blinkCycle > 3.64 ? 0.12 : 1.25;
  rig.leftEye.scale.y = THREE.MathUtils.damp(rig.leftEye.scale.y, eyeScaleY, 22, delta);
  rig.rightEye.scale.y = THREE.MathUtils.damp(rig.rightEye.scale.y, eyeScaleY, 22, delta);

  if (rig.actionTimer > 0 && rig.actionTimer < 500) {
    rig.actionTimer -= delta;
    if (rig.actionTimer <= 0 && (rig.action === 'wave' || rig.action === 'jump' || rig.action === 'turn')) {
      rig.action = 'idle';
    }
  }

  let bodyY = 0;
  let bodyRotY = 0;
  let bodyTiltZ = 0;
  let headTiltZ = Math.sin(t * 1.2) * 0.04;
  let headNodX = Math.sin(t * 1.7) * 0.025;
  let lArmX = Math.sin(t * 1.6) * 0.06;
  let lArmZ = 0.14;
  let rArmX = -Math.sin(t * 1.6) * 0.06;
  let rArmZ = -0.14;
  let lLegX = 0;
  let rLegX = 0;
  let scaleY = 1;

  if (rig.isMoving || rig.action === 'walk') {
    const wt = elapsed * 8.5 + rig.baseBlinkOffset * 0.5;
    bodyY = Math.abs(Math.sin(wt)) * 0.09;
    lLegX = Math.sin(wt) * 0.5;
    rLegX = -Math.sin(wt) * 0.5;
    lArmX = -Math.sin(wt) * 0.42;
    rArmX = Math.sin(wt) * 0.42;
    bodyTiltZ = Math.sin(wt) * 0.04;
  } else if (rig.action === 'holdHands') {
    bodyY = Math.sin(t * 2.4) * 0.025;
    if (rig.name === 'Emaan') {
      rArmZ = -0.72;
      lArmZ = 0.16;
    } else {
      lArmZ = 0.72;
      rArmZ = -0.16;
    }
  } else if (rig.action === 'sit' || rig.action === 'boat') {
    bodyY = -0.26;
    lLegX = -1.35;
    rLegX = -1.35;
    lArmX = -0.35;
    rArmX = -0.35;
    headTiltZ = Math.sin(t * 1.1) * 0.07;
  } else if (rig.action === 'wave') {
    bodyY = Math.sin(elapsed * 3) * 0.03;
    rArmZ = -2.35 + Math.sin(elapsed * 10) * 0.25;
    rArmX = 0.18;
    headTiltZ = 0.12;
  } else if (rig.action === 'jump') {
    const phase = Math.sin(elapsed * 9.5);
    bodyY = Math.max(0, phase) * 0.72;
    scaleY = phase > 0.2 ? 1.07 : phase < -0.3 ? 0.92 : 1;
    lArmZ = 2.3;
    rArmZ = -2.3;
    lLegX = phase > 0.1 ? -0.32 : 0;
    rLegX = phase > 0.1 ? 0.32 : 0;
  } else if (rig.action === 'turn') {
    bodyRotY = elapsed * 6.5;
    bodyY = Math.abs(Math.sin(elapsed * 6.5)) * 0.15;
    lArmZ = 1.05;
    rArmZ = -1.05;
  } else if (rig.action === 'dance') {
    // Cozy spinning couple dance inside the glowing blue & pink circles!
    const dt = elapsed * 5.8 + (rig.name === 'Shehar' ? 0.35 : 0);
    bodyY = Math.abs(Math.sin(dt * 2)) * 0.18;
    bodyTiltZ = Math.sin(dt) * 0.12;
    bodyRotY = Math.sin(dt * 0.65) * 0.5;
    headTiltZ = -Math.sin(dt) * 0.16;
    lArmZ = 1.1 + Math.sin(dt * 2) * 0.65;
    rArmZ = -1.1 + Math.sin(dt * 2) * 0.65;
    lArmX = Math.cos(dt) * 0.45;
    rArmX = -Math.cos(dt) * 0.45;
    lLegX = Math.sin(dt) * 0.3;
    rLegX = -Math.sin(dt) * 0.3;
  } else if (rig.action === 'celebrate') {
    const ct = elapsed * 7.5 + rig.baseBlinkOffset;
    bodyY = Math.abs(Math.sin(ct)) * 0.52;
    bodyRotY = Math.sin(ct * 0.5) * 0.25;
    lArmZ = 2.45 + Math.sin(ct * 2) * 0.25;
    rArmZ = -2.45 - Math.sin(ct * 2) * 0.25;
  } else if (rig.action === 'balloon') {
    bodyY = Math.sin(t * 2.2) * 0.03;
    rArmZ = -2.2 + Math.sin(t * 5.2) * 0.25;
    lArmZ = 0.24;
  } else {
    bodyY = Math.sin(t * 2.1) * 0.025;
    if (rig.name === 'Emaan') {
      rArmZ = -0.2 + Math.sin(t * 1.9) * 0.05;
    } else {
      lArmZ = 0.2 - Math.sin(t * 1.9) * 0.05;
    }
  }

  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, bodyY, 10, delta);
  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, bodyRotY, 8, delta);
  rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, bodyTiltZ, 10, delta);
  rig.bodyPivot.scale.y = THREE.MathUtils.damp(rig.bodyPivot.scale.y, scaleY, 12, delta);
  rig.bodyPivot.scale.x = THREE.MathUtils.damp(rig.bodyPivot.scale.x, 1 / Math.sqrt(scaleY), 12, delta);
  rig.bodyPivot.scale.z = rig.bodyPivot.scale.x;

  rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, headTiltZ, 9, delta);
  rig.headPivot.rotation.x = THREE.MathUtils.damp(rig.headPivot.rotation.x, headNodX, 9, delta);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, 11, delta);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, 11, delta);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, 11, delta);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, 11, delta);

  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lLegX, 12, delta);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rLegX, 12, delta);
}
