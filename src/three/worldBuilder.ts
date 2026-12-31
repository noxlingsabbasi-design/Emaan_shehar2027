import * as THREE from 'three';
import { DEFAULT_MEMORIES } from '../config/defaults';
import {
  createBalloonStripeTexture,
  createClockFaceTexture,
  createDanceFloorTexture,
  createDefaultEaselCanvas,
  createGrassTexture,
  createPlazaRingTexture,
  createSignTexture,
  createSkyDomeMaterial,
  createSoftGlowSprite,
  createSparkleTextTexture,
  createStoneTexture,
} from './textures';

export const ISLAND_RADIUS = 20.5;

export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 6.5) return 0.25; // Flat stepped plaza for clock tower & dance circles
  if (r > ISLAND_RADIUS - 0.5) return 0.05;
  return 0.22 + Math.sin(x * 0.16) * 0.12 + Math.cos(z * 0.16) * 0.12;
}

export interface PhotoGlobeTile {
  mesh: THREE.Mesh;
  spherePos: THREE.Vector3;
  heartPos: THREE.Vector3;
}

export interface FloatingCloud {
  group: THREE.Group;
  angle: number;
  radius: number;
  y: number;
  speed: number;
}

export interface SkyLantern {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  y: number;
  speed: number;
  phase: number;
}

export interface WorldHandles {
  oceanMesh: THREE.Mesh;
  islandGroup: THREE.Group;
  clockMinuteHand: THREE.Mesh;
  clockHourHand: THREE.Mesh;
  photoGlobeGroup: THREE.Group;
  photoTiles: PhotoGlobeTile[];
  blueDanceRing: THREE.Group;
  pinkDanceRing: THREE.Group;
  danceSparkleBurst: THREE.Points;
  balloonArchGroup: THREE.Group;
  yearFlipGroup: THREE.Group;
  year2026Plane: THREE.Mesh;
  year2027Plane: THREE.Mesh;
  skyNamesPlane: THREE.Mesh;
  heartSparksLeft: THREE.Group;
  heartSparksRight: THREE.Group;
  hotAirBalloon: THREE.Group;
  balloonBasketAnchor: THREE.Object3D;
  balloonFlame: THREE.Mesh;
  balloonHomePos: THREE.Vector3;
  boatGroup: THREE.Group;
  boatSeatAnchor: THREE.Object3D;
  boatHomePos: THREE.Vector3;
  pierGroup: THREE.Group;
  envelopeGroup: THREE.Group;
  envelopeFlap: THREE.Group;
  campfireFlame: THREE.Mesh;
  campfireLight: THREE.PointLight;
  easelGroup: THREE.Group;
  easelCanvas: HTMLCanvasElement;
  easelTexture: THREE.CanvasTexture;
  skyDrawingPlane: THREE.Mesh;
  skyDrawingCanvas: HTMLCanvasElement;
  skyDrawingTexture: THREE.CanvasTexture;
  skyLanterns: SkyLantern[];
  clouds: FloatingCloud[];
  fireflyPoints: THREE.Points;
  starPoints: THREE.Points;
  danceSpotLights: THREE.PointLight[];
  clickableTargets: THREE.Object3D[];
  updatePhotoUrls: (urls: string[]) => void;
  disposeList: Array<{ dispose: () => void }>;
}

function buildPalmTree(scale: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6E4C36', roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2F8F5B', roughness: 0.72, side: THREE.DoubleSide });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32 * scale, 1.8 * scale, 0.1 * scale),
    new THREE.Vector3(0.18 * scale, 3.8 * scale, -0.08 * scale),
    new THREE.Vector3(-0.08 * scale, 5.2 * scale, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.2 * scale, 7, false), trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const top = curve.getPoint(1);
  // Warm fairy ring tucked beneath palm fronds like the reference video!
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FFE5A6' });
  const fronds = 7;
  for (let i = 0; i < fronds; i++) {
    const ang = (i / fronds) * Math.PI * 2;
    const frond = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 * scale, 2.75 * scale, 4),
      leafMat,
    );
    frond.position.set(
      top.x + Math.cos(ang) * 1.15 * scale,
      top.y - 0.15 * scale,
      top.z + Math.sin(ang) * 1.15 * scale,
    );
    frond.rotation.z = -Math.PI / 2.25;
    frond.rotation.y = -ang;
    frond.scale.set(0.35, 1, 1);
    g.add(frond);

    if (i % 2 === 0) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 6, 6), bulbMat);
      bulb.position.set(top.x + Math.cos(ang) * 0.45 * scale, top.y - 0.25 * scale, top.z + Math.sin(ang) * 0.45 * scale);
      g.add(bulb);
    }
  }
  return g;
}

