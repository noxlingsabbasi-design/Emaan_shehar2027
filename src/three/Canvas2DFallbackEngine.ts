import type {
  BalloonCameraMode,
  CharacterAction,
  SceneEngine,
  SceneId,
  WorldCallbacks,
} from '../types/experience';
import { audioEngine } from '../utils/audio';
import { isMobileBrowser } from '../utils/webgl';

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  age: number;
  maxAge: number;
  size: number;
}

interface Character2D {
  name: 'Emaan' | 'Shehar';
  x: number;
  y: number;
  action: CharacterAction;
  timer: number;
  hitBounds: { x: number; y: number; w: number; h: number };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function damp(curr: number, goal: number, lambda: number, dt: number): number {
  return curr + (goal - curr) * (1 - Math.exp(-lambda * dt));
}

function traceHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.65);
  ctx.bezierCurveTo(cx - size * 1.15, cy - size * 0.05, cx - size * 1.05, cy - size * 0.95, cx, cy - size * 0.35);
  ctx.bezierCurveTo(cx + size * 1.05, cy - size * 0.95, cx + size * 1.15, cy - size * 0.05, cx, cy + size * 0.65);
  ctx.closePath();
}

export class Canvas2DFallbackEngine implements SceneEngine {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private isMobile = isMobileBrowser();

  private width = 1;
  private height = 1;
  private dpr = 1;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  private currentScene: SceneId = 'opening';
  private camX = 0;
  private camY = 0;
  private camZoom = 0.72;
  private goalCamX = 0;
  private goalCamY = 0;
  private goalCamZoom = 1;

  private midnightActive = false;
  private heartExplosion = 0; // 0 = sphere atop clock tower, 1 = giant heart of photos!
  private yearFlip = 0; // 0 = 2026, 1 = 2027
  private danceActive = false;
  private danceMerge = 0;
  private balloonAltitude = 0;
  private balloonCamMode: BalloonCameraMode = 'cinematic';
  private envelopeOpen = false;
  private skyDrawingTimer = 0;
  private skyDrawingImg: HTMLCanvasElement;
  private moveInput = { x: 0, y: 0 };
  private controlledName: 'Emaan' | 'Shehar' = 'Shehar';
  private wasMovingByJoystick = false;

  private particles: FireworkParticle[] = [];
  private fireworkTimer = 1.6;
  private stars: Array<{ x: number; y: number; r: number; p: number; c: string }> = [];
  private lanterns: Array<{ x: number; y: number; speed: number; p: number }> = [];
  private photoImgs: HTMLImageElement[] = [];

  private emaan: Character2D = {
    name: 'Emaan', x: -38, y: 42, action: 'holdHands', timer: 0, hitBounds: { x: 0, y: 0, w: 46, h: 88 },
  };
  private shehar: Character2D = {
    name: 'Shehar', x: 38, y: 42, action: 'holdHands', timer: 0, hitBounds: { x: 0, y: 0, w: 46, h: 88 },
  };

  private envelopeBounds = { x: 0, y: 0, r: 40 };
  private balloonBounds = { x: 0, y: 0, r: 72 };
  private boatBounds = { x: 0, y: 0, r: 64 };
  private lastLabelEmit = 0;

  private onResizeBound: () => void;
  private onPointerUpBound: (e: PointerEvent) => void;

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    this.container.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;

    this.skyDrawingImg = document.createElement('canvas');
    this.skyDrawingImg.width = 640;
    this.skyDrawingImg.height = 420;

