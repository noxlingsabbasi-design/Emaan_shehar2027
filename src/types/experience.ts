export type SceneId =
  | 'opening'
  | 'island'
  | 'balloon'
  | 'boat'
  | 'pier'
  | 'campfire'
  | 'lanterns'
  | 'memories'
  | 'letter'
  | 'draw'
  | 'dance'
  | 'game'
  | 'countdown'
  | 'finale';

export type CharacterAction =
  | 'idle'
  | 'wave'
  | 'walk'
  | 'holdHands'
  | 'sit'
  | 'jump'
  | 'turn'
  | 'dance'
  | 'celebrate'
  | 'balloon'
  | 'boat';

export type BalloonCameraMode = 'cinematic' | 'overhead' | 'close';

export interface MemoryPhoto {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
  note?: string;
  category?: 'duo' | 'portrait';
  tiltDeg: number;
  isCustom?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'Emaan' | 'Shehar' | 'Guest';
  text: string;
  timestamp: string;
  hearts: number;
  reactions: Record<string, number>;
}

export interface ActiveSpeechBubble {
  sender: 'Emaan' | 'Shehar';
  text: string;
  id: number;
}

export interface FloatingEmojiReaction {
  id: number;
  emoji: string;
  sender: 'Emaan' | 'Shehar';
  xOffset: number;
}

export interface YouOrMeQuestion {
  id: string;
  question: string;
  emaanNote: string;
  sheharNote: string;
}

export interface CharacterLabelPos {
  x: number;
  y: number;
  visible: boolean;
}

export interface WorldCallbacks {
  onInteractEnvelope: () => void;
  onInteractBalloon: () => void;
  onInteractBoat?: () => void;
  onInteractEasel: () => void;
  onInteractCharacter: (name: 'Emaan' | 'Shehar') => void;
  onInteractHeart: () => void;
  onInteractPhotoFrame?: (index: number) => void;
  onLabelsUpdate?: (labels: { emaan: CharacterLabelPos; shehar: CharacterLabelPos }) => void;
  onReady: () => void;
  onFatalError?: () => void;
}

export interface SceneEngine {
  setScene: (sceneId: SceneId) => void;
  startBalloonRide: () => void;
  setBalloonCameraMode: (mode: BalloonCameraMode) => void;
  triggerCharacterAction: (action: CharacterAction) => void;
  triggerCharacterCelebrate: (name: 'Emaan' | 'Shehar') => void;
  triggerMidnightCelebration: () => void;
  setCountdownNumber: (num: number | null) => void;
  setEnvelopeOpenVisual: (open: boolean) => void;
  updateEaselCanvas: (sourceCanvas: HTMLCanvasElement) => void;
  triggerSkyDrawing: (sourceCanvas: HTMLCanvasElement) => void;
  spawnHeartFireworkBurst: () => void;
  spawnFireworkCluster: (count?: number) => void;
  setMemoryPhotoUrls?: (urls: string[]) => void;
  setMoveInput?: (x: number, y: number) => void;
  setControlledCharacter?: (name: 'Emaan' | 'Shehar') => void;
  dispose: () => void;
}