function buildMiniCottage(roofColor: string): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 2.8),
    new THREE.MeshStandardMaterial({ color: '#EFE3CF', roughness: 0.78 }),
  );
  wall.position.y = 1.1;
  wall.castShadow = true;
  g.add(wall);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.75, 1.55, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 }),
  );
  roof.position.y = 2.95;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const winMat = new THREE.MeshBasicMaterial({ color: '#FFE39E' });
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), winMat);
  win1.position.set(-0.78, 1.18, 1.41);
  g.add(win1);
  const win2 = win1.clone();
  win2.position.x = 0.78;
  g.add(win2);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ color: '#5A3224', roughness: 0.8 }),
  );
  door.position.set(0, 0.62, 1.42);
  g.add(door);

  return g;
}

function buildLampPost(height = 3.6): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#CBBFA8', roughness: 0.55, metalness: 0.25 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, height, 6), poleMat);
  pole.position.y = height / 2;
  g.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#FFF0C2' }),
  );
  bulb.position.y = height + 0.14;
  g.add(bulb);
  return g;
}

function buildHeartSparklerOutline(scale: number, color: string): THREE.Group {
  const g = new THREE.Group();
  const count = 34;
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * 0.14 * scale;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.14 * scale;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 6, 6), mat);
    dot.position.set(x, y, 0);
    g.add(dot);
  }
  return g;
}

function buildHotAirBalloon(anisotropy: number): {
  group: THREE.Group;
  basketAnchor: THREE.Object3D;
  flame: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.userData = { interactType: 'balloon' };

  const stripeTex = createBalloonStripeTexture(anisotropy);
  const envelopeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.62 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: '#8C5A34', roughness: 0.9 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#E3CFA8', roughness: 0.85 });

  const profile = [
    new THREE.Vector2(0.01, 5.2),
    new THREE.Vector2(1.2, 5.0),
    new THREE.Vector2(2.35, 4.35),
    new THREE.Vector2(2.9, 3.2),
    new THREE.Vector2(2.65, 2.05),
    new THREE.Vector2(1.9, 1.05),
    new THREE.Vector2(0.95, 0),
  ];
  const env = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), envelopeMat);
  env.position.y = 2.6;
  env.castShadow = true;
  env.userData = { interactType: 'balloon' };
  group.add(env);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.78, 10),
    new THREE.MeshBasicMaterial({ color: '#FFD27A', transparent: true, opacity: 0.92 }),
  );
  flame.position.y = 2.38;
  group.add(flame);

  const basket = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 1.65), wickerMat);
  floor.position.y = 0.1;
  basket.add(floor);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.06, 0.96, 12, 1, true), wickerMat);
  rim.material = new THREE.MeshStandardMaterial({ color: '#8C5A34', roughness: 0.9, side: THREE.DoubleSide });
  rim.position.y = 0.56;
  basket.add(rim);
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.08, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#613B22', roughness: 0.7 }),
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 1.04;
  basket.add(rail);

  [[-0.86, 0.72], [0.86, 0.72], [-0.86, -0.72], [0.86, -0.72]].forEach(([cx, cz]) => {
    const curve = new THREE.LineCurve3(new THREE.Vector3(cx, 1.04, cz), new THREE.Vector3(cx * 0.72, 2.65, cz * 0.72));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.036, 6, false), ropeMat));
  });

  const proxy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 7.8, 4.8), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.position.y = 3.9;
  proxy.userData = { interactType: 'balloon' };
  group.add(proxy);

  group.add(basket);
  const basketAnchor = new THREE.Object3D();
  basketAnchor.position.set(0, 0.2, 0);
  group.add(basketAnchor);

  return { group, basketAnchor, flame };
}

