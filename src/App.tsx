import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { CountdownOverlay } from './components/CountdownOverlay';
import { CustomizeGuideModal } from './components/CustomizeGuideModal';
import { FriendshipChat } from './components/FriendshipChat';
import { FriendshipLetter } from './components/FriendshipLetter';
import { HeartCanvas } from './components/HeartCanvas';
import { LoadingScreen } from './components/LoadingScreen';
import { MemoriesGallery } from './components/MemoriesGallery';
import { NavigationDock } from './components/NavigationDock';
import { PetalAtmosphere } from './components/PetalAtmosphere';
import { SceneOverlays } from './components/SceneOverlays';
import { StarGameOverlay } from './components/StarGameOverlay';
import { VirtualJoystick } from './components/VirtualJoystick';
import { YouOrMeGame } from './components/YouOrMeGame';
import { DEFAULT_MEMORIES, EXPERIENCE_CONFIG } from './config/defaults';
import { Canvas2DFallbackEngine } from './three/Canvas2DFallbackEngine';
import { ExperienceEngine } from './three/ExperienceEngine';
import type {
  ActiveSpeechBubble,
  BalloonCameraMode,
  CharacterAction,
  CharacterLabelPos,
  FloatingEmojiReaction,
  MemoryPhoto,
  SceneEngine,
  SceneId,
  WorldCallbacks,
} from './types/experience';
import { audioEngine } from './utils/audio';
import { detectWebGLSupport } from './utils/webgl';

const INITIAL_LABEL: CharacterLabelPos = { x: 0, y: 0, visible: false };
const MEMORIES_STORAGE_KEY = 'emaan_shehar_2027_memories_v2';

