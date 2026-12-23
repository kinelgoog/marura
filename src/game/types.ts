export type TimeMode = "auto" | "day" | "sunset" | "night";
export type Phase = "day" | "sunset" | "night";
export type Mode = "menu" | "play" | "pause" | "ending" | "won" | "ach" | "help";
export type Dir = "down" | "up" | "left" | "right";

export type Rarity = "common" | "rare" | "legendary";

export type InvRow = {
  id: string;
  name: string;
  count: number;
  rarity: Rarity;
};

export type QuestStatus = "active" | "done" | "future";

export type QuestView = {
  id: string;
  title: string;
  text: string;
  progress: string;
  reward: string;
  status: QuestStatus;
};

export type Snap = {
  mode: Mode;
  hasRun: boolean;
  music: boolean;
  sfx: boolean;
  timeLabel: string;
  hearts: number;
  heartsTotal: number;
  explored: number;
  quest: string;
  hint: string | null;
  dialog: { name: string; text: string } | null;
  toast: string | null;
  achievements: { id: string; title: string; detail: string; done: boolean; progress?: string }[];
  cleared: boolean;
  extras: string;
  garden: string;
  seeds: number;
  blooms: number;
  canChop: boolean;
  inventory: InvRow[];
  find: { name: string; rarity: Rarity; count: number } | null;
  quests: QuestView[];
  questNote: { kind: "new" | "done"; title: string } | null;
  choice: {
    kind: "partner" | "flower" | "bungino" | "kisssa" | "hero" | "guide" | "follow" | "gift" | "gift-n" | "spring" | "spring-n" | "errand" | "egor";
    name: string;
    blurb: string;
    canSwitch: boolean;
    lock: string;
    options?: { id: string; label: string }[];
  } | null;
  portrait: string | null;
  heroName: string;
  hand: string;
  handLabel: string;
  springGift: boolean;
  elixirLeft: number;
  placing: "" | "house" | "bed";
  area: "forest" | "cave";
  findKey: number;
  toastKey: number;
  toastDur: number;
  calendar: string;
  season: "spring" | "summer" | "autumn" | "winter";
  banner: { kicker: string; title: string; text: string } | null;
  bannerKey: number;
  coins: number;
  trade: {
    name: string;
    blurb: string;
    coins: number;
    total: number;
    empty: boolean;
    warn: string;
    rows: { id: string; name: string; have: number; price: number; qty: number; warn: string }[];
  } | null;
};
