import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createEmaanAndShehar,
  updateCharacterAnimation,
  type CharacterRig,
} from './characters';
import { createContactShadowTexture, createSoftGlowSprite } from './textures';
import { buildMagicalWorld, type WorldHandles } from './worldBuilder';
import type {
  BalloonCameraMode,
  CharacterAction,
  SceneEngine,
  SceneId,
  WorldCallbacks,
} from '../types/experience';
import { audioEngine } from '../utils/audio';
import { detectWebGLSupport, isMobileBrowser } from '../utils/webgl';

interface FireworkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  age: number;
  maxAge: number;
}

const _tmpVec3 = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

export class ExperienceEngine implements SceneEngine {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private world!: WorldHandles;
  private emaan!: CharacterRig;
  private shehar!: CharacterRig;
  private isSoftwareGl = false;
  private isMobile = false;
  private contextLostTimer: number | null = null;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private currentScene: SceneId = 'opening';
  private userControlling = false;
  private cameraGoalPos = new THREE.Vector3(0, 14, 52);
  private cameraGoalTarget = new THREE.Vector3(0, 4.5, -1);
  private hasCameraGoal = true;

  private openingProgress = 0;

  // Balloon ride state
  private balloonPhase: 'grounded' | 'boarding' | 'flying' = 'grounded';
  private balloonAltitude = 0;
  private balloonDriftAngle = 0;
  private balloonCamMode: BalloonCameraMode = 'cinematic';

  // Boat ride state
  private boatPhase = 0;

  // Dance & Midnight Photo-Heart Explosion state
  private danceActive = false;
  private danceMergeProgress = 0;
  private midnightCelebrationActive = false;
  private heartExplosionProgress = 0; // 0 = sphere atop clock tower, 1 = giant heart!
  private yearFlipProgress = 0; // 0 = 2026, 1 = 2027!
  private skyDrawingTimer = 0;

  // Player joystick movement state
  private moveInput = { x: 0, y: 0 };
  private controlledName: 'Emaan' | 'Shehar' = 'Shehar';
  private wasMovingByJoystick = false;

  // Fireworks pool
  private fireworks: FireworkBurst[] = [];
  private fireworkTimer = 1.6;
  private fireworkSprite!: THREE.CanvasTexture;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();

  private handleResizeBound: () => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;
  private lastLabelEmit = 0;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.handleResizeBound = this.handleResize.bind(this);
    this.handlePointerDownBound = this.handlePointerDown.bind(this);
    this.handlePointerUpBound = this.handlePointerUp.bind(this);
    this.handleContextLostBound = (e) => {
      e.preventDefault();
      this.stopLoop();
      if (this.contextLostTimer) window.clearTimeout(this.contextLostTimer);
      this.contextLostTimer = window.setTimeout(() => {
        if (!this.disposed) this.callbacks.onFatalError?.();
      }, 1500);
    };
    this.handleContextRestoredBound = () => {
      if (this.contextLostTimer) {
        window.clearTimeout(this.contextLostTimer);
        this.contextLostTimer = null;
      }
      if (!this.disposed) this.startLoop();
    };