function buildLanternBoat(): { group: THREE.Group; seatAnchor: THREE.Object3D } {
  const group = new THREE.Group();
  group.userData = { interactType: 'boat' };

  const hullMat = new THREE.MeshStandardMaterial({
    color: '#176E76',
    roughness: 0.58,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7D5438', roughness: 0.85 });

  // Faceted wooden canoe/boat hull matching the video!
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.72, 4.1, 6), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.68, 1, 1.2);
  hull.position.y = 0.22;
  hull.castShadow = true;
  hull.userData = { interactType: 'boat' };
  group.add(hull);

  // Wooden seat bench
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.2), woodMat);
  seat.position.y = 0.42;
  group.add(seat);

  // Curved fairy-light canopy arch over boat rim
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.7, 6), woodMat);
  mast.position.set(-1.35, 1.55, 0);
  group.add(mast);
  const mast2 = mast.clone();
  mast2.position.x = 1.35;
  group.add(mast2);

  const wireCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.35, 2.85, 0),
    new THREE.Vector3(0, 2.45, 0),
    new THREE.Vector3(1.35, 2.85, 0),
  );
  group.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 12, 0.02, 4, false), new THREE.MeshBasicMaterial({ color: '#4B3228' })));

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FFF0C2' });
  for (let i = 1; i <= 5; i++) {
    const pt = wireCurve.getPoint(i / 6);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bulbMat);
    bulb.position.copy(pt);
    group.add(bulb);
  }
  // Tiny pearl lights lining the boat edge
  for (let i = -3; i <= 3; i++) {
    const edgeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), bulbMat);
    edgeBulb.position.set(i * 0.48, 0.72, 1.0);
    group.add(edgeBulb);
    const edgeBulb2 = edgeBulb.clone();
    edgeBulb2.position.z = -1.0;
    group.add(edgeBulb2);
  }

  const boatLight = new THREE.PointLight('#FFE2A8', 9, 12, 1.7);
  boatLight.position.set(0, 2.4, 0);
  group.add(boatLight);

  const seatAnchor = new THREE.Object3D();
  seatAnchor.position.set(0, 0.48, 0);
  group.add(seatAnchor);

  return { group, seatAnchor };
}

