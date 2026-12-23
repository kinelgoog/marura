import type { TimeMode } from "./types";

export type SavedPlot = { id: number; x: number; y: number; left: number };
export type SavedLoose = { id: string; x: number; y: number };
export type SavedStack = { id: string; n: number };
export type SavedDrop = { id: string; item: string; x: number; y: number; auto?: boolean };
export type SavedBruise = { k: string; hp: number };
export type SavedBuilding = { id: string; kind: "house" | "bed"; tx: number; ty: number };

export type SaveData = {
  v: 1;
  music: boolean;
  sfx: boolean;
  timeMode: TimeMode;
  hasRun: boolean;
  x: number;
  y: number;
  taken: string[];
  lamps: string[];
  achievements: string[];
  explored: string;
  cleared: boolean;
  nightSec: number;
  seeds: number;
  blooms: number;
  given: number;
  plots: SavedPlot[];
  loose: SavedLoose[];
  stacks: SavedStack[];
  drops: SavedDrop[];
  felled: string[];
  bruised: SavedBruise[];
  hero: "sahar" | "marura";
  partnerX: number;
  partnerY: number;
  anchorMarura: boolean;
  sparks: string[];
  questSeen: string[];
  questDone: string[];
  flowerFate: "" | "kind" | "cruel";
  hand: string;
  elixirT: number;
  saharHuman: boolean;
  buildings: SavedBuilding[];
  mineOpen: boolean;
  mineTold: boolean;
  area: "forest" | "cave";
  returnX: number;
  returnY: number;
  caveExplored: string;
  seedLesson: boolean;
  mined: string[];
  bunginoMet: boolean;
  bunginoChats: number;
  bunginoAsked: boolean;
  bunginoTalk: number;
  rockForm: boolean;
  kisssaMet: boolean;
  kisssaChoice: boolean;
  kisssaLine: number;
  gaisMet: boolean;
  gaisTalk: number;
  caveSeen: boolean;
  heroTalk: number;
  partnerHeard: string[];
  soupT: number;
  logsCut: number;
  calYear: number;
  calSeason: number;
  calDay: number;
  calLeft: number;
  sprouts: string[];
  regrowSpring: number;
  regrowSummer: number;
  lumberSeen: boolean;
  snowSahar: boolean;
  snowMarura: boolean;
  follow: "" | "bungino" | "kisssa";
  followOwner: "" | "sahar" | "marura";
  kisssaX: number;
  kisssaY: number;
  kisssaArea: "" | "forest" | "cave";
  kisssaHome: boolean;
  bunginoX: number;
  bunginoY: number;
  bunginoArea: "" | "forest" | "cave";
  bunginoHome: boolean;
  finds: { id: string; kind: string; x: number; y: number; area: "forest" | "cave" }[];
  findStamp: string;
  grownFlowers: number;
  kisssaAx: number;
  kisssaAy: number;
  bunginoAx: number;
  bunginoAy: number;
  side: SideSave;
  coins: number;
  folk: Record<string, { x: number; y: number; met: boolean; talk: number }>;
};

export type SideSave = {
  curios: string[];
  fishToCat: number;
  grove: boolean;
  stones: number;
  science: boolean;
  logs: number;
  strong: boolean;
  legend: boolean;
  more: boolean;
  walk: number;
  tablet: boolean;
  stash: boolean;
  depth: boolean;
  fishN: number;
  rareN: number;
  legendN: number;
  trinket: boolean;
  told: boolean;
  intro: boolean;
  where: boolean;
  paid: string[];
};

export function defaultSide(): SideSave {
  return {
    curios: [],
    fishToCat: 0,
    grove: false,
    stones: 0,
    science: false,
    logs: 0,
    strong: false,
    legend: false,
    more: false,
    walk: 0,
    tablet: false,
    stash: false,
    depth: false,
    fishN: 0,
    rareN: 0,
    legendN: 0,
    trinket: false,
    told: false,
    intro: false,
    where: false,
    paid: [],
  };
}

function normalizeSide(raw: unknown): SideSave {
  const base = defaultSide();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Partial<SideSave>;
  const num = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  base.curios = Array.isArray(s.curios) ? s.curios.filter((id) => typeof id === "string") : [];
  base.fishToCat = num(s.fishToCat);
  base.grove = !!s.grove;
  base.stones = num(s.stones);
  base.science = !!s.science;
  base.logs = num(s.logs);
  base.strong = !!s.strong;
  base.legend = !!s.legend;
  base.more = !!s.more;
  base.walk = num(s.walk);
  base.tablet = !!s.tablet;
  base.stash = !!s.stash;
  base.depth = !!s.depth;
  base.fishN = num(s.fishN);
  base.rareN = num(s.rareN);
  base.legendN = num(s.legendN);
  base.trinket = !!s.trinket;
  base.told = !!s.told;
  base.intro = !!s.intro;
  base.where = !!s.where;
  base.paid = Array.isArray(s.paid) ? s.paid.filter((id) => typeof id === "string") : [];
  return base;
}

