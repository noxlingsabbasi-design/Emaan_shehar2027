import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Move } from 'lucide-react';

interface VirtualJoystickProps {
  controlled: 'Emaan' | 'Shehar';
  onChangeControlled: (name: 'Emaan' | 'Shehar') => void;
  onMove: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export function VirtualJoystick({
  controlled,
  onChangeControlled,
  onMove,
}: VirtualJoystickProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const emitVector = useCallback(
    (dx: number, dy: number) => {
      const clampedDist = Math.hypot(dx, dy);
      const scale = clampedDist > MAX_RADIUS ? MAX_RADIUS / clampedDist : 1;
      const kx = dx * scale;
      const ky = dy * scale;
      setKnob({ x: kx, y: ky });
      // Convert screen Y (down positive) to world-forward Y (up positive)
      onMove(kx / MAX_RADIUS, -ky / MAX_RADIUS);
    },
    [onMove],
  );

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }, [onMove]);

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    emitVector(clientX - cx, clientY - cy);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    setActive(true);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  // Keyboard WASD / Arrow keys support alongside touch/mouse joystick
  useEffect(() => {
    const updateFromKeys = () => {
      if (pointerIdRef.current !== null) return;
      const keys = keysRef.current;
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;

      if (x === 0 && y === 0) {
        setActive(false);
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      } else {
        const len = Math.hypot(x, y);
        setActive(true);
        emitVector((x / len) * MAX_RADIUS, (y / len) * MAX_RADIUS);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        updateFromKeys();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (keysRef.current.delete(key)) {
        updateFromKeys();
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      resetStick();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      onMove(0, 0);
    };
  }, [emitVector, onMove, resetStick]);

  const isEmaan = controlled === 'Emaan';

  return (
    <div
      className="fixed bottom-24 left-4 sm:bottom-24 sm:left-6 z-30 flex flex-col items-center gap-2 select-none"
      aria-label="Character Movement Joystick"
    >
      {/* Compact Character Switcher Pill */}
      <div className="flex items-center gap-0.5 rounded-full border border-[#F4C97A]/28 bg-[#120C24]/90 p-0.5 shadow-lg">
        {(['Emaan', 'Shehar'] as const).map((name) => {
          const selected = controlled === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onChangeControlled(name)}
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide transition-colors cursor-pointer ${
                selected
                  ? name === 'Emaan'
                    ? 'bg-[#164E63] text-[#E0F2FE]'
                    : 'bg-[#831843] text-[#FCE7F3]'
                  : 'text-[#FBF3E4]/65 hover:text-[#FBF3E4]'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {/* Circular Touch / Drag Joystick Pad */}
      <div
        ref={padRef}
        role="application"
        aria-label={`Drag to walk with ${controlled}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex h-24 w-24 sm:h-28 sm:w-28 touch-none items-center justify-center rounded-full border-2 bg-[#110C26]/78 shadow-[0_12px_34px_rgba(4,4,14,0.72)] transition-colors cursor-grab active:cursor-grabbing ${
          active
            ? isEmaan
              ? 'border-[#7DD3FC]/85 shadow-[0_0_26px_rgba(56,189,248,0.45)]'
              : 'border-[#F9A8D4]/85 shadow-[0_0_26px_rgba(244,114,182,0.45)]'
            : 'border-[#F4C97A]/38'
        }`}
      >
        {/* Subtle Inner Track Ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#F4C97A]/22"
        />

        {/* Delicate Compass Ticks */}
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 h-1.5 w-0.5 rounded-full bg-[#F4C97A]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 h-1.5 w-0.5 rounded-full bg-[#F4C97A]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute left-1.5 h-0.5 w-1.5 rounded-full bg-[#F4C97A]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute right-1.5 h-0.5 w-1.5 rounded-full bg-[#F4C97A]/55" />

        {/* Draggable Glowing Thumb Puck */}
        <div
          className={`pointer-events-none flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 transition-shadow ${
            isEmaan
              ? 'border-[#BAE6FD]/90 bg-gradient-to-br from-[#0284C7] to-[#164E63] text-[#E0F2FE]'
              : 'border-[#FBCFE8]/90 bg-gradient-to-br from-[#DB2777] to-[#831843] text-[#FCE7F3]'
          } ${active ? 'scale-105 shadow-[0_0_18px_rgba(255,227,168,0.55)]' : 'shadow-md'}`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        >
          <Move className="h-4 w-4 opacity-90" />
        </div>
      </div>
    </div>
  );
}
