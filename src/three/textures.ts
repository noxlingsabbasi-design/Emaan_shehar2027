import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#387051';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 44;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = Math.random() > 0.45;
    grad.addColorStop(0, bright ? 'rgba(84, 152, 102, 0.34)' : 'rgba(32, 72, 56, 0.3)');
    grad.addColorStop(1, 'rgba(56, 112, 81, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle =
      Math.random() > 0.5 ? 'rgba(120, 186, 128, 0.25)' : 'rgba(32, 68, 52, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 6);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy, 4, 4);
}

export function createStoneTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9D938B';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(220, 210, 198, 0.22)' : 'rgba(78, 70, 66, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTexture(canvas, anisotropy, 2, 2);
}

export function createClockFaceTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Warm illuminated cream glow dial matching the video's iconic clock tower
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 246);
  bg.addColorStop(0, '#FFFDF4');
  bg.addColorStop(0.75, '#FFF0C2');
  bg.addColorStop(1, '#E6C277');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Outer ornamental rings
  ctx.strokeStyle = '#9E7334';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#C99B4C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Roman numerals & golden tick marks
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5B3E1E';
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const tx = cx + Math.cos(ang) * 165;
    const ty = cy + Math.sin(ang) * 165;
    ctx.font = i % 3 === 0 ? '700 34px Georgia, serif' : '600 24px Georgia, serif';
    ctx.fillText(numerals[i], tx, ty);

    const ix1 = cx + Math.cos(ang) * 195;
    const iy1 = cy + Math.sin(ang) * 195;
    const ix2 = cx + Math.cos(ang) * 218;
    const iy2 = cy + Math.sin(ang) * 218;
    ctx.strokeStyle = '#755326';
    ctx.lineWidth = i % 3 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(ix1, iy1);
    ctx.lineTo(ix2, iy2);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createDanceFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const colors = ['#E84A7F', '#47C4D6', '#F4C97A', '#9A63EB', '#42B883', '#FF785A'];
  const n = 4;
  const sz = 256 / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      ctx.fillStyle = colors[(r * 3 + c) % colors.length];
      ctx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(c * sz + 6, r * sz + 6, sz - 12, 6);
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createPlazaRingTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#DED3C2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle pastel-festive radial ring segments like the reference video!
  const segColors = ['#7CC2E8', '#E9A2B8', '#F2D694', '#A8E0C5', '#C2A8E6', '#F0B694'];
  for (let i = 0; i < 12; i++) {
    const a1 = (i / 12) * Math.PI * 2;
    const a2 = ((i + 1) / 12) * Math.PI * 2;
    ctx.fillStyle = segColors[i % segColors.length];
    ctx.beginPath();
    ctx.arc(cx, cy, 240, a1, a2);
    ctx.arc(cx, cy, 178, a2, a1, true);
    ctx.closePath();
    ctx.fill();
  }

  // Inner pale cream stone center
  ctx.fillStyle = '#ECE4D6';
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 114, 98, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createBalloonStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  // Festive colorful patchwork stripes matching the reference video's iconic hot air balloon!
  const cols = ['#E94B77', '#35A8C2', '#F4C95D', '#8C5CE6', '#4AC492', '#FBF2E1'];
  const rows = 4;
  const colsCount = 12;
  const w = 512 / colsCount;
  const h = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < colsCount; c++) {
      ctx.fillStyle = cols[(c + r * 2) % cols.length];
      ctx.fillRect(c * w, r * h, w + 1, h + 1);
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createSparkleTextTexture(
  text: string,
  anisotropy: number,
  color = '#FFE8B0',
  glow = '#F4C97A',
  fontPx = 118,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft outer sparkle glow
  ctx.shadowColor = glow;
  ctx.shadowBlur = 32;
  ctx.fillStyle = color;
  ctx.font = `700 ${fontPx}px Georgia, serif`;
  ctx.fillText(text, 512, 134);

  // Crisp second pass with bright ivory core
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#FFFDF4';
  ctx.fillText(text, 512, 134);

  // Cute spark dots along text silhouette
  for (let i = 0; i < 48; i++) {
    const x = 140 + Math.random() * 744;
    const y = 78 + Math.random() * 108;
    ctx.fillStyle = i % 2 === 0 ? '#FFE8A3' : '#FFB8D2';
    ctx.beginPath();
    ctx.arc(x, y, 2.2 + Math.random() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createSignTexture(
  text: string,
  subtext: string | null,
  anisotropy: number,
  bgColor = '#2B0C1E',
  textColor = '#FFE3A8',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#F4C97A';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 168);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#F4C97A';
  ctx.shadowBlur = 16;
  ctx.fillStyle = textColor;
  ctx.font = subtext ? '700 84px Georgia, serif' : '700 108px Georgia, serif';
  ctx.fillText(text, 256, subtext ? 84 : 98);

  if (subtext) {
    ctx.shadowBlur = 8;
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillStyle = '#F7CFD6';
    ctx.fillText(subtext, 256, 144);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createSoftGlowSprite(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 252, 232, 1)');
  grad.addColorStop(0.24, 'rgba(255, 224, 152, 0.85)');
  grad.addColorStop(0.55, 'rgba(244, 175, 118, 0.28)');
  grad.addColorStop(1, 'rgba(244, 175, 118, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 6, 18, 0.6)');
  grad.addColorStop(0.55, 'rgba(8, 6, 18, 0.25)');
  grad.addColorStop(1, 'rgba(8, 6, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createDefaultEaselCanvas(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(512, 384);
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#141B40');
  grad.addColorStop(1, '#2D143B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.save();
  ctx.translate(256, 182);
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.bezierCurveTo(-110, 8, -110, -82, 0, -24);
  ctx.bezierCurveTo(110, -82, 110, 8, 0, 74);
  ctx.strokeStyle = '#FFE8B0';
  ctx.shadowColor = '#F4C97A';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE3A8';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Draw in the sky', 256, 326);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture };
}

export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#0B102E') },
      uMidColor: { value: new THREE.Color('#182154') },
      uHorizonColor: { value: new THREE.Color('#2B2660') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(-0.22, 0.16, h);
        float t2 = smoothstep(0.08, 0.72, h);
        vec3 col = mix(uHorizonColor, uMidColor, t1);
        col = mix(col, uTopColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createHeartGeometry(scale = 1, depth = 0.4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -1.05 * scale);
  shape.bezierCurveTo(
    -1.65 * scale, -0.15 * scale,
    -1.55 * scale, 1.25 * scale,
    0, 0.42 * scale,
  );
  shape.bezierCurveTo(
    1.55 * scale, 1.25 * scale,
    1.65 * scale, -0.15 * scale,
    0, -1.05 * scale,
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth * scale,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.12 * scale,
    bevelThickness: 0.12 * scale,
  });
  geo.center();
  return geo;
}