const KEY = "sahar-marura-v1";

export function defaultSave(): SaveData {
  return {
    v: 1,
    music: true,
    sfx: true,
    timeMode: "auto",
    hasRun: false,
    x: 0,
    y: 0,
    taken: [],
    lamps: [],
    achievements: [],
    explored: "",
    cleared: false,
    nightSec: 0,
    seeds: 0,
    blooms: 0,
    given: 0,
    plots: [],
    loose: [{ id: "seed-start", x: 152, y: 456 }],
    stacks: [],
    drops: [],
    felled: [],
    bruised: [],
    hero: "sahar",
    partnerX: 0,
    partnerY: 0,
    anchorMarura: true,
    sparks: [],
    questSeen: [],
    questDone: [],
    flowerFate: "",
    hand: "empty",
    elixirT: 0,
    saharHuman: false,
    buildings: [],
    mineOpen: false,
    mineTold: false,
    area: "forest",
    returnX: 0,
    returnY: 0,
    caveExplored: "",
    seedLesson: false,
    mined: [],
    bunginoMet: false,
    bunginoChats: 0,
    bunginoAsked: false,
    bunginoTalk: 0,
    rockForm: false,
    kisssaMet: false,
    kisssaChoice: false,
    kisssaLine: 0,
    gaisMet: false,
    gaisTalk: 0,
    caveSeen: false,
    heroTalk: 0,
    partnerHeard: [],
    soupT: 0,
    logsCut: 0,
    calYear: 1,
    calSeason: 2,
    calDay: 1,
    calLeft: 60,
    sprouts: [],
    regrowSpring: 0,
    regrowSummer: 0,
    lumberSeen: false,
    snowSahar: false,
    snowMarura: false,
    follow: "",
    followOwner: "",
    kisssaX: 0,
    kisssaY: 0,
    kisssaArea: "",
    kisssaHome: true,
    bunginoX: 0,
    bunginoY: 0,
    bunginoArea: "",
    bunginoHome: true,
    finds: [],
    findStamp: "",
    grownFlowers: 0,
    kisssaAx: 0,
    kisssaAy: 0,
    bunginoAx: 0,
    bunginoAy: 0,
    side: defaultSide(),
    coins: 0,
    folk: {},
  };
}

