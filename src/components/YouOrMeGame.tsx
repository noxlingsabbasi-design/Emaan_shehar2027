import { useState } from 'react';
import { ArrowRight, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { EXPERIENCE_CONFIG, YOU_OR_ME_QUESTIONS } from '../config/defaults';
import { audioEngine } from '../utils/audio';

interface YouOrMeGameProps {
  onClose: () => void;
  onChooseCharacter: (name: 'Emaan' | 'Shehar') => void;
  onSwitchToStars: () => void;
  onComplete: () => void;
}

export function YouOrMeGame({
  onClose,
  onChooseCharacter,
  onSwitchToStars,
  onComplete,
}: YouOrMeGameProps) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<'Emaan' | 'Shehar' | null>(null);
  const [score, setScore] = useState<{ Emaan: number; Shehar: number }>({ Emaan: 0, Shehar: 0 });
  const [finished, setFinished] = useState(false);

  const current = YOU_OR_ME_QUESTIONS[index];

  const handlePick = (who: 'Emaan' | 'Shehar') => {
    if (choice) return;
    setChoice(who);
    setScore((prev) => ({ ...prev, [who]: prev[who] + 1 }));
    onChooseCharacter(who);
    audioEngine.playChime(who === 'Emaan' ? 1.15 : 1.32);
  };

  const handleNext = () => {
    if (index + 1 >= YOU_OR_ME_QUESTIONS.length) {
      setFinished(true);
      onComplete();
      audioEngine.playEnvelopeOpen();
    } else {
      setIndex((prev) => prev + 1);
      setChoice(null);
    }
  };

  const handleReplay = () => {
    setIndex(0);
    setChoice(null);
    setScore({ Emaan: 0, Shehar: 0 });
    setFinished(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 pb-24 pt-16">
      {/* Top Question Banner (leaves center open so Emaan & Shehar on their Blue/Pink circles stay visible!) */}
      <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-[#F4C97A]/32 bg-[#110C26]/92 px-5 py-4 text-center shadow-[0_18px_50px_rgba(0,0,0,0.68)] animate-fade-in-up">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSwitchToStars}
            className="inline-flex items-center gap-1 rounded-lg border border-[#F4C97A]/25 bg-[#1E143B] px-2.5 py-1 text-[11px] font-medium text-[#FFE3A8] hover:bg-[#2E1E54] cursor-pointer whitespace-nowrap"
          >
            <Star className="h-3 w-3" />
            <span>Catch Stars</span>
          </button>

          <p className="text-xs font-medium tracking-[0.16em] text-[#F4C97A]/90 uppercase">
            {finished ? 'All Done!' : `Question ${index + 1} / ${YOU_OR_ME_QUESTIONS.length}`}
          </p>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz"
            className="rounded-lg p-1 text-[#FBF3E4]/70 hover:bg-white/10 hover:text-[#FBF3E4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="font-display mt-2 text-2xl sm:text-3xl font-semibold text-[#FFE3A8]">
          {EXPERIENCE_CONFIG.gameHeading}
        </h2>

        {!finished ? (
          <p className="mt-2 text-sm sm:text-base font-medium leading-relaxed text-[#FBF3E4]">
            {current.question}
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="font-display text-xl italic text-[#FBF3E4]">
              {score.Emaan === score.Shehar
                ? 'A perfect tie — iconic duo energy!'
                : score.Emaan > score.Shehar
                  ? 'Emaan takes the crown this round!'
                  : 'Shehar takes the crown this round!'}
            </p>
            <p className="text-xs text-[#FBF3E4]/75">
              <span className="text-[#8AD8FF]">Emaan: {score.Emaan}</span>
              {' · '}
              <span className="text-[#FFB0D1]">Shehar: {score.Shehar}</span>
            </p>
          </div>
        )}
      </div>

      {/* Bottom Choice Pedestal Buttons (Blue for Emaan, Pink for Shehar) */}
      <div className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-3">
        {!finished ? (
          <>
            {choice && (
              <div className="rounded-xl border border-[#F4C97A]/35 bg-[#160F2E]/94 px-4 py-2 text-center text-xs sm:text-sm text-[#FFE3A8] shadow-lg animate-pop-bubble">
                {choice === 'Emaan' ? current.emaanNote : current.sheharNote}
              </div>
            )}

            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handlePick('Emaan')}
                disabled={Boolean(choice)}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 px-4 py-3.5 text-sm font-semibold transition-all duration-150 cursor-pointer ${
                  choice === 'Emaan'
                    ? 'scale-[1.04] border-[#7DD3FC] bg-[#164E63]/95 text-[#E0F2FE] shadow-[0_0_26px_rgba(56,189,248,0.55)]'
                    : choice
                      ? 'border-[#38BDF8]/25 bg-[#0C2538]/75 text-[#BAE6FD]/55'
                      : 'border-[#38BDF8]/70 bg-[#0E334E]/92 text-[#E0F2FE] hover:scale-[1.03] hover:bg-[#154A70]'
                }`}
              >
                <span className="font-display text-xl">Emaan</span>
                <span className="text-[11px] font-normal text-[#BAE6FD]/85">Blue Circle</span>
              </button>

              <button
                type="button"
                onClick={() => handlePick('Shehar')}
                disabled={Boolean(choice)}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 px-4 py-3.5 text-sm font-semibold transition-all duration-150 cursor-pointer ${
                  choice === 'Shehar'
                    ? 'scale-[1.04] border-[#F9A8D4] bg-[#831843]/95 text-[#FCE7F3] shadow-[0_0_26px_rgba(244,114,182,0.55)]'
                    : choice
                      ? 'border-[#F472B6]/25 bg-[#3A102A]/75 text-[#FBCFE8]/55'
                      : 'border-[#F472B6]/70 bg-[#5B143D]/92 text-[#FCE7F3] hover:scale-[1.03] hover:bg-[#7A1B52]'
                }`}
              >
                <span className="font-display text-xl">Shehar</span>
                <span className="text-[11px] font-normal text-[#FBCFE8]/85">Pink Circle</span>
              </button>
            </div>

            {choice && (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F4C97A]/60 bg-[#6B122C] px-6 py-2 text-xs font-semibold text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
              >
                <span>
                  {index + 1 >= YOU_OR_ME_QUESTIONS.length ? 'See Results' : 'Next Question'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F4C97A]/45 bg-[#1C123B] px-5 py-2.5 text-xs font-semibold text-[#FBF3E4] hover:bg-[#2C1C59] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToStars}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F4C97A]/60 bg-[#6B122C] px-5 py-2.5 text-xs font-semibold text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Play Catch The Stars</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
