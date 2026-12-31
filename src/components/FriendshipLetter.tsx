import { useEffect, useMemo, useState } from 'react';
import { Heart, MailOpen, RotateCcw, X } from 'lucide-react';
import { EXPERIENCE_CONFIG, LETTER_PARAGRAPHS, LETTER_SIGN_OFF } from '../config/defaults';
import { audioEngine } from '../utils/audio';

interface FriendshipLetterProps {
  onClose: () => void;
  onOpenedChange?: (open: boolean) => void;
}

const AIRMAIL_BORDER_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(135deg, #B91C3C 0px, #B91C3C 14px, #FBF3E4 14px, #FBF3E4 26px, #1D4E89 26px, #1D4E89 40px, #FBF3E4 40px, #FBF3E4 52px)',
};

export function FriendshipLetter({ onClose, onOpenedChange }: FriendshipLetterProps) {
  const [stage, setStage] = useState<'sealed' | 'opening' | 'open'>('sealed');
  const [revealedWords, setRevealedWords] = useState(0);

  const paragraphWords = useMemo(
    () => LETTER_PARAGRAPHS.map((p) => p.split(' ')),
    [],
  );
  const totalWords = useMemo(
    () => paragraphWords.reduce((sum, words) => sum + words.length, 0),
    [paragraphWords],
  );

  useEffect(() => {
    if (stage !== 'open') return;
    if (revealedWords >= totalWords) return;
    const timer = window.setTimeout(() => {
      setRevealedWords((prev) => prev + 1);
    }, 68);
    return () => window.clearTimeout(timer);
  }, [stage, revealedWords, totalWords]);

  const handleOpen = () => {
    if (stage !== 'sealed') return;
    setStage('opening');
    onOpenedChange?.(true);
    audioEngine.playEnvelopeOpen();
    window.setTimeout(() => {
      setRevealedWords(1);
      setStage('open');
    }, 620);
  };

  const handleClose = () => {
    onOpenedChange?.(false);
    onClose();
  };

  const handleShowAll = () => {
    setRevealedWords(totalWords);
  };

  const handleReplayTyping = () => {
    setRevealedWords(1);
  };

  const typingDone = revealedWords >= totalWords;

  let runningIndex = 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070A1A]/72 px-4 pb-24 pt-14">
      <div className="relative flex w-full max-w-xl flex-col items-center">
        {/* Heading */}
        <div className="mb-5 text-center">
          <p className="text-xs tracking-[0.22em] text-[#F4C97A]/90 uppercase">
            {EXPERIENCE_CONFIG.pierTitle} · From Emaan To Shehar
          </p>
          <h2 className="font-display mt-1 text-3xl sm:text-4xl font-semibold text-[#FBF3E4]">
            {EXPERIENCE_CONFIG.letterHeading}
          </h2>
        </div>

        {/* Sealed / Opening Crimson Airmail Envelope */}
        {stage !== 'open' && (
          <button
            type="button"
            onClick={handleOpen}
            className="group relative flex h-64 w-full max-w-sm flex-col items-center justify-center overflow-hidden rounded-xl p-[7px] shadow-[0_26px_74px_rgba(4,4,14,0.82)] transition-transform duration-500 hover:scale-[1.03] cursor-pointer"
            style={AIRMAIL_BORDER_STYLE}
          >
            <div className="relative flex h-full w-full flex-col items-center justify-center rounded-lg bg-[#8E1835] shadow-inner">
              {/* Envelope Flap */}
              <svg
                viewBox="0 0 360 150"
                className={`absolute left-0 top-0 w-full origin-top transition-transform duration-700 ${
                  stage === 'opening' ? '-scale-y-100 opacity-75' : ''
                }`}
                aria-hidden="true"
              >
                <polygon
                  points="0,0 360,0 180,126"
                  fill="#B02042"
                  stroke="#F4C97A"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                />
              </svg>

              {/* Fold creases */}
              <svg
                viewBox="0 0 360 240"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <line x1="0" y1="240" x2="180" y2="118" stroke="rgba(255, 227, 168, 0.22)" strokeWidth="1.5" />
                <line x1="360" y1="240" x2="180" y2="118" stroke="rgba(255, 227, 168, 0.22)" strokeWidth="1.5" />
              </svg>

              {/* Airmail stamp mark */}
              <span className="pointer-events-none absolute right-3 top-3 rounded border border-[#FBF3E4]/55 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-[#FBF3E4]/85 uppercase">
                2027 Air Mail
              </span>

              {/* Glowing Heart Wax Seal */}
              <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FFE3A8]/80 bg-[#5C0E24] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-110">
                <Heart className="h-7 w-7 fill-[#FFE3A8] text-[#FFE3A8]" />
              </div>

              <span className="relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[#FFE9BE]">
                <MailOpen className="h-3.5 w-3.5" />
                <span>{stage === 'opening' ? 'Opening letter...' : 'Tap heart seal to open'}</span>
              </span>
            </div>
          </button>
        )}

        {/* Unfolded Airmail-Bordered Letter with Word-by-Word Reveal */}
        {stage === 'open' && (
          <div
            className="relative w-full rounded-xl p-[6px] shadow-[0_28px_80px_rgba(0,0,0,0.85)] animate-pop-bubble"
            style={AIRMAIL_BORDER_STYLE}
          >
            <div className="relative max-h-[64vh] w-full overflow-y-auto magical-scroll rounded-lg parchment-surface p-6 sm:p-9 text-[#381B24]">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close letter"
                className="absolute right-4 top-4 rounded-lg p-1.5 text-[#5E2A3A]/70 hover:bg-[#5E2A3A]/10 hover:text-[#381B24] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-5 flex items-center justify-between pr-8">
                <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-[#1D4E89] uppercase">
                  <span>Par Avion</span>
                  <span>·</span>
                  <span>Jan 1, 2027</span>
                </div>
                <div className="h-px w-16 bg-[#941F3F]/35" />
              </div>

              <div className="space-y-4 font-display text-lg sm:text-[21px] leading-[1.68] text-[#351822]">
                {paragraphWords.map((words, pIdx) => {
                  const startIdx = runningIndex;
                  runningIndex += words.length;
                  if (startIdx >= revealedWords) return null;
                  const visibleCount = Math.min(words.length, revealedWords - startIdx);
                  const visibleText = words.slice(0, visibleCount).join(' ');
                  const isCurrentPara =
                    !typingDone && startIdx < revealedWords && revealedWords <= startIdx + words.length;
                  return (
                    <p
                      key={pIdx}
                      className={pIdx === 0 ? 'text-2xl sm:text-3xl font-semibold text-[#6B122C]' : ''}
                    >
                      {visibleText}
                      {isCurrentPara && (
                        <span
                          className="ml-1 inline-block h-4 w-[2px] bg-[#6B122C]/70 align-middle"
                          aria-hidden="true"
                        />
                      )}
                    </p>
                  );
                })}
              </div>

              {typingDone && (
                <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-[#941F3F]/20 pt-5 animate-fade-in-up">
                  <div className="w-24 -rotate-3 rounded-[2px] bg-[#FFFDF8] p-1 pb-2.5 shadow-[0_10px_22px_rgba(74,14,36,0.28)] ring-1 ring-[#941F3F]/15">
                    <img
                      src={`${import.meta.env.BASE_URL}assets/aistudio/file_00000000b6fc9211b5999eb2538bd22b_414aeebb.png`}
                      alt="Emaan and Shehar sunset keepsake"
                      className="aspect-square w-full object-cover object-top"
                    />
                    <p className="mt-1 text-center font-display text-[10px] italic text-[#6B122C]">
                      Us, always ♡
                    </p>
                  </div>

                  <div className="text-right font-display">
                    <p className="text-lg italic text-[#5B2738]">{LETTER_SIGN_OFF.closing}</p>
                    <p className="text-2xl sm:text-3xl font-semibold text-[#6B122C]">
                      {LETTER_SIGN_OFF.name}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-[#941F3F]/12 pt-3 text-xs">
                {!typingDone ? (
                  <button
                    type="button"
                    onClick={handleShowAll}
                    className="font-medium text-[#1D4E89] hover:text-[#6B122C] cursor-pointer"
                  >
                    Show full text
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReplayTyping}
                    className="inline-flex items-center gap-1 font-medium text-[#5B2738]/80 hover:text-[#6B122C] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Replay letter</span>
                  </button>
                )}
                <span className="text-[#5B2738]/65">Emaan ♡ Shehar</span>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleClose}
          className="mt-5 rounded-xl border border-[#F4C97A]/28 bg-[#120E28]/92 px-4 py-2 text-xs font-medium text-[#FBF3E4]/85 hover:text-[#FFE3A8] cursor-pointer"
        >
          Back to Our Island
        </button>
      </div>
    </div>
  );
}
