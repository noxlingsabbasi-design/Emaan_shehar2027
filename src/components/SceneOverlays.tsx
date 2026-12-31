import { useEffect, useState } from 'react';
import {
  Anchor,
  Camera,
  Flame,
  Heart,
  Mail,
  Music2,
  PartyPopper,
  RotateCcw,
  Ship,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import { DEFAULT_MEMORIES, EXPERIENCE_CONFIG } from '../config/defaults';
import type { BalloonCameraMode, CharacterAction, SceneId } from '../types/experience';

// Opening & Finale hero portraits from the user's uploaded illustrations
const HERO_LEFT = DEFAULT_MEMORIES[0]; // Sunset by the ocean
const HERO_CENTER = DEFAULT_MEMORIES[2]; // You & me hug
const HERO_RIGHT = DEFAULT_MEMORIES[1]; // Candlelit café selfie

interface SceneOverlaysProps {
  scene: SceneId;
  onEnterWorld: () => void;
  onSelectScene: (scene: SceneId) => void;
  onBalloonCamMode: (mode: BalloonCameraMode) => void;
  onCharacterAction: (action: CharacterAction) => void;
  onSpawnWishBurst: () => void;
  onReplay: () => void;
  onOpenDraw: () => void;
  onOpenLetter: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

export function SceneOverlays({
  scene,
  onEnterWorld,
  onSelectScene,
  onBalloonCamMode,
  onCharacterAction,
  onSpawnWishBurst,
  onReplay,
  onOpenDraw,
  onOpenLetter,
  audioEnabled,
  onToggleAudio,
}: SceneOverlaysProps) {
  const [openingStep, setOpeningStep] = useState<0 | 1 | 2>(0);
  const [balloonCam, setBalloonCam] = useState<BalloonCameraMode>('cinematic');

  useEffect(() => {
    if (scene !== 'opening') return;
    setOpeningStep(0);
    const t1 = window.setTimeout(() => setOpeningStep(1), 1000);
    const t2 = window.setTimeout(() => setOpeningStep(2), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [scene]);

  if (scene === 'opening') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-12 sm:py-16">
        <div
          className="text-center transition-all duration-1000"
          style={{
            opacity: openingStep >= 0 ? 1 : 0,
            transform: openingStep >= 0 ? 'translateY(0)' : 'translateY(12px)',
          }}
        >
          <p className="text-xs tracking-[0.26em] text-[#F4C97A]/90 uppercase">
            Emaan &amp; Shehar · 2027
          </p>
          <h1
            className="font-display mt-2.5 text-4xl sm:text-6xl font-semibold text-[#FBF3E4]"
            style={{
              textWrap: 'balance',
              textShadow: '0 4px 32px rgba(244, 201, 122, 0.38), 0 2px 14px rgba(9,11,26,0.92)',
            }}
          >
            {EXPERIENCE_CONFIG.openingTagline}
          </h1>
        </div>

        {/* Glowing fanned duo Polaroid preview */}
        <div
          className="flex items-center justify-center transition-all duration-1000"
          style={{
            opacity: openingStep >= 1 ? 0.96 : 0,
            transform: openingStep >= 1 ? 'scale(1)' : 'scale(0.92)',
          }}
        >
          <div className="relative flex h-36 w-60 sm:h-44 sm:w-72 items-center justify-center">
            <div className="animate-polaroid-glow absolute left-1 top-3 w-28 sm:w-32 -rotate-12 rounded-[3px] bg-[#FAF3E6] p-1.5 pb-4 shadow-[0_18px_40px_rgba(4,4,14,0.75)] ring-1 ring-[#F4C97A]/40">
              <img
                src={HERO_LEFT.imageUrl}
                alt={HERO_LEFT.caption}
                className="aspect-square w-full object-cover object-top"
              />
            </div>
            <div className="animate-polaroid-glow absolute right-1 top-1 z-10 w-28 sm:w-32 rotate-10 rounded-[3px] bg-[#FAF3E6] p-1.5 pb-4 shadow-[0_22px_48px_rgba(4,4,14,0.8)] ring-1 ring-[#FF8AA3]/45">
              <img
                src={HERO_CENTER.imageUrl}
                alt={HERO_CENTER.caption}
                className="aspect-square w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        <div
          className="pointer-events-auto flex flex-col items-center gap-5 text-center transition-all duration-1000"
          style={{
            opacity: openingStep >= 1 ? 1 : 0,
            transform: openingStep >= 1 ? 'translateY(0)' : 'translateY(16px)',
          }}
        >
          <p
            className="font-display text-2xl sm:text-4xl italic text-[#FFE3A8]"
            style={{ textShadow: '0 2px 24px rgba(148,31,63,0.78)' }}
          >
            {EXPERIENCE_CONFIG.openingWelcome}
          </p>

          <button
            type="button"
            onClick={onEnterWorld}
            className="group inline-flex items-center gap-2.5 rounded-full border border-[#F4C97A]/70 bg-gradient-to-r from-[#5E1028] via-[#7E1838] to-[#5E1028] px-8 py-3.5 text-sm sm:text-base font-medium tracking-wide text-[#FBF3E4] shadow-[0_0_34px_rgba(244,201,122,0.38)] transition-all duration-200 hover:shadow-[0_0_48px_rgba(244,201,122,0.58)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-[#FFE3A8]" />
            <span>{EXPERIENCE_CONFIG.openingCta}</span>
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'island') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-14 z-10 -translate-x-1/2 px-3 text-center w-[min(96vw,740px)]">
        <p
          className="font-display text-lg sm:text-xl italic text-[#FFE3A8]/95 mb-1.5"
          style={{ textShadow: '0 2px 12px rgba(7,10,26,0.9)' }}
        >
          {EXPERIENCE_CONFIG.pathwayTitle}
        </p>
        <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/22 bg-[#110C26]/86 px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => onSelectScene('boat')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#7DD3FC]/30 bg-[#12334D] px-2.5 py-1.5 text-xs font-medium text-[#E0F2FE] hover:bg-[#19476B] cursor-pointer whitespace-nowrap"
          >
            <Ship className="h-3.5 w-3.5 text-[#7DD3FC]" />
            <span>Boat Ride</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('balloon')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B122C] px-2.5 py-1.5 text-xs font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer whitespace-nowrap"
          >
            <Wind className="h-3.5 w-3.5" />
            <span>Let&apos;s Fly</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('dance')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/25 bg-[#24143E] px-2.5 py-1.5 text-xs font-medium text-[#FBF3E4] hover:border-[#F4C97A]/55 cursor-pointer whitespace-nowrap"
          >
            <PartyPopper className="h-3.5 w-3.5 text-[#F4C97A]" />
            <span>Dance</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('lanterns')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/25 bg-[#24143E] px-2.5 py-1.5 text-xs font-medium text-[#FBF3E4] hover:border-[#F4C97A]/55 cursor-pointer whitespace-nowrap"
          >
            <Sun className="h-3.5 w-3.5 text-[#FFE3A8]" />
            <span>Lanterns</span>
          </button>
          <button
            type="button"
            onClick={onOpenLetter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/25 bg-[#24143E] px-2.5 py-1.5 text-xs font-medium text-[#FBF3E4] hover:border-[#F4C97A]/55 cursor-pointer whitespace-nowrap"
          >
            <Heart className="h-3.5 w-3.5 text-[#FF8AA3]" />
            <span>Letter</span>
          </button>
          <button
            type="button"
            onClick={onOpenDraw}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/25 bg-[#24143E] px-2.5 py-1.5 text-xs font-medium text-[#FBF3E4] hover:border-[#F4C97A]/55 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F4C97A]" />
            <span>Draw Sky</span>
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-[#FBF3E4]/65">
          Drag to orbit · Tap Emaan, Shehar, boat, balloon, photo frames, envelope, or heart
        </p>
      </div>
    );
  }

  if (scene === 'balloon') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(92vw,560px)] -translate-x-1/2 flex-col items-center text-center">
        <p
          className="font-display text-2xl sm:text-3xl italic text-[#FFE3A8] animate-fade-in-up"
          style={{ textShadow: '0 2px 20px rgba(9,11,26,0.92)' }}
        >
          &ldquo;{EXPERIENCE_CONFIG.balloonMessage}&rdquo;
        </p>

        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/25 bg-[#140D26]/88 p-1.5">
          <span className="px-2 text-xs text-[#F4C97A]/80 inline-flex items-center gap-1">
            <Camera className="h-3.5 w-3.5" />
            <span>View</span>
          </span>
          {(['cinematic', 'overhead', 'close'] as BalloonCameraMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setBalloonCam(mode);
                onBalloonCamMode(mode);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                balloonCam === mode
                  ? 'bg-[#6B122C] text-[#FFE3A8]'
                  : 'text-[#FBF3E4]/75 hover:text-[#FBF3E4]'
              }`}
            >
              {mode}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSelectScene('island')}
            className="rounded-lg border border-[#F4C97A]/30 px-3 py-1.5 text-xs font-medium text-[#FBF3E4] hover:bg-[#2A1642] cursor-pointer whitespace-nowrap"
          >
            Return to Island
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'boat') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(92vw,520px)] -translate-x-1/2 flex-col items-center text-center animate-fade-in-up">
        <p className="text-xs tracking-[0.22em] text-[#7DD3FC]/90 uppercase">
          Moonlit Ocean Cruise
        </p>
        <h2
          className="font-display mt-1 text-3xl sm:text-4xl font-semibold text-[#FBF3E4]"
          style={{ textShadow: '0 2px 22px rgba(7,12,30,0.92)' }}
        >
          Drifting under fairy lights together
        </h2>
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#7DD3FC]/28 bg-[#0C1830]/88 p-1.5">
          <button
            type="button"
            onClick={() => onSelectScene('pier')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B122C] px-3 py-1.5 text-xs font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer whitespace-nowrap"
          >
            <Anchor className="h-3.5 w-3.5" />
            <span>Visit {EXPERIENCE_CONFIG.pierTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('island')}
            className="rounded-lg border border-[#F4C97A]/30 px-3 py-1.5 text-xs font-medium text-[#FBF3E4] hover:bg-[#1A2D4F] cursor-pointer whitespace-nowrap"
          >
            Return to Island
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'pier') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(92vw,520px)] -translate-x-1/2 flex-col items-center text-center animate-fade-in-up">
        <p className="text-xs tracking-[0.22em] text-[#F4C97A]/90 uppercase">
          A Special Delivery
        </p>
        <h2
          className="font-display mt-1 text-3xl sm:text-4xl font-semibold text-[#FFE3A8]"
          style={{ textShadow: '0 2px 24px rgba(7,10,26,0.94)' }}
        >
          {EXPERIENCE_CONFIG.pierTitle}
        </h2>
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#F4C97A]/28 bg-[#120D26]/88 p-1.5">
          <button
            type="button"
            onClick={onOpenLetter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8E1835] px-4 py-1.5 text-xs font-semibold text-[#FFE3A8] hover:bg-[#B02042] cursor-pointer whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Open Airmail Letter</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('campfire')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/28 px-3 py-1.5 text-xs font-medium text-[#FBF3E4] hover:bg-[#2A173B] cursor-pointer whitespace-nowrap"
          >
            <Flame className="h-3.5 w-3.5 text-[#FDBA74]" />
            <span>Campfire</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('island')}
            className="rounded-lg border border-[#F4C97A]/25 px-3 py-1.5 text-xs font-medium text-[#FBF3E4]/85 hover:bg-[#24143E] cursor-pointer whitespace-nowrap"
          >
            Island
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'campfire') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(92vw,520px)] -translate-x-1/2 flex-col items-center text-center animate-fade-in-up">
        <p className="text-xs tracking-[0.22em] text-[#FDBA74]/95 uppercase">
          Warm Stories &amp; Laughter
        </p>
        <h2
          className="font-display mt-1 text-3xl sm:text-4xl font-semibold text-[#FFE3A8]"
          style={{ textShadow: '0 2px 24px rgba(10,8,20,0.94)' }}
        >
          Cozy nights by the fire
        </h2>
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#FDBA74]/30 bg-[#1B1024]/88 p-1.5">
          <button
            type="button"
            onClick={() => onCharacterAction('sit')}
            className="rounded-lg bg-[#6B122C] px-3 py-1.5 text-xs font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer whitespace-nowrap"
          >
            Sit Together
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('lanterns')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4C97A]/32 px-3 py-1.5 text-xs font-medium text-[#FFE3A8] hover:bg-[#2D1A3B] cursor-pointer whitespace-nowrap"
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Watch Lanterns</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('island')}
            className="rounded-lg border border-[#F4C97A]/25 px-3 py-1.5 text-xs font-medium text-[#FBF3E4]/85 hover:bg-[#2B1739] cursor-pointer whitespace-nowrap"
          >
            Return
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'lanterns') {
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(92vw,540px)] -translate-x-1/2 flex-col items-center text-center animate-fade-in-up">
        <p className="text-xs tracking-[0.22em] text-[#F4C97A]/90 uppercase">
          Sky Full Of Wishes
        </p>
        <h2
          className="font-display mt-1 text-4xl sm:text-5xl font-semibold italic text-[#FFE3A8]"
          style={{
            textShadow: '0 0 32px rgba(244,201,122,0.58), 0 2px 18px rgba(7,10,26,0.92)',
          }}
        >
          {EXPERIENCE_CONFIG.lanternMessage}
        </h2>
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#F4C97A]/28 bg-[#120C24]/88 p-1.5">
          <button
            type="button"
            onClick={onSpawnWishBurst}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B122C] px-4 py-1.5 text-xs font-semibold text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Make a 2027 Wish</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('countdown')}
            className="rounded-lg border border-[#F4C97A]/32 px-3 py-1.5 text-xs font-medium text-[#FBF3E4] hover:bg-[#291742] cursor-pointer whitespace-nowrap"
          >
            Midnight Countdown
          </button>
          <button
            type="button"
            onClick={() => onSelectScene('island')}
            className="rounded-lg border border-[#F4C97A]/25 px-3 py-1.5 text-xs font-medium text-[#FBF3E4]/85 hover:bg-[#24143E] cursor-pointer whitespace-nowrap"
          >
            Return
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'dance') {
    const actions: Array<{ id: CharacterAction; label: string }> = [
      { id: 'dance', label: 'Dance' },
      { id: 'holdHands', label: 'Hold Hands' },
      { id: 'wave', label: 'Wave' },
      { id: 'jump', label: 'Jump' },
      { id: 'turn', label: 'Twirl' },
      { id: 'celebrate', label: 'Celebrate' },
    ];
    return (
      <div className="pointer-events-none fixed left-1/2 top-16 z-10 flex w-[min(94vw,620px)] -translate-x-1/2 flex-col items-center text-center">
        <h2
          className="font-display text-3xl sm:text-4xl font-semibold text-[#FFE3A8]"
          style={{ textShadow: '0 2px 24px rgba(148,31,63,0.75)' }}
        >
          Let&apos;s Celebrate 2027!
        </h2>
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/28 bg-[#140D28]/90 p-1.5">
          {actions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onCharacterAction(act.id)}
              className="rounded-lg bg-[#2E1640] px-3 py-1.5 text-xs font-medium text-[#FBF3E4] transition-colors hover:bg-[#6B122C] hover:text-[#FFE3A8] cursor-pointer whitespace-nowrap"
            >
              {act.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleAudio}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              audioEnabled
                ? 'border-[#F4C97A]/60 bg-[#6B122C] text-[#FFE3A8]'
                : 'border-[#F4C97A]/25 bg-transparent text-[#FBF3E4]/85 hover:border-[#F4C97A]/50'
            }`}
          >
            <Music2 className="h-3.5 w-3.5" />
            <span>{audioEnabled ? 'Music On' : 'Play Music'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (scene === 'finale') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 sm:px-6 py-14 sm:py-16 text-center">
        <div className="animate-fade-in-up">
          <p className="text-xs tracking-[0.24em] text-[#F4C97A]/90 uppercase">
            Under The Friendship Heart
          </p>
          <h2
            className="font-display mt-2 text-3xl sm:text-5xl font-semibold text-[#FBF3E4]"
            style={{
              textWrap: 'balance',
              textShadow: '0 2px 24px rgba(9,11,26,0.9)',
            }}
          >
            {EXPERIENCE_CONFIG.finaleLine1}
          </h2>
        </div>

        {/* Luminous 3-Photo Keepsake Triptych */}
        <div className="flex items-center justify-center animate-fade-in-up">
          <div className="flex items-center justify-center -space-x-3 sm:-space-x-2">
            <div className="w-24 sm:w-32 -rotate-8 rounded-[3px] bg-[#FAF3E6] p-1.5 pb-4 shadow-[0_18px_40px_rgba(4,4,14,0.75)] ring-1 ring-[#F4C97A]/40">
              <img
                src={HERO_LEFT.imageUrl}
                alt={HERO_LEFT.caption}
                className="aspect-square w-full object-cover object-top"
              />
            </div>
            <div className="animate-polaroid-glow z-10 w-28 sm:w-36 -translate-y-2 rounded-[3px] bg-[#FAF3E6] p-1.5 pb-5 shadow-[0_24px_56px_rgba(4,4,14,0.85)] ring-2 ring-[#F4C97A]/55">
              <img
                src={HERO_CENTER.imageUrl}
                alt={HERO_CENTER.caption}
                className="aspect-square w-full object-cover object-top"
              />
            </div>
            <div className="w-24 sm:w-32 rotate-8 rounded-[3px] bg-[#FAF3E6] p-1.5 pb-4 shadow-[0_18px_40px_rgba(4,4,14,0.75)] ring-1 ring-[#FF8AA3]/45">
              <img
                src={HERO_RIGHT.imageUrl}
                alt={HERO_RIGHT.caption}
                className="aspect-square w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-center gap-2.5 pb-16 sm:pb-14 animate-fade-in-up">
          <h3
            className="font-display text-3xl sm:text-5xl font-semibold text-[#FFE3A8]"
            style={{ textShadow: '0 2px 28px rgba(148,31,63,0.82)' }}
          >
            {EXPERIENCE_CONFIG.finaleLine2}
          </h3>
          <p className="font-display text-xl sm:text-2xl italic text-[#F7CFD6]">
            {EXPERIENCE_CONFIG.finaleSignature}
          </p>
          <button
            type="button"
            onClick={onReplay}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#F4C97A]/65 bg-gradient-to-r from-[#5E1028] via-[#7E1838] to-[#5E1028] px-7 py-3 text-sm font-medium text-[#FBF3E4] shadow-[0_0_28px_rgba(244,201,122,0.34)] transition-all hover:scale-[1.03] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 text-[#FFE3A8]" />
            <span>{EXPERIENCE_CONFIG.finaleCta}</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
}
