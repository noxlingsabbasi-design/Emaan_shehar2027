import { useEffect, useState } from 'react';
import { RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { EXPERIENCE_CONFIG } from '../config/defaults';
import { audioEngine } from '../utils/audio';

interface StarGameOverlayProps {
  onClose: () => void;
  onWin: () => void;
  onSwitchToQuiz?: () => void;
}

interface FallingStar {
  id: number;
  xPercent: number;
  yPercent: number;
  speed: number;
  size: number;
  caught: boolean;
}

interface SparkleBurst {
  id: number;
  x: number;
  y: number;
}

export function StarGameOverlay({ onClose, onWin, onSwitchToQuiz }: StarGameOverlayProps) {
  const target = EXPERIENCE_CONFIG.gameTarget;
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState<FallingStar[]>([]);
  const [bursts, setBursts] = useState<SparkleBurst[]>([]);
  const [won, setWon] = useState(false);

  // Spawn falling stars gently from the sky
  useEffect(() => {
    if (won) return;
    let nextId = 1;
    const spawn = () => {
      setStars((prev) => {
        if (prev.length >= 12) return prev;
        return [
          ...prev,
          {
            id: nextId++,
            xPercent: 10 + Math.random() * 80,
            yPercent: -6,
            speed: 14 + Math.random() * 11,
            size: 30 + Math.random() * 14,
            caught: false,
          },
        ];
      });
    };
    spawn();
    const spawnTimer = window.setInterval(spawn, 820);
    return () => window.clearInterval(spawnTimer);
  }, [won]);

  // Animate falling positions smoothly
  useEffect(() => {
    if (won) return;
    const tick = window.setInterval(() => {
      setStars((prev) =>
        prev
          .map((s) => ({ ...s, yPercent: s.yPercent + s.speed * 0.05 }))
          .filter((s) => !s.caught && s.yPercent < 96),
      );
    }, 45);
    return () => window.clearInterval(tick);
  }, [won]);

  const handleCatch = (star: FallingStar) => {
    if (won || star.caught) return;
    setStars((prev) => prev.filter((s) => s.id !== star.id));

    const burstId = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id: burstId, x: star.xPercent, y: star.yPercent }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 700);

    setScore((prev) => {
      const next = prev + 1;
      audioEngine.playStarCatch(next);
      if (next >= target) {
        setWon(true);
        onWin();
      }
      return next;
    });
  };

  const handleRestart = () => {
    setScore(0);
    setStars([]);
    setWon(false);
    audioEngine.playChime(1.1);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Top scoreboard */}
      <div className="pointer-events-auto fixed left-1/2 top-16 flex w-[min(92vw,480px)] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#F4C97A]/30 bg-[#140D26]/92 px-4 py-2.5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FFE3A8]">
            {EXPERIENCE_CONFIG.starGameHeading}
          </h2>
          <p className="text-xs text-[#FBF3E4]/65">Tap or click falling stars</p>
        </div>

        <div className="flex items-center gap-2">
          {onSwitchToQuiz && (
            <button
              type="button"
              onClick={onSwitchToQuiz}
              className="rounded-lg border border-[#F4C97A]/25 bg-[#1E143B] px-2.5 py-1 text-[11px] font-medium text-[#FFE3A8] hover:bg-[#2E1E54] cursor-pointer whitespace-nowrap"
            >
              You or me?
            </button>
          )}
          <div className="text-right">
            <span className="font-mono-nums text-lg font-semibold text-[#FFE3A8]">
              {score}
            </span>
            <span className="text-xs text-[#FBF3E4]/60"> / {target}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#F4C97A]/20 p-1.5 text-[#FBF3E4]/75 hover:bg-white/10 cursor-pointer"
            aria-label="Exit mini game"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Falling clickable stars */}
      {!won &&
        stars.map((star) => (
          <button
            key={star.id}
            type="button"
            onClick={() => handleCatch(star)}
            aria-label="Catch falling star"
            style={{
              left: `${star.xPercent}%`,
              top: `${star.yPercent}%`,
              width: `${star.size + 14}px`,
              height: `${star.size + 14}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-auto fixed flex items-center justify-center rounded-full bg-transparent text-[#FFE3A8] transition-transform duration-100 hover:scale-125 active:scale-90 cursor-pointer"
          >
            <Star
              className="fill-[#FFE3A8] text-[#F4C97A]"
              style={{
                width: `${star.size}px`,
                height: `${star.size}px`,
                filter: 'drop-shadow(0 0 12px rgba(255, 227, 168, 0.95))',
              }}
            />
          </button>
        ))}

      {/* Sparkle bursts on catch */}
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
          className="pointer-events-none fixed"
        >
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const tx = Math.cos(rad) * 34;
            const ty = Math.sin(rad) * 34;
            return (
              <span
                key={deg}
                className="animate-star-burst fixed h-2 w-2 rounded-full bg-[#FFE3A8]"
                style={
                  {
                    '--tx': `${tx}px`,
                    '--ty': `${ty}px`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      ))}

      {/* Winning Message */}
      {won && (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-[#090B1A]/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#F4C97A]/40 bg-[#180E2B]/96 p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.82)] animate-pop-bubble">
            <Sparkles className="mx-auto h-9 w-9 text-[#FFE3A8]" />
            <h3 className="font-display mt-3 text-3xl font-semibold text-[#FFE3A8]">
              Starlight Collected!
            </h3>
            <p className="font-display mt-3 text-xl italic leading-relaxed text-[#FBF3E4]">
              &ldquo;{EXPERIENCE_CONFIG.gameCompleteMessage}&rdquo;
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B122C] px-4 py-2.5 text-sm font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#F4C97A]/28 px-4 py-2.5 text-sm font-medium text-[#FBF3E4] hover:bg-white/10 cursor-pointer"
              >
                Back to Island
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