export function loadSave(): { data: SaveData; questLegacy: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { data: defaultSave(), questLegacy: false };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.v !== 1) return { data: defaultSave(), questLegacy: false };
    const questLegacy = !Array.isArray(parsed.questSeen);
    const sparks = Array.isArray(parsed.sparks) ? parsed.sparks.length : 0;
    const saharHuman = Object.prototype.hasOwnProperty.call(parsed, "saharHuman") ? !!parsed.saharHuman : sparks >= 3;
    const data: SaveData = { ...defaultSave(), ...parsed, v: 1, saharHuman };
    if (!Array.isArray(data.buildings)) data.buildings = [];
    data.mineOpen = !!data.mineOpen;
    data.mineTold = !!data.mineTold;
    if (data.area !== "cave") data.area = "forest";
    if (typeof data.returnX !== "number") data.returnX = 0;
    if (typeof data.returnY !== "number") data.returnY = 0;
    if (typeof data.caveExplored !== "string") data.caveExplored = "";
    data.seedLesson = !!data.seedLesson;
    if (!Array.isArray(data.mined)) data.mined = [];
    data.bunginoMet = !!data.bunginoMet;
    data.bunginoChats = Math.max(0, Math.floor(Number(data.bunginoChats) || 0));
    data.bunginoAsked = !!data.bunginoAsked;
    data.bunginoTalk = Math.max(0, Math.floor(Number(data.bunginoTalk) || 0));
    data.rockForm = !!data.rockForm;
    data.kisssaMet = !!data.kisssaMet;
    data.kisssaChoice = !!data.kisssaChoice;
    data.kisssaLine = Math.max(0, Math.floor(Number(data.kisssaLine) || 0));
    data.gaisMet = !!data.gaisMet;
    data.gaisTalk = Math.max(0, Math.floor(Number(data.gaisTalk) || 0));
    data.caveSeen = !!data.caveSeen;
    data.heroTalk = Math.max(0, Math.floor(Number(data.heroTalk) || 0));
    if (!Array.isArray(data.partnerHeard)) data.partnerHeard = [];
    data.soupT = Math.max(0, Math.min(30, Number(data.soupT) || 0));
    const hasLogs = Object.prototype.hasOwnProperty.call(parsed, "logsCut");
    data.logsCut = hasLogs ? Math.max(0, Math.floor(Number(parsed.logsCut) || 0)) : -1;
    const season = Math.floor(Number(parsed.calSeason));
    data.calYear = Math.max(1, Math.floor(Number(parsed.calYear) || 1));
    data.calSeason = season >= 0 && season <= 3 ? season : 2;
    data.calDay = Math.min(7, Math.max(1, Math.floor(Number(parsed.calDay) || 1)));
    const left = Number(parsed.calLeft);
    data.calLeft = Number.isFinite(left) ? Math.max(0, Math.min(60, left)) : 60;
    data.sprouts = Array.isArray(parsed.sprouts) ? parsed.sprouts.filter((k) => typeof k === "string") : [];
    data.regrowSpring = Math.max(0, Math.floor(Number(parsed.regrowSpring) || 0));
    data.regrowSummer = Math.max(0, Math.floor(Number(parsed.regrowSummer) || 0));
    data.lumberSeen = !!parsed.lumberSeen;
    data.snowSahar = !!parsed.snowSahar;
    data.snowMarura = !!parsed.snowMarura;
    data.follow = parsed.follow === "bungino" || parsed.follow === "kisssa" ? parsed.follow : "";
    data.followOwner = parsed.followOwner === "sahar" || parsed.followOwner === "marura" ? parsed.followOwner : "";
    data.kisssaArea = parsed.kisssaArea === "forest" || parsed.kisssaArea === "cave" ? parsed.kisssaArea : "";
    data.bunginoArea = parsed.bunginoArea === "forest" || parsed.bunginoArea === "cave" ? parsed.bunginoArea : "";
    data.kisssaHome = parsed.kisssaHome !== false;
    data.bunginoHome = parsed.bunginoHome !== false;
    data.kisssaX = Number(parsed.kisssaX) || 0;
    data.kisssaY = Number(parsed.kisssaY) || 0;
    data.bunginoX = Number(parsed.bunginoX) || 0;
    data.bunginoY = Number(parsed.bunginoY) || 0;
    data.findStamp = typeof parsed.findStamp === "string" ? parsed.findStamp : "";
    data.finds = Array.isArray(parsed.finds)
      ? parsed.finds.filter((f) => f && typeof f.id === "string" && typeof f.kind === "string" && (f.area === "forest" || f.area === "cave")).map((f) => ({
        id: f.id,
        kind: f.kind,
        x: Number(f.x) || 0,
        y: Number(f.y) || 0,
        area: f.area,
      }))
      : [];
    if (!data.follow) data.followOwner = "";
    if (Object.prototype.hasOwnProperty.call(parsed, "grownFlowers")) {
      data.grownFlowers = Math.max(0, Math.floor(Number(parsed.grownFlowers) || 0));
    } else {
      const gifted = Math.max(0, Math.floor(Number(parsed.given) || 0));
      const held = Math.max(0, Math.floor(Number(parsed.blooms) || 0));
      const ripe = Array.isArray(parsed.plots) ? parsed.plots.filter((p) => p && Number(p.left) <= 0).length : 0;
      let grown = gifted + held + ripe;
      if (parsed.cleared || parsed.saharHuman || gifted >= 15) grown = Math.max(grown, 5);
      data.grownFlowers = grown;
    }
    data.kisssaAx = Number(parsed.kisssaAx) || data.kisssaX;
    data.kisssaAy = Number(parsed.kisssaAy) || data.kisssaY;
    data.bunginoAx = Number(parsed.bunginoAx) || data.bunginoX;
    data.bunginoAy = Number(parsed.bunginoAy) || data.bunginoY;
    data.side = normalizeSide(parsed.side);
    data.coins = Math.max(0, Math.floor(Number(parsed.coins) || 0));
    const folkIn = parsed.folk && typeof parsed.folk === "object" ? parsed.folk : {};
    const folk: SaveData["folk"] = {};
    for (const [id, row] of Object.entries(folkIn)) {
      if (!row || typeof row !== "object") continue;
      const x = Number(row.x);
      const y = Number(row.y);
      folk[id] = {
        x: Number.isFinite(x) ? x : 0,
        y: Number.isFinite(y) ? y : 0,
        met: !!row.met,
        talk: Math.max(0, Math.floor(Number(row.talk) || 0)),
      };
    }
    data.folk = folk;
    if ((data.kisssaLine | 0) > 0) data.side.intro = true;
    return { data, questLegacy };
  } catch {
    return { data: defaultSave(), questLegacy: false };
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode */
  }
}

export function packExplored(bits: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(bits.length / 8));
  for (let i = 0; i < bits.length; i++) if (bits[i]) bytes[i >> 3] |= 1 << (i & 7);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
}

export function unpackExplored(encoded: string, length: number): Uint8Array {
  const bits = new Uint8Array(length);
  if (!encoded) return bits;
  try {
    const bin = atob(encoded);
    for (let i = 0; i < length; i++) {
      const byte = bin.charCodeAt(i >> 3);
      if (byte & (1 << (i & 7))) bits[i] = 1;
    }
  } catch {
    /* ignore broken fog */
  }
  return bits;
}