    for (let i = 0; i < (this.isMobile ? 95 : 145); i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        r: 0.9 + Math.random() * 2,
        p: Math.random() * Math.PI * 2,
        c: ['#FFF8E4', '#F4C97A', '#E3C8FF', '#FFD2E2'][i % 4],
      });
    }
    for (let i = 0; i < 14; i++) {
      this.lanterns.push({
        x: (Math.random() - 0.5) * 680,
        y: -250 + Math.random() * 320,
        speed: 14 + Math.random() * 14,
        p: Math.random() * Math.PI * 2,
      });
    }

    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    window.addEventListener('resize', this.onResizeBound);
    this.canvas.addEventListener('pointerup', this.onPointerUpBound);

    this.handleResize();
    this.callbacks.onReady();
    this.lastTime = performance.now();
    this.startLoop();
  }

  public setMemoryPhotoUrls(urls: string[]): void {
    this.photoImgs = urls.slice(0, 12).map((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      return img;
    });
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

  private handleResize(): void {
    this.width = Math.max(1, this.container.clientWidth || window.innerWidth);
    this.height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.dpr = this.isMobile ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  private getBaseScale(): number {
    return clamp(Math.min(this.width / 820, this.height / 580), 0.44, 1.32);
  }

  private worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const s = this.getBaseScale() * this.camZoom;
    return {
      x: this.width * 0.5 + (wx - this.camX) * s,
      y: this.height * 0.56 + (wy - this.camY) * s,
    };
  }

  private handlePointerUp(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    for (const c of [this.emaan, this.shehar]) {
      const b = c.hitBounds;
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        this.triggerCharacterCelebrate(c.name);
        this.callbacks.onInteractCharacter(c.name);
        return;
      }
    }
    if (Math.hypot(px - this.envelopeBounds.x, py - this.envelopeBounds.y) <= this.envelopeBounds.r) {
      this.callbacks.onInteractEnvelope();
    } else if (Math.hypot(px - this.balloonBounds.x, py - this.balloonBounds.y) <= this.balloonBounds.r) {
      this.callbacks.onInteractBalloon();
    } else if (Math.hypot(px - this.boatBounds.x, py - this.boatBounds.y) <= this.boatBounds.r) {
      this.callbacks.onInteractBoat?.();
    }
  }

  public setScene(sceneId: SceneId): void {
    this.currentScene = sceneId;
    this.danceActive = sceneId === 'dance';
    if (sceneId !== 'countdown' && sceneId !== 'finale') {
      this.midnightActive = false;
    }
    if (sceneId === 'finale') {
      this.midnightActive = true;
      this.heartExplosion = 1;
      this.yearFlip = 1;
    }
    if (sceneId === 'balloon') {
      this.balloonAltitude = 0;
      this.emaan.action = 'balloon';
      this.shehar.action = 'balloon';
      this.goalCamX = -110;
      this.goalCamY = -95;
      this.goalCamZoom = 0.96;
    } else if (sceneId === 'boat') {
      this.emaan.action = 'boat';
      this.shehar.action = 'boat';
      this.goalCamX = -265;
      this.goalCamY = 48;
      this.goalCamZoom = 1.48;
    } else if (sceneId === 'pier' || sceneId === 'letter') {
      this.goalCamX = 250;
      this.goalCamY = 26;
      this.goalCamZoom = 1.38;
    } else if (sceneId === 'campfire') {
      this.emaan.action = 'sit';
      this.shehar.action = 'sit';
      this.goalCamX = 165;
      this.goalCamY = 38;
      this.goalCamZoom = 1.35;
    } else if (sceneId === 'dance') {
      this.emaan.action = 'dance';
      this.shehar.action = 'dance';
      this.goalCamX = 0;
      this.goalCamY = 18;
      this.goalCamZoom = 1.36;
      audioEngine.playCelebrationFanfare();
    } else if (sceneId === 'countdown') {
      this.emaan.action = 'holdHands';
      this.shehar.action = 'holdHands';
      this.goalCamX = 0;
      this.goalCamY = -72;
      this.goalCamZoom = 1.06;
    } else if (sceneId === 'lanterns' || sceneId === 'draw') {
      this.emaan.action = 'holdHands';
      this.shehar.action = 'holdHands';
      this.goalCamX = 0;
      this.goalCamY = -75;
      this.goalCamZoom = 1.02;
    } else {
      this.emaan.action = 'holdHands';
      this.shehar.action = 'holdHands';
      this.goalCamX = 0;
      this.goalCamY = -28;
      this.goalCamZoom = 1.0;
    }
  }

  public startBalloonRide(): void { this.setScene('balloon'); }
  public setBalloonCameraMode(mode: BalloonCameraMode): void { this.balloonCamMode = mode; }

  public triggerCharacterAction(action: CharacterAction): void {
    this.emaan.action = action;
    this.shehar.action = action;
    this.emaan.timer = action === 'jump' || action === 'wave' || action === 'turn' ? 2.2 : 999;
    this.shehar.timer = this.emaan.timer;
  }

  public triggerCharacterCelebrate(name: 'Emaan' | 'Shehar'): void {
    const c = name === 'Emaan' ? this.emaan : this.shehar;
    c.action = 'jump';
    c.timer = 1.8;
    this.spawnFirework(name === 'Emaan' ? -80 : 80, -155, name === 'Emaan' ? '#5CE1FF' : '#FF75B5', false);
  }

  public setCountdownNumber(num: number | null): void {
    if (num !== null && num > 0 && num <= 5) {
      this.spawnFirework((Math.random() - 0.5) * 420, -170, '#FFE3A8', false);
      audioEngine.playChime(1.0 + (6 - num) * 0.08);
    }
  }

  public triggerMidnightCelebration(): void {
    this.midnightActive = true;
    this.heartExplosion = 0.05;
    this.yearFlip = 0;
    this.emaan.action = 'celebrate';
    this.shehar.action = 'celebrate';
    this.spawnFireworkCluster(5);
    audioEngine.playCelebrationFanfare();
  }

  public setEnvelopeOpenVisual(open: boolean): void { this.envelopeOpen = open; }
  public updateEaselCanvas(_c: HTMLCanvasElement): void { /* synced on draw */ }

  public triggerSkyDrawing(sourceCanvas: HTMLCanvasElement): void {
    const c = this.skyDrawingImg.getContext('2d');
    if (c) {
      c.clearRect(0, 0, 640, 420);
      c.drawImage(sourceCanvas, 0, 0, 640, 420);
    }
    this.skyDrawingTimer = 14;
    this.spawnHeartFireworkBurst();
    audioEngine.playEnvelopeOpen();
  }

  public spawnHeartFireworkBurst(): void { this.spawnFirework(0, -185, '#FF7CA5', true); }

  public spawnFireworkCluster(count = 3): void {
    const pal = ['#FFD27A', '#FF75A5', '#82C8FF', '#FFE8C2', '#C28EFF'];
    for (let i = 0; i < count; i++) {
      this.spawnFirework((Math.random() - 0.5) * 480, -155 - Math.random() * 110, pal[i % pal.length], i === 0);
    }
  }

  private spawnFirework(x: number, y: number, color: string, heartShape: boolean): void {
    if (this.particles.length > (this.isMobile ? 160 : 280)) return;
    const count = heartShape ? 38 : 26;
    for (let i = 0; i < count; i++) {
      let vx = 0;
      let vy = 0;
      if (heartShape) {
        const t = (i / count) * Math.PI * 2;
        vx = 16 * Math.pow(Math.sin(t), 3) * 4.5;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4.5;
      } else {
        const a = (i / count) * Math.PI * 2;
        const sp = 55 + Math.random() * 85;
        vx = Math.cos(a) * sp;
        vy = Math.sin(a) * sp;
      }
      this.particles.push({ x, y, vx, vy, color, age: 0, maxAge: 1.5, size: 3.1 });
    }
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = clamp((now - this.lastTime) / 1000, 0.001, 0.05);
      this.lastTime = now;
      this.elapsed += dt;
      this.update(dt);
      this.render();
      this.emitLabels();
      this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.camX = damp(this.camX, this.goalCamX, 3.0, dt);
    this.camY = damp(this.camY, this.goalCamY, 3.0, dt);
    this.camZoom = damp(this.camZoom, this.goalCamZoom, 3.0, dt);

    this.heartExplosion = damp(this.heartExplosion, this.midnightActive ? 1 : 0, 1.8, dt);
    if (this.midnightActive) this.yearFlip = damp(this.yearFlip, 1, 1.1, dt);
    this.danceMerge = damp(this.danceMerge, this.danceActive ? 1 : 0, 1.6, dt);

    if (this.currentScene === 'balloon') {
      this.balloonAltitude = damp(this.balloonAltitude, 155, 0.7, dt);
      if (this.balloonCamMode === 'overhead') this.goalCamZoom = 0.78;
      else if (this.balloonCamMode === 'close') this.goalCamZoom = 1.4;
      else this.goalCamZoom = 0.96;
    } else {
      this.balloonAltitude = damp(this.balloonAltitude, 0, 1.5, dt);
    }

    if (this.skyDrawingTimer > 0) this.skyDrawingTimer -= dt;

    for (const l of this.lanterns) {
      l.y -= l.speed * dt;
      if (l.y < -310) l.y = 80;
    }

    for (const c of [this.emaan, this.shehar]) {
      if (c.timer > 0 && c.timer < 500) {
        c.timer -= dt;
        if (c.timer <= 0) c.action = 'holdHands';
      }
    }

    // Joystick free-roaming on the 2D island with companion follow
    const canWalk =
      this.currentScene !== 'opening' &&
      this.currentScene !== 'balloon' &&
      this.currentScene !== 'boat' &&
      this.currentScene !== 'memories' &&
      this.currentScene !== 'letter' &&
      this.currentScene !== 'draw' &&
      this.currentScene !== 'game';

    const inputMag = Math.hypot(this.moveInput.x, this.moveInput.y);
    const leader = this.controlledName === 'Emaan' ? this.emaan : this.shehar;
    const follower = this.controlledName === 'Emaan' ? this.shehar : this.emaan;

    if (canWalk && inputMag > 0.06) {
      this.wasMovingByJoystick = true;
      const speed = 135 * Math.min(1, inputMag);
      let nx = leader.x + (this.moveInput.x / inputMag) * speed * dt;
      let ny = leader.y - (this.moveInput.y / inputMag) * speed * 0.62 * dt;
      // Keep inside elliptical beach boundary
      const ex = nx / 215;
      const ey = (ny - 42) / 96;
      const eDist = Math.hypot(ex, ey);
      if (eDist > 1) {
        nx = (ex / eDist) * 215;
        ny = 42 + (ey / eDist) * 96;
      }
      leader.x = nx;
      leader.y = ny;
      leader.action = 'walk';
      leader.timer = 999;

      const dx = leader.x - follower.x;
      const dy = leader.y - follower.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 56) {
        const step = Math.min(dist - 50, speed * 0.9 * dt);
        follower.x += (dx / dist) * step;
        follower.y += (dy / dist) * step;
        follower.action = 'walk';
        follower.timer = 999;
      } else {
        follower.action = 'idle';
      }

      this.goalCamX = clamp(leader.x * 0.45, -135, 135);
      this.goalCamY = clamp(leader.y - 36, -65, 58);
    } else if (this.wasMovingByJoystick) {
      this.wasMovingByJoystick = false;
      if (leader.action === 'walk') leader.action = 'idle';
      if (follower.action === 'walk') follower.action = 'idle';
    }

    this.fireworkTimer -= dt;
    if (this.fireworkTimer <= 0) {
      this.spawnFireworkCluster(this.midnightActive ? 2 : 1);
      this.fireworkTimer = this.midnightActive ? 1.5 : 3.6;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const t = this.elapsed;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Night sky gradient matching video
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, '#0B102E');
    sky.addColorStop(0.55, '#182154');
    sky.addColorStop(1, '#26245B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Stars
    for (const s of this.stars) {
      ctx.globalAlpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.p));
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Moon
    const mx = this.width * 0.2;
    const my = this.height * 0.18;
    const mr = 32;
    const mg = ctx.createRadialGradient(mx, my, 8, mx, my, mr * 3.4);
    mg.addColorStop(0, 'rgba(255,244,200,0.45)');
    mg.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6D8';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Midnight Blue Ocean horizon band
    const oceanY = this.height * 0.54;
    const oceanGrad = ctx.createLinearGradient(0, oceanY, 0, this.height);
    oceanGrad.addColorStop(0, '#132864');
    oceanGrad.addColorStop(1, '#091538');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, oceanY, this.width, this.height - oceanY);

    const scale = this.getBaseScale() * this.camZoom;
    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.56);
    ctx.scale(scale, scale);
    ctx.translate(-this.camX, -this.camY);

    // Rising Sky Lanterns
    for (const l of this.lanterns) {
      const lx = l.x + Math.sin(t + l.p) * 10;
      ctx.fillStyle = '#FFD990';
      ctx.fillRect(lx - 6, l.y - 9, 12, 16);
      ctx.fillStyle = 'rgba(255, 224, 140, 0.26)';
      ctx.beginPath();
      ctx.arc(lx, l.y, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fireworks
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.maxAge);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sandy beach + lush green circular island
    ctx.fillStyle = '#D4B992';
    ctx.beginPath();
    ctx.ellipse(0, 46, 336, 98, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#387051';
    ctx.beginPath();
    ctx.ellipse(0, 38, 305, 84, 0, 0, Math.PI * 2);
    ctx.fill();

    // Radial pastel stepped plaza
    ctx.fillStyle = '#DED3C2';
    ctx.beginPath();
    ctx.ellipse(0, 36, 118, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7CC2E8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 36, 92, 26, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cobblestone pathway
    ctx.fillStyle = '#B8AFA4';
    ctx.fillRect(-34, 48, 68, 72);

    // Balloon arch behind clock tower at midnight
    if (this.midnightActive) {
      const aCols = ['#E94B77', '#F4C95D', '#2A9D8F', '#FBF2E1', '#8C5CE6', '#D62839'];
      for (let i = 0; i <= 16; i++) {
        const ang = Math.PI * (1 - i / 16);
        const bx = Math.cos(ang) * 190;
        const by = -Math.sin(ang) * 165 + 22;
        ctx.fillStyle = aCols[i % aCols.length];
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sparkling Emaan ♡ Shehar names in sky!
      ctx.fillStyle = '#FFEFF5';
      ctx.font = '700 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#FF85B3';
      ctx.shadowBlur = 16;
      ctx.fillText('Emaan ♡ Shehar', 0, -225);
      ctx.shadowBlur = 0;

      // Twin sparkling hearts
      traceHeart(ctx, -185, -110, 32);
      ctx.strokeStyle = '#FF9EBB';
      ctx.lineWidth = 3;
      ctx.stroke();
      traceHeart(ctx, 185, -110, 32);
      ctx.strokeStyle = '#FFE0A3';
      ctx.stroke();
    }

    // Sunrise Pier + crimson airmail envelope on right
    ctx.fillStyle = '#8A5C3B';
    ctx.fillRect(190, 26, 155, 16);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#FFF0C2';
      ctx.beginPath();
      ctx.arc(215 + i * 38, 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floating envelope on pier
    const envY = 6 + Math.sin(t * 2) * 5;
    ctx.fillStyle = '#D6455D';
    ctx.fillRect(268, envY, 44, 28);
    ctx.strokeStyle = '#F5E5CE';
    ctx.lineWidth = 2;
    ctx.strokeRect(268, envY, 44, 28);
    if (this.envelopeOpen) {
      ctx.fillStyle = '#F5E5CE';
      ctx.beginPath();
      ctx.moveTo(268, envY);
      ctx.lineTo(312, envY);
      ctx.lineTo(290, envY - 18);
      ctx.closePath();
      ctx.fill();
    }

    // Cozy Campfire + sitting log on right foreground
    ctx.fillStyle = '#FFAB4C';
    ctx.beginPath();
    ctx.arc(165, 42, 12 + Math.sin(t * 16) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6E452A';
    ctx.fillRect(138, 56, 54, 12);

    // Central Clock Tower!
    ctx.fillStyle = '#ECE3D2';
    ctx.fillRect(-38, -76, 76, 112);
    ctx.fillStyle = '#1F6C68';
    ctx.beginPath();
    ctx.moveTo(-46, -76);
    ctx.lineTo(0, -112);
    ctx.lineTo(46, -76);
    ctx.closePath();
    ctx.fill();
    // Glowing Roman clock face
    ctx.fillStyle = '#FFF4CC';
    ctx.strokeStyle = '#C99B4C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -34, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#4A2B18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -52);
    ctx.moveTo(0, -34);
    ctx.lineTo(Math.cos(t * 0.5) * 14, -34 + Math.sin(t * 0.5) * 14);
    ctx.stroke();

    // Photo-Globe Ball -> Explodes into Giant Photo Heart!
    const tileCount = 14;
    for (let i = 0; i < tileCount; i++) {
      const a = (i / tileCount) * Math.PI * 2;
      const sx = Math.cos(a + t * 0.3) * 32;
      const sy = -132 + Math.sin(a * 2) * 18;
      const hx = 16 * Math.pow(Math.sin(a), 3) * 6.8;
      const hy = -90 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a)) * 6.8;
      const px = sx + (hx - sx) * this.heartExplosion;
      const py = sy + (hy - sy) * this.heartExplosion;

      ctx.fillStyle = '#FAF3E7';
      ctx.fillRect(px - 14, py - 16, 28, 32);
      const img = this.photoImgs[i % Math.max(1, this.photoImgs.length)];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, px - 12, py - 14, 24, 22);
      } else {
        ctx.fillStyle = '#941F3F';
        ctx.fillRect(px - 12, py - 14, 24, 22);
      }
    }

    // 2026 -> 2027 flip text at midnight
    if (this.midnightActive) {
      ctx.fillStyle = '#FFF5D0';
      ctx.font = '700 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.yearFlip < 0.5 ? '2026' : '2027', 0, -175);
    }

    // Sky Heart Drawing overlay
    if (this.skyDrawingTimer > 0) {
      ctx.drawImage(this.skyDrawingImg, -155, -260, 310, 200);
    }

    // Glowing Blue & Pink Dance Light Circles
    const bxOff = -46 + this.danceMerge * 24;
    const pxOff = 46 - this.danceMerge * 24;
    ctx.strokeStyle = '#5CE1FF';
    ctx.fillStyle = 'rgba(92,225,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(bxOff, 46, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FF75B5';
    ctx.fillStyle = 'rgba(255,117,181,0.22)';
    ctx.beginPath();
    ctx.ellipse(pxOff, 46, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute Chibi Characters Emaan & Shehar
    this.emaan.x = bxOff;
    this.shehar.x = pxOff;
    if (this.currentScene !== 'boat' && this.currentScene !== 'balloon') {
      this.drawChibi(ctx, this.emaan, t);
      this.drawChibi(ctx, this.shehar, t);
    }

    // Hot Air Balloon on left
    const balX = -175 + Math.sin(t * 0.4) * (this.currentScene === 'balloon' ? 65 : 0);
    const balY = -20 - this.balloonAltitude + Math.sin(t * 1.4) * 6;
    this.drawHotAirBalloon(ctx, balX, balY);

    // Lantern-Lit Teal Boat on left ocean
    const boatX = -265 + Math.sin(t * 0.5) * 14;
    const boatY = 54 + Math.sin(t * 1.6) * 4;
    this.drawBoat(ctx, boatX, boatY);

    ctx.restore();

    const envS = this.worldToScreen(290, envY + 14);
    this.envelopeBounds = { x: envS.x, y: envS.y, r: 42 * scale };
    const balS = this.worldToScreen(balX, balY - 70);
    this.balloonBounds = { x: balS.x, y: balS.y, r: 78 * scale };
    const boatS = this.worldToScreen(boatX, boatY);
    this.boatBounds = { x: boatS.x, y: boatS.y, r: 68 * scale };

    ctx.restore();
  }

  private drawChibi(ctx: CanvasRenderingContext2D, c: Character2D, t: number): void {
    const isEmaan = c.name === 'Emaan';
    const bounce = c.action === 'jump' || c.action === 'celebrate'
      ? -Math.abs(Math.sin(t * 8.5)) * 22
      : c.action === 'dance'
        ? -Math.abs(Math.sin(t * 6.5)) * 11
        : c.action === 'walk'
          ? -Math.abs(Math.sin(t * 10.5)) * 7
          : Math.sin(t * 2.5 + (isEmaan ? 0 : 1.5)) * 2;

    ctx.save();
    ctx.translate(c.x, c.y + bounce);

    // Coat
    ctx.fillStyle = isEmaan ? '#C9A992' : '#0F766E';
    ctx.fillRect(-13, -36, 26, 30);
    // Scarf
    ctx.fillStyle = isEmaan ? '#9F4660' : '#D9B17C';
    ctx.fillRect(-14, -39, 28, 7);
    // Oversized chibi head
    ctx.fillStyle = '#F7D2BB';
    ctx.beginPath();
    ctx.arc(0, -54, 18, 0, Math.PI * 2);
    ctx.fill();
    // Hair & pink knit beanie for Emaan / fluffy dark hair for Shehar
    ctx.fillStyle = isEmaan ? '#3E2520' : '#2D1D1A';
    ctx.beginPath();
    ctx.arc(0, -58, 19, Math.PI, 0);
    ctx.fill();
    if (isEmaan) {
      ctx.fillStyle = '#D46E8C';
      ctx.beginPath();
      ctx.arc(0, -64, 17, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#E28BA3';
      ctx.beginPath();
      ctx.arc(0, -82, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eyes
    ctx.fillStyle = '#1A111D';
    ctx.fillRect(-7, -55, 4, 5);
    ctx.fillRect(3, -55, 4, 5);
    ctx.restore();

    const s = this.getBaseScale() * this.camZoom;
    const p = this.worldToScreen(c.x, c.y - 36);
    c.hitBounds = { x: p.x - 24 * s, y: p.y - 46 * s, w: 48 * s, h: 86 * s };
  }

  private drawHotAirBalloon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#8C5A34';
    ctx.fillRect(-20, -4, 40, 22);
    const cols = ['#E94B77', '#35A8C2', '#F4C95D', '#8C5CE6', '#4AC492'];
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -78, 48, 0, Math.PI * 2);
    ctx.clip();
    cols.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(-50 + i * 20, -130, 22, 110);
    });
    ctx.restore();
    ctx.restore();
  }

  private drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#176E76';
    ctx.beginPath();
    ctx.moveTo(-48, -6);
    ctx.lineTo(48, -6);
    ctx.lineTo(32, 18);
    ctx.lineTo(-32, 18);
    ctx.closePath();
    ctx.fill();
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = '#FFF0C2';
      ctx.beginPath();
      ctx.arc(i * 12, -26, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.currentScene === 'boat') {
      ctx.fillStyle = '#D46E8C';
      ctx.beginPath();
      ctx.arc(-10, -18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.arc(10, -18, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private emitLabels(): void {
    if (!this.callbacks.onLabelsUpdate || this.elapsed - this.lastLabelEmit < 0.05) return;
    this.lastLabelEmit = this.elapsed;
    const ep = this.worldToScreen(this.emaan.x, this.emaan.y - 90);
    const sp = this.worldToScreen(this.shehar.x, this.shehar.y - 84);
    this.callbacks.onLabelsUpdate({
      emaan: { x: ep.x, y: ep.y, visible: true },
      shehar: { x: sp.x, y: sp.y, visible: true },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.onResizeBound);
    this.canvas.removeEventListener('pointerup', this.onPointerUpBound);
    if (this.canvas.parentElement === this.container) this.container.removeChild(this.canvas);
  }
}