    this.init();
  }

  private init(): void {
    const support = detectWebGLSupport();
    if (!support.available) throw new Error('WebGL unavailable');
    this.isSoftwareGl = support.isSoftwareGl;
    this.isMobile = support.isMobile || isMobileBrowser();

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobile,
      powerPreference: 'default',
      alpha: false,
      depth: true,
      stencil: false,
      failIfMajorPerformanceCaveat: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : this.isMobile ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B102E');
    this.scene.fog = new THREE.FogExp2('#171A45', 0.0085);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      this.scene.environment = null;
    }

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.25, 360);
    this.camera.position.set(0, 14, 52);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 66;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 4.5, -1);

    this.controls.addEventListener('start', () => {
      this.userControlling = true;
      this.hasCameraGoal = false;
    });

    // Warm golden festival lighting paired with cool midnight-blue hemisphere fill
    this.scene.add(new THREE.HemisphereLight('#8CA4FF', '#3A2842', 1.05));

    const keyLight = new THREE.DirectionalLight('#FFE5B8', 2.05);
    keyLight.position.set(16, 28, 22);
    if (!this.isSoftwareGl && !this.isMobile) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      const d = 26;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 80;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#B89CFF', 0.8);
    rimLight.position.set(-20, 14, -24);
    this.scene.add(rimLight);

    const maxAniso = this.isMobile ? 2 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildMagicalWorld(this.scene, maxAniso);
    this.fireworkSprite = createSoftGlowSprite();

    const shadowTex = createContactShadowTexture();
    const chars = createEmaanAndShehar(shadowTex);
    this.emaan = chars.emaan;
    this.shehar = chars.shehar;

    this.emaan.homePos.set(-0.95, 0.31, 3.15);
    this.emaan.homeYaw = 0.16;
    this.shehar.homePos.set(0.95, 0.31, 3.15);
    this.shehar.homeYaw = -0.16;

    this.placeCharactersHome();
    this.scene.add(this.emaan.root, this.shehar.root);
    this.world.clickableTargets.push(this.emaan.root, this.shehar.root);

    if (!this.isSoftwareGl && !this.isMobile) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore pre-compile issues
      }
    }

    window.addEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.callbacks.onReady();
    this.spawnFirework(new THREE.Vector3(-14, 18, -22), '#F4C97A');
    this.startLoop();
  }

  private placeCharactersHome(): void {
    if (this.emaan.root.parent !== this.scene) this.scene.add(this.emaan.root);
    if (this.shehar.root.parent !== this.scene) this.scene.add(this.shehar.root);

    this.emaan.root.position.copy(this.emaan.homePos);
    this.emaan.root.rotation.y = this.emaan.homeYaw;
    this.emaan.isMoving = false;

    this.shehar.root.position.copy(this.shehar.homePos);
    this.shehar.root.rotation.y = this.shehar.homeYaw;
    this.shehar.isMoving = false;
  }

  public setScene(sceneId: SceneId): void {
    this.currentScene = sceneId;
    this.userControlling = false;
    this.hasCameraGoal = true;

    if (sceneId !== 'balloon' && this.balloonPhase !== 'grounded') {
      this.balloonPhase = 'grounded';
      this.balloonAltitude = 0;
      this.world.hotAirBalloon.position.copy(this.world.balloonHomePos);
      this.placeCharactersHome();
    }
    if (sceneId !== 'boat') {
      this.world.boatGroup.position.copy(this.world.boatHomePos);
      if (this.emaan.root.parent === this.world.boatSeatAnchor) {
        this.placeCharactersHome();
      }
    }
    if (sceneId !== 'dance') {
      this.danceActive = false;
    }
    if (sceneId !== 'countdown' && sceneId !== 'finale') {
      this.midnightCelebrationActive = false;
      this.world.balloonArchGroup.visible = false;
      this.world.yearFlipGroup.visible = false;
      this.world.skyNamesPlane.visible = false;
      this.world.heartSparksLeft.visible = false;
      this.world.heartSparksRight.visible = false;
    }
    if (sceneId !== 'draw') {
      this.world.skyDrawingPlane.visible = this.skyDrawingTimer > 0;
    }

    switch (sceneId) {
      case 'opening':
        this.openingProgress = 0;
        this.heartExplosionProgress = 0;
        this.yearFlipProgress = 0;
        this.placeCharactersHome();
        this.emaan.action = 'holdHands';
        this.shehar.action = 'holdHands';
        this.camera.position.set(0, 14, 48);
        this.cameraGoalPos.set(0, 6.2, 22);
        this.cameraGoalTarget.set(0, 6.0, -2.5);
        break;

      case 'island':
        this.placeCharactersHome();
        this.emaan.root.position.set(-0.62, 0.31, 9.2);
        this.shehar.root.position.set(0.62, 0.31, 9.2);
        this.emaan.root.rotation.y = Math.PI;
        this.shehar.root.rotation.y = Math.PI;
        this.emaan.action = 'holdHands';
        this.shehar.action = 'holdHands';
        this.cameraGoalPos.set(0, 6.0, 20.8);
        this.cameraGoalTarget.set(0, 4.6, -2.5);
        break;

      case 'balloon':
        this.startBalloonRide();
        break;

      case 'boat':
        this.world.boatSeatAnchor.add(this.emaan.root, this.shehar.root);
        this.emaan.root.position.set(-0.55, 0, 0);
        this.emaan.root.rotation.y = 0.2;
        this.shehar.root.position.set(0.55, 0, 0);
        this.shehar.root.rotation.y = -0.2;
        this.emaan.action = 'boat';
        this.shehar.action = 'boat';
        this.cameraGoalPos.set(-20.5, 2.5, 19.2);
        this.cameraGoalTarget.set(-23.5, 0.8, 10.5);
        break;

      case 'pier':
      case 'letter':
        this.placeCharactersHome();
        this.emaan.root.position.set(22.2, 0.16, -3.5);
        this.emaan.root.rotation.y = 1.3;
        this.shehar.root.position.set(23.5, 0.16, -3.2);
        this.shehar.root.rotation.y = 1.3;
        this.emaan.action = 'wave';
        this.emaan.actionTimer = 3.0;
        this.shehar.action = 'idle';
        this.cameraGoalPos.set(17.5, 2.9, 1.5);
        this.cameraGoalTarget.set(25.2, 1.2, -2.6);
        break;

      case 'campfire':
        this.placeCharactersHome();
        this.emaan.root.position.set(10.0, 0.35, 8.65);
        this.emaan.root.rotation.y = Math.PI;
        this.shehar.root.position.set(11.5, 0.35, 8.65);
        this.shehar.root.rotation.y = Math.PI;
        this.emaan.action = 'sit';
        this.shehar.action = 'sit';
        this.cameraGoalPos.set(14.8, 3.6, 13.5);
        this.cameraGoalTarget.set(10.8, 1.2, 6.2);
        break;

      case 'lanterns':
        this.placeCharactersHome();
        this.emaan.root.position.set(-0.62, 0.31, 4.5);
        this.shehar.root.position.set(0.62, 0.31, 4.5);
        this.emaan.root.rotation.y = Math.PI;
        this.shehar.root.rotation.y = Math.PI;
        this.emaan.action = 'holdHands';
        this.shehar.action = 'holdHands';
        this.cameraGoalPos.set(0, 3.2, 15.8);
        this.cameraGoalTarget.set(0, 9.5, -14);
        break;

      case 'memories':
        this.placeCharactersHome();
        this.cameraGoalPos.set(5.5, 5.2, 19.5);
        this.cameraGoalTarget.set(0, 2.2, 9.0);
        break;

      case 'draw':
        this.placeCharactersHome();
        this.emaan.root.position.set(-0.55, 0.31, 5.2);
        this.shehar.root.position.set(0.55, 0.31, 5.2);
        this.emaan.root.rotation.y = Math.PI;
        this.shehar.root.rotation.y = Math.PI;
        this.emaan.action = 'holdHands';
        this.shehar.action = 'holdHands';
        this.cameraGoalPos.set(0, 4.2, 16.5);
        this.cameraGoalTarget.set(0, 10.5, -12);
        break;

      case 'dance':
        this.placeCharactersHome();
        this.danceActive = true;
        this.emaan.root.position.set(-1.85, 0.31, 3.15);
        this.shehar.root.position.set(1.85, 0.31, 3.15);
        this.emaan.root.rotation.y = Math.PI / 2;
        this.shehar.root.rotation.y = -Math.PI / 2;
        this.emaan.action = 'dance';
        this.emaan.actionTimer = 999;
        this.shehar.action = 'dance';
        this.shehar.actionTimer = 999;
        this.cameraGoalPos.set(0, 3.4, 11.4);
        this.cameraGoalTarget.set(0, 1.8, 2.5);
        audioEngine.playCelebrationFanfare();
        break;

      case 'game':
        this.placeCharactersHome();
        this.emaan.root.position.set(-1.85, 0.31, 3.15);
        this.shehar.root.position.set(1.85, 0.31, 3.15);
        this.emaan.root.rotation.y = 0;
        this.shehar.root.rotation.y = 0;
        this.emaan.action = 'idle';
        this.shehar.action = 'idle';
        this.cameraGoalPos.set(0, 3.8, 12.2);
        this.cameraGoalTarget.set(0, 1.9, 2.5);
        break;

      case 'countdown':
        this.placeCharactersHome();
        this.emaan.root.position.set(-0.68, 0.31, 4.4);
        this.shehar.root.position.set(0.68, 0.31, 4.4);
        this.emaan.root.rotation.y = Math.PI;
        this.shehar.root.rotation.y = Math.PI;
        this.emaan.action = 'holdHands';
        this.shehar.action = 'holdHands';
        this.cameraGoalPos.set(0, 5.2, 18.8);
        this.cameraGoalTarget.set(0, 8.6, -2.5);
        break;

      case 'finale':
        this.placeCharactersHome();
        this.midnightCelebrationActive = true;
        this.heartExplosionProgress = 1;
        this.yearFlipProgress = 1;
        this.world.balloonArchGroup.visible = true;
        this.world.yearFlipGroup.visible = true;
        this.world.skyNamesPlane.visible = true;
        this.world.heartSparksLeft.visible = true;
        this.world.heartSparksRight.visible = true;
        this.emaan.root.position.set(-0.65, 0.31, 3.15);
        this.shehar.root.position.set(0.65, 0.31, 3.15);
        this.emaan.action = 'wave';
        this.emaan.actionTimer = 999;
        this.shehar.action = 'wave';
        this.shehar.actionTimer = 999;
        this.cameraGoalPos.set(0, 4.5, 16.5);
        this.cameraGoalTarget.set(0, 8.5, -2.5);
        this.spawnFireworkCluster(4);
        break;
    }
  }

  public startBalloonRide(): void {
    this.balloonPhase = 'boarding';
    this.balloonCamMode = 'cinematic';
    this.balloonAltitude = 0;
    this.balloonDriftAngle = 0;
    this.placeCharactersHome();
    this.emaan.targetPos.set(this.world.balloonHomePos.x - 0.5, this.world.balloonHomePos.y, this.world.balloonHomePos.z);
    this.shehar.targetPos.set(this.world.balloonHomePos.x + 0.5, this.world.balloonHomePos.y, this.world.balloonHomePos.z);
    this.emaan.isMoving = true;
    this.shehar.isMoving = true;
    this.emaan.action = 'walk';
    this.shehar.action = 'walk';
    this.cameraGoalPos.set(-3.5, 6.2, 13.5);
    this.cameraGoalTarget.set(this.world.balloonHomePos.x, 3.8, this.world.balloonHomePos.z);
  }

  public setBalloonCameraMode(mode: BalloonCameraMode): void {
    this.balloonCamMode = mode;
    this.userControlling = false;
    this.hasCameraGoal = true;
  }

  public triggerCharacterAction(action: CharacterAction): void {
    this.emaan.action = action;
    this.shehar.action = action;
    const isOneShot = action === 'wave' || action === 'jump' || action === 'turn';
    this.emaan.actionTimer = isOneShot ? 2.4 : 999;
    this.shehar.actionTimer = isOneShot ? 2.4 : 999;
    if (action === 'jump' || action === 'celebrate') {
      this.spawnFirework(new THREE.Vector3((Math.random() - 0.5) * 14, 15, -14), '#F4C97A');
      audioEngine.playChime(1.25);
    }
  }

  public triggerCharacterCelebrate(name: 'Emaan' | 'Shehar'): void {
    const rig = name === 'Emaan' ? this.emaan : this.shehar;
    rig.action = 'jump';
    rig.actionTimer = 1.8;
    this.spawnFirework(new THREE.Vector3(name === 'Emaan' ? -4 : 4, 10, 0), name === 'Emaan' ? '#5CE1FF' : '#FF75B5');
    audioEngine.playChime(name === 'Emaan' ? 1.15 : 1.32);
  }

  public setCountdownNumber(num: number | null): void {
    if (num !== null && num > 0 && num <= 5) {
      this.spawnFirework(new THREE.Vector3((Math.random() - 0.5) * 16, 15, -14), '#FFE3A8');
      audioEngine.playChime(1.0 + (6 - num) * 0.08);
    }
  }

  public triggerMidnightCelebration(): void {
    this.midnightCelebrationActive = true;
    this.heartExplosionProgress = 0.02;
    this.yearFlipProgress = 0;
    this.world.balloonArchGroup.visible = true;
    this.world.yearFlipGroup.visible = true;
    this.world.skyNamesPlane.visible = true;
    this.world.heartSparksLeft.visible = true;
    this.world.heartSparksRight.visible = true;
    this.emaan.action = 'celebrate';
    this.emaan.actionTimer = 999;
    this.shehar.action = 'celebrate';
    this.shehar.actionTimer = 999;
    this.spawnFireworkCluster(6);
    audioEngine.playCelebrationFanfare();
  }

  public setEnvelopeOpenVisual(open: boolean): void {
    this.world.envelopeFlap.rotation.x = open ? -2.35 : 0;
  }

  public updateEaselCanvas(sourceCanvas: HTMLCanvasElement): void {
    const ctx = this.world.easelCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.world.easelCanvas.width, this.world.easelCanvas.height);
    ctx.fillStyle = '#141B40';
    ctx.fillRect(0, 0, this.world.easelCanvas.width, this.world.easelCanvas.height);
    ctx.drawImage(sourceCanvas, 0, 0, this.world.easelCanvas.width, this.world.easelCanvas.height);
    this.world.easelTexture.needsUpdate = true;
  }

  public triggerSkyDrawing(sourceCanvas: HTMLCanvasElement): void {
    const ctx = this.world.skyDrawingCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 640, 420);
      ctx.drawImage(sourceCanvas, 0, 0, 640, 420);
      this.world.skyDrawingTexture.needsUpdate = true;
    }
    this.world.skyDrawingPlane.visible = true;
    this.skyDrawingTimer = 14;
    this.spawnHeartFireworkBurst();
    audioEngine.playEnvelopeOpen();
  }

  public setMemoryPhotoUrls(urls: string[]): void {
    this.world?.updatePhotoUrls(urls);
  }

  public setMoveInput(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.moveInput.x = x / mag;
      this.moveInput.y = y / mag;
    } else {
      this.moveInput.x = x;
      this.moveInput.y = y;
    }
  }

  public setControlledCharacter(name: 'Emaan' | 'Shehar'): void {
    this.controlledName = name;
  }

  public spawnHeartFireworkBurst(): void {
    this.spawnFirework(new THREE.Vector3(0, 15, -11), '#FF7CA5', true);
    audioEngine.playChime(1.3);
  }

  public spawnFireworkCluster(count = 3): void {
    const palette = ['#FFD27A', '#FF75A5', '#82C8FF', '#FFE8C2', '#C28EFF'];
    for (let i = 0; i < count; i++) {
      this.spawnFirework(
        new THREE.Vector3((Math.random() - 0.5) * 32, 13 + Math.random() * 11, -14 - Math.random() * 14),
        palette[i % palette.length],
        i === 0,
      );
    }
  }

  private spawnFirework(origin: THREE.Vector3, colorHex: string, heartShape = false): void {
    if (this.fireworks.length > 9) return;
    const count = heartShape ? 68 : 48;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      if (heartShape) {
        const t = (i / count) * Math.PI * 2;
        velocities[i * 3] = 16 * Math.pow(Math.sin(t), 3) * 0.34;
        velocities[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.34;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
      } else {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 3.5 + Math.random() * 4.5;
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.cos(phi) * speed;
        velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: heartShape ? 0.9 : 0.72,
        map: this.fireworkSprite,
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(points);
    this.fireworks.push({ points, velocities, age: 0, maxAge: 1.7 + Math.random() * 0.5 });
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos.set(e.clientX, e.clientY);
  }

  private handlePointerUp(e: PointerEvent): void {
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 8) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.world.clickableTargets, true);
    if (!hits.length) return;

    let node: THREE.Object3D | null = hits[0].object;
    while (node && !node.userData?.interactType) node = node.parent;
    if (!node) return;

    const kind = node.userData.interactType;
    if (kind === 'envelope') this.callbacks.onInteractEnvelope();
    else if (kind === 'balloon') this.callbacks.onInteractBalloon();
    else if (kind === 'boat') this.callbacks.onInteractBoat?.();
    else if (kind === 'easel') this.callbacks.onInteractEasel();
    else if (kind === 'photoFrame') this.callbacks.onInteractPhotoFrame?.(node.userData.photoIndex ?? 0);
    else if (kind === 'character') {
      const charName = node.userData.characterName as 'Emaan' | 'Shehar';
      this.triggerCharacterCelebrate(charName);
      this.callbacks.onInteractCharacter(charName);
    }
  }

  private startLoop(): void {
    this.clock.getDelta();
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += delta;
      this.update(delta);
      this.renderer.render(this.scene, this.camera);
      this.emitCharacterLabels();

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private update(delta: number): void {
    const t = this.elapsed;

    // Gentle clock hands spin toward midnight
    this.world.clockMinuteHand.rotation.z = -t * (this.midnightCelebrationActive ? 0.02 : 0.25);
    this.world.clockHourHand.rotation.z = -0.15;

    // Photo-Globe Ball -> Explodes smoothly into GIANT HEART OF PHOTOS at Midnight!
    const targetExplode = this.midnightCelebrationActive ? 1 : 0;
    this.heartExplosionProgress = THREE.MathUtils.damp(this.heartExplosionProgress, targetExplode, 1.8, delta);
    this.world.photoGlobeGroup.rotation.y = this.midnightCelebrationActive
      ? THREE.MathUtils.damp(this.world.photoGlobeGroup.rotation.y, 0, 2.5, delta)
      : t * 0.22;

    this.world.photoTiles.forEach((tile) => {
      tile.mesh.position.lerpVectors(tile.spherePos, tile.heartPos, this.heartExplosionProgress);
      if (this.heartExplosionProgress > 0.2) {
        tile.mesh.rotation.set(0, 0, 0);
      } else {
        tile.mesh.lookAt(tile.spherePos.clone().multiplyScalar(2));
      }
    });

    // Flip 2026 -> 2027 sign at midnight
    if (this.world.yearFlipGroup.visible) {
      this.yearFlipProgress = THREE.MathUtils.damp(this.yearFlipProgress, 1, 1.1, delta);
      const flipAngle = this.yearFlipProgress * Math.PI;
      this.world.year2026Plane.visible = flipAngle < Math.PI / 2;
      this.world.year2027Plane.visible = flipAngle >= Math.PI / 2;
      this.world.year2026Plane.rotation.x = flipAngle;
      this.world.year2027Plane.rotation.x = flipAngle - Math.PI;
    }

    // Twin sparkler heart pulses
    if (this.world.heartSparksLeft.visible) {
      const s = 1 + Math.sin(t * 3.1) * 0.07;
      this.world.heartSparksLeft.scale.setScalar(s);
      this.world.heartSparksRight.scale.setScalar(s);
    }

    // Glowing Blue & Pink Dance Circles merge together during Dance Mode!
    const mergeGoal = this.danceActive ? 1 : 0;
    this.danceMergeProgress = THREE.MathUtils.damp(this.danceMergeProgress, mergeGoal, 1.6, delta);
    this.world.blueDanceRing.position.x = THREE.MathUtils.lerp(-1.85, -0.58, this.danceMergeProgress);
    this.world.pinkDanceRing.position.x = THREE.MathUtils.lerp(1.85, 0.58, this.danceMergeProgress);
    if (this.danceActive) {
      this.emaan.root.position.x = THREE.MathUtils.damp(this.emaan.root.position.x, -0.58, 1.6, delta);
      this.shehar.root.position.x = THREE.MathUtils.damp(this.shehar.root.position.x, 0.58, 1.6, delta);
    }

    const burstMat = this.world.danceSparkleBurst.material as THREE.PointsMaterial;
    burstMat.opacity = THREE.MathUtils.damp(burstMat.opacity, this.danceActive ? 0.92 : 0, 3.0, delta);
    if (burstMat.opacity > 0.05) {
      this.world.danceSparkleBurst.rotation.y = t * 0.65;
    }

    // Boat gentle ocean bobbing
    this.boatPhase += delta;
    this.world.boatGroup.position.y = -0.42 + Math.sin(t * 1.6) * 0.1;
    this.world.boatGroup.rotation.z = Math.sin(t * 1.1) * 0.04;
    if (this.currentScene === 'boat') {
      this.world.boatGroup.position.x = this.world.boatHomePos.x + Math.sin(t * 0.32) * 3.5;
      this.world.boatGroup.position.z = this.world.boatHomePos.z + Math.cos(t * 0.25) * 2.2;
      if (!this.userControlling) {
        this.cameraGoalTarget.copy(this.world.boatGroup.position).add(new THREE.Vector3(0, 1.1, 0));
      }
    }

    // Campfire flicker
    this.world.campfireFlame.scale.set(1, 0.85 + Math.sin(t * 19) * 0.18, 1);
    this.world.campfireLight.intensity = 13 + Math.sin(t * 17) * 2.5;

    // Hot air balloon flame & ride choreography
    this.world.balloonFlame.scale.set(1, 0.85 + Math.sin(t * 24) * 0.16, 1);
    this.updateBalloonRide(delta);

    // Rising Sky Lanterns
    this.world.skyLanterns.forEach((l) => {
      l.y += l.speed * delta;
      if (l.y > 26) l.y = 3.5;
      l.group.position.set(l.baseX + Math.sin(t * 0.6 + l.phase) * 1.1, l.y, l.baseZ);
    });

    // Sky drawing lifetime
    if (this.skyDrawingTimer > 0) {
      this.skyDrawingTimer -= delta;
      this.world.skyDrawingPlane.position.y = 13.8 + Math.sin(t * 1.2) * 0.4;
      if (this.skyDrawingTimer <= 0 && this.currentScene !== 'draw') {
        this.world.skyDrawingPlane.visible = false;
      }
    }

    // Envelope bob
    this.world.envelopeGroup.position.y = 1.55 + Math.sin(t * 2.0) * 0.18;

    // Clouds & Fireflies
    this.world.clouds.forEach((c) => {
      c.angle += c.speed * delta;
      c.group.position.set(Math.cos(c.angle) * c.radius, c.y, Math.sin(c.angle) * c.radius);
    });
    const ff = this.world.fireflyPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ff.count; i++) {
      let y = ff.getY(i) + delta * 0.28;
      if (y > 15) y = 0.5;
      ff.setY(i, y);
    }
    ff.needsUpdate = true;

    // Dance mode rotating lights
    this.world.danceSpotLights.forEach((light, i) => {
      light.intensity = THREE.MathUtils.damp(light.intensity, this.danceActive || this.midnightCelebrationActive ? 16 : 0, 3.5, delta);
      const a = t * 1.6 + i * 2.1;
      light.position.set(Math.cos(a) * 5, 4.5, Math.sin(a) * 5 + 3);
    });

    this.updateJoystickMovement(delta);
    updateCharacterAnimation(this.emaan, t, delta);
    updateCharacterAnimation(this.shehar, t, delta);

    // Fireworks
    this.fireworkTimer -= delta;
    if (this.fireworkTimer <= 0) {
      if (this.midnightCelebrationActive || this.danceActive) {
        this.spawnFireworkCluster(this.midnightCelebrationActive ? 3 : 2);
        this.fireworkTimer = this.midnightCelebrationActive ? 1.15 : 2.2;
      } else {
        this.spawnFirework(new THREE.Vector3((Math.random() - 0.5) * 34, 15 + Math.random() * 9, -22), Math.random() > 0.5 ? '#F4C97A' : '#FF7A98');
        this.fireworkTimer = 4.4 + Math.random() * 2.4;
      }
    }
    this.updateFireworks(delta);
    this.updateCamera(delta);
    this.controls.update();
  }

  private updateBalloonRide(delta: number): void {
    if (this.balloonPhase === 'boarding') {
      let arrived = 0;
      for (const rig of [this.emaan, this.shehar]) {
        if (rig.root.position.distanceTo(rig.targetPos) > 0.22) {
          _tmpVec3.copy(rig.targetPos).sub(rig.root.position).normalize();
          rig.root.position.addScaledVector(_tmpVec3, delta * 4.2);
          rig.root.rotation.y = Math.atan2(_tmpVec3.x, _tmpVec3.z);
        } else arrived++;
      }
      if (arrived === 2) {
        this.world.balloonBasketAnchor.add(this.emaan.root, this.shehar.root);
        this.emaan.root.position.set(-0.48, 0, 0.05);
        this.shehar.root.position.set(0.48, 0, 0.05);
        this.emaan.isMoving = false;
        this.shehar.isMoving = false;
        this.emaan.action = 'balloon';
        this.shehar.action = 'balloon';
        this.balloonPhase = 'flying';
        audioEngine.playChime(1.15);
      }
    } else if (this.balloonPhase === 'flying') {
      this.balloonAltitude = THREE.MathUtils.damp(this.balloonAltitude, 16, 0.55, delta);
      this.balloonDriftAngle += delta * 0.16;
      const bx = this.world.balloonHomePos.x + Math.sin(this.balloonDriftAngle) * 7 + 8;
      const bz = this.world.balloonHomePos.z + Math.cos(this.balloonDriftAngle) * 5;
      const by = this.world.balloonHomePos.y + this.balloonAltitude + Math.sin(this.elapsed * 1.1) * 0.35;
      this.world.hotAirBalloon.position.set(bx, by, bz);

      if (!this.userControlling) {
        _tmpTarget.set(bx, by + 1.8, bz);
        if (this.balloonCamMode === 'overhead') {
          this.cameraGoalPos.set(bx + 12, by + 16, bz + 16);
          this.cameraGoalTarget.set(0, 2.5, 0);
        } else if (this.balloonCamMode === 'close') {
          this.cameraGoalPos.set(bx + 4.4, by + 2.4, bz + 6.5);
          this.cameraGoalTarget.copy(_tmpTarget);
        } else {
          this.cameraGoalPos.set(bx + 11.5, by + 5.2, bz + 14.5);
          this.cameraGoalTarget.set(bx * 0.45, by - 4.0, bz * 0.45);
        }
        this.hasCameraGoal = true;
      }
    }
  }

  private updateJoystickMovement(delta: number): void {
    const canWalk =
      this.balloonPhase === 'grounded' &&
      this.currentScene !== 'boat' &&
      this.currentScene !== 'opening' &&
      this.currentScene !== 'memories' &&
      this.currentScene !== 'letter' &&
      this.currentScene !== 'draw' &&
      this.currentScene !== 'game';

    if (!canWalk) {
      this.wasMovingByJoystick = false;
      return;
    }

    const inputMag = Math.hypot(this.moveInput.x, this.moveInput.y);
    const leader = this.controlledName === 'Emaan' ? this.emaan : this.shehar;
    const follower = this.controlledName === 'Emaan' ? this.shehar : this.emaan;

    if (inputMag > 0.06) {
      this.wasMovingByJoystick = true;
      // Exit dance circle lock so user can walk freely anywhere
      if (this.danceActive) {
        this.danceActive = false;
      }

      // Compute camera-relative horizontal basis vectors
      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
      _camForward.normalize();
      _camRight.crossVectors(_camForward, _worldUp).normalize();

      // Joystick y is screen-up positive, x is screen-right positive
      _moveDir
        .set(0, 0, 0)
        .addScaledVector(_camRight, this.moveInput.x)
        .addScaledVector(_camForward, this.moveInput.y);
      if (_moveDir.lengthSq() > 0.0001) {
        _moveDir.normalize();
      }

      const speed = 5.4 * Math.min(1, inputMag);
      const nextX = leader.root.position.x + _moveDir.x * speed * delta;
      const nextZ = leader.root.position.z + _moveDir.z * speed * delta;

      // Keep inside circular sandy-beach island (radius 14.2) and outside clock tower base
      let clampedX = nextX;
      let clampedZ = nextZ;
      const distOrigin = Math.hypot(clampedX, clampedZ);
      if (distOrigin > 14.2) {
        clampedX = (clampedX / distOrigin) * 14.2;
        clampedZ = (clampedZ / distOrigin) * 14.2;
      }

      const towerDx = clampedX;
      const towerDz = clampedZ + 2.5;
      const distTower = Math.hypot(towerDx, towerDz);
      if (distTower < 2.95) {
        const pushScale = distTower > 0.01 ? 2.95 / distTower : 1;
        clampedX = towerDx * pushScale;
        clampedZ = towerDz * pushScale - 2.5;
      }

      // Match gentle ground height: stepped plaza near center vs lawn/beach
      const targetY = distTower < 4.5 ? 0.31 : 0.05;
      leader.root.position.set(
        clampedX,
        THREE.MathUtils.damp(leader.root.position.y, targetY, 10, delta),
        clampedZ,
      );

      // Smoothly turn character to face walking direction
      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let yawDiff = targetYaw - leader.root.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      leader.root.rotation.y += yawDiff * Math.min(1, delta * 12);

      leader.action = 'walk';
      leader.actionTimer = 999;

      // Bestie companion happily strolls right behind
      const dx = leader.root.position.x - follower.root.position.x;
      const dz = leader.root.position.z - follower.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.45) {
        const followStep = Math.min(dist - 1.35, speed * 0.92 * delta);
        const fx = follower.root.position.x + (dx / dist) * followStep;
        const fz = follower.root.position.z + (dz / dist) * followStep;
        const fDistTower = Math.hypot(fx, fz + 2.5);
        const fTargetY = fDistTower < 4.5 ? 0.31 : 0.05;
        follower.root.position.set(
          fx,
          THREE.MathUtils.damp(follower.root.position.y, fTargetY, 10, delta),
          fz,
        );
        const fTargetYaw = Math.atan2(dx, dz);
        let fYawDiff = fTargetYaw - follower.root.rotation.y;
        while (fYawDiff > Math.PI) fYawDiff -= Math.PI * 2;
        while (fYawDiff < -Math.PI) fYawDiff += Math.PI * 2;
        follower.root.rotation.y += fYawDiff * Math.min(1, delta * 10);
        follower.action = 'walk';
        follower.actionTimer = 999;
      } else {
        follower.action = 'idle';
      }

      // Gently pan camera focus along with the controlled character when user isn't orbiting
      if (!this.userControlling) {
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, leader.root.position.x, 3.5, delta);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, leader.root.position.z, 3.5, delta);
      }
    } else if (this.wasMovingByJoystick) {
      this.wasMovingByJoystick = false;
      if (leader.action === 'walk') leader.action = 'idle';
      if (follower.action === 'walk') follower.action = 'idle';
    }
  }

  private updateFireworks(delta: number): void {
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += delta;
      if (fw.age >= fw.maxAge) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        (fw.points.material as THREE.Material).dispose();
        this.fireworks.splice(i, 1);
        continue;
      }
      const pAttr = fw.points.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < pAttr.count; j++) {
        pAttr.setXYZ(
          j,
          pAttr.getX(j) + fw.velocities[j * 3] * delta,
          pAttr.getY(j) + fw.velocities[j * 3 + 1] * delta,
          pAttr.getZ(j) + fw.velocities[j * 3 + 2] * delta,
        );
        fw.velocities[j * 3] *= 0.98;
        fw.velocities[j * 3 + 1] = fw.velocities[j * 3 + 1] * 0.98 - 2.6 * delta;
        fw.velocities[j * 3 + 2] *= 0.98;
      }
      pAttr.needsUpdate = true;
      (fw.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - Math.pow(fw.age / fw.maxAge, 2));
    }
  }

  private updateCamera(delta: number): void {
    if (this.currentScene === 'opening' && !this.userControlling) {
      this.openingProgress = Math.min(1, this.openingProgress + delta * 0.14);
      const ease = 1 - Math.pow(1 - this.openingProgress, 3);
      this.camera.position.set(Math.sin(this.elapsed * 0.22) * 2.5 * (1 - ease), THREE.MathUtils.lerp(14, 6.2, ease), THREE.MathUtils.lerp(48, 22, ease));
      this.controls.target.set(0, 6.0, -2.5);
      return;
    }
    if (this.hasCameraGoal) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.cameraGoalPos.x, 2.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.cameraGoalPos.y, 2.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.cameraGoalPos.z, 2.5, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.cameraGoalTarget.x, 2.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.cameraGoalTarget.y, 2.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.cameraGoalTarget.z, 2.5, delta);
      if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.08 && this.balloonPhase !== 'flying' && this.currentScene !== 'boat') {
        this.hasCameraGoal = false;
      }
    }
  }

  private emitCharacterLabels(): void {
    if (!this.callbacks.onLabelsUpdate) return;
    if (this.elapsed - this.lastLabelEmit < 0.04) return;
    this.lastLabelEmit = this.elapsed;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const project = (obj: THREE.Object3D) => {
      obj.getWorldPosition(_projVec);
      _projVec.project(this.camera);
      const visible = _projVec.z < 1 && _projVec.z > -1 && Math.abs(_projVec.x) < 1.05 && Math.abs(_projVec.y) < 1.05;
      return { x: ((_projVec.x + 1) / 2) * w, y: ((-_projVec.y + 1) / 2) * h, visible };
    };
    this.callbacks.onLabelsUpdate({
      emaan: project(this.emaan.labelAnchor),
      shehar: project(this.shehar.labelAnchor),
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    if (this.contextLostTimer) {
      window.clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    window.removeEventListener('resize', this.handleResizeBound);
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
      this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUpBound);
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
    }
    this.controls?.dispose();
    this.world?.disposeList.forEach((d) => d.dispose());
    this.fireworkSprite?.dispose();
    this.fireworks.forEach((fw) => {
      fw.points.geometry.dispose();
      (fw.points.material as THREE.Material).dispose();
    });
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentElement === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
