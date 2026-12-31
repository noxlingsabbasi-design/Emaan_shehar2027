import { useEffect, useRef, useState } from 'react';
import { PartyPopper, Sparkles } from 'lucide-react';
import { EXPERIENCE_CONFIG } from '../config/defaults';
import { audioEngine } from '../utils/audio';

interface CountdownOverlayProps {
  onCountdownTick?: (num: number | null) => void;
  onCelebrateMidnight: () => void;
  onGoToFinale: () => void;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function getCountdownParts(): TimeParts {
  const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, reached: false };
}

export function CountdownOverlay({
  onCountdownTick,
  onCelebrateMidnight,
  onGoToFinale,
}: CountdownOverlayProps) {
  const [parts, setParts] = useState<TimeParts>(() => getCountdownParts());
  const [dropNumber, setDropNumber] = useState<number | null>(null);
  const [celebrating, setCelebrating] = useState(() => getCountdownParts().reached);
  const dropTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getCountdownParts();
      setParts(next);
      if (next.reached && !celebrating && dropNumber === null) {
        setCelebrating(true);
        onCountdownTick?.(null);
        onCelebrateMidnight();
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrating, dropNumber]);

  useEffect(() => {
    return () => {
      if (dropTimerRef.current) window.clearTimeout(dropTimerRef.current);
      onCountdownTick?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runFiveSecondDrop = (n: number) => {
    setDropNumber(n);
    onCountdownTick?.(n);
    audioEngine.playChime(0.95 + (5 - n) * 0.12);

    if (n <= 1) {
      dropTimerRef.current = window.setTimeout(() => {
        setDropNumber(null);
        onCountdownTick?.(null);
        setCelebrating(true);
        onCelebrateMidnight();
        audioEngine.playEnvelopeOpen();
      }, 950);
    } else {
      dropTimerRef.current = window.setTimeout(() => {
        runFiveSecondDrop(n - 1);
      }, 950);
    }
  };

  const handleStartDrop = () => {
    if (dropNumber !== null) return;
    runFiveSecondDrop(5);
  };

  const units = [
    { label: 'Days', value: parts.days },
    { label: 'Hours', value: parts.hours },
    { label: 'Minutes', value: parts.minutes },
    { label: 'Seconds', value: parts.seconds },
  ];

  return (
    <div className="pointer-events-none fixed left-1/2 top-16 z-20 flex w-[min(94vw,660px)] -translate-x-1/2 flex-col items-center text-center">
      {dropNumber !== null ? (
        <div className="mt-6 flex flex-col items-center animate-pop-bubble">
          <p className="text-xs font-medium tracking-[0.26em] text-[#FFE3A8]/90 uppercase">
            Photo-Globe Ball Drop
          </p>
          <span
            key={dropNumber}
            className="font-mono-nums mt-2 text-8xl sm:text-9xl font-bold text-[#FFE3A8] animate-pop-bubble"
            style={{
              textShadow:
                '0 0 42px rgba(244, 201, 122, 0.85), 0 0 80px rgba(244, 114, 182, 0.5)',
            }}
          >
            {dropNumber}
          </span>
        </div>
      ) : !celebrating ? (
        <div className="pointer-events-auto w-full rounded-2xl border border-[#F4C97A]/32 bg-[#110C26]/88 px-5 py-6 shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
          <p className="text-xs tracking-[0.2em] text-[#F4C97A]/85">
            January 1, 2027 · Local Time
          </p>
          <h2 className="font-display mt-1 text-3xl sm:text-4xl font-semibold text-[#FBF3E4]">
            {EXPERIENCE_CONFIG.countdownHeading}
          </h2>

          <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-4">
            {units.map((u) => (
              <div
                key={u.label}
                className="flex flex-col items-center rounded-xl border border-[#F4C97A]/22 bg-[#1E1238]/88 py-3"
              >
                <span className="font-mono-nums text-2xl sm:text-4xl font-medium text-[#FFE3A8]">
                  {String(u.value).padStart(2, '0')}
                </span>
                <span className="mt-1 text-[11px] tracking-wide text-[#FBF3E4]/65">
                  {u.label}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleStartDrop}
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#F4C97A]/60 bg-[#6B122C] px-6 py-2.5 text-sm font-medium text-[#FFE3A8] shadow-[0_0_24px_rgba(244,201,122,0.28)] hover:bg-[#8E1B3A] cursor-pointer"
          >
            <PartyPopper className="h-4 w-4" />
            <span>Start 5-Second Midnight Drop</span>
          </button>
        </div>
      ) : (
        <div className="pointer-events-auto flex flex-col items-center animate-fade-in-up">
          <p
            className="font-display text-4xl sm:text-6xl font-semibold tracking-wide text-[#FFE3A8]"
            style={{
              textShadow: '0 0 36px rgba(244,201,122,0.7), 0 4px 18px rgba(9,11,26,0.92)',
            }}
          >
            {EXPERIENCE_CONFIG.midnightMainMessage}
          </p>
          <p
            className="font-display mt-2 max-w-xl text-xl sm:text-2xl italic text-[#FBF3E4]"
            style={{ textShadow: '0 2px 16px rgba(9,11,26,0.95)' }}
          >
            {EXPERIENCE_CONFIG.midnightSubMessage}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleStartDrop}
              className="rounded-full border border-[#F4C97A]/35 bg-[#191133]/90 px-5 py-2.5 text-xs font-medium text-[#FBF3E4] hover:border-[#F4C97A]/65 cursor-pointer"
            >
              Replay Ball Drop
            </button>
            <button
              type="button"
              onClick={onGoToFinale}
              className="inline-flex items-center gap-2 rounded-full border border-[#F4C97A]/65 bg-[#6B122C] px-7 py-3 text-sm font-medium text-[#FFE3A8] shadow-[0_0_28px_rgba(244,201,122,0.34)] hover:bg-[#8E1B3A] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Final Surprise Under The Heart</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
