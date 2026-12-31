import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Download, Eraser, Sparkles, X } from 'lucide-react';
import { EXPERIENCE_CONFIG } from '../config/defaults';
import { audioEngine } from '../utils/audio';

interface HeartCanvasProps {
  onClose: () => void;
  onCanvasUpdated: (canvas: HTMLCanvasElement) => void;
  onLightSky: (canvas: HTMLCanvasElement) => void;
}

const BRUSH_COLORS = [
  { hex: '#FFE3A8', label: 'Warm Gold' },
  { hex: '#FF7EA5', label: 'Soft Rose' },
  { hex: '#7DD3FC', label: 'Starlight Blue' },
  { hex: '#FBF3E4', label: 'Ivory Spark' },
  { hex: '#C4B5FD', label: 'Lavender' },
];

export function HeartCanvas({ onClose, onCanvasUpdated, onLightSky }: HeartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(BRUSH_COLORS[0].hex);
  const [size, setSize] = useState(8);
  const [revealed, setRevealed] = useState(false);

  const resetCanvasSurface = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#070E28');
    grad.addColorStop(1, '#15193B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle starry background specks
    ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
    for (let i = 0; i < 34; i += 1) {
      const sx = ((i * 197) % (canvas.width - 40)) + 20;
      const sy = ((i * 113) % (canvas.height - 40)) + 20;
      const sr = (i % 3 === 0 ? 1.8 : 1.1);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle dashed heart guide
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2 + 12);
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.bezierCurveTo(-138, 12, -138, -98, 0, -28);
    ctx.bezierCurveTo(138, -98, 138, 12, 0, 88);
    ctx.strokeStyle = 'rgba(244, 201, 122, 0.2)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.restore();

    onCanvasUpdated(canvas);
  };

  useEffect(() => {
    resetCanvasSurface();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getCoords = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPosRef.current = getCoords(e);
    setRevealed(false);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCoords(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPosRef.current = null;
    if (canvasRef.current) onCanvasUpdated(canvasRef.current);
  };

  const handleClear = () => {
    setRevealed(false);
    resetCanvasSurface();
    audioEngine.playChime(0.95);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'emaan-shehar-2027-sky-drawing.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    audioEngine.playChime(1.22);
  };

  const handleLightSky = () => {
    setRevealed(true);
    if (canvasRef.current) {
      onCanvasUpdated(canvasRef.current);
      onLightSky(canvasRef.current);
    }
    audioEngine.playEnvelopeOpen();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060918]/72 px-4 pb-24 pt-14">
      <div className="relative flex w-full max-w-xl flex-col items-center rounded-2xl border border-[#7DD3FC]/30 bg-[#0A1028]/95 p-5 shadow-[0_24px_72px_rgba(0,0,0,0.82)] animate-fade-in-up">
        <div className="flex w-full items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFE3A8]">
              {EXPERIENCE_CONFIG.drawHeading}
            </h2>
            <p className="text-xs text-[#E2E8F0]/70">
              Sketch a heart or wish — then send it glowing right into the night sky
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#FBF3E4]/70 hover:bg-white/10 hover:text-[#FBF3E4] cursor-pointer"
            aria-label="Close drawing canvas"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Glowing dark-navy sky drawing surface */}
        <div className="relative mt-4 w-full overflow-hidden rounded-xl border border-[#F4C97A]/35 shadow-[0_0_28px_rgba(56,189,248,0.16)]">
          <canvas
            ref={canvasRef}
            width={640}
            height={420}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="block aspect-[640/420] w-full touch-none cursor-crosshair"
          />

          {revealed && (
            <svg
              viewBox="0 0 640 420"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M320,378 C110,248 92,86 226,64 C282,54 312,98 320,122 C328,98 358,54 414,64 C548,86 530,248 320,378 Z"
                fill="none"
                stroke="#FFE3A8"
                strokeWidth="7"
                className="animate-heart-draw"
                style={{ filter: 'drop-shadow(0 0 14px rgba(244, 201, 122, 0.95))' }}
              />
            </svg>
          )}
        </div>

        {revealed && (
          <p className="font-display mt-3 text-xl italic text-[#FFE3A8] animate-fade-in-up">
            {EXPERIENCE_CONFIG.drawCompleteMessage}
          </p>
        )}

        {/* Brush Controls */}
        <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColor(c.hex)}
                aria-label={c.label}
                title={c.label}
                className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                  color === c.hex
                    ? 'scale-110 border-[#FBF3E4]'
                    : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#FBF3E4]/75">
            <span>Glow</span>
            <input
              type="range"
              min={3}
              max={20}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-24 accent-[#F4C97A]"
            />
          </label>
        </div>

        {/* Actions */}
        <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4C97A]/25 px-3 py-2 text-xs font-medium text-[#FBF3E4]/85 hover:bg-white/10 cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4C97A]/25 px-3 py-2 text-xs font-medium text-[#FBF3E4]/85 hover:bg-white/10 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleLightSky}
            className="inline-flex items-center gap-2 rounded-full border border-[#FFE3A8]/65 bg-[#6B122C] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFE3A8] shadow-[0_0_24px_rgba(244,201,122,0.38)] hover:bg-[#8E1B3A] cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Light up the sky</span>
          </button>
        </div>
      </div>
    </div>
  );
}