function readStoredMemoryUrls(): string[] {
  try {
    const raw = localStorage.getItem(MEMORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MemoryPhoto[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m) =>
          m.imageUrl.startsWith('/assets/')
            ? `${import.meta.env.BASE_URL}${m.imageUrl.replace(/^\//, '')}`
            : m.imageUrl,
        );
      }
    }
  } catch {
    // fall back to default memories
  }
  return DEFAULT_MEMORIES.map((m) => m.imageUrl);
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const sceneRef = useRef<SceneId>('opening');
  const bubbleIdRef = useRef(1);
  const emojiIdRef = useRef(1);
  const memoryUrlsRef = useRef<string[]>(readStoredMemoryUrls());
  const bubbleTimersRef = useRef<Record<'Emaan' | 'Shehar', number | null>>({
    Emaan: null,
    Shehar: null,
  });

  const [loading, setLoading] = useState(true);
  const [scene, setScene] = useState<SceneId>('opening');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [gameMode, setGameMode] = useState<'quiz' | 'stars'>('quiz');
  const [controlledCharacter, setControlledCharacter] = useState<'Emaan' | 'Shehar'>('Shehar');
  const [initialPhotoIndex, setInitialPhotoIndex] = useState<number | null>(null);
  const [labels, setLabels] = useState<{
    emaan: CharacterLabelPos;
    shehar: CharacterLabelPos;
  }>({ emaan: INITIAL_LABEL, shehar: INITIAL_LABEL });
  const [bubbles, setBubbles] = useState<{
    Emaan: ActiveSpeechBubble | null;
    Shehar: ActiveSpeechBubble | null;
  }>({ Emaan: null, Shehar: null });
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmojiReaction[]>([]);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const triggerSpeechBubble = useCallback((sender: 'Emaan' | 'Shehar', text: string) => {
    const id = bubbleIdRef.current++;
    setBubbles((prev) => ({
      ...prev,
      [sender]: { id, sender, text },
    }));
    const existing = bubbleTimersRef.current[sender];
    if (existing) window.clearTimeout(existing);
    bubbleTimersRef.current[sender] = window.setTimeout(() => {
      setBubbles((prev) => (prev[sender]?.id === id ? { ...prev, [sender]: null } : prev));
    }, 3400);
  }, []);

  const triggerEmojiReaction = useCallback((sender: 'Emaan' | 'Shehar', emoji: string) => {
    const id = emojiIdRef.current++;
    const xOffset = (Math.random() - 0.5) * 44;
    setFloatingEmojis((prev) => [...prev.slice(-10), { id, emoji, sender, xOffset }]);
    window.setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== id));
    }, 2300);
  }, []);

  const goToScene = useCallback((nextScene: SceneId) => {
    sceneRef.current = nextScene;
    setScene(nextScene);
    engineRef.current?.setScene(nextScene);
    if (nextScene !== 'letter') {
      engineRef.current?.setEnvelopeOpenVisual(false);
    }
    if (nextScene !== 'memories') {
      setInitialPhotoIndex(null);
    }
  }, []);

  const handleMemoriesChanged = useCallback((urls: string[]) => {
    memoryUrlsRef.current = urls;
    engineRef.current?.setMemoryPhotoUrls?.(urls);
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setMoveInput?.(x, y);
  }, []);

  const handleChangeControlled = useCallback(
    (name: 'Emaan' | 'Shehar') => {
      setControlledCharacter(name);
      engineRef.current?.setControlledCharacter?.(name);
      showToast(`Now walking as ${name}`);
    },
    [showToast],
  );

  // Initialize Three.js WebGL world if supported, otherwise seamlessly launch the Canvas 2D fallback scene.
  // Never invokes engine.setScene inside onReady() so variable initialization order stays safe on Android.
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let cancelled = false;

    const createCallbacks = (includeFatalError: boolean): WorldCallbacks => ({
      onReady: () => {
        window.setTimeout(() => {
          if (!cancelled) setLoading(false);
        }, 420);
      },
      ...(includeFatalError
        ? {
            onFatalError: () => {
              launchFallback(sceneRef.current);
            },
          }
        : {}),
      onInteractEnvelope: () => goToScene('letter'),
      onInteractBalloon: () => goToScene('balloon'),
      onInteractBoat: () => goToScene('boat'),
      onInteractEasel: () => goToScene('draw'),
      onInteractPhotoFrame: (index: number) => {
        setInitialPhotoIndex(index);
        goToScene('memories');
      },
      onInteractHeart: () => {
        engineRef.current?.spawnHeartFireworkBurst();
        showToast('Sending a sky full of love for 2027 ♡');
      },
      onInteractCharacter: (name) => {
        engineRef.current?.triggerCharacterCelebrate(name);
        triggerSpeechBubble(
          name,
          name === 'Emaan' ? 'Happy New Year, bestie! ♡' : 'Ready for 2027!! ✨',
        );
        triggerEmojiReaction(name, name === 'Emaan' ? '❤️' : '✨');
      },
      onLabelsUpdate: (nextLabels) => setLabels(nextLabels),
    });

    const launchFallback = (targetScene: SceneId) => {
      if (cancelled) return;
      try {
        engineRef.current?.dispose();
      } catch {
        // ignore cleanup errors from broken WebGL context
      }
      engineRef.current = null;
      mount.innerHTML = '';

      const fallback = new Canvas2DFallbackEngine(mount, createCallbacks(false));
      engineRef.current = fallback;
      fallback.setMemoryPhotoUrls?.(memoryUrlsRef.current);
      fallback.setScene(targetScene);
    };

    const webgl = detectWebGLSupport();

    if (!webgl.available) {
      launchFallback(sceneRef.current);
    } else {
      try {
        const engine = new ExperienceEngine(mount, createCallbacks(true));
        engineRef.current = engine;
        engine.setMemoryPhotoUrls?.(memoryUrlsRef.current);
        engine.setScene(sceneRef.current);
      } catch {
        launchFallback(sceneRef.current);
      }
    }

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
      audioEngine.dispose();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (bubbleTimersRef.current.Emaan) window.clearTimeout(bubbleTimersRef.current.Emaan);
      if (bubbleTimersRef.current.Shehar) window.clearTimeout(bubbleTimersRef.current.Shehar);
    };
  }, [goToScene, showToast, triggerEmojiReaction, triggerSpeechBubble]);

  // Keyboard shortcuts: H toggles dock, Escape closes overlays back to island
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (guideOpen) {
          setGuideOpen(false);
        } else if (chatOpen) {
          setChatOpen(false);
        } else if (
          scene === 'memories' ||
          scene === 'letter' ||
          scene === 'draw' ||
          scene === 'game'
        ) {
          goToScene('island');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen, goToScene, guideOpen, scene]);

  const handleToggleAudio = () => {
    const next = audioEngine.toggle();
    setAudioEnabled(next);
    showToast(next ? 'Soft music box playing ♪' : 'Audio paused');
  };

  const handleBalloonCamMode = (mode: BalloonCameraMode) => {
    engineRef.current?.setBalloonCameraMode(mode);
  };

  const handleCharacterAction = (action: CharacterAction) => {
    engineRef.current?.triggerCharacterAction(action);
  };

  const handleCanvasUpdated = (canvas: HTMLCanvasElement) => {
    engineRef.current?.updateEaselCanvas(canvas);
  };

  const handleLightSky = (canvas: HTMLCanvasElement) => {
    engineRef.current?.triggerSkyDrawing(canvas);
    engineRef.current?.spawnHeartFireworkBurst();
    showToast('Your heart is glowing in the sky ♡');
    goToScene('island');
  };

  const handleChooseQuizCharacter = (name: 'Emaan' | 'Shehar') => {
    engineRef.current?.triggerCharacterCelebrate(name);
    triggerSpeechBubble(name, name === 'Emaan' ? 'Haha, totally me!' : 'Guilty as charged! ♡');
    triggerEmojiReaction(name, name === 'Emaan' ? '✨' : '😂');
  };

  const handleCountdownTick = useCallback((num: number | null) => {
    engineRef.current?.setCountdownNumber(num);
  }, []);

  const showCharacterLabels =
    !loading &&
    (scene === 'island' ||
      scene === 'balloon' ||
      scene === 'boat' ||
      scene === 'pier' ||
      scene === 'campfire' ||
      scene === 'lanterns' ||
      scene === 'dance' ||
      scene === 'game' ||
      scene === 'countdown' ||
      scene === 'finale');

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090B1A] text-[#FBF3E4]">
      {/* Dedicated Canvas Mount Container (WebGL Three.js or automatic Canvas 2D fallback) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Magical Floating Fantasy Island World"
      />

      {/* Subtle floating rose petals & golden stardust on romantic scenes */}
      {!loading &&
        (scene === 'opening' ||
          scene === 'memories' ||
          scene === 'letter' ||
          scene === 'finale') && <PetalAtmosphere />}

      {/* Projected Character Name Labels, Speech Bubbles & Floating Emoji Reactions */}
      {showCharacterLabels && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {(['Emaan', 'Shehar'] as const).map((name) => {
            const pos = name === 'Emaan' ? labels.emaan : labels.shehar;
            if (!pos.visible) return null;
            const bubble = bubbles[name];
            const isEmaan = name === 'Emaan';
            return (
              <div
                key={name}
                className="fixed -translate-x-1/2 -translate-y-full flex flex-col items-center gap-1"
                style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
              >
                {bubble && (
                  <div
                    key={bubble.id}
                    className={`max-w-[180px] rounded-2xl border px-3 py-1.5 text-center text-xs font-medium leading-snug shadow-xl animate-pop-bubble ${
                      isEmaan
                        ? 'border-[#7DD3FC]/65 bg-[#0F2C45]/95 text-[#E0F2FE]'
                        : 'border-[#F9A8D4]/65 bg-[#5E143C]/95 text-[#FCE7F3]'
                    }`}
                  >
                    {bubble.text}
                  </div>
                )}

                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide shadow-md ${
                    isEmaan
                      ? 'border-[#7DD3FC]/50 bg-[#0D2338]/88 text-[#CBEBFF]'
                      : 'border-[#F9A8D4]/55 bg-[#330F2A]/88 text-[#FFD6E8]'
                  }`}
                >
                  {name}
                </span>
              </div>
            );
          })}

          {floatingEmojis.map((item) => {
            const pos = item.sender === 'Emaan' ? labels.emaan : labels.shehar;
            if (!pos.visible) return null;
            return (
              <span
                key={item.id}
                className="fixed text-2xl animate-float-emoji"
                style={{
                  left: `${pos.x + item.xOffset}px`,
                  top: `${pos.y - 26}px`,
                }}
              >
                {item.emoji}
              </span>
            );
          })}
        </div>
      )}

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed left-0 right-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => goToScene('island')}
          className="pointer-events-auto font-display text-xl sm:text-2xl font-semibold tracking-wide text-[#FBF3E4] hover:text-[#FFE3A8] transition-colors cursor-pointer whitespace-nowrap"
          style={{ textShadow: '0 2px 12px rgba(9,11,26,0.9)' }}
        >
          {EXPERIENCE_CONFIG.title}
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label="How to customize photos and messages"
            title="Customize Guide"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F4C97A]/28 bg-[#140D26]/82 text-[#FBF3E4]/85 transition-colors hover:border-[#F4C97A]/60 hover:text-[#FFE3A8] cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={audioEnabled ? 'Mute sound' : 'Play music'}
            title={audioEnabled ? 'Mute sound' : 'Play music'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              audioEnabled
                ? 'border-[#F4C97A]/65 bg-[#6B122C] text-[#FFE3A8]'
                : 'border-[#F4C97A]/28 bg-[#140D26]/82 text-[#FBF3E4]/85 hover:border-[#F4C97A]/60'
            }`}
          >
            {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Brief floating interaction toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-28 z-40 -translate-x-1/2 rounded-full border border-[#F4C97A]/35 bg-[#190F2D]/94 px-4 py-1.5 text-xs font-medium text-[#FFE3A8] shadow-lg animate-fade-in-up">
          {toast}
        </div>
      )}

      {/* Scene-specific Overlays */}
      <SceneOverlays
        scene={scene}
        onEnterWorld={() => goToScene('island')}
        onSelectScene={goToScene}
        onBalloonCamMode={handleBalloonCamMode}
        onCharacterAction={handleCharacterAction}
        onSpawnWishBurst={() => {
          engineRef.current?.spawnFireworkCluster(4);
          showToast('Wish sent up with the golden lanterns ✨');
        }}
        onReplay={() => goToScene('opening')}
        onOpenDraw={() => goToScene('draw')}
        onOpenLetter={() => goToScene('letter')}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
      />

      {scene === 'memories' && (
        <MemoriesGallery
          onClose={() => goToScene('island')}
          onMemoriesChanged={handleMemoriesChanged}
          initialSelectedIndex={initialPhotoIndex}
        />
      )}

      {scene === 'letter' && (
        <FriendshipLetter
          onClose={() => goToScene('island')}
          onOpenedChange={(isOpen) => engineRef.current?.setEnvelopeOpenVisual(isOpen)}
        />
      )}

      {scene === 'draw' && (
        <HeartCanvas
          onClose={() => goToScene('island')}
          onCanvasUpdated={handleCanvasUpdated}
          onLightSky={handleLightSky}
        />
      )}

      {scene === 'game' && gameMode === 'quiz' && (
        <YouOrMeGame
          onClose={() => goToScene('island')}
          onChooseCharacter={handleChooseQuizCharacter}
          onSwitchToStars={() => setGameMode('stars')}
          onComplete={() => engineRef.current?.spawnFireworkCluster(4)}
        />
      )}

      {scene === 'game' && gameMode === 'stars' && (
        <StarGameOverlay
          onClose={() => goToScene('island')}
          onWin={() => engineRef.current?.spawnFireworkCluster(5)}
          onSwitchToQuiz={() => setGameMode('quiz')}
        />
      )}

      {scene === 'countdown' && (
        <CountdownOverlay
          onCountdownTick={handleCountdownTick}
          onCelebrateMidnight={() => engineRef.current?.triggerMidnightCelebration()}
          onGoToFinale={() => goToScene('finale')}
        />
      )}

      {/* Floating Virtual Joystick to walk Emaan & Shehar around the island */}
      {!loading &&
        (scene === 'island' ||
          scene === 'pier' ||
          scene === 'campfire' ||
          scene === 'lanterns' ||
          scene === 'dance' ||
          scene === 'countdown' ||
          scene === 'finale') && (
          <VirtualJoystick
            controlled={controlledCharacter}
            onChangeControlled={handleChangeControlled}
            onMove={handleJoystickMove}
          />
        )}

      {/* Floating Friendship Chat & Quick Speech Bubble Buttons */}
      {scene !== 'opening' && (
        <FriendshipChat
          open={chatOpen}
          onToggleOpen={() => setChatOpen((prev) => !prev)}
          onSpeechBubble={triggerSpeechBubble}
          onEmojiReact={triggerEmojiReaction}
        />
      )}

      {/* Collapsible Floating Navigation Dock */}
      {scene !== 'opening' && (
        <NavigationDock
          activeScene={scene}
          collapsed={dockCollapsed}
          onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
          onSelectScene={goToScene}
        />
      )}

      {/* Customization Guide Modal */}
      <CustomizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Initial Starry Loading Screen */}
      <LoadingScreen visible={loading} />
    </div>
  );
}
