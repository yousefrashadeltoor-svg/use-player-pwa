export type MediaKind = "audio" | "video" | "image" | "pdf";

export type PlatformId =
  | "local"
  | "youtube"
  | "spotify"
  | "soundcloud"
  | "vimeo"
  | "tiktok"
  | "twitch"
  | "apple_music"
  | "anghami"
  | "deezer"
  | "dailymotion"
  | "direct";

export type ActiveTab =
  | "home"
  | "music"
  | "video"
  | "documents"
  | "gallery"
  | "artists"
  | "albums"
  | "folders"
  | "playlists"
  | "links"
  | "ai"
  | "storage"
  | "settings";

export type RepeatMode = "off" | "all" | "one";

export type ThemeId =
  | "liquid-glass"
  | "neumorphism"
  | "cyberpunk"
  | "minimal-studio"
  | "retro-vinyl"
  | "oneui-galaxy"
  | "obsidian-cinema"
  | "neo-brutal";

export type ColorMixId =
  | "aurora-violet"
  | "ocean-cyan"
  | "royal-gold"
  | "emerald-silk"
  | "crimson-noir"
  | "sunset-coral"
  | "arctic-frost"
  | "neon-acid"
  | "rose-champagne"
  | "midnight-cobalt"
  | "amethyst-flame"
  | "monochrome-pearl";

export type VideoSkinId =
  // Vidlux (8)
  | "vidlux-aurora"
  | "vidlux-cinema"
  | "vidlux-emerald"
  | "vidlux-gaming"
  | "vidlux-glass"
  | "vidlux-minimal"
  | "vidlux-stream"
  | "vidlux-tube"
  // CineFrame (12)
  | "cf-obsidian"
  | "cf-vision"
  | "cf-aurum"
  | "cf-studio"
  | "cf-island"
  | "cf-pure"
  | "cf-alabaster"
  | "cf-brutal"
  | "cf-cyber"
  | "cf-broadcast"
  | "cf-reels"
  | "cf-vhs"
  // Frame (10)
  | "fr-cinema"
  | "fr-glass"
  | "fr-minimal"
  | "fr-neon"
  | "fr-classic"
  | "fr-aurora"
  | "fr-editorial"
  | "fr-brutal"
  | "fr-sunset"
  | "fr-orbit";

export interface MediaItem {
  id: string;
  kind: MediaKind;
  title: string;
  fileName: string;
  ext: string;
  mime: string;
  size: number;
  duration?: number;
  width?: number;
  height?: number;
  pageCount?: number;
  artist?: string;
  album?: string;
  genre?: string;
  year?: number;
  folderPath?: string;
  folderId?: string;
  coverKey?: string; // OPFS key e.g. "covers/m_xxx.webp"
  coverUrl?: string; // runtime ObjectURL or external thumbnail
  source: "handle" | "blob" | "external";
  platform?: PlatformId;
  externalUrl?: string;
  embedUrl?: string;
  isFavorite?: boolean;
  playCount: number;
  lastPlayedAt?: number;
  lastModified: number;
  addedAt: number;
  deletedAt?: number;
  needsPermission?: boolean;
  filterId?: string;
  customFilter?: CustomFilterValues;
}

export interface FolderEntry {
  id: string;
  name: string;
  path: string;
  itemCount: number;
  addedAt: number;
  hasHandle: boolean;
  permissionState?: "granted" | "prompt" | "denied";
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  coverKey?: string;
  coverUrl?: string;
  itemIds: string[];
  sourcePlatform?: PlatformId;
  sourceUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CustomFilterValues {
  brightness: number; // 0..200 default 100
  contrast: number;   // 0..200 default 100
  saturate: number;   // 0..250 default 100
  hue: number;        // -180..180 default 0
  sepia: number;      // 0..100 default 0
  grayscale: number;  // 0..100 default 0
  blur: number;       // 0..10 default 0
  vignette: number;   // 0..100 default 0
}

export interface FilterPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  category: "cinematic" | "retro" | "vivid" | "bw" | "mood" | "creative";
  css: string;
  vignette?: number;
}

export interface ImportProgress {
  active: boolean;
  phase: "scanning" | "classifying" | "metadata" | "saving" | "done";
  current: number;
  total: number;
  currentFile: string;
  added: number;
  skipped: number;
  startedAt: number;
}

export interface ErrorRecord {
  id: string;
  code: string; // e.g. ERR-3042
  category: "permission" | "storage" | "codec" | "network" | "pdf" | "ocr" | "export" | "pwa" | "ai" | "general";
  titleAr: string;
  message: string;
  detail?: string;
  context?: Record<string, unknown>;
  timestamp: number;
  resolved?: boolean;
}

export interface AIThinkingStep {
  stage: "Intent Extraction" | "Entity Resolution" | "Context Check" | "Action Plan" | "Verification";
  stageAr: string;
  detail: string;
  status: "done" | "warn" | "info";
}

export interface AIOptionButton {
  id: string;
  label: string;
  sublabel?: string;
  payload: {
    action: string;
    targetId: string;
    extra?: Record<string, unknown>;
  };
}

export interface AIChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  imageUrl?: string;
  thinking?: AIThinkingStep[];
  options?: AIOptionButton[];
  errorCode?: string;
  timestamp: number;
}

export interface AIContextState {
  awaitingImageFor?: { type: "item" | "playlist"; id: string; title: string } | null;
  disambiguation?: {
    action: string;
    candidates: { id: string; title: string; kind?: string; subtitle?: string }[];
    extra?: Record<string, unknown>;
  } | null;
  lastDeletedItemId?: string | null;
  lastMentionedItemId?: string | null;
  lastMentionedPlaylistId?: string | null;
  recentReplies: string[];
}

export interface AppSettings {
  theme: ThemeId;
  colorMix: ColorMixId;
  videoSkin: VideoSkinId;
  userName: string;
  // Audio
  autoPauseAudioOnVideo: boolean;
  vinylModeDefault: boolean;
  eqEnabled: boolean;
  eqPreset: string;
  eqBands: number[]; // 10 bands (-12..+12 dB)
  // Video & Gestures
  gestureSeek: boolean;
  gestureVolume: boolean;
  gestureBrightness: boolean;
  gestureDoubleTap: boolean;
  gestureSuggestionsSwipe: boolean;
  doubleTapSeconds: number;
  suggestionsThresholdSec: number;
  // PDF & OCR
  pdfRenderScale: number; // 1.5..3
  ocrLanguage: "ara+eng" | "ara" | "eng";
  ocrAutoCopy: boolean;
  // AI
  aiThinkingDefault: boolean;
  aiBackgroundUrl: string;
  showFloatingAI: boolean;
  // General
  reducedMotion: boolean;
  autoPersistStorage: boolean;
}

export interface DownloadFormatOption {
  id: string;
  container: string; // MP4, MKV, WebM, MP3, M4A, FLAC, WAV
  type: "video" | "audio" | "document";
  quality: string; // 2160p 4K, 1080p FHD, 320 kbps, etc.
  codec: string;
  bitrateKbps: number;
  sizeBytes: number;
  sizeExact: boolean; // true if from real Content-Length
  fps?: number;
  url?: string;
}

export interface ResolvedLink {
  url: string;
  platform: PlatformId;
  kind: MediaKind;
  title: string;
  author?: string;
  thumbnail?: string;
  duration?: number;
  contentLength?: number;
  contentType?: string;
  embedUrl?: string;
  isPlaylist: boolean;
  playlistId?: string;
  formats: DownloadFormatOption[];
}