export function buildMagicalWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
): WorldHandles {
  const clickableTargets: THREE.Object3D[] = [];
  const disposeList: Array<{ dispose: () => void }> = [];

  // 1. Night Sky Dome
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 32, 24), createSkyDomeMaterial());
  scene.add(skyDome);

  // 2. Glowing Crescent/Full Moon + Soft Halo
  const glowSpriteTex = createSoftGlowSprite();
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-28, 32, -68);
  moonGroup.add(new THREE.Mesh(new THREE.SphereGeometry(5.6, 24, 24), new THREE.MeshBasicMaterial({ color: '#FFF6D8' })));
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: '#F4C97A',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  moonHalo.scale.set(28, 28, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // 3. Starfield
  const starCount = 1100;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starPal = [new THREE.Color('#FFF8E4'), new THREE.Color('#F4C97A'), new THREE.Color('#E3C8FF'), new THREE.Color('#FFD2E2')];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const rad = 85 + Math.random() * 90;
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(rad * Math.cos(phi)) - 6;
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    const c = starPal[i % starPal.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 1.4,
      map: glowSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(starPoints);

  // 4. Vast Shimmering Midnight-Blue Ocean surrounding the Island!
  const oceanMesh = new THREE.Mesh(
    new THREE.CircleGeometry(185, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#122963',
      emissive: '#0B1640',
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.9,
    }),
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -0.55;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // 5. Circular Cozy Tropical-Winter Island with Sandy Beach Rim
  const islandGroup = new THREE.Group();
  scene.add(islandGroup);

  const grassTex = createGrassTexture(maxAnisotropy);
  const stoneTex = createStoneTexture(maxAnisotropy);
  const plazaTex = createPlazaRingTexture(maxAnisotropy);

  // Sandy outer beach collar
  const beachDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(ISLAND_RADIUS + 2.4, ISLAND_RADIUS + 4.4, 1.45, 56),
    new THREE.MeshStandardMaterial({ color: '#D4B992', roughness: 0.92 }),
  );
  beachDisc.position.y = -0.62;
  beachDisc.receiveShadow = true;
  islandGroup.add(beachDisc);

  // Lush meadow grass top
  const grassDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.6, 0.45, 56),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 }),
  );
  grassDisc.position.y = 0.02;
  grassDisc.receiveShadow = true;
  islandGroup.add(grassDisc);

  // Iconic Stepped Circular Plaza with Colorful Pastel Ring!
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 6.9, 0.22, 48),
    new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  plaza.position.set(0, 0.2, 0);
  plaza.receiveShadow = true;
  islandGroup.add(plaza);

  // 6. Iconic Central Clock Tower (Cream Masonry + Glowing Roman Dial + Teal Roof)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 0.3, -2.5);

  const creamMat = new THREE.MeshStandardMaterial({ color: '#ECE3D2', roughness: 0.72 });
  const tealRoofMat = new THREE.MeshStandardMaterial({ color: '#1F6C68', roughness: 0.55, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F4C97A', roughness: 0.28, metalness: 0.85 });

  const tBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 3.8), creamMat);
  tBase.position.y = 1.8;
  tBase.castShadow = true;
  tBase.receiveShadow = true;
  towerGroup.add(tBase);

  const tMid = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.8, 3.1), creamMat);
  tMid.position.y = 5.4;
  tMid.castShadow = true;
  towerGroup.add(tMid);

  const tTrim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 3.5), tealRoofMat);
  tTrim.position.y = 3.65;
  towerGroup.add(tTrim);

  // Glowing Roman Numeral Clock Face (front & back!)
  const clockTex = createClockFaceTexture(maxAnisotropy);
  const clockFaceMat = new THREE.MeshBasicMaterial({ map: clockTex });
  for (const side of [1, -1]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 10, 32), goldMat);
    bezel.position.set(0, 5.45, side * 1.58);
    towerGroup.add(bezel);

    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), clockFaceMat);
    dial.position.set(0, 5.45, side * 1.56);
    if (side === -1) dial.rotation.y = Math.PI;
    towerGroup.add(dial);
  }

  // Animated clock hands on front face
  const handMat = new THREE.MeshBasicMaterial({ color: '#4A2B18' });
  const clockHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.04), handMat);
  clockHourHand.geometry.translate(0, 0.22, 0);
  clockHourHand.position.set(0, 5.45, 1.62);
  towerGroup.add(clockHourHand);

  const clockMinuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.85, 0.04), handMat);
  clockMinuteHand.geometry.translate(0, 0.36, 0);
  clockMinuteHand.position.set(0, 5.45, 1.64);
  towerGroup.add(clockMinuteHand);

  // Teal cupola roof & ball mast
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.55, 4), tealRoofMat);
  roof.position.y = 8.05;
  roof.rotation.y = Math.PI / 4;
  towerGroup.add(roof);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.0, 8), goldMat);
  mast.position.y = 10.1;
  towerGroup.add(mast);

  const towerLight = new THREE.PointLight('#FFE2A8', 18, 22, 1.5);
  towerLight.position.set(0, 5.8, 3.2);
  towerGroup.add(towerLight);

  islandGroup.add(towerGroup);

  // 7. Photo-Globe Ball Atop Clock Tower -> Explodes into GIANT HEART OF PHOTOS at Midnight!
  const photoGlobeGroup = new THREE.Group();
  photoGlobeGroup.position.set(0, 10.6, -2.5);
  scene.add(photoGlobeGroup);

  const photoTiles: PhotoGlobeTile[] = [];
  const texLoader = new THREE.TextureLoader();
  const photoMaterials: THREE.MeshBasicMaterial[] = DEFAULT_MEMORIES.map((mem) => {
    const tex = texLoader.load(mem.imageUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    disposeList.push(tex);
    return new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  });

  // 18 Polaroid photo tiles forming sphere -> heart explosion!
  const tileCount = 18;
  for (let i = 0; i < tileCount; i++) {
    // Sphere coordinates
    const phi = Math.acos(1 - (2 * (i + 0.5)) / tileCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const sr = 2.0;
    const spherePos = new THREE.Vector3(
      sr * Math.sin(phi) * Math.cos(theta),
      sr * Math.cos(phi),
      sr * Math.sin(phi) * Math.sin(theta),
    );

    // Heart shape target coordinates framing the clock tower!
    const ht = (i / tileCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(ht), 3) * 0.44;
    const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.44 - 2.6;
    const heartPos = new THREE.Vector3(hx, hy, 1.4 + Math.sin(ht * 2) * 0.5);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.62, 0.08),
      new THREE.MeshBasicMaterial({ color: '#FAF3E7' }),
    );
    const photoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 1.18),
      photoMaterials[i % photoMaterials.length],
    );
    photoFace.position.set(0, 0.12, 0.045);
    frame.add(photoFace);
    const photoBack = photoFace.clone();
    photoBack.position.z = -0.045;
    photoBack.rotation.y = Math.PI;
    frame.add(photoBack);

    frame.position.copy(spherePos);
    frame.lookAt(spherePos.clone().multiplyScalar(2));
    photoGlobeGroup.add(frame);
    photoTiles.push({ mesh: frame, spherePos, heartPos });
  }

  // 8. Giant 2026 -> 2027 Flipping Sky Sign & "Emaan ♡ Shehar" Sparkle Lights!
  const yearFlipGroup = new THREE.Group();
  yearFlipGroup.position.set(0, 14.5, -2.2);
  yearFlipGroup.visible = false;

  const tex2026 = createSparkleTextTexture('2026', maxAnisotropy, '#FFE8B0', '#F4C97A', 148);
  const tex2027 = createSparkleTextTexture('2027', maxAnisotropy, '#FFF5D0', '#FFB56B', 152);
  const texNames = createSparkleTextTexture('Emaan ♡ Shehar', maxAnisotropy, '#FFEFF5', '#FF85B3', 102);

  const year2026Plane = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.75),
    new THREE.MeshBasicMaterial({ map: tex2026, transparent: true, side: THREE.DoubleSide }),
  );
  const year2027Plane = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.0),
    new THREE.MeshBasicMaterial({ map: tex2027, transparent: true, side: THREE.DoubleSide }),
  );
  yearFlipGroup.add(year2026Plane, year2027Plane);
  scene.add(yearFlipGroup);

  const skyNamesPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 3.9),
    new THREE.MeshBasicMaterial({ map: texNames, transparent: true, opacity: 0.96, side: THREE.DoubleSide }),
  );
  skyNamesPlane.position.set(0, 17.8, -2.0);
  skyNamesPlane.visible = false;
  scene.add(skyNamesPlane);

  // Twin Glowing Heart Sparkler Outlines flanking the Clock Tower!
  const heartSparksLeft = buildHeartSparklerOutline(1.5, '#FF9EBB');
  heartSparksLeft.position.set(-10.2, 8.8, -3.5);
  heartSparksLeft.visible = false;
  scene.add(heartSparksLeft);

  const heartSparksRight = buildHeartSparklerOutline(1.5, '#FFE0A3');
  heartSparksRight.position.set(10.2, 8.8, -3.5);
  heartSparksRight.visible = false;
  scene.add(heartSparksRight);

  // 9. Giant Festive Balloon Arch framing the Clock Tower at Midnight!
  const balloonArchGroup = new THREE.Group();
  balloonArchGroup.position.set(0, 0.2, -1.6);
  const archColors = ['#E94B77', '#F4C95D', '#2A9D8F', '#FBF2E1', '#8C5CE6', '#D62839'];
  for (let i = 0; i <= 18; i++) {
    const f = i / 18;
    const ang = Math.PI * (1 - f);
    const rx = Math.cos(ang) * 11.4;
    const ry = Math.sin(ang) * 11.2 + 0.6;
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.95 + (i % 3) * 0.14, 14, 12),
      new THREE.MeshStandardMaterial({ color: archColors[i % archColors.length], roughness: 0.35 }),
    );
    b.position.set(rx, ry, Math.sin(i * 1.3) * 0.45);
    balloonArchGroup.add(b);
  }
  balloonArchGroup.visible = false;
  islandGroup.add(balloonArchGroup);

  // 10. Two Iconic Glowing Blue & Pink Dance Light Circles right on the Plaza!
  const makeDanceRing = (color: string, xPos: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(xPos, 0.33, 3.15);

    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.32, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    floorRing.rotation.x = -Math.PI / 2;
    g.add(floorRing);

    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 2.35, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    cylinder.position.y = 1.18;
    g.add(cylinder);
    return g;
  };
  const blueDanceRing = makeDanceRing('#5CE1FF', -1.85);
  const pinkDanceRing = makeDanceRing('#FF75B5', 1.85);
  islandGroup.add(blueDanceRing, pinkDanceRing);

  // Showering sparkle burst particles for Dance Mode!
  const dsCount = 160;
  const dsPos = new Float32Array(dsCount * 3);
  for (let i = 0; i < dsCount; i++) {
    dsPos[i * 3] = (Math.random() - 0.5) * 6.5;
    dsPos[i * 3 + 1] = Math.random() * 4.5 + 0.4;
    dsPos[i * 3 + 2] = 3.15 + (Math.random() - 0.5) * 4.5;
  }
  const dsGeo = new THREE.BufferGeometry();
  dsGeo.setAttribute('position', new THREE.BufferAttribute(dsPos, 3));
  const danceSparkleBurst = new THREE.Points(
    dsGeo,
    new THREE.PointsMaterial({
      size: 0.45,
      map: glowSpriteTex,
      color: '#FFF2CC',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  islandGroup.add(danceSparkleBurst);

  // 11. Wide Cobblestone "The Wish Balloons" Pathway + Standing Illuminated Photo Frames!
  const pathMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (let i = 0; i < 8; i++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.75), pathMat);
    slab.position.set(0, 0.25, 6.2 + i * 1.65);
    slab.receiveShadow = true;
    islandGroup.add(slab);
  }

  // Standing Polaroid Photo Displays lining the walkway!
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const pz = 8.0 + Math.floor(i / 2) * 4.2;
    const stand = new THREE.Group();
    stand.position.set(side * 3.4, 0.25, pz);
    stand.rotation.y = side * -0.42;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 2.55, 0.14),
      new THREE.MeshStandardMaterial({ color: '#F4E3C2', roughness: 0.55 }),
    );
    frame.position.y = 1.65;
    stand.add(frame);

    const pFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      photoMaterials[i % photoMaterials.length],
    );
    pFace.position.set(0, 1.78, 0.08);
    pFace.userData = { interactType: 'photoFrame', photoIndex: i };
    stand.add(pFace);
    clickableTargets.push(pFace);

    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), new THREE.MeshStandardMaterial({ color: '#6E5A4C' }));
    poleL.position.set(-0.75, 0.6, 0);
    stand.add(poleL);
    const poleR = poleL.clone();
    poleR.position.x = 0.75;
    stand.add(poleR);

    islandGroup.add(stand);
  }

  // 12. Lamp Posts + Draped Warm Fairy String Lights
  const lampCoords: Array<[number, number]> = [
    [-4.8, 5.8], [4.8, 5.8], [-4.8, 12.2], [4.8, 12.2],
    [-9.5, 1.8], [9.5, 1.8], [-7.5, -7.2], [7.5, -7.2],
  ];
  const tops: THREE.Vector3[] = [];
  lampCoords.forEach(([lx, lz]) => {
    const l = buildLampPost(3.8);
    l.position.set(lx, 0.25, lz);
    islandGroup.add(l);
    tops.push(new THREE.Vector3(lx, 4.15, lz));
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FFF0C2' });
  const wireMat = new THREE.MeshBasicMaterial({ color: '#3E2B2E' });
  [[0, 1], [2, 3], [0, 2], [1, 3], [4, 6], [5, 7]].forEach(([a, b]) => {
    const mid = tops[a].clone().lerp(tops[b], 0.5);
    mid.y -= 0.7;
    const curve = new THREE.QuadraticBezierCurve3(tops[a], mid, tops[b]);
    islandGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.02, 4, false), wireMat));
    for (let s = 1; s < 7; s++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bulbMat);
      bulb.position.copy(curve.getPoint(s / 7));
      islandGroup.add(bulb);
    }
  });

  // 13. Colorful Checkered Dance Floor Mat (visible in aerial shot!)
  const danceMat = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: createDanceFloorTexture(maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  danceMat.rotation.x = -Math.PI / 2;
  danceMat.position.set(-10.8, 0.29, 7.6);
  islandGroup.add(danceMat);

  // 14. Cozy Campfire Area with Sitting Log & Warm Flickering Fire!
  const fireGroup = new THREE.Group();
  fireGroup.position.set(10.8, 0.25, 6.2);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: '#8F847D', roughness: 0.9, flatShading: true }),
    );
    stone.position.set(Math.cos(a) * 1.1, 0.18, Math.sin(a) * 1.1);
    fireGroup.add(stone);
  }
  const logMat = new THREE.MeshStandardMaterial({ color: '#6E452A', roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.35, 6), logMat);
    l.position.y = 0.42;
    l.rotation.set(0.55, (i * Math.PI) / 2, 0.45);
    fireGroup.add(l);
  }
  const campfireFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.35, 8),
    new THREE.MeshBasicMaterial({ color: '#FFAB4C', transparent: true, opacity: 0.92 }),
  );
  campfireFlame.position.y = 0.95;
  fireGroup.add(campfireFlame);
  const campfireLight = new THREE.PointLight('#FF9C47', 14, 16, 1.6);
  campfireLight.position.set(0, 1.6, 0);
  fireGroup.add(campfireLight);

  // Sitting log bench next to campfire
  const benchLog = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.8, 10), logMat);
  benchLog.rotation.z = Math.PI / 2;
  benchLog.position.set(0, 0.34, 2.45);
  benchLog.castShadow = true;
  fireGroup.add(benchLog);
  islandGroup.add(fireGroup);

  // 15. Cozy Wooden "The Sunrise Pier" extending over the Midnight Ocean!
  const pierGroup = new THREE.Group();
  pierGroup.position.set(17.5, -0.02, -4.5);
  pierGroup.rotation.y = -0.25;

  const plankMat = new THREE.MeshStandardMaterial({ color: '#8A5C3B', roughness: 0.85 });
  for (let i = 0; i < 12; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 3.2), plankMat);
    plank.position.set(i * 1.15, 0.1, 0);
    plank.receiveShadow = true;
    pierGroup.add(plank);
  }
  for (let i = 0; i < 5; i++) {
    for (const sz of [-1.45, 1.45]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.65, 6), plankMat);
      post.position.set(i * 2.8, 0.45, sz);
      pierGroup.add(post);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bulbMat);
      glow.position.set(i * 2.8, 1.38, sz);
      pierGroup.add(glow);
    }
  }
  // Bench at pier end
  const pierBench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 1.9), plankMat);
  pierBench.position.set(12.2, 0.52, 0);
  pierGroup.add(pierBench);
  islandGroup.add(pierGroup);

  // Floating Crimson Airmail Envelope waiting on the Sunrise Pier!
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(27.2, 1.55, -2.1);
  envelopeGroup.rotation.y = -0.8;
  const envBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.82, 0.08),
    new THREE.MeshStandardMaterial({ color: '#D6455D', roughness: 0.55 }),
  );
  envBody.userData = { interactType: 'envelope' };
  envelopeGroup.add(envBody);
  const envelopeFlap = new THREE.Group();
  envelopeFlap.position.set(0, 0.41, 0.045);
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.64, 0);
  flapShape.lineTo(0.64, 0);
  flapShape.lineTo(0, -0.48);
  flapShape.closePath();
  envelopeFlap.add(new THREE.Mesh(new THREE.ShapeGeometry(flapShape), new THREE.MeshStandardMaterial({ color: '#F5E5CE', side: THREE.DoubleSide })));
  envelopeGroup.add(envelopeFlap);
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), goldMat);
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.set(0, -0.02, 0.06);
  envelopeGroup.add(waxSeal);
  islandGroup.add(envelopeGroup);
  clickableTargets.push(envBody);

  // 16. Lantern-Lit Teal Wooden Boat drifting on the shimmering Ocean!
  const boatHomePos = new THREE.Vector3(-23.5, -0.42, 10.5);
  const { group: boatGroup, seatAnchor: boatSeatAnchor } = buildLanternBoat();
  boatGroup.position.copy(boatHomePos);
  boatGroup.rotation.y = 0.45;
  scene.add(boatGroup);
  clickableTargets.push(boatGroup);

  // 17. Glowing Palm Trees + Cute Island Cottages
  const palms: Array<[number, number, number]> = [
    [-16.2, -5.8, 1.05], [-13.8, -12.6, 1.15], [-6.8, -15.8, 1.08],
    [6.8, -15.8, 1.12], [14.2, -11.8, 1.05], [16.8, 1.8, 0.96],
    [14.2, 13.5, 1.1], [-14.8, 13.2, 1.02], [-17.5, 4.5, 0.92],
  ];
  palms.forEach(([px, pz, s]) => {
    const p = buildPalmTree(s);
    p.position.set(px, 0.15, pz);
    p.rotation.y = Math.random() * Math.PI * 2;
    islandGroup.add(p);
  });

  const cottage1 = buildMiniCottage('#D65A6D');
  cottage1.position.set(-11.8, 0.25, -8.8);
  cottage1.rotation.y = 0.52;
  islandGroup.add(cottage1);

  const cottage2 = buildMiniCottage('#2B7A78');
  cottage2.position.set(11.8, 0.25, -9.2);
  cottage2.rotation.y = -0.58;
  islandGroup.add(cottage2);

  // 18. Interactive Hot Air Balloon (colorful patchwork like the video!)
  const balloonHomePos = new THREE.Vector3(-9.8, 0.4, -1.2);
  const { group: hotAirBalloon, basketAnchor: balloonBasketAnchor, flame: balloonFlame } =
    buildHotAirBalloon(maxAnisotropy);
  hotAirBalloon.position.copy(balloonHomePos);
  islandGroup.add(hotAirBalloon);
  clickableTargets.push(hotAirBalloon);

  // 19. Interactive Easel + Giant Sky Drawing Canvas above the Island!
  const easelGroup = new THREE.Group();
  easelGroup.position.set(-6.4, 0.25, 4.8);
  easelGroup.rotation.y = 0.45;
  const { canvas: easelCanvas, texture: easelTexture } = createDefaultEaselCanvas();
  const easelBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.45, 0.1),
    goldMat,
  );
  easelBoard.position.y = 1.45;
  easelGroup.add(easelBoard);
  const easelFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.28),
    new THREE.MeshBasicMaterial({ map: easelTexture }),
  );
  easelFace.position.set(0, 1.45, 0.06);
  easelFace.userData = { interactType: 'easel' };
  easelGroup.add(easelFace);
  clickableTargets.push(easelFace);
  islandGroup.add(easelGroup);

  // Floating glowing drawing painted RIGHT IN THE NIGHT SKY!
  const skyDrawingCanvas = document.createElement('canvas');
  skyDrawingCanvas.width = 640;
  skyDrawingCanvas.height = 420;
  const skyDrawingTexture = new THREE.CanvasTexture(skyDrawingCanvas);
  skyDrawingTexture.colorSpace = THREE.SRGBColorSpace;
  const skyDrawingPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10.5),
    new THREE.MeshBasicMaterial({
      map: skyDrawingTexture,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  skyDrawingPlane.position.set(0, 13.8, -14);
  skyDrawingPlane.visible = false;
  scene.add(skyDrawingPlane);

  // 20. Rising Paper Sky Lanterns ("More us, always")
  const skyLanterns: SkyLantern[] = [];
  for (let i = 0; i < 16; i++) {
    const lg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 0.72, 8),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#FFE6A8' : '#FFC48A' }),
    );
    lg.add(body);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: '#FFD080',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.set(2.2, 2.2, 1);
    lg.add(halo);

    const bx = (Math.random() - 0.5) * 44;
    const bz = -18 + (Math.random() - 0.5) * 28;
    const y = 3.5 + Math.random() * 20;
    lg.position.set(bx, y, bz);
    scene.add(lg);
    skyLanterns.push({ group: lg, baseX: bx, baseZ: bz, y, speed: 0.75 + Math.random() * 0.65, phase: i * 1.1 });
  }

  // 21. Drifting Clouds & Golden Fireflies
  const clouds: FloatingCloud[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#383A6E', roughness: 0.95, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    [[0, 0, 0, 2.4], [-1.9, -0.3, 0, 1.7], [2.0, -0.25, 0, 1.8]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
      m.position.set(x, y, z);
      m.scale.y = 0.58;
      cg.add(m);
    });
    const angle = (i / 8) * Math.PI * 2;
    const radius = 34 + (i % 3) * 10;
    const y = 10 + (i % 3) * 4.5;
    cg.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    scene.add(cg);
    clouds.push({ group: cg, angle, radius, y, speed: 0.02 + (i % 3) * 0.008 });
  }

  const ffCount = 200;
  const ffPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 42;
    ffPos[i * 3 + 1] = Math.random() * 14 + 0.5;
    ffPos[i * 3 + 2] = (Math.random() - 0.5) * 42;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflyPoints = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({
      size: 0.45,
      map: glowSpriteTex,
      color: '#FFE39E',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(fireflyPoints);

  // 22. Dance Mode Rotating Spotlights
  const danceSpotLights = ['#FF6EA8', '#5CE1FF', '#FFE08A'].map((col, idx) => {
    const l = new THREE.PointLight(col, 0, 20, 1.5);
    l.position.set(Math.cos(idx * 2.1) * 5, 4.5, Math.sin(idx * 2.1) * 5 + 3);
    scene.add(l);
    return l;
  });

  // Dynamic photo URL updater so user-uploaded Polaroids also appear on the Clock Tower Globe & Pathway!
  const updatePhotoUrls = (urls: string[]) => {
    if (!urls.length) return;
    photoMaterials.forEach((mat, idx) => {
      const url = urls[idx % urls.length];
      texLoader.load(url, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        mat.map = loaded;
        mat.needsUpdate = true;
      });
    });
  };

  disposeList.push(grassTex, stoneTex, plazaTex, clockTex, tex2026, tex2027, texNames, glowSpriteTex, easelTexture, skyDrawingTexture);

  return {
    oceanMesh,
    islandGroup,
    clockMinuteHand,
    clockHourHand,
    photoGlobeGroup,
    photoTiles,
    blueDanceRing,
    pinkDanceRing,
    danceSparkleBurst,
    balloonArchGroup,
    yearFlipGroup,
    year2026Plane,
    year2027Plane,
    skyNamesPlane,
    heartSparksLeft,
    heartSparksRight,
    hotAirBalloon,
    balloonBasketAnchor,
    balloonFlame,
    balloonHomePos,
    boatGroup,
    boatSeatAnchor,
    boatHomePos,
    pierGroup,
    envelopeGroup,
    envelopeFlap,
    campfireFlame,
    campfireLight,
    easelGroup,
    easelCanvas,
    easelTexture,
    skyDrawingPlane,
    skyDrawingCanvas,
    skyDrawingTexture,
    skyLanterns,
    clouds,
    fireflyPoints,
    starPoints,
    danceSpotLights,
    clickableTargets,
    updatePhotoUrls,
    disposeList,
  };
}
