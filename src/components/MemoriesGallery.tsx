import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_MEMORIES, EXPERIENCE_CONFIG } from '../config/defaults';
import type { MemoryPhoto } from '../types/experience';
import { audioEngine } from '../utils/audio';

interface MemoriesGalleryProps {
  onClose: () => void;
  onMemoriesChanged?: (urls: string[]) => void;
  initialSelectedIndex?: number | null;
}

const STORAGE_KEY = 'emaan_shehar_2027_memories_v2';
const FAVORITES_KEY = 'emaan_shehar_2027_favorites_v2';

type FilterMode = 'all' | 'duo' | 'portrait' | 'favorites';

export function MemoriesGallery({
  onClose,
  onMemoriesChanged,
  initialSelectedIndex = null,
}: MemoriesGalleryProps) {
  const [memories, setMemories] = useState<MemoryPhoto[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MemoryPhoto[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) =>
            m.imageUrl.startsWith('/assets/')
              ? { ...m, imageUrl: `${import.meta.env.BASE_URL}${m.imageUrl.replace(/^\//, '')}` }
              : m,
          );
        }
      }
    } catch {
      // fall back to defaults
    }
    return DEFAULT_MEMORIES;
  });

  const [favorites, setFavorites] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      // default favorites highlight the signature duo portraits
    }
    return {
      'mem-sunset-bench': true,
      'mem-you-and-me': true,
    };
  });

  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (initialSelectedIndex !== null && initialSelectedIndex >= 0) {
      return memories[initialSelectedIndex % memories.length]?.id ?? null;
    }
    return null;
  });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [addCaption, setAddCaption] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
    } catch {
      // ignore localStorage quota overflow on very large uploads
    }
    onMemoriesChanged?.(memories.map((m) => m.imageUrl));
  }, [memories, onMemoriesChanged]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  useEffect(() => {
    if (initialSelectedIndex !== null && initialSelectedIndex >= 0 && memories.length > 0) {
      setSelectedId(memories[initialSelectedIndex % memories.length]?.id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelectedIndex]);

  const filteredMemories = useMemo(() => {
    if (filter === 'duo') return memories.filter((m) => m.category === 'duo' || m.isCustom);
    if (filter === 'portrait') return memories.filter((m) => m.category === 'portrait');
    if (filter === 'favorites') return memories.filter((m) => favorites[m.id]);
    return memories;
  }, [favorites, filter, memories]);

  const selectedIndex = useMemo(
    () => (selectedId ? memories.findIndex((m) => m.id === selectedId) : -1),
    [memories, selectedId],
  );
  const selectedMemory = selectedIndex >= 0 ? memories[selectedIndex] : null;

  const stepLightbox = useCallback(
    (delta: number) => {
      if (selectedIndex < 0 || memories.length === 0) return;
      const nextIdx = (selectedIndex + delta + memories.length) % memories.length;
      setSelectedId(memories[nextIdx].id);
      audioEngine.playChime(delta > 0 ? 1.2 : 1.04);
    },
    [memories, selectedIndex],
  );

  // Arrow-key navigation inside the Polaroid lightbox
  useEffect(() => {
    if (!selectedMemory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMemory, stepLightbox]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      return next;
    });
    audioEngine.playChime(1.36);
  };

  const readFileAsDataUrl = (file: File, onDone: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleReplaceFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replaceTargetId) return;
    readFileAsDataUrl(file, (dataUrl) => {
      setMemories((prev) =>
        prev.map((m) =>
          m.id === replaceTargetId ? { ...m, imageUrl: dataUrl, isCustom: true } : m,
        ),
      );
      setFailedImages((prev) => ({ ...prev, [replaceTargetId]: false }));
      audioEngine.playChime(1.22);
    });
    e.target.value = '';
  };

  const handleAddPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFileAsDataUrl(file, (dataUrl) => {
      const next: MemoryPhoto = {
        id: `mem-custom-${Date.now()}`,
        imageUrl: dataUrl,
        caption: addCaption.trim() || 'A brand new favourite memory ♡',
        dateLabel: new Date().toLocaleDateString([], { month: 'short', year: 'numeric' }),
        note: 'Added straight to Emaan & Shehar’s 2027 memory wall.',
        category: 'duo',
        tiltDeg: (Math.random() - 0.5) * 5.2,
        isCustom: true,
      };
      setMemories((prev) => [...prev, next]);
      setAddCaption('');
      setAddModalOpen(false);
      audioEngine.playChime(1.3);
    });
    e.target.value = '';
  };

  const handleDeleteCustom = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const favoriteCount = memories.filter((m) => favorites[m.id]).length;
  const duoCount = memories.filter((m) => m.category === 'duo' || m.isCustom).length;
  const portraitCount = memories.filter((m) => m.category === 'portrait').length;

  const filterTabs: Array<{ id: FilterMode; label: string; count: number }> = [
    { id: 'all', label: 'All Moments', count: memories.length },
    { id: 'duo', label: 'Emaan & Shehar', count: duoCount },
    { id: 'portrait', label: 'Portraits', count: portraitCount },
    { id: 'favorites', label: 'Favourites', count: favoriteCount },
  ];

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between bg-[#080A1A]/78 px-3 pb-24 pt-14 sm:px-8">
      {/* Hidden file inputs */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceFile}
        className="hidden"
      />
      <input
        ref={addInputRef}
        type="file"
        accept="image/*"
        onChange={handleAddPhoto}
        className="hidden"
      />

      {/* Curated Scrapbook Header */}
      <div className="w-full max-w-6xl rounded-2xl border border-[#F4C97A]/28 bg-gradient-to-r from-[#180C24]/95 via-[#240E27]/95 to-[#15112E]/95 px-4 py-3 sm:px-6 shadow-[0_16px_48px_rgba(4,4,14,0.72)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.24em] text-[#F4C97A]/85 uppercase">
              <Sparkles className="h-3 w-3" />
              <span>Emaan ♡ Shehar · Scrapbook Collection</span>
            </div>
            <h2 className="font-display mt-0.5 text-2xl sm:text-3xl font-semibold text-[#FFE9C2]">
              {EXPERIENCE_CONFIG.memoriesHeading}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4C97A]/40 bg-[#7A1634] px-3.5 py-2 text-xs font-medium text-[#FFE9C2] shadow-[0_0_18px_rgba(148,31,63,0.4)] hover:bg-[#991D42] cursor-pointer whitespace-nowrap"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Add Photo</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#F4C97A]/25 bg-[#1E1334] p-2 text-[#FBF3E4]/80 hover:text-[#FFE3A8] cursor-pointer"
              aria-label="Back to Island"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4C97A]/14 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6B122C] text-[#FFE3A8] shadow-[inset_0_0_0_1px_rgba(244,201,122,0.45)]'
                      : 'bg-[#120D26]/70 text-[#FBF3E4]/72 hover:text-[#FFE3A8]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono-nums text-[10px] opacity-80">{tab.count}</span>
                </button>
              );
            })}
          </div>
          <p className="hidden sm:block text-[11px] text-[#FBF3E4]/60">
            Tap any Polaroid to view larger · Use ← → keys to flip through
          </p>
        </div>
      </div>

      {/* Floating Tilted Polaroid Scrapbook Wall */}
      <div className="my-3 w-full max-w-6xl flex-1 overflow-y-auto magical-scroll px-2 py-5">
        {filteredMemories.length === 0 ? (
          <div className="mx-auto mt-12 max-w-sm rounded-2xl border border-[#F4C97A]/25 bg-[#150E26]/90 p-8 text-center">
            <Heart className="mx-auto h-7 w-7 text-[#FF8AA3]/80" />
            <p className="font-display mt-2 text-2xl text-[#FFE3A8]">No favourites yet</p>
            <p className="mt-1 text-xs text-[#FBF3E4]/65">
              Tap the little heart on any Polaroid to save it here.
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="mt-4 rounded-lg bg-[#6B122C] px-4 py-2 text-xs font-medium text-[#FFE3A8] cursor-pointer"
            >
              Show All Memories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredMemories.map((memory, idx) => {
              const globalIdx = memories.findIndex((m) => m.id === memory.id);
              const isFav = Boolean(favorites[memory.id]);
              return (
                <article
                  key={memory.id}
                  style={
                    {
                      '--tilt': `${memory.tiltDeg}deg`,
                      animationDelay: `${idx * 0.35}s`,
                    } as React.CSSProperties
                  }
                  className="animate-float-gentle group relative mx-auto flex w-full max-w-[290px] flex-col rounded-sm bg-[#FAF3E6] p-2.5 pb-4 text-left text-[#2A1922] shadow-[0_20px_46px_rgba(4,4,14,0.72)] ring-1 ring-[#F4C97A]/25 transition-all duration-300 hover:z-20 hover:scale-[1.05] hover:rotate-0 hover:shadow-[0_26px_60px_rgba(148,31,63,0.42)]"
                >
                  {/* Gold Washi Tape Accent */}
                  <span
                    aria-hidden="true"
                    className="washi-tape pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-[2px] opacity-90"
                  />

                  {/* Photo Click Target */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(memory.id);
                      audioEngine.playChime(1.06 + (globalIdx % 6) * 0.05);
                    }}
                    className="relative aspect-[4/4.2] w-full overflow-hidden rounded-[2px] bg-[#25132E] cursor-pointer"
                  >
                    {failedImages[memory.id] ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#4A0E24] via-[#21143A] to-[#0E132E] p-4 text-center text-[#FFE3A8]">
                        <span className="font-display text-xl italic">{memory.dateLabel}</span>
                        <span className="mt-1 text-xs text-[#FBF3E4]/70">Click to upload photo</span>
                      </div>
                    ) : (
                      <img
                        src={memory.imageUrl}
                        alt={memory.caption}
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [memory.id]: true }))
                        }
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    )}

                    {/* Subtle warm bottom vignette on image */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#1C0A16]/40 to-transparent"
                    />
                  </button>

                  {/* Polaroid Caption Strip */}
                  <div className="mt-3 flex items-start justify-between gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(memory.id);
                        audioEngine.playChime(1.1);
                      }}
                      className="text-left cursor-pointer"
                    >
                      <p className="font-display text-[17px] font-semibold leading-snug text-[#3D1426]">
                        {memory.caption}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-[#7C5062] uppercase">
                        <span className="font-mono-nums text-[#941F3F]/80">
                          {String(globalIdx + 1).padStart(2, '0')}
                        </span>
                        <span>·</span>
                        <span>{memory.dateLabel}</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(memory.id)}
                      aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
                      className="mt-0.5 shrink-0 rounded-full p-1.5 transition-transform hover:scale-115 cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 transition-colors ${
                          isFav
                            ? 'fill-[#B91C3C] text-[#B91C3C]'
                            : 'text-[#8C5B6E]/65 hover:text-[#B91C3C]'
                        }`}
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Photo Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070816]/85 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#F4C97A]/35 bg-[#140D26] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.85)] animate-fade-in-up">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#FFE3A8]">
                Add a Memory Polaroid
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1 text-[#FBF3E4]/70 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="mt-4 block text-xs text-[#FBF3E4]/75">
              Caption
              <input
                type="text"
                value={addCaption}
                onChange={(e) => setAddCaption(e.target.value)}
                placeholder="e.g. Our favourite rooftop evening ♡"
                className="mt-1.5 w-full rounded-xl border border-[#F4C97A]/25 bg-[#0E0A1B] px-3.5 py-2.5 text-sm text-[#FBF3E4] focus:border-[#F4C97A]/60 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => addInputRef.current?.click()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6B122C] px-4 py-3 text-sm font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Choose Photo From Device</span>
            </button>
          </div>
        </div>
      )}

      {/* Upgraded Slideshow Lightbox View */}
      {selectedMemory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060714]/92 p-3 sm:p-6"
          onClick={() => setSelectedId(null)}
        >
          {/* Prev Arrow */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(-1);
            }}
            aria-label="Previous memory"
            className="fixed left-2 sm:left-6 top-1/2 z-50 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#F4C97A]/40 bg-[#1A0E2A]/90 text-[#FFE3A8] hover:bg-[#6B122C] cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Next Arrow */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(1);
            }}
            aria-label="Next memory"
            className="fixed right-2 sm:right-6 top-1/2 z-50 -translate-y-1/2 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#F4C97A]/40 bg-[#1A0E2A]/90 text-[#FFE3A8] hover:bg-[#6B122C] cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-xl flex-col rounded-md bg-[#FAF3E6] p-3.5 sm:p-5 text-[#2A1922] shadow-[0_32px_90px_rgba(0,0,0,0.88)] ring-2 ring-[#F4C97A]/40 animate-pop-bubble"
          >
            <span
              aria-hidden="true"
              className="washi-tape pointer-events-none absolute -top-3 left-1/2 h-5 w-24 -translate-x-1/2 -rotate-1 rounded-[2px]"
            />

            <div className="relative max-h-[60vh] w-full overflow-hidden rounded-sm bg-[#210F28]">
              {failedImages[selectedMemory.id] ? (
                <div className="flex aspect-square w-full items-center justify-center bg-gradient-to-br from-[#4A0E24] to-[#121633] text-[#FFE3A8]">
                  <span className="font-display text-2xl italic">{selectedMemory.caption}</span>
                </div>
              ) : (
                <img
                  src={selectedMemory.imageUrl}
                  alt={selectedMemory.caption}
                  className="mx-auto max-h-[60vh] w-full object-contain bg-[#180C20]"
                />
              )}
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#941F3F] uppercase">
                    Memory {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                    {String(memories.length).padStart(2, '0')} · {selectedMemory.dateLabel}
                  </p>
                  <h3 className="font-display mt-0.5 text-xl sm:text-2xl font-semibold text-[#3D1426]">
                    {selectedMemory.caption}
                  </h3>
                  {selectedMemory.note && (
                    <p className="mt-1 font-display text-base italic text-[#5B2E3E]">
                      {selectedMemory.note}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedMemory.id)}
                  aria-label="Toggle favourite"
                  className="shrink-0 rounded-full border border-[#941F3F]/20 bg-[#F3E6D3] p-2 cursor-pointer"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      favorites[selectedMemory.id]
                        ? 'fill-[#B91C3C] text-[#B91C3C]'
                        : 'text-[#8C5B6E]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#3D1426]/12 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setReplaceTargetId(selectedMemory.id);
                    replaceInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B122C] px-3 py-2 text-xs font-medium text-[#FFE3A8] hover:bg-[#8E1B3A] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Replace Photo</span>
                </button>
                {selectedMemory.isCustom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(selectedMemory.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#6B122C]/30 px-2.5 py-2 text-xs font-medium text-[#6B122C] hover:bg-[#6B122C]/10 cursor-pointer"
                    aria-label="Delete photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="rounded-lg border border-[#3D1426]/20 px-3 py-2 text-xs font-medium text-[#3D1426] hover:bg-[#3D1426]/10 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
