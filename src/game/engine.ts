// Recovered gameplay class. Types were erased by the last production bundle.
// @ts-nocheck
import { Sound } from "./audio";
import { ACHIEVEMENTS, BUNGINO_HELLO, BUNGINO_HELLO_OTHER, BUNGINO_SEASON, BUNGINO_SOUP, BUNGINO_SOUP_WAIT, BUNGINO_TALKS, ENDING, FLOWER_GOAL, FOLK_HELLO, FOLK_TALKS, GAIS_HELLO, GAIS_SEASON, GAIS_TALKS, HERO_ANSWERS, KISSSA_ANSWERS, KISSSA_CHOICE, KISSSA_HELLO, KISSSA_HELLO_MARURA, KISSSA_INTRO, KISSSA_SEASON, KISSSA_TALKS, KISSSA_WHERE_EARLY, KISSSA_WHERE_HERE, KISSSA_WHERE_LATE, LINES, MARURA_BUNGINO_CHOICE, MARURA_FLOWER_CHOICE, PARTNER_TALKS, QUEST_DEFS, ROCK_TALKS, SAHAR_IDEA_CHOICE, SAHAR_KISS_CHOICE, SIDE_QUESTS, SPARKS } from "./content";
import { ITEMS, PRICE, RECIPES, SHOP, normalizeItemId, rollFind, type ItemId, type ShopId } from "./items";
import { loadSave, packExplored, unpackExplored, writeSave, type SaveData } from "./save";
import { bakeSheet, CHAR_ANCHOR, flipSprite, loadImage, sliceStrip, type Sheet, type Sprite } from "./sprites";
import { buildTerrain, createTerrain, prepareFishMeter, woodOverlay } from "./terrain";
import type { Dir, Mode, Phase, Snap, TimeMode } from "./types";
import { clamp, hash } from "./util";
import { guideBlurb, guideChoices, guideReply } from "./guide";
import {
  MAP_H,
  MAP_W,
  TILE,
  CAVE_W,
  CAVE_H,
  MINE_COVER,
  MINE_MOUTH,
  PIER,
  GAIS,
  FOLK,
  COFFEE,
  createWorld,
  createCave,
  footprint,
  GATE_Y,
  isOpen,
  worldReport,
  SAKURA,
  SAKURA_COVER,
  type Cell,
  type Spot,
  type World,
} from "./world";

export const VIEW_W = 320;
export const VIEW_H = 240;

type Part = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  kind: number;
  color: number;
  size: number;
  screen: boolean;
};

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      getX: () => number;
      getY: () => number;
      setKeys: (codes: string[]) => void;
      setSteer: (v: number) => void;
    };
    __sahar?: {
      time: (mode: TimeMode) => void;
      win: () => void;
      teleport: (x: number, y: number) => void;
    };
  }
}

const PHASE_LABEL = {
	day: "День",
	sunset: "Закат",
	night: "Ночь"
};
export class Game {
	canvas;
	stage;
	frame;
	ctx;
	sheet;
	leftSheet;
	treesL;
	world;
	forest;
	cave;
	area = "forest";
	buildings = [];
	placeKind = null;
	mineOpen = false;
	mineTold = false;
	returnX = 0;
	returnY = 0;
	buildSeq = 1;
	caveExplored;
	sound = new Sound();
	keys = /* @__PURE__ */ new Set();
	touch = {
		up: false,
		down: false,
		left: false,
		right: false
	};
	raf = 0;
	last = 0;
	acc = 0;
	time = 0;
	clock = .15;
	camX = 0;
	camY = 0;
	menuT = 0;
	x = 0;
	y = 0;
	facing = "down";
	speed = 0;
	moving = false;
	anim = 0;
	hop = 0;
	happy = 0;
	shake = 0;
	mode = "menu";
	achFrom = "menu";
	taken = /* @__PURE__ */ new Set();
	lamps = /* @__PURE__ */ new Set();
	achievements = /* @__PURE__ */ new Set();
	explored;
	cleared = false;
	nightSec = 0;
	seeds = 0;
	blooms = 0;
	given = 0;
	coins = 0;
	trade = null;
	veinHp = new Map();
	mineT = 0;
	shopI = { bungino: 0, kisssa: 0, egor: 0 };
	egorAnim = 0;
	egorSheet = null;
	egorLeft = null;
	egorLeftWalk = null;
	humanizeT = 0;
	plots: { id: number; x: number; y: number; left: number; told: boolean }[] = [];
	loose: { id: string; x: number; y: number }[] = [];
	plotSeq = 1;
	stacks: Partial<Record<ItemId, number>> = {};
	drops: { id: string; item: ItemId; x: number; y: number }[] = [];
	felled = new Set<string>();
	treeHp = new Map();
	chopFlash = "";
	chopFlashT = 0;
	hero = "sahar";
	anchorMarura = true;
	partnerX = 0;
	partnerY = 0;
	sparks = new Set();
	saharHuman = false;
	boyFormT = 0;
	questSeen = new Set();
	questDone = new Set();
	questLegacy = false;
	choice = null;
	questNote = null;
	questT = 0;
	questQueue = [];
	maruraLeft = null;
	maruraLeftWalk = null;
	boyLeft = null;
	boyLeftWalk = null;
	maruraArt = false;
	hand = "empty";
	flowerFate = "";
	elixirT = 0;
	fx = null;
	dropSeq = 1;
	timeMode = "auto";
	queue: { name: string; text: string }[] = [];
	queueI = 0;
	lineT = 0;
	toast = "";
	toastT = 0;
	findNote: { name: string; rarity: "common" | "rare" | "legendary"; count: number } | null = null;
	findT = 0;
	findQueue: { name: string; rarity: "common" | "rare" | "legendary"; count: number }[] = [];
	findKey = 0;
	toastKey = 0;
	toastDur = 1.8;
	seedLesson = false;
	mined = new Set<string>();
	helpFrom: "menu" | "pause" = "menu";
	houseArt = false;
	kisssa: { x: number; y: number; tx: number; ty: number; pause: number; facing: Dir; anim: number } | null = null;
	kisssaLine = 0;
	kisssaMet = false;
	kisssaChoice = false;
	kisssaHold = false;
	kisssaArt = false;
	gaisMet = false;
	gaisTalk = 0;
	gaisHold = false;
	folk = null;
	folkSheets = {};
	folkLeftCache = {};
	folkHold = false;
	bungino: { x: number; y: number; tx: number; ty: number; pause: number; facing: Dir; anim: number } | null = null;
	bunginoMet = false;
	bunginoTalk = 0;
	bunginoChats = 0;
	bunginoAsked = false;
	bunginoHold = false;
	bunginoArt = false;
	rockForm = false;
	rockArt = false;
	rockSheet = null;
	caveSeen = false;
	heroTalk = 0;
	partnerHeard = new Set();
	soupT = 0;
	soupMotes = [];
	logsCut = 0;
	calYear = 1;
	calSeason = 2;
	calDay = 1;
	calLeft = 60;
	seasonFrom = 2;
	seasonBlend = 1;
	kisssaLast = -1;
	lastPartner = -1;
	booting = true;
	banner = null;
	bannerT = 0;
	bannerQueue = [];
	bannerKey = 0;
	lumberSeen = false;
	grownFlowers = 0;
	giftN = 1;
	fishing = null;
	curios = new Set();
	fishToCat = 0;
	groveSecret = false;
	stonesGiven = 0;
	scienceDone = false;
	logsGiven = 0;
	rockStrong = false;
	rockLegend = false;
	rockMore = false;
	caveWalk = 0;
	tabletSeen = false;
	stashOpen = false;
	depthSeen = false;
	fishN = 0;
	rareN = 0;
	legendN = 0;
	trinket = false;
	trinketTold = false;
	kIntro = false;
	whereTalked = false;
	sidePaid = new Set();
	sprouts = new Set();
	regrowSpring = 0;
	regrowSummer = 0;
	grownNow = 0;
	finds = [];
	findStamp = "";
	follow = "";
	followOwner = "";
	followMenu = "";
	followLineT = 14;
	snowSahar = false;
	snowMarura = false;
	snowFx = 0;
	afterDialog = null;
	guideTick = 0;
	wind = 0;
	windGoal = 0;
	windT = 2;
	squall = 0;
	potatoChance = 0.1;
	warned = 0;
	stepT = 0;
	saveT = 0;
	parts: Part[] = [];
	light;
	lightCtx;
	reduce;
	onSnap: (snap: Snap) => void;
	lastSnap = "";
	save!: SaveData;
	constructor(canvas: HTMLCanvasElement, stage: HTMLElement, frame: HTMLElement, onSnap: (snap: Snap) => void) {
		this.canvas = canvas;
		this.stage = stage;
		this.frame = frame;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("canvas");
		this.ctx = ctx;
		this.onSnap = onSnap;
		this.sheet = bakeSheet();
		this.loadHouse();
		this.loadBungino();
		this.loadKisssa();
		this.loadRock();
		this.loadCharacters();
		this.loadFolk();
		this.loadTerrainArt();
		this.leftSheet = flipSprite(this.sheet.sahar.right[0]);
		this.treesL = this.sheet.tree.map((t) => flipSprite(t));
		this.forest = createWorld();
		this.cave = createCave();
		this.world = this.forest;
		const issues = worldReport(this.forest);
		if (issues.length) console.error(issues.join("; "));
		this.explored = /* @__PURE__ */ new Uint8Array(MAP_W * MAP_H);
		this.caveExplored = /* @__PURE__ */ new Uint8Array(CAVE_W * CAVE_H);
		this.light = document.createElement("canvas");
		this.light.width = 320;
		this.light.height = 240;
		const lg = this.light.getContext("2d");
		if (!lg) throw new Error("light");
		this.lightCtx = lg;
		this.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const loaded = loadSave();
		this.save = loaded.data;
		this.questLegacy = loaded.questLegacy;
		this.grownFlowers = Math.max(0, Math.floor(Number(this.save.grownFlowers) || 0));
		this.applySide(this.save);
		this.sound.musicOn = this.save.music;
		this.sound.sfxOn = this.save.sfx;
		this.timeMode = this.save.timeMode;
		this.achievements = new Set(this.save.achievements);
		this.x = this.world.spawn.x;
		this.y = this.world.spawn.y;
		this.camX = this.x - 160;
		this.camY = this.y - 120;
		this.bind();
		this.fit();
		if (this.save.hasRun) {
			this.taken = new Set(this.save.taken);
			this.lamps = new Set(this.save.lamps);
			this.explored = unpackExplored(this.save.explored, MAP_W * MAP_H);
			this.cleared = this.save.cleared;
			this.nightSec = this.save.nightSec;
			this.x = this.save.x || this.world.spawn.x;
			this.y = this.save.y || this.world.spawn.y;
			this.camX = this.x - 160;
			this.camY = this.y - 120;
		}
		this.mode = "play";
		this.toast = "Стрелки внизу, WASD или клавиши. Кнопка E — действие.";
		this.toastDur = 3.2;
		this.toastT = 3.2;
		this.toastKey = 1;
		this.applyGarden(this.save);
		this.applyItems(this.save);
		this.applyStory(this.save);
		this.applyExtras(this.save);
		this.applyFolk(this.save);
		this.applyBuildings(this.save);
		this.applyMined(this.save.mined);
		this.resetKisssa();
		this.resetBungino();
		this.releaseBuildings();
		this.applyLiving(this.save);
		this.reconcileAchievements();
		this.booting = false;
		this.reveal();
		this.publish(true);
		window.__sahar = {
			game: this,
			time: (mode) => {
				this.timeMode = mode;
				this.publish(true);
			},
			win: () => {},
			teleport: (x, y) => {
				this.x = x;
				this.y = y;
				this.camX = x - 160;
				this.camY = y - 120;
				this.reveal();
				this.publish(true);
			},
			snapshot: () => ({
				given: this.given,
				sparks: this.sparks.size,
				saharHuman: this.saharHuman,
				achievements: [...this.achievements],
				quests: this.questList(),
				hand: this.hand,
				stacks: { ...this.stacks },
				elixirT: this.elixirT,
				seeds: this.seeds,
				blooms: this.blooms,
				buildings: this.buildings.map((b) => ({ ...b })),
				mineOpen: this.mineOpen,
				area: this.area,
				placeKind: this.placeKind,
				logs: this.stacks.log ?? 0,
				branches: this.stacks.branch ?? 0,
				seedLesson: this.seedLesson,
				mined: [...this.mined],
				kisssa: this.kisssa ? { x: this.kisssa.x, y: this.kisssa.y } : null,
				hint: this.hint(),
				garden: this.gardenLine(),
				x: this.x,
				y: this.y,
				hero: this.hero,
				findQueue: this.findQueue.length,
				toastDur: this.toastDur,
				houseArt: this.houseArt
			})
		};
	}
	start() {
		this.last = performance.now();
		const loop = (t) => {
			const dt = Math.min(.05, (t - this.last) / 1e3);
			this.last = t;
			this.acc += dt;
			let n = 0;
			while (this.acc >= 1 / 60 && n < 4) {
				this.sim(1 / 60);
				this.acc -= 1 / 60;
				n++;
			}
			this.draw();
			this.sound.update();
			this.raf = requestAnimationFrame(loop);
		};
		this.raf = requestAnimationFrame(loop);
	}
	destroy() {
		cancelAnimationFrame(this.raf);
		window.removeEventListener("keydown", this.onKey);
		window.removeEventListener("keyup", this.onUp);
		window.removeEventListener("blur", this.onBlur);
		window.removeEventListener("resize", this.onResize);
		document.removeEventListener("visibilitychange", this.onVis);
		this.canvas.removeEventListener("pointerdown", this.onPointerDown);
		this.canvas.removeEventListener("pointermove", this.onPointerMove);
		this.canvas.removeEventListener("pointerup", this.onPointerUp);
		this.canvas.removeEventListener("pointercancel", this.onPointerUp);
	}
	newGame() {
		this.sound.unlock();
		this.sound.click();
		this.taken.clear();
		this.lamps.clear();
		this.explored.fill(0);
		this.caveExplored.fill(0);
		this.cleared = false;
		this.nightSec = 0;
		this.forest = createWorld();
		this.cave = createCave();
		this.world = this.forest;
		this.area = "forest";
		this.buildings = [];
		this.placeKind = null;
		this.mineOpen = false;
		this.mineTold = false;
		this.returnX = 0;
		this.returnY = 0;
		this.mined = new Set();
		this.seedLesson = false;
		this.findQueue = [];
		this.findNote = null;
		this.findT = 0;
		this.kisssaLine = 0;
		this.kisssaMet = false;
		this.kisssaChoice = false;
		this.kisssaHold = false;
		this.gaisMet = false;
		this.gaisTalk = 0;
		this.gaisHold = false;
		this.resetFolk();
		this.bunginoMet = false;
		this.bunginoTalk = 0;
		this.bunginoChats = 0;
		this.bunginoAsked = false;
		this.bunginoHold = false;
		this.rockForm = false;
		this.caveSeen = false;
		this.heroTalk = 0;
		this.partnerHeard = new Set();
		this.soupT = 0;
		this.soupMotes = [];
		this.logsCut = 0;
		this.calYear = 1;
		this.calSeason = 2;
		this.calDay = 1;
		this.calLeft = 60;
		this.seasonFrom = 2;
		this.seasonBlend = 1;
		this.kisssaLast = -1;
		this.lastPartner = -1;
		this.banner = null;
		this.bannerT = 0;
		this.bannerQueue = [];
		this.bannerKey = 0;
		this.grownFlowers = 0;
		this.giftN = 1;
		this.fishing = null;
		this.resetSide();
		this.lumberSeen = false;
		this.sprouts = new Set();
		this.regrowSpring = 0;
		this.regrowSummer = 0;
		this.grownNow = 0;
		this.finds = [];
		this.findStamp = "";
		this.follow = "";
		this.followOwner = "";
		this.followMenu = "";
		this.followLineT = 14;
		this.snowSahar = false;
		this.snowMarura = false;
		this.snowFx = 0;
		this.afterDialog = null;
		this.guideTick = 0;
		this.wind = 0;
		this.windGoal = 0;
		this.windT = 2;
		this.squall = 0;
		this.x = this.world.spawn.x;
		this.y = this.world.spawn.y;
		this.camX = this.x - 160;
		this.camY = this.y - 120;
		this.facing = "down";
		this.queue = [];
		this.mode = "play";
		this.achievements.clear();
		this.resetGarden();
		this.resetStory();
		this.hand = "empty";
		this.flowerFate = "";
		this.elixirT = 0;
		this.fx = null;
		this.stacks = {};
		this.coins = 0;
		this.trade = null;
		this.veinHp.clear();
		this.drops = [];
		this.dropSeq = 1;
		this.felled.clear();
		this.treeHp.clear();
		this.warned = 0;
		this.findT = 0;
		this.toast = "Сахар ищет Маруру";
		this.toastDur = 2.2;
		this.toastT = 2.2;
		this.toastKey++;
		this.resetKisssa();
		this.resetBungino();
		this.ensureCycle();
		this.reveal();
		this.persist();
		this.publish(true);
	}
	continueGame() {
		this.sound.unlock();
		this.sound.click();
		if (!this.save.hasRun) return this.newGame();
		this.taken = new Set(this.save.taken);
		this.lamps = new Set(this.save.lamps);
		this.explored = unpackExplored(this.save.explored, MAP_W * MAP_H);
		this.cleared = this.save.cleared;
		this.nightSec = this.save.nightSec;
		this.world = this.forest;
		this.area = "forest";
		this.placeKind = null;
		this.x = this.save.x || this.world.spawn.x;
		this.y = this.save.y || this.world.spawn.y;
		this.queue = [];
		this.mode = "play";
		this.applyGarden(this.save);
		this.applyItems(this.save);
		this.applyStory(this.save);
		this.applyExtras(this.save);
		this.applyFolk(this.save);
		this.applyBuildings(this.save);
		this.applyMined(this.save.mined);
		this.resetKisssa();
		this.resetBungino();
		this.releaseBuildings();
		this.booting = true;
		this.applyLiving(this.save);
		this.reconcileAchievements();
		this.booting = false;
		this.reveal();
		this.publish(true);
	}
	resume() {
		if (this.mode === "pause" || this.mode === "ach") this.mode = "play";
		this.publish(true);
	}
	pause() {
		if (this.mode === "play") {
			this.mode = "pause";
			this.publish(true);
		}
	}
	toMenu() {
		this.sound.click();
		this.persist();
		this.queue = [];
		this.mode = "menu";
		this.publish(true);
	}
	restart() {
		this.newGame();
	}
	showAch() {
		this.achFrom = this.mode === "play" || this.mode === "pause" ? "pause" : "menu";
		this.mode = "ach";
		this.publish(true);
	}
	closeAch() {
		this.sound.click();
		this.mode = this.achFrom;
		this.publish(true);
	}
	showHelp() {
		this.helpFrom = this.mode === "menu" ? "menu" : "pause";
		this.mode = "help";
		this.publish(true);
	}
	closeHelp() {
		this.sound.click();
		this.mode = this.helpFrom === "menu" ? "menu" : "pause";
		this.publish(true);
	}
	toggleMusic() {
		this.sound.unlock();
		this.sound.setMusic(!this.sound.musicOn);
		this.sound.click();
		this.persist();
		this.publish(true);
	}
	toggleSfx() {
		this.sound.unlock();
		this.sound.setSfx(!this.sound.sfxOn);
		if (this.sound.sfxOn) this.sound.click();
		this.persist();
		this.publish(true);
	}
	cycleTime() {
		const order = [
			"auto",
			"day",
			"sunset",
			"night"
		];
		const i = order.indexOf(this.timeMode);
		this.timeMode = order[(i + 1) % order.length];
		this.sound.click();
		this.persist();
		this.publish(true);
	}
	roam() {
		this.sound.click();
		this.mode = "play";
		this.cleared = true;
		this.queue = [];
		this.unlock("meet");
		this.persist();
		this.publish(true);
	}
	interact() {
		this.sound.unlock();
		if (this.queue.length) {
			this.advance();
			return;
		}
		if (this.trade) return;
		if (this.choice) {
			if (this.choice.kind === "flower" || this.choice.kind === "bungino" || this.choice.kind === "kisssa" || this.choice.kind === "hero" || this.choice.kind === "guide" || this.choice.kind === "follow" || this.choice.kind === "gift" || this.choice.kind === "gift-n" || this.choice.kind === "spring" || this.choice.kind === "spring-n" || this.choice.kind === "errand" || this.choice.kind === "egor") return;
			this.talkTo();
			return;
		}
		if (this.mode === "won") return;
		if (this.mode !== "play") return;
		if (this.fishing) {
			this.reel();
			return;
		}
		if (this.placeKind) {
			this.confirmPlace();
			return;
		}
		if (this.area === "cave") {
			const gem = this.nearestCrystal(26);
			const hole = this.nearestSpot(28);
			const bd = this.bunginoDist();
			const kd = this.kisssaDist();
			const gd = gem ? gem.d : 99;
			const hd = hole ? Math.hypot(hole.x - this.x, hole.y - this.y) : 99;
			const vein = this.nearestVein(22);
			const vd = vein ? vein.d : 99;
			if (hole && hole.kind === "exit" && hd <= 20) {
				this.useSpot(hole);
				return;
			}
			if (kd < 28 && kd <= bd && kd <= gd && kd <= hd && kd <= vd) {
				this.talkKisssa();
				return;
			}
			if (bd < 30 && this.bunginoAsked && !this.rockForm && (this.stacks.soup ?? 0) > 0 && bd <= gd && bd <= hd && bd <= kd && bd <= vd) {
				this.giveSoup();
				return;
			}
			if (bd < 30 && bd <= gd && bd <= hd && bd <= kd && bd <= vd) {
				this.talkBungino();
				return;
			}
			if (vein && vd <= gd && vd <= hd) {
				this.mineVein(vein);
				return;
			}
			if (gem && gd <= hd) {
				this.gatherCrystal(gem);
				return;
			}
			if (hole) this.useSpot(hole);
			return;
		}
		if (this.harvestNear()) return;
		const growing = this.nearestPlot(18);
		const spot = this.nearestSpot(28);
		const tree = this.nearestTree(26);
		const partner = this.partnerBody();
		const gd = growing ? Math.hypot(growing.x - this.x, growing.y - this.y) : 99;
		const sd = spot ? Math.hypot(spot.x - this.x, spot.y - this.y) : 99;
		const td = tree ? tree.d : 99;
		const pd = partner ? Math.hypot(partner.x - this.x, partner.y - this.y) : 99;
		const flower = this.storyFlower();
		const fd = flower ? Math.hypot(flower.x - this.x, flower.y - this.y) : 99;
		const kd = this.kisssaDist();
		const bd = this.bunginoDist();
		const folkNear = this.nearestFolk(28);
		const folkD = folkNear ? folkNear.d : 99;
		if (growing && growing.left > 0 && gd <= sd && gd <= td && gd <= pd && gd <= fd && gd <= kd && gd <= bd && gd <= folkD) {
			this.toastMsg(`Ещё ${Math.ceil(growing.left)} сек`);
			return;
		}
		if (kd < 28 && kd <= sd && kd <= gd && kd <= pd && kd <= fd && kd <= td && kd <= bd && kd <= folkD) {
			this.talkKisssa();
			return;
		}
		if (bd < 30 && this.bunginoAsked && !this.rockForm && (this.stacks.soup ?? 0) > 0 && bd <= kd && bd <= sd && bd <= gd && bd <= pd && bd <= fd && bd <= td && bd <= folkD) {
			this.giveSoup();
			return;
		}
		if (bd < 30 && bd <= kd && bd <= sd && bd <= gd && bd <= pd && bd <= fd && bd <= td && bd <= folkD) {
			this.talkBungino();
			return;
		}
		if (partner && pd < 28 && pd <= sd && pd <= gd && pd <= fd && pd <= folkD) {
			if (this.wantGift()) {
				this.openGift();
				return;
			}
			this.openChoice();
			return;
		}
		const ed = this.egorDist();
		if (ed < 26 && ed <= sd && ed <= gd && ed <= td && ed <= pd && ed <= fd && ed <= kd && ed <= bd && ed <= folkD) {
			this.openEgor();
			return;
		}
		const gaisD = this.area === "forest" ? this.gaisDist() : 99;
		if (gaisD < 26 && gaisD <= sd && gaisD <= gd && gaisD <= td && gaisD <= pd && gaisD <= fd && gaisD <= kd && gaisD <= bd && gaisD <= ed && gaisD <= folkD) {
			this.talkGais();
			return;
		}
		if (folkNear && folkD <= sd && folkD <= gd && folkD <= td && folkD <= pd && folkD <= fd && folkD <= kd && folkD <= bd && folkD <= ed && folkD <= gaisD) {
			this.talkFolk(folkNear.id);
			return;
		}
		if (flower && fd <= 36 && fd <= pd && fd <= gd && (fd <= 28 || fd <= td)) {
			this.useSpot(flower);
			return;
		}
		if (spot && sd <= td) {
			this.useSpot(spot);
			return;
		}
		const water = this.nearestFishWater(26);
		if (water && this.hand === "rod" && water.d <= td && water.d <= sd && water.d <= pd && water.d <= gd && water.d <= fd) {
			this.startFish(water.kind);
			return;
		}
		if (tree) {
			this.fell(tree);
			return;
		}
		if (this.hand === "seed") {
			this.plantSeed();
			return;
		}
		if (this.hand === "elixir") {
			this.useElixir();
			return;
		}
		if (this.hand === "soup") {
			this.useSoup();
			return;
		}
		if (this.hand === "empty") {
			this.tryPickup();
			return;
		}
		this.tryDrop();
	}
	chop() {
		this.sound.unlock();
		if (this.queue.length || this.mode !== "play") return;
		const tree = this.nearestTree(26);
		if (!tree) {
			this.toastMsg("Рядом нет дерева");
			return;
		}
		this.fell(tree);
	}
	setTouch(dir: "up" | "down" | "left" | "right", down: boolean) {
		this.touch[dir] = down;
	}
	bind() {
		window.addEventListener("keydown", this.onKey);
		window.addEventListener("keyup", this.onUp);
		window.addEventListener("blur", this.onBlur);
		window.addEventListener("resize", this.onResize);
		document.addEventListener("visibilitychange", this.onVis);
		this.canvas.addEventListener("pointerdown", this.onPointerDown);
		this.canvas.addEventListener("pointermove", this.onPointerMove);
		this.canvas.addEventListener("pointerup", this.onPointerUp);
		this.canvas.addEventListener("pointercancel", this.onPointerUp);
		window.__controlsTest = {
			getYaw: () => 0,
			getSpeed: () => this.speed,
			getX: () => this.x,
			getY: () => this.y,
			setKeys: (codes) => {
				this.keys = new Set(codes);
			},
			setSteer: () => {}
		};
	}
	onKey = (e: KeyboardEvent) => {
		if (e.target?.closest("button, a, input, label")) return;
		if ([
			"ArrowUp",
			"ArrowDown",
			"ArrowLeft",
			"ArrowRight",
			"Space"
		].includes(e.code)) e.preventDefault();
		this.keys.add(e.code);
		if (e.repeat) return;
		if (e.code === "Escape") {
			if (this.fishing) {
				this.fishing = null;
				this.toastMsg("Удочка убрана");
				this.publish(true);
				return;
			}
			if (this.placeKind) {
				this.cancelPlace();
				return;
			}
			if (this.mode === "play") this.mode = "pause";
			else if (this.mode === "pause") this.mode = "play";
			else if (this.mode === "ach") this.mode = this.achFrom;
			else if (this.mode === "help") this.mode = this.helpFrom === "menu" ? "menu" : "pause";
			this.publish(true);
		}
		if (e.code === "KeyE" || e.code === "Space" || e.code === "Enter") this.interact();
		if (e.code === "Digit1") this.setHand("empty");
		if (e.code === "Digit2") this.setHand("seed");
		if (e.code === "KeyM") this.toggleMusic();
	};
	onUp = (e: KeyboardEvent) => {
		this.keys.delete(e.code);
	};
	onBlur = () => {
		this.keys.clear();
		this.touch = {
			up: false,
			down: false,
			left: false,
			right: false
		};
	};
	onResize = () => this.fit();
	onVis = () => {
		if (document.visibilityState === "visible") this.sound.unlock();
	};
	ptr: { id: number; x: number; y: number; drag: boolean } | null = null;
	onPointerDown = (e: PointerEvent) => {
		if (this.mode !== "play" && this.mode !== "ending") return;
		this.ptr = {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			drag: false
		};
	};
	onPointerMove = (e: PointerEvent) => {
		if (!this.ptr || e.pointerId !== this.ptr.id || this.mode !== "play") return;
		const dx = e.clientX - this.ptr.x;
		const dy = e.clientY - this.ptr.y;
		if (Math.hypot(dx, dy) < 16) return;
		this.ptr.drag = true;
		this.touch.left = dx < -10;
		this.touch.right = dx > 10;
		this.touch.up = dy < -10;
		this.touch.down = dy > 10;
	};
	onPointerUp = (e: PointerEvent) => {
		if (!this.ptr || e.pointerId !== this.ptr.id) return;
		const drag = this.ptr.drag;
		const px = e.clientX;
		const py = e.clientY;
		this.ptr = null;
		this.touch.up = false;
		this.touch.down = false;
		this.touch.left = false;
		this.touch.right = false;
		if (drag) return;
		if (this.fishing) {
			this.reel();
			return;
		}
		if (this.tryFishPointer(px, py)) return;
		this.interact();
	};
	fit() {
		const rect = this.stage.getBoundingClientRect();
		const scale = Math.max(.5, Math.min(rect.width / 320, rect.height / 240));
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		this.frame.style.width = `${Math.floor(320 * scale)}px`;
		this.frame.style.height = `${Math.floor(240 * scale)}px`;
		this.canvas.width = Math.floor(320 * scale * dpr);
		this.canvas.height = Math.floor(240 * scale * dpr);
		this.ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
		this.ctx.imageSmoothingEnabled = false;
	}
	heartCount() {
		let n = 0;
		for (const p of this.forest.pickups) if (this.taken.has(p.id)) n++;
		return n;
	}
	gateOpen() {
		return this.heartCount() >= 3;
	}
	phase() {
		if (this.timeMode !== "auto") return this.timeMode;
		if (this.clock < .42) return "day";
		if (this.clock < .58) return "sunset";
		return "night";
	}
	axis() {
		let x = 0;
		let y = 0;
		const k = this.keys;
		if (k.has("KeyA") || k.has("ArrowLeft") || this.touch.left) x -= 1;
		if (k.has("KeyD") || k.has("ArrowRight") || this.touch.right) x += 1;
		if (k.has("KeyW") || k.has("ArrowUp") || this.touch.up) y -= 1;
		if (k.has("KeyS") || k.has("ArrowDown") || this.touch.down) y += 1;
		const m = Math.hypot(x, y);
		if (m > 0) {
			x /= m;
			y /= m;
		}
		return {
			x,
			y
		};
	}
	blocked(px, py) {
		const open = this.gateOpen();
		for (const [dx, dy] of [
			[0, 0],
			[6, 0],
			[-6, 0],
			[0, 6],
			[0, -6]
		]) {
			const tx = Math.floor((px + dx) / TILE);
			const ty = Math.floor((py + dy) / TILE);
			if (!isOpen(this.world.cells, tx, ty, open)) return true;
		}
		return this.area === "forest" && this.hitsBuilding(px, py);
	}
	buildingBox(b) {
		let minX = Infinity;
		let minY = Infinity;
		let maxX = -Infinity;
		let maxY = -Infinity;
		for (const t of footprint(b.kind, b.tx, b.ty)) {
			minX = Math.min(minX, t.tx * TILE);
			minY = Math.min(minY, t.ty * TILE);
			maxX = Math.max(maxX, (t.tx + 1) * TILE);
			maxY = Math.max(maxY, (t.ty + 1) * TILE);
		}
		const inset = b.kind === "house" ? 5 : 3;
		return { x0: minX + inset, y0: minY + inset, x1: maxX - inset, y1: maxY - inset };
	}
	hitsBuilding(px, py) {
		const r = 4;
		for (const b of this.buildings) {
			const box = this.buildingBox(b);
			for (const [dx, dy] of [
				[0, 0],
				[r, 0],
				[-r, 0],
				[0, r],
				[0, -r]
			]) {
				const x = px + dx;
				const y = py + dy;
				if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) return true;
			}
		}
		return false;
	}
	terrainBlocked(px, py) {
		const open = this.gateOpen();
		for (const [dx, dy] of [
			[0, 0],
			[6, 0],
			[-6, 0],
			[0, 6],
			[0, -6]
		]) {
			const tx = Math.floor((px + dx) / TILE);
			const ty = Math.floor((py + dy) / TILE);
			if (!isOpen(this.world.cells, tx, ty, open)) return true;
		}
		return false;
	}
	releaseBuildings() {
		if (this.area !== "forest") return;
		for (let n = 0; n < 8; n++) {
			if (!this.hitsBuilding(this.x, this.y)) return;
			let box = null;
			for (const b of this.buildings) {
				const next = this.buildingBox(b);
				if (this.x > next.x0 - 4 && this.x < next.x1 + 4 && this.y > next.y0 - 4 && this.y < next.y1 + 4) {
					box = next;
					break;
				}
			}
			if (!box) return;
			const options = [
				{ x: box.x1 + 5, y: this.y },
				{ x: box.x0 - 5, y: this.y },
				{ x: this.x, y: box.y1 + 5 },
				{ x: this.x, y: box.y0 - 5 }
			];
			options.sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y));
			let placed = false;
			for (const spot of options) {
				if (this.terrainBlocked(spot.x, spot.y) || this.hitsBuilding(spot.x, spot.y)) continue;
				this.x = spot.x;
				this.y = spot.y;
				placed = true;
				break;
			}
			if (!placed) this.y += 4;
		}
	}
	sim(dt) {
		this.time += dt;
		if (this.timeMode === "auto") this.clock = (this.clock + dt / 75) % 1;
		this.happy = Math.max(0, this.happy - dt);
		this.hop = Math.max(0, this.hop - dt);
		this.toastT = Math.max(0, this.toastT - dt);
		const findWas = this.findT;
		this.findT = Math.max(0, this.findT - dt);
		if (findWas > 0 && this.findT === 0) this.pumpFind();
		this.humanizeT = Math.max(0, this.humanizeT - dt);
		this.boyFormT = Math.max(0, this.boyFormT - dt);
		if (this.boyFormT > 0 && !this.reduce && Math.random() < dt * 28) this.spawnTransformMote();
		this.chopFlashT = Math.max(0, this.chopFlashT - dt);
		this.warned = Math.max(0, this.warned - dt);
		if (this.elixirT > 0) {
			const prev = this.elixirT;
			this.elixirT = Math.max(0, this.elixirT - dt);
			if (!this.reduce && Math.random() < dt * 16) this.spawnElixirMote();
			if (prev > 0 && this.elixirT === 0) {
				this.toastMsg("Фиолетовый свет погас");
				this.persist();
			}
		}
		if (this.soupT > 0) {
			const prev = this.soupT;
			this.soupT = Math.max(0, this.soupT - dt);
			this.simSoup(dt);
			if (prev > 0 && this.soupT === 0) {
				this.soupMotes = [];
				this.toastMsg("Помутнение рассеялось");
				this.persist();
			}
		} else if (this.soupMotes.length) this.soupMotes = [];
		if (this.mode === "play") this.simCalendar(dt);
		this.simSeason(dt);
		if (this.fx) {
			this.fx.t = Math.max(0, this.fx.t - dt);
			if (this.fx.t === 0) this.fx = null;
		}
		if (this.queue.length && this.mode === "ending") {
			this.lineT += dt;
			if (this.lineT > 3.6) this.advance();
		}
		const playing = this.mode === "play" && this.queue.length === 0 && !this.fishing;
		const prevX = this.x;
		const prevY = this.y;
		if (this.fishing && this.mode === "play") this.simFish(dt);
		if (playing) {
			const a = this.axis();
			const spd = 78;
			const vx = a.x * spd * dt;
			const vy = a.y * spd * dt;
			if (a.x !== 0 || a.y !== 0) {
				if (Math.abs(a.x) > Math.abs(a.y)) this.facing = a.x > 0 ? "right" : "left";
				else this.facing = a.y > 0 ? "down" : "up";
			}
			if (!this.blocked(this.x + vx, this.y)) this.x += vx;
			if (!this.blocked(this.x, this.y + vy)) this.y += vy;
			this.x = clamp(this.x, 12, this.mapW() * TILE - 12);
			this.y = clamp(this.y, 12, this.mapH() * TILE - 12);
			this.releaseBuildings();
			this.moving = Math.hypot(this.x - prevX, this.y - prevY) > .01;
			if (this.area === "cave" && this.moving) this.caveWalk += Math.hypot(this.x - prevX, this.y - prevY);
			this.reveal();
			this.collect();
			if (this.area === "forest") this.simGarden(dt);
			if (this.area === "forest") this.checkStory(dt);
			this.syncMine();
		} else if (this.mode === "ending") {
			const m = this.maruraPos();
			const tx = m.x - 18;
			const ty = m.y + 2;
			this.x += clamp(tx - this.x, -40 * dt, 40 * dt);
			this.y += clamp(ty - this.y, -40 * dt, 40 * dt);
			this.facing = "right";
			this.moving = true;
			this.spawnHeart(this.forest.marura.x, this.forest.marura.y - 10, 1);
		} else this.moving = false;
		this.speed = Math.hypot(this.x - prevX, this.y - prevY) / dt;
		this.anim += dt * (this.moving ? 9 : 2);
		if (this.choice?.kind === "flower" && this.mode === "play") {
			const flower = this.storyFlower();
			if (!flower || Math.hypot(this.x - flower.x, this.y - flower.y) > 52) this.choice = null;
		} else if (this.choice?.kind === "partner" || this.choice?.kind === "gift" || this.choice?.kind === "gift-n" || this.choice?.kind === "spring" || this.choice?.kind === "spring-n") {
			const partner = this.partnerBody();
			if (!partner || Math.hypot(this.x - partner.x, this.y - partner.y) > 42) this.choice = null;
		} else if (this.choice?.kind === "bungino" && this.mode === "play") {
			if (this.bunginoDist() > 56) {
				this.choice = null;
				this.bunginoHold = false;
			}
		} else if (this.choice?.kind === "kisssa" && this.mode === "play") {
			if (this.kisssaDist() > 56) {
				this.choice = null;
				this.kisssaHold = false;
			}
		} else if (this.choice?.kind === "hero" && this.mode === "play") {
			const partner = this.partnerBody();
			if (!partner || Math.hypot(this.x - partner.x, this.y - partner.y) > 48) this.choice = null;
		} else if (this.choice?.kind === "guide" && this.mode === "play") {
			const flower = this.storyFlower();
			if (!flower || Math.hypot(this.x - flower.x, this.y - flower.y) > 56) this.choice = null;
		} else if (this.choice?.kind === "errand" && this.mode === "play") {
			const dist = this.choice.who === "kisssa" ? this.kisssaDist() : this.bunginoDist();
			if (dist > 56) {
				this.choice = null;
				this.bunginoHold = false;
			}
		} else if (this.choice?.kind === "follow" && this.mode === "play") {
			const dist = this.choice.who === "kisssa" ? this.kisssaDist() : this.bunginoDist();
			if (dist > 48) this.choice = null;
		} else if (this.choice?.kind === "egor" && this.mode === "play") {
			if (this.egorDist() > 48) this.choice = null;
		}
		if (this.trade && this.mode === "play") {
			const spot = this.merchantAt(this.trade.who);
			if (!spot || Math.hypot(spot.x - this.x, spot.y - this.y) > 52) this.trade = null;
		}
		if (this.mineT > 0) this.mineT = Math.max(0, this.mineT - dt);
		this.egorAnim += dt;
		this.questT = Math.max(0, this.questT - dt);
		if (this.questT === 0 && this.questQueue.length) {
			this.questNote = this.questQueue.shift();
			this.questT = 3.5;
			this.sound.gold();
		}
		if (this.mode === "play") this.syncQuests();
		if (this.mode === "play") this.simDrops(dt);
		if (this.mode === "play") {
			if (this.kisssa) this.simKisssa(dt);
			if (this.area === "forest") this.spawnPetals(dt);
			if (this.bungino) this.simBungino(dt);
			this.simFinds(dt);
		}
		if (this.bannerT > 0) {
			this.bannerT = Math.max(0, this.bannerT - dt);
			if (this.bannerT === 0) {
				this.banner = this.bannerQueue.length ? this.bannerQueue.shift() : null;
				if (this.banner) {
					this.bannerT = 2.6;
					this.bannerKey++;
				}
				this.publish(true);
			}
		}
		if (this.snowFx > 0) this.snowFx = Math.max(0, this.snowFx - dt);
		if (this.moving && playing) {
			this.stepT -= dt;
			if (this.stepT <= 0) {
				this.stepT = .38;
				this.sound.step();
			}
		}
		this.simParts(dt);
		this.simCam(dt);
		if (playing || this.mode === "ending") {
			this.saveT += dt;
			if (this.saveT > 2.5) {
				this.persist();
				this.saveT = 0;
			}
		}
		this.publish(false);
	}
	simCam(dt) {
		let tx = this.x - 160;
		let ty = this.y - 120;
		if (this.mode === "menu" && this.area === "forest") {
			this.menuT += dt;
			const pts = [
				this.world.spawn,
				{
					x: 160,
					y: 320
				},
				{
					x: 448,
					y: 272
				},
				this.forest.marura
			];
			const span = this.reduce ? 999 : 7;
			const f = this.menuT / span;
			const i = Math.floor(f) % pts.length;
			const j = (i + 1) % pts.length;
			const t = this.reduce ? 0 : f - Math.floor(f);
			const ease = t * t * (3 - 2 * t);
			tx = pts[i].x + (pts[j].x - pts[i].x) * ease - 160;
			ty = pts[i].y + (pts[j].y - pts[i].y) * ease - 120;
		}
		const k = 1 - Math.exp(-7 * dt);
		this.camX += (tx - this.camX) * k;
		this.camY += (ty - this.camY) * k;
		this.camX = clamp(this.camX, 0, Math.max(0, this.mapW() * TILE - VIEW_W));
		this.camY = clamp(this.camY, 0, Math.max(0, this.mapH() * TILE - VIEW_H));
	}
	reveal() {
		const w = this.mapW();
		const h = this.mapH();
		const bits = this.fog();
		const tx = Math.floor(this.x / TILE);
		const ty = Math.floor(this.y / TILE);
		const r = 6;
		for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
			if (x < 0 || y < 0 || x >= w || y >= h) continue;
			if ((x - tx) ** 2 + (y - ty) ** 2 > r * r) continue;
			bits[y * w + x] = 1;
		}
		if (this.area !== "forest") return;
		let seen = 0;
		for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (this.explored[y * MAP_W + x] && isOpen(this.forest.cells, x, y, true)) seen++;
		if (seen / this.forest.walkable > .55) this.unlock("map");
		const m = this.forest.meadow;
		if (m.r && Math.hypot(this.x - m.x, this.y - m.y) < m.r) this.unlock("meadow");
	}
	collect() {
		if (this.area !== "forest") return;
		if (this.given >= FLOWER_GOAL) {
			for (const spark of SPARKS) {
				if (this.sparks.has(spark.id)) continue;
				if (Math.hypot(spark.x - this.x, spark.y - this.y) > 16) continue;
				this.sparks.add(spark.id);
				this.hop = .4;
				this.happy = .5;
				this.sound.crystal();
				this.burst(spark.x, spark.y - 6, 0xffe7a0);
				this.toastMsg(`Тёплая искорка ${this.sparks.size} из 3`);
				if (this.sparks.size >= 3 && !this.saharHuman) this.say(LINES.needPotion);
				this.persist();
			}
		}
		for (let i = this.loose.length - 1; i >= 0; i--) {
			const s = this.loose[i];
			if (Math.hypot(s.x - this.x, s.y - this.y) > 15) continue;
			this.loose.splice(i, 1);
			this.seeds++;
			this.hop = .35;
			this.sound.pickup();
			this.toastMsg(this.seeds === 1 ? "Семечко. Посади его: E" : `Семечки: ${this.seeds}`);
		}
		const before = this.heartCount();
		for (const p of this.world.pickups) {
			if (this.taken.has(p.id)) continue;
			if (Math.hypot(p.x - this.x, p.y - this.y) > 15) continue;
			this.taken.add(p.id);
			this.happy = .7;
			this.hop = .45;
			this.shake = 2;
			this.burst(p.x, p.y, p.kind === "heart" ? 0xff4d6d : p.kind === "gold" ? 0xf0c14e : 0x9fd8ff);
			if (p.kind === "gold") this.sound.gold();
			else if (p.kind === "crystal") this.sound.crystal();
			else this.sound.pickup();
			const n = this.heartCount();
			const text = p.kind === "crystal" ? "Тайная поляна отдала свой свет" : p.kind === "gold" ? "Золотое сердечко греет шарф" : n === 1 ? "Первое сердечко. Марура где-то рядом" : n === 3 ? "Три сердечка. Лозы дрогнули" : "Ещё одно тепло";
			this.toastMsg(text, 2.2);
		}
		if (before < 3 && this.heartCount() >= 3) {
			this.sound.gate();
			this.unlock("three");
		}
		if (before === 0 && this.heartCount() > 0) this.unlock("first");
		if (this.heartCount() === this.forest.pickups.length) this.unlock("all");
		if (this.heartCount() !== before) this.persist();
	}
	checkStory(dt) {
		if (this.area !== "forest") return;
		const phase = this.phase();
		if (phase === "night") {
			this.nightSec += dt;
			if (this.nightSec > 6) this.unlock("night");
		}
		const m = this.maruraPos();
		const d = Math.hypot(this.x - m.x, this.y - m.y);
		if (this.hero === "sahar" && d < 22 && this.heartCount() >= 3 && !this.cleared) this.beginEnding();
		else if (d < 26 && this.heartCount() < 3 && this.warned === 0) {
			this.warned = 8;
			this.toastMsg("Марура слышит тебя. Принеси ещё тепла — лозы упрямые.");
		}
	}
	beginEnding() {
		if (this.mode === "ending" || this.mode === "won") return;
		this.mode = "ending";
		this.queue = ENDING.map((l) => ({ ...l }));
		this.queueI = 0;
		this.lineT = 0;
		this.cleared = true;
		this.sound.win();
		this.unlock("meet");
		this.persist();
		this.publish(true);
	}
	nearestSpot(r) {
		let best = null;
		let bd = r;
		for (const s of this.world.spots) {
			if (s.kind === "gift" && this.taken.has("gift")) continue;
			if (s.kind === "flower" && this.taken.has("flower")) continue;
			if (s.kind === "marura") continue;
			if (s.kind === "curio" && (this.curios.has(s.id) || !this.curiousOpen())) continue;
			if (s.kind === "grove" && (this.groveSecret || !this.whereTalked)) continue;
			if (s.kind === "stash" && this.stashOpen) continue;
			if (s.kind === "depth" && this.depthSeen) continue;
			const d = Math.hypot(this.x - s.x, this.y - s.y);
			if (d < bd) {
				bd = d;
				best = s;
			}
		}
		return best;
	}
	useSpot(spot) {
		if (spot.kind === "sign") {
			this.say(spot.id === "sign-north" ? LINES.sign2 : LINES.sign);
			return;
		}
		if (spot.kind === "log") {
			this.say(LINES.log);
			return;
		}
		if (spot.kind === "gate") {
			if (this.gateOpen()) this.toastMsg("Лозы лежат тихо и пахнут яблоками");
			else this.say(LINES.gate);
			return;
		}
		if (spot.kind === "lantern") {
			if (!this.lamps.has(spot.id)) {
				this.lamps.add(spot.id);
				this.sound.pickup();
				this.burst(spot.x, spot.y - 10, 0xffe7a0);
				this.say(LINES.lamp);
				if (this.lamps.size >= 3) this.unlock("lamps");
			} else this.toastMsg("Фитиль уже ровный");
			return;
		}
		if (spot.kind === "gift") {
			this.taken.add("gift");
			this.sound.gold();
			this.burst(spot.x, spot.y - 6, 0xf0c14e);
			this.unlock("gift");
			this.say(LINES.gift);
			return;
		}
		if (spot.kind === "flower") {
			if (this.flowerFate === "cruel") return;
			this.openGuide();
			return;
		}
		if (spot.kind === "marura") {
			if (this.heartCount() >= 3) this.beginEnding();
			else this.say(LINES.early);
			this.persist();
			return;
		}
		if (spot.kind === "mine") {
			this.enterMine();
			return;
		}
		if (spot.kind === "exit") {
			this.exitMine();
			return;
		}
		if (spot.kind === "curio") {
			if (!this.curiousOpen() || this.curios.has(spot.id)) return;
			this.curios.add(spot.id);
			this.sound.pickup();
			this.burst(spot.x, spot.y - 6, 0xffe08a);
			this.toastMsg(this.curios.size >= 3 ? "Три блестяшки. Kisssa будет довольна" : "Блестяшка для Kisssa");
			this.syncQuests();
			return;
		}
		if (spot.kind === "grove") {
			if (!this.whereTalked || this.groveSecret) return;
			this.groveSecret = true;
			this.sound.gold();
			this.burst(spot.x, spot.y - 8, 0xf4a4c4);
			this.say({ name: "Поляна", text: "Под корнями сакуры лежит тёплое дупло. Kisssa, кажется, хранила здесь семечки и молчание." });
			this.syncQuests();
			return;
		}
		if (spot.kind === "tablet") {
			this.tabletSeen = true;
			this.sound.click();
			const extra = this.trinketTold ? " Знак совпадает с вещицей из воды." : "";
			this.say({ name: "Надпись", text: `Старая надпись: «Тепло уходит вниз, где камень помнит шаги. Знак волны ведёт к нише, которую не ищут».${extra}` });
			this.syncQuests();
			return;
		}
		if (spot.kind === "stash") {
			if (!this.tabletSeen) {
				this.toastMsg("Камень сидит глухо. Сначала тут была только стена");
				return;
			}
			if (this.stashOpen) return;
			this.stashOpen = true;
			this.sound.gold();
			this.burst(spot.x, spot.y - 6, 0xc084fc);
			this.say({ name: "Тайник", text: "Ниша открылась. Внутри один лунный гриб и пыль старых шагов." });
			this.syncQuests();
			return;
		}
		if (spot.kind === "depth") {
			if (this.depthSeen) return;
			this.depthSeen = true;
			this.sound.magic();
			this.burst(spot.x, spot.y - 6, 0x9fd8ff);
			this.say({ name: "Ниша", text: "В глубине тихо и чуть теплее. Кто-то оставлял здесь семечки и не подписывал их." });
			this.syncQuests();
			return;
		}
		this.persist();
	}
	say(line) {
		this.queue = [{ ...line }];
		this.queueI = 0;
		this.lineT = 0;
		this.gaisHold = line.name === "Gais";
		this.folkHold = this.isFolkName(line.name);
		this.sound.click();
		this.publish(true);
	}
	advance() {
		if (!this.queue.length) return;
		this.queueI++;
		this.lineT = 0;
		this.sound.click();
		if (this.queueI >= this.queue.length) {
			this.queue = [];
			this.queueI = 0;
			if (this.mode === "ending") this.mode = "won";
			this.gaisHold = false;
			this.folkHold = false;
			const next = this.afterDialog;
			this.afterDialog = null;
			if (next === "guide") this.openGuide();
			else if (next === "follow" && (this.followMenu === "kisssa" || this.followMenu === "bungino")) this.openFollow(this.followMenu);
		}
		this.publish(true);
	}
	toastMsg(text, dur = 1.8) {
		this.toast = text;
		this.toastDur = dur;
		this.toastT = dur;
		this.toastKey++;
		this.publish(true);
	}
	unlock(id) {
		if (this.achievements.has(id)) return;
		this.achievements.add(id);
		const item = ACHIEVEMENTS.find((a) => a.id === id);
		if (item && !this.booting) {
			if (id === "lumberjack") {
				this.lumberSeen = true;
				this.showBanner("Вырубщик лесов…", "Ты нарубил 500 брёвен! Кажется, лес тебя запомнит…");
			} else this.showBanner(item.title, item.detail);
		}
		this.persist();
	}
	showBanner(title, text) {
		const card = { kicker: "🏆 ДОСТИЖЕНИЕ ПОЛУЧЕНО!", title, text };
		if (this.banner && this.bannerT > 0) this.bannerQueue.push(card);
		else {
			this.banner = card;
			this.bannerT = 2.6;
			this.bannerKey++;
		}
		this.publish(true);
	}
	dismissBanner() {
		this.banner = this.bannerQueue.length ? this.bannerQueue.shift() : null;
		this.bannerT = this.banner ? 2.6 : 0;
		if (this.banner) this.bannerKey++;
		this.publish(true);
	}
	burst(x, y, color) {
		for (let i = 0; i < 12; i++) {
			const a = i / 12 * Math.PI * 2;
			const sp = 20 + Math.random() * 40;
			this.parts.push({
				x,
				y,
				vx: Math.cos(a) * sp,
				vy: Math.sin(a) * sp - 10,
				life: .5 + Math.random() * .3,
				max: .8,
				kind: 2,
				color,
				size: 2,
				screen: false
			});
		}
	}
	spawnHeart(x, y, n) {
		if (this.parts.length > 180 || this.reduce) return;
		for (let i = 0; i < n; i++) this.parts.push({
			x: x + (Math.random() - .5) * 16,
			y: y + (Math.random() - .5) * 8,
			vx: (Math.random() - .5) * 8,
			vy: -16 - Math.random() * 10,
			life: 1.2,
			max: 1.2,
			kind: 3,
			color: Math.random() > .5 ? 0xff4d6d : 0xf4a4c4,
			size: 2,
			screen: false
		});
	}
	spawnLeaf() {
		if (this.parts.length > 160 || this.reduce) return;
		const x0 = this.camX - 20;
		const y0 = this.camY - 20;
		const tx = Math.floor((x0 + Math.random() * 360) / 16);
		const ty = Math.floor((y0 + Math.random() * 80) / 16);
		const cell = this.world.cells[ty]?.[tx];
		if (!cell || cell.s !== "tree") return;
		const colors = [
			0xe09030,
			0xc45028,
			0xf0c050,
			0xa84820
		];
		this.parts.push({
			x: tx * 16 + 8,
			y: ty * 16,
			vx: -8 + Math.random() * 16,
			vy: 10 + Math.random() * 14,
			life: 3.5,
			max: 3.5,
			kind: 0,
			color: colors[Math.floor(Math.random() * colors.length)],
			size: 2,
			screen: false
		});
	}
	simParts(dt) {
		if ((this.mode === "menu" || this.mode === "won") && this.area === "forest") this.spawnHeart(this.forest.marura.x, this.forest.marura.y - 12, this.reduce ? 0 : 1);
		for (let i = this.parts.length - 1; i >= 0; i--) {
			const p = this.parts[i];
			p.life -= dt;
			if (p.life <= 0) {
				this.parts.splice(i, 1);
				continue;
			}
			if (p.kind === 0) p.vx += Math.sin(this.time * 3 + p.y) * dt * 12;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			if (p.kind === 2 || p.kind === 3) p.vy += 20 * dt;
			if (p.kind === 4) p.vy -= 10 * dt;
			if (p.kind === 8) {
				p.vx += Math.sin(this.time * 2 + p.y * 0.05) * dt * 10;
				p.vy += Math.cos(this.time * 1.5 + p.x * 0.04) * dt * 8;
				p.vx *= 1 - dt;
				p.vy *= 1 - dt;
			}
			if (p.screen && p.y > 244) p.y = -4;
		}
	}
	draw() {
		const ctx = this.ctx;
		const shakeX = this.reduce ? 0 : Math.sin(this.time * 42) * this.shake;
		const shakeY = this.reduce ? 0 : Math.cos(this.time * 37) * this.shake;
		this.shake = Math.max(0, this.shake - .08);
		const camX = Math.floor(this.camX + shakeX);
		const camY = Math.floor(this.camY + shakeY);
		ctx.imageSmoothingEnabled = false;
		ctx.clearRect(0, 0, 320, 240);
		const w = this.mapW();
		const h = this.mapH();
		const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
		const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
		const x1 = Math.min(w - 1, Math.floor((camX + VIEW_W) / TILE) + 1);
		const y1 = Math.min(h - 1, Math.floor((camY + VIEW_H) / TILE) + 2);
		const frame = Math.floor(this.time * 4) % 4;
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
			const cell = this.world.cells[ty]?.[tx];
			if (!cell) continue;
			this.drawTile(ctx, cell, tx, ty, camX, camY, frame);
		}
		this.drawPlantMark(ctx, camX, camY);
		const list = [];
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
			const cell = this.world.cells[ty]?.[tx];
			if (!cell?.s) continue;
			const wx = tx * 16 + 8;
			const wy = ty * 16 + 15;
			list.push({
				y: wy,
				draw: () => this.drawProp(ctx, cell, wx - camX, wy - camY, tx, ty)
			});
		}
		if (this.area === "forest") for (const p of this.forest.pickups) {
			if (this.taken.has(p.id)) continue;
			const bob = Math.sin(this.time * 3 + p.x * .05) * 2;
			list.push({
				y: p.y,
				draw: () => {
					const spr = p.kind === "gold" ? this.sheet.gold : p.kind === "crystal" ? this.sheet.crystal : this.sheet.heart;
					this.blit(ctx, spr, p.x - camX, p.y + bob - camY);
				}
			});
		}
		if (this.area === "forest") for (const s of this.loose) {
			const bob = Math.sin(this.time * 3 + s.x) * 1.5;
			list.push({
				y: s.y,
				draw: () => {
					const x = s.x - camX;
					const y = s.y + bob - camY;
					const pulse = this.reduce ? .75 : .55 + Math.sin(this.time * 4 + s.x) * .25;
					const radius = this.reduce ? 11 : 12 + Math.sin(this.time * 3 + s.y) * 2;
					ctx.save();
					ctx.globalCompositeOperation = "lighter";
					const grd = ctx.createRadialGradient(x, y, 1, x, y, radius);
					grd.addColorStop(0, `rgba(255, 230, 140, ${pulse})`);
					grd.addColorStop(.45, `rgba(255, 170, 60, ${pulse * .45})`);
					grd.addColorStop(1, "rgba(255, 170, 60, 0)");
					ctx.fillStyle = grd;
					ctx.beginPath();
					ctx.arc(x, y, radius, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
					this.blitScale(ctx, this.sheet.seed, x, y, 1.3);
				}
			});
		}
		if (this.area === "forest") for (const drop of this.drops) {
			const bob = Math.sin(this.time * 3 + drop.x) * (drop.item === "branch" ? 2 : 1);
			list.push({
				y: drop.y,
				draw: () => this.drawDrop(ctx, drop, camX, camY, bob)
			});
		}
		if (this.area === "forest") for (const plot of this.plots) list.push({
			y: plot.y,
			draw: () => {
				const grown = plot.left <= 0;
				const t = grown ? 1 : 1 - plot.left / 5;
				const frames = this.sheet.grow;
				const idx = grown ? frames.length - 1 : Math.min(frames.length - 1, Math.floor(t * frames.length));
				const frac = grown ? 0 : t * frames.length % 1;
				const spr = grown ? this.sheet.flower : frames[idx];
				const sway = Math.sin(this.time * (grown ? 2.2 : 3.4) + plot.x) * (grown ? .8 : .25 + idx * .1);
				const rise = grown ? Math.sin(this.time * 2.4 + plot.y) * .5 : frac * 2;
				this.blit(ctx, spr, plot.x - camX + sway, plot.y - rise - camY);
			}
		});
		for (const find of this.finds) {
			if (find.area !== this.area) continue;
			const bob = Math.sin(this.time * 2.4 + find.x) * 0.6;
			list.push({
				y: find.y,
				draw: () => this.drawFind(ctx, find, camX, camY, bob)
			});
		}
		const flower = this.area === "forest" ? this.forest.spots.find((s) => s.kind === "flower") : null;
		if (flower && this.flowerFate !== "cruel") list.push({
			y: flower.y,
			draw: () => {
				const sway = Math.sin(this.time * 2) * .6;
				this.blit(ctx, this.sheet.flower, flower.x - camX + sway, flower.y - camY);
			}
		});
		if (this.area === "forest" && this.given >= FLOWER_GOAL) {
			for (const spark of SPARKS) {
				if (this.sparks.has(spark.id)) continue;
				const bob = Math.sin(this.time * 3 + spark.x) * 1.4;
				list.push({
					y: spark.y,
					draw: () => {
						const x = spark.x - camX;
						const y = spark.y + bob - camY;
						ctx.save();
						ctx.globalCompositeOperation = "lighter";
						ctx.fillStyle = "rgba(255, 220, 140, 0.45)";
						ctx.beginPath();
						ctx.arc(x, y, 8, 0, Math.PI * 2);
						ctx.fill();
						ctx.restore();
						this.blit(ctx, this.sheet.gold, x, y);
					}
				});
			}
		}
		if (this.area === "forest") {
			for (const b of this.buildings) {
				const sy = b.ty * TILE + 15;
				list.push({
					y: sy,
					draw: () => {
						const spr = b.kind === "house" ? this.sheet.house : this.sheet.bed;
						const px = b.tx * TILE + 8 - camX;
						const py = sy - camY;
						this.blit(ctx, spr, px, py);
						const snow = this.snowCover();
						if (snow > 0.4) {
							const wide = b.kind === "house" ? 8 + Math.round(snow * 6) : 6;
							ctx.fillStyle = `rgba(255,255,255,${0.88 * snow})`;
							ctx.fillRect(Math.round(px - wide / 2), Math.round(py - (b.kind === "house" ? 26 : 12)), wide, 2);
							if (snow > 0.75) ctx.fillRect(Math.round(px - wide / 2 + 2), Math.round(py - (b.kind === "house" ? 28 : 14)), wide - 4, 1);
						}
					}
				});
			}
			if (this.mineOpen) {
				const my = MINE_MOUTH.ty * TILE + 8;
				list.push({
					y: my,
					draw: () => this.blit(ctx, this.sheet.hatch, MINE_MOUTH.tx * TILE + 8 - camX, MINE_MOUTH.ty * TILE + 15 - camY)
				});
			}
		}
		if (this.kisssa && this.kisssa.area === this.area) {
			const cat = this.kisssa;
			list.push({
				y: cat.y,
				draw: () => {
					const frame = cat.pose === "sit" || cat.pause > 0 || this.kisssaHold ? 0 : Math.floor(cat.anim) % 2;
					const facing = cat.facing === "left" ? "left" : cat.facing === "right" ? "right" : cat.facing === "up" ? "up" : "down";
					const spr = this.sheet.cat[facing][frame];
					const lie = cat.pose === "lie";
					const sit = cat.pose === "sit" || lie ? (lie ? 4 : 2) : 0;
					ctx.fillStyle = "rgba(40,24,20,0.28)";
					ctx.fillRect(Math.round(cat.x - camX - 3), Math.round(cat.y - camY - 1 + sit), 6, 1);
					this.blitScale(ctx, spr, cat.x - camX, cat.y - camY + sit, 0.5);
				}
			});
		}
		if (this.area === "forest") {
			const fisher = { x: PIER.tx * TILE + 8, y: PIER.ty * TILE + 10 };
			list.push({
				y: fisher.y,
				draw: () => this.drawEgor(ctx, fisher.x - camX, fisher.y - camY)
			});
			const gx = GAIS.tx * TILE + 8;
			const gy = GAIS.ty * TILE + 12;
			list.push({
				y: gy,
				draw: () => this.drawGais(ctx, gx - camX, gy - camY)
			});
			for (const id of Object.keys(this.folk || {})) {
				const npc = this.folk[id];
				list.push({
					y: npc.y,
					draw: () => this.drawOneFolk(ctx, id, camX, camY)
				});
			}
			for (const [tx, ty] of [[39, 30], [42, 29], [40, 33]]) {
				const fy = ty * TILE + 14;
				list.push({
					y: fy,
					draw: () => this.drawGladeBloom(ctx, tx * TILE + 8 - camX, fy - camY, tx + ty)
				});
			}
		}
		if (this.bungino && this.bungino.area === this.area && (this.rockForm ? this.rockSheet || this.sheet.bungino : this.sheet.bungino)) {
			const stone = this.bungino;
			const pack = this.rockForm && this.rockSheet ? this.rockSheet : this.sheet.bungino;
			list.push({
				y: stone.y,
				draw: () => {
					const frame = stone.pause > 0 || this.bunginoHold ? 0 : Math.floor(stone.anim) % 2;
					const facing = stone.facing === "left" ? "left" : stone.facing === "right" ? "right" : stone.facing === "up" ? "up" : "down";
					const spr = pack[facing][frame];
					ctx.fillStyle = "rgba(20,16,24,0.45)";
					ctx.fillRect(Math.round(stone.x - camX - 6), Math.round(stone.y - camY - 1), 12, 2);
					this.blit(ctx, spr, stone.x - camX, stone.y - camY);
				}
			});
		}
		const sahar = this.saharPos();
		const marura = this.maruraPos();
		if (this.area === "forest" || this.hero === "sahar") list.push({
			y: sahar.y,
			draw: () => this.drawActor(ctx, camX, camY, "sahar", sahar, this.hero === "sahar")
		});
		if (this.area === "forest" || this.hero === "marura") list.push({
			y: marura.y,
			draw: () => this.drawActor(ctx, camX, camY, "marura", marura, this.hero === "marura")
		});
		for (const s of this.world.spots) {
			const show = (s.kind === "curio" && this.curiousOpen() && !this.curios.has(s.id))
				|| (s.kind === "grove" && this.whereTalked && !this.groveSecret)
				|| s.kind === "tablet"
				|| (s.kind === "stash" && !this.stashOpen)
				|| (s.kind === "depth" && !this.depthSeen);
			if (!show) continue;
			list.push({
				y: s.y,
				draw: () => this.drawMark(ctx, s, camX, camY)
			});
		}
		list.sort((a, b) => a.y - b.y);
		for (const item of list) item.draw();
		this.drawParts(ctx, camX, camY);
		this.drawReflect(ctx, camX, camY);
		this.drawLight(ctx, camX, camY);
		if (this.mode !== "menu") this.drawFog(ctx, camX, camY, x0, y0, x1, y1);
		this.drawSeasonWash(ctx);
		this.drawPreview(ctx, camX, camY);
		this.drawFx(ctx);
		this.drawSoup(ctx);
		this.drawFish(ctx);
		ctx.fillStyle = "rgba(16,10,18,0.18)";
		ctx.fillRect(0, 0, 320, 5);
		ctx.fillRect(0, 235, 320, 5);
		ctx.fillRect(0, 0, 5, 240);
		ctx.fillRect(315, 0, 5, 240);
	}
	drawTile(ctx, cell, tx, ty, camX, camY, frame) {
		const g = this.sheet.ground;
		const dx = tx * 16 - camX;
		const dy = ty * 16 - camY;
		const painted = this.area !== "cave" && this.terrain?.ready && this.terrain.draw(ctx, this.world.cells, cell, tx, ty, Math.floor(this.time * 2), dx, dy);
		if (!painted) {
			let tile = g.grass[cell.v % g.grass.length];
			if (cell.g === "path") tile = g.path[cell.v % g.path.length];
			else if (cell.g === "meadow") tile = g.meadow[cell.v % g.meadow.length];
			else if (cell.g === "tall") tile = g.tall[cell.v % g.tall.length];
			else if (cell.g === "water") tile = g.water[frame];
			else if (cell.g === "puddle") tile = g.puddle[frame];
			else if (cell.g === "bridge") tile = g.bridge[0];
			else if (cell.g === "sand") tile = null;
			else if (cell.g === "cave") tile = g.cave[cell.v % g.cave.length];
			if (cell.g === "sand") {
				const n = hash(tx, ty);
				ctx.fillStyle = "#e4c27a";
				ctx.fillRect(dx, dy, 16, 16);
				ctx.fillStyle = "#f3ddb0";
				ctx.fillRect(dx, dy, 16, 2);
				ctx.fillStyle = "#c9a25c";
				ctx.fillRect(dx + (n % 11), dy + 4 + ((n >> 3) % 8), 2, 1);
				ctx.fillStyle = "#efe0b8";
				ctx.fillRect(dx + ((n >> 5) % 12), dy + 9, 1, 1);
			} else ctx.drawImage(tile, dx, dy);
		} else if (cell.g === "bridge") {
			if (!this.planks) this.planks = woodOverlay(this.sheet.ground.bridge[0]);
			ctx.drawImage(this.planks, dx, dy);
		} else if (cell.g === "tall" && !cell.s) {
			for (const x of [1, 5, 8, 12]) {
				ctx.fillStyle = "#3e5824";
				ctx.fillRect(dx + x, dy + 15, 1, 1);
				ctx.fillStyle = "#6a9440";
				ctx.fillRect(dx + x, dy + 14, 1, 1);
				ctx.fillStyle = "#8aaa58";
				ctx.fillRect(dx + x, dy + 13, 1, 1);
				ctx.fillStyle = "#c8e090";
				ctx.fillRect(dx + x, dy + 12, 1, 1);
			}
		} else if (cell.g === "meadow" && !cell.s && cell.v % 2 === 0) {
			ctx.fillStyle = "#f4a4c4";
			ctx.fillRect(dx + 8, dy + 8, 1, 1);
			ctx.fillStyle = "#ffe08a";
			ctx.fillRect(dx + 11, dy + 4, 1, 1);
			ctx.fillStyle = "#fff6fb";
			ctx.fillRect(dx + 4, dy + 5, 1, 1);
		}
		this.dressTile(ctx, cell, tx, ty, dx, dy);
		if (!cell.s && cell.g === "meadow" && this.inGrove(tx, ty) && cell.v % 3 === 0) {
			ctx.fillStyle = "#e07098";
			ctx.fillRect(dx + 4, dy + 12, 1, 2);
			ctx.fillStyle = "#f4a4c4";
			ctx.fillRect(dx + 3, dy + 11, 2, 2);
			ctx.fillStyle = "#ffd0ea";
			ctx.fillRect(dx + 11, dy + 8, 2, 2);
		}
		if (!painted && (cell.g === "path" || cell.g === "bridge")) {
			ctx.fillStyle = "#8a6844";
			const n = (x, y) => {
				const c = this.world.cells[y]?.[x];
				return !c || c.g !== "path" && c.g !== "bridge";
			};
			if (n(tx, ty - 1)) ctx.fillRect(dx, dy, 16, 1);
			if (n(tx, ty + 1)) ctx.fillRect(dx, dy + 16 - 1, 16, 1);
			if (n(tx - 1, ty)) ctx.fillRect(dx, dy, 1, 16);
			if (n(tx + 1, ty)) ctx.fillRect(dx + 16 - 1, dy, 1, 16);
		}
	}
	drawProp(ctx, cell, x, y, tx, ty) {
		if (this.area !== "cave" && tx === COFFEE.tx && ty === COFFEE.ty) {
			this.drawCafe(ctx, x, y);
			return;
		}
		const s = this.sheet;
		if (cell.s === "tree") {
			const v = (tx * 3 + ty) % s.tree.length;
			const flip = tx + ty & 1;
			const key = `${tx},${ty}`;
			const hit = this.chopFlash === key && this.chopFlashT > 0;
			const ox = hit ? Math.sin(this.time * 48) > 0 ? 1 : -1 : 0;
			this.blit(ctx, flip ? this.treesL[v] : s.tree[v], x + ox, y);
			this.drawSnowCap(ctx, x + ox, y, "tree");
			const hp = this.treeHp.get(key);
			if (hp && hp < 4) {
				ctx.fillStyle = "#3a2416";
				for (let i = 0; i < 4 - hp; i++) ctx.fillRect(Math.round(x - 1 + i), Math.round(y - 16 - i), 1, 4);
			}
			return;
		}
		if (cell.s === "bush") {
			this.blit(ctx, s.bush, x, y);
			this.drawSnowCap(ctx, x, y, "bush");
		} else if (cell.s === "rock") {
			this.blit(ctx, s.rock, x, y);
			this.drawSnowCap(ctx, x, y, "rock");
		} else if (cell.s === "stump") this.blit(ctx, s.stump, x, y);
		else if (cell.s === "gift") this.blit(ctx, this.taken.has("gift") ? s.stump : s.gift, x, y);
		else if (cell.s === "lantern") this.blit(ctx, s.lantern, x, y);
		else if (cell.s === "sign") this.blit(ctx, s.sign, x, y);
		else if (cell.s === "log") this.blit(ctx, s.log, x, y);
		else if (cell.s === "gate") this.blit(ctx, this.gateOpen() ? s.gateOpen : s.gate, x, y);
		else if (cell.s === "wall") this.blit(ctx, s.wall, x, y);
		else if (cell.s === "vein") {
			const key = `${tx},${ty}`;
			const hit = this.chopFlash === key && this.chopFlashT > 0;
			const ox = hit ? (Math.sin(this.time * 48) > 0 ? 1 : -1) : 0;
			this.blit(ctx, s.wall, x + ox, y);
			ctx.fillStyle = "#c4b4a2";
			ctx.fillRect(Math.round(x - 4), Math.round(y - 9), 3, 2);
			ctx.fillStyle = "#8d7b68";
			ctx.fillRect(Math.round(x + 1), Math.round(y - 6), 2, 2);
			const hp = this.veinHp.get(key) ?? 3;
			if (hp < 3) {
				ctx.fillStyle = "#241c16";
				ctx.fillRect(Math.round(x - 3), Math.round(y - 8), 4 + (3 - hp), 1);
			}
		}
		else if (cell.s === "amethyst") this.blit(ctx, s.amethyst, x, y);
		else if (cell.s === "sapphire") this.blit(ctx, s.sapphire, x, y);
		else if (cell.s === "sakura") {
			this.blit(ctx, s.sakura, x, y);
			this.drawSnowCap(ctx, x, y, "sakura");
		}
	}
	drawActor(ctx, camX, camY, who, pos, active) {
		const moving = active && this.moving;
		const frame = moving ? Math.floor(this.anim) % 2 : 0;
		const lift = active && this.hop > 0 ? Math.sin(this.hop / .45 * Math.PI) * 5 : Math.sin(this.time * (active ? 2 : 1.5) + pos.x) * .5;
		let spr;
		const suited = (who === "sahar" && this.snowSahar) || (who === "marura" && this.snowMarura);
		if (suited) {
			const facing = active ? this.facing : "down";
			if (facing === "left") spr = frame === 1 ? this.leftWalk() : this.leftSheet;
			else if (facing === "right") spr = this.sheet.sahar.right[frame];
			else if (facing === "up") spr = this.sheet.sahar.up[frame];
			else spr = this.sheet.sahar.down[frame];
		} else {
		const boy = this.sheet.saharok;
		const forming = this.boyFormT > 0 && !this.reduce;
		const showBoy = who === "sahar" && boy && this.saharHuman && (!forming || Math.sin(this.time * 28) > 0);
		if (showBoy) {
			const facing = active ? this.facing : "down";
			if (facing === "left") spr = frame === 1 ? this.boyLeftStep() : this.boyLeftIdle();
			else if (facing === "right") spr = boy.right[frame];
			else if (facing === "up") spr = boy.up[frame];
			else spr = boy.down[frame];
		} else if (who === "sahar") {
			const facing = active ? this.facing : "down";
			if (active && this.happy > 0 && facing !== "up") spr = this.happySprite();
			else if (facing === "left") spr = frame === 1 ? this.leftWalk() : this.leftSheet;
			else if (facing === "right") spr = this.sheet.sahar.right[frame];
			else if (facing === "up") spr = this.sheet.sahar.up[frame];
			else spr = this.sheet.sahar.down[frame];
		} else if (this.given < FLOWER_GOAL || (this.humanizeT > 0 && Math.sin(this.time * 28) > 0)) {
			const frames = this.sheet.marura;
			spr = frames[Math.floor(this.time * 3) % frames.length];
		} else {
			const facing = active ? this.facing : "down";
			const blink = !moving && Math.floor(this.time * 2.2) % 7 === 0;
			if (facing === "left") spr = frame === 1 ? this.maruraLeftStep() : this.maruraLeftIdle();
			else if (facing === "right") spr = this.sheet.maruraWalk.right[frame];
			else if (facing === "up") spr = this.sheet.maruraWalk.up[frame];
			else spr = blink && !this.maruraArt ? this.sheet.maruraGirl[2] : this.sheet.maruraWalk.down[frame];
		}
		}
		const px = pos.x - camX;
		const py = pos.y - lift - camY;
		ctx.fillStyle = "rgba(40,24,20,0.35)";
		ctx.fillRect(Math.round(px - 6), Math.round(py - 1), 12, 2);
		ctx.fillRect(Math.round(px - 4), Math.round(py - 2), 8, 1);
		this.blit(ctx, spr, px, py);
		if (suited && who === "marura") {
			ctx.fillStyle = "#f4a4c4";
			ctx.fillRect(Math.round(px - 1), Math.round(py - 18), 2, 2);
			ctx.fillStyle = "#fff6fb";
			ctx.fillRect(Math.round(px), Math.round(py - 19), 1, 1);
		}
		if (suited && active && this.snowFx > 0) {
			ctx.fillStyle = "rgba(255,255,255,0.85)";
			ctx.fillRect(Math.round(px - 2), Math.round(py - 22), 1, 1);
			ctx.fillRect(Math.round(px + 3), Math.round(py - 16), 1, 1);
			ctx.fillRect(Math.round(px - 4), Math.round(py - 12), 1, 1);
		}
		if (active && this.boyFormT > 0 && who === "sahar" && !suited) {
			const pulse = .45 + Math.sin(this.time * 10) * .2;
			ctx.save();
			ctx.globalCompositeOperation = "lighter";
			const grd = ctx.createRadialGradient(px, py - 16, 2, px, py - 14, 30);
			grd.addColorStop(0, `rgba(230, 190, 255, ${pulse})`);
			grd.addColorStop(1, "rgba(90, 20, 160, 0)");
			ctx.fillStyle = grd;
			ctx.beginPath();
			ctx.arc(px, py - 14, 30, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
		if (active && this.elixirT > 0) {
			const pulse = .35 + Math.sin(this.time * 6) * .15;
			ctx.save();
			ctx.globalCompositeOperation = "lighter";
			const grd = ctx.createRadialGradient(px, py - 16, 2, px, py - 14, 26);
			grd.addColorStop(0, `rgba(216, 160, 255, ${pulse})`);
			grd.addColorStop(1, "rgba(120, 40, 200, 0)");
			ctx.fillStyle = grd;
			ctx.beginPath();
			ctx.arc(px, py - 14, 26, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
		if (who === "marura" && !this.snowMarura) this.drawMotes(ctx, camX, camY);
	}
	drawSahar(ctx, camX, camY) {
		this.drawActor(ctx, camX, camY, this.hero, { x: this.x, y: this.y }, true);
	}
	leftWalkSpr = null;
	happyLeft = null;
	happyRight = null;
	leftWalk() {
		if (!this.leftWalkSpr) this.leftWalkSpr = flipSprite(this.sheet.sahar.right[1]);
		return this.leftWalkSpr;
	}
	maruraLeftIdle() {
		if (!this.maruraLeft) this.maruraLeft = flipSprite(this.sheet.maruraWalk.right[0]);
		return this.maruraLeft;
	}
	maruraLeftStep() {
		if (!this.maruraLeftWalk) this.maruraLeftWalk = flipSprite(this.sheet.maruraWalk.right[1]);
		return this.maruraLeftWalk;
	}
	boyLeftIdle() {
		if (!this.boyLeft && this.sheet.saharok) this.boyLeft = flipSprite(this.sheet.saharok.right[0]);
		return this.boyLeft;
	}
	boyLeftStep() {
		if (!this.boyLeftWalk && this.sheet.saharok) this.boyLeftWalk = flipSprite(this.sheet.saharok.right[1]);
		return this.boyLeftWalk;
	}
	happySprite() {
		if (this.facing === "left") {
			if (!this.happyLeft) this.happyLeft = flipSprite(this.sheet.saharHappy);
			return this.happyLeft;
		}
		if (this.facing === "right") {
			if (!this.happyRight) this.happyRight = flipSprite(this.sheet.saharHappy);
			return this.sheet.saharHappy;
		}
		return this.sheet.saharHappy;
	}
	drawMotes(ctx, camX, camY) {
		const m = this.maruraPos();
		const n = this.mode === "ending" || this.mode === "won" ? 10 : 6;
		for (let i = 0; i < n; i++) {
			const a = this.time * 1.4 + i * Math.PI * 2 / n;
			const x = m.x + Math.cos(a) * (10 + i % 3 * 3) - camX;
			const y = m.y - 16 + Math.sin(a * 1.3) * 8 - camY;
			ctx.fillStyle = i % 2 ? "#fff1a8" : "#ffd0e6";
			ctx.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
		}
	}
	blit(ctx, spr, x, y) {
		ctx.drawImage(spr.c, Math.round(x - spr.ax), Math.round(y - spr.ay));
	}
	blitScale(ctx, spr, x, y, scale) {
		const w = spr.c.width * scale;
		const h = spr.c.height * scale;
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(spr.c, Math.round(x - spr.ax * scale), Math.round(y - spr.ay * scale), Math.round(w), Math.round(h));
	}
	drawParts(ctx, camX, camY) {
		for (const p of this.parts) {
			const a = Math.max(0, p.life / p.max);
			const x = p.screen ? p.x : p.x - camX;
			const y = p.screen ? p.y : p.y - camY;
			ctx.fillStyle = `rgba(${p.color >> 16 & 255},${p.color >> 8 & 255},${p.color & 255},${a})`;
			if (p.kind === 3) {
				ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
				ctx.fillRect(Math.round(x + 2), Math.round(y), 2, 2);
				ctx.fillRect(Math.round(x), Math.round(y + 2), 4, 2);
			} else if (p.kind === 8) {
				const flap = Math.sin(this.time * 10 + p.x) > 0 ? 3 : 2;
				ctx.fillRect(Math.round(x), Math.round(y), 1, 2);
				ctx.fillRect(Math.round(x - flap), Math.round(y), flap, 2);
				ctx.fillRect(Math.round(x + 1), Math.round(y), flap, 2);
			} else ctx.fillRect(Math.round(x), Math.round(y), p.size, p.size);
		}
	}
	drawReflect(ctx, camX, camY) {
		ctx.save();
		ctx.beginPath();
		let any = false;
		const w = this.mapW();
		const h = this.mapH();
		const x0 = Math.max(0, Math.floor(camX / TILE));
		const y0 = Math.max(0, Math.floor(camY / TILE));
		const x1 = Math.min(w - 1, Math.floor((camX + VIEW_W) / TILE));
		const y1 = Math.min(h - 1, Math.floor((camY + VIEW_H) / TILE));
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
			const g = this.world.cells[ty]?.[tx]?.g;
			if (g === "water" || (g === "puddle" && !(tx === GAIS.tx && ty === GAIS.ty))) {
				ctx.rect(tx * 16 - camX, ty * 16 - camY, 16, 16);
				any = true;
			}
		}
		if (!any) {
			ctx.restore();
			return;
		}
		ctx.clip();
		ctx.globalAlpha = .4;
		const px = Math.round(this.x - camX);
		const py = Math.round(this.y - camY);
		ctx.translate(px, py + 20);
		ctx.scale(1, -.5);
		ctx.translate(-px, -py);
		this.drawSahar(ctx, camX, camY);
		ctx.restore();
	}
	drawLight(ctx, camX, camY) {
		if (this.area === "cave") {
			this.drawCaveLight(ctx, camX, camY);
			return;
		}
		const phase = this.phase();
		if (phase === "day") {
			ctx.fillStyle = "rgba(255,220,160,0.07)";
			ctx.fillRect(0, 0, 320, 240);
			return;
		}
		const g = this.lightCtx;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, 320, 240);
		g.globalCompositeOperation = "source-over";
		g.fillStyle = phase === "night" ? "rgba(8,10,26,0.62)" : "rgba(72,28,24,0.34)";
		g.fillRect(0, 0, 320, 240);
		g.globalCompositeOperation = "destination-out";
		const glow = (wx, wy, radius) => {
			const x = wx - camX;
			const y = wy - camY;
			const grd = g.createRadialGradient(x, y, 2, x, y, radius);
			grd.addColorStop(0, "rgba(0,0,0,1)");
			grd.addColorStop(1, "rgba(0,0,0,0)");
			g.fillStyle = grd;
			g.beginPath();
			g.arc(x, y, radius, 0, Math.PI * 2);
			g.fill();
		};
		for (const s of this.world.spots) {
			if (s.kind !== "lantern") continue;
			const tended = this.lamps.has(s.id);
			const flick = .85 + Math.sin(this.time * 5 + s.x) * .15;
			glow(s.x, s.y - 12, (tended ? 54 : 36) * flick);
		}
		glow(this.x, this.y - 8, phase === "night" ? 34 : 22);
		if (this.elixirT > 0) glow(this.x, this.y - 12, 58);
		const mare = this.maruraPos();
		glow(mare.x, mare.y - 14, this.mode === "ending" || this.mode === "won" ? 70 : 46);
		for (const s of this.loose) glow(s.x, s.y, 22);
		g.globalCompositeOperation = "source-over";
		ctx.drawImage(this.light, 0, 0, 320, 240);
		ctx.save();
		ctx.globalCompositeOperation = "lighter";
		for (const s of this.world.spots) {
			if (s.kind !== "lantern") continue;
			ctx.fillStyle = "rgba(255,210,120,0.35)";
			ctx.fillRect(Math.round(s.x - camX - 2), Math.round(s.y - 16 - camY), 4, 3);
		}
		ctx.restore();
	}
	drawFog(ctx, camX, camY, x0, y0, x1, y1) {
		const bits = this.fog();
		const w = this.mapW();
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
			if (bits[ty * w + tx]) continue;
			ctx.fillStyle = "rgba(8,6,14,0.72)";
			ctx.fillRect(tx * 16 - camX, ty * 16 - camY, 16, 16);
		}
	}
	exploredPct() {
		let seen = 0;
		for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (this.explored[y * MAP_W + x] && isOpen(this.forest.cells, x, y, true)) seen++;
		return Math.round(seen / Math.max(1, this.forest.walkable) * 100);
	}
	mapColor(cell) {
		if (!cell) return "#140c18";
		if (cell.g === "water") return cell.v >= 16 ? "#1d4f88" : "#3d86b4";
		if (cell.g === "sand") return "#e4c48a";
		if (cell.g === "puddle") return "#4a88c0";
		if (cell.g === "bridge") return "#a67848";
		if (cell.g === "path") return "#b08a68";
		if (cell.s === "tree") return "#7a3424";
		if (cell.s === "rock") return "#6d6572";
		if (cell.s === "bush") return "#3f6a32";
		if (cell.g === "meadow") return "#7aaa46";
		if (cell.g === "tall") return "#3f6a32";
		if (cell.g === "cave") return "#4a3a30";
		if (cell.s === "wall" || cell.s === "vein") return "#2a2430";
		if (cell.s === "amethyst") return "#a855f7";
		if (cell.s === "sapphire") return "#38bdf8";
		if (cell.s === "sakura") return "#f4a4c4";
		if (cell.s) return "#4a3428";
		return "#5f9448";
	}
	paintMap(canvas) {
		const cells = this.world.cells;
		const h = cells.length;
		const w = cells[0].length;
		const scale = this.area === "cave" ? 8 : 5;
		if (canvas.width !== w * scale) canvas.width = w * scale;
		if (canvas.height !== h * scale) canvas.height = h * scale;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.imageSmoothingEnabled = false;
		const bits = this.fog();
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				const seen = bits[y * w + x];
				ctx.fillStyle = seen ? this.mapColor(cells[y]?.[x]) : "#140c18";
				ctx.fillRect(x * scale, y * scale, scale, scale);
			}
		}
		if (this.area === "forest") {
			for (const b of this.buildings) {
				ctx.fillStyle = b.kind === "house" ? "#c4844c" : "#f4a4c4";
				for (const t of footprint(b.kind, b.tx, b.ty)) {
					if (t.tx < 0 || t.ty < 0 || t.tx >= w || t.ty >= h) continue;
					ctx.fillRect(t.tx * scale, t.ty * scale, scale, scale);
				}
			}
			if (this.mineOpen) {
				ctx.fillStyle = "#c084fc";
				ctx.fillRect(MINE_MOUTH.tx * scale, MINE_MOUTH.ty * scale, scale, scale);
			}
		}
		const tx = Math.max(0, Math.min(w - 1, Math.floor(this.x / TILE)));
		const ty = Math.max(0, Math.min(h - 1, Math.floor(this.y / TILE)));
		ctx.fillStyle = "#fff6ea";
		ctx.fillRect(tx * scale, ty * scale, scale, scale);
		ctx.fillStyle = "#ff5d86";
		ctx.fillRect(tx * scale + 1, ty * scale + 1, Math.max(1, scale - 2), Math.max(1, scale - 2));
	}
	reconcileAchievements() {
		const pending = [];
		const give = (id) => {
			if (this.achievements.has(id)) return;
			this.achievements.add(id);
			const item = ACHIEVEMENTS.find((a) => a.id === id);
			if (item) pending.push(item.title);
		};
		if (this.given >= FLOWER_GOAL) give("human-heart");
		if (this.saharHuman) give("new-life");
		if ((this.stacks.axe ?? 0) > 0) give("first-tool");
		if ((this.stacks.elixir ?? 0) > 0) give("moon-alchemist");
		if (this.logsCut >= 500) give("lumberjack");
		if (!pending.length) return;
		this.toastMsg(pending.length === 1 ? `Достижение: ${pending[0]}` : `Достижения: ${pending.join(", ")}`);
		this.persist();
	}
	quest() {
		const main = new Set(QUEST_DEFS.map((q) => q.id));
		const active = this.questList().filter((q) => q.status === "active" && main.has(q.id));
		if (this.mode === "ending") return "Марура рядом";
		if (active.length) return `${active[active.length - 1].title}: ${active[active.length - 1].progress}`;
		return "Вы вместе. Можно просто гулять";
	}
	hint() {
		if (this.mode !== "play" || this.queue.length) return null;
		if (this.placeKind) {
			const spot = this.plantSpot();
			const ok = this.canPlace(this.placeKind, spot.tx, spot.ty);
			const name = this.placeKind === "house" ? "домик" : "клумбу";
			return ok ? `E — поставить ${name}. Esc — отмена` : `Сюда ${name} не встать. Esc — отмена`;
		}
		if (this.area === "cave") {
			const gem = this.nearestCrystal(26);
			const hole = this.nearestSpot(28);
			const bd = this.bunginoDist();
			const gd = gem ? gem.d : 99;
			const hd = hole ? Math.hypot(hole.x - this.x, hole.y - this.y) : 99;
			const vein = this.nearestVein(22);
			const vd = vein ? vein.d : 99;
			if (hole && hole.kind === "exit" && hd <= 20) return "E — подняться наверх";
			if (bd < 30 && this.bunginoAsked && !this.rockForm && (this.stacks.soup ?? 0) > 0 && bd <= gd && bd <= hd && bd <= vd) return "E — отдать грибной супчик";
			if (bd < 30 && bd <= gd && bd <= hd && bd <= vd) return this.rockForm ? "E — поговорить со Скалой" : "E — поговорить с Бунгино";
			if (vein && vd <= gd && vd <= hd) return this.hand === "pick" ? "E — добывать булыжник" : (this.stacks.pick ?? 0) > 0 ? "Возьми кирку в руку" : "Нужна кирка: 2 ветки и 2 бревна";
			if (gem && gd <= hd) return gem.kind === "amethyst" ? "E — собрать аметист" : "E — собрать сапфир";
			if (hole && hole.kind === "exit") return "E — подняться наверх";
			return "Тёмная шахта. Кристаллы можно собрать";
		}
		const s = this.nearestSpot(28);
		const plot = this.nearestPlot(22);
		const tree = this.nearestTree(26);
		const partner = this.partnerBody();
		const pd = partner ? Math.hypot(partner.x - this.x, partner.y - this.y) : 99;
		const kd = this.kisssaDist();
		const ed = this.egorDist();
		const gaisD = this.area === "forest" ? this.gaisDist() : 99;
		const folkNear = this.nearestFolk(28);
		const folkD = folkNear ? folkNear.d : 99;
		const give = this.hero === "sahar" && this.blooms > 0 && this.given < FLOWER_GOAL && pd < 36;
		if (kd < 28 && kd <= pd && kd <= folkD && (!tree || kd <= tree.d) && (!s || kd <= Math.hypot(s.x - this.x, s.y - this.y)) && (!plot || kd <= Math.hypot(plot.x - this.x, plot.y - this.y))) return "E — поговорить с Kisssa";
		if (this.area === "forest" && gaisD < 26 && gaisD <= pd && gaisD <= kd && gaisD <= ed && gaisD <= folkD && (!tree || gaisD <= tree.d) && (!s || gaisD <= Math.hypot(s.x - this.x, s.y - this.y)) && (!plot || gaisD <= Math.hypot(plot.x - this.x, plot.y - this.y))) return "E — поговорить с Gais";
		if (folkNear && folkD <= pd && folkD <= kd && folkD <= ed && folkD <= gaisD && (!tree || folkD <= tree.d) && (!s || folkD <= Math.hypot(s.x - this.x, s.y - this.y)) && (!plot || folkD <= Math.hypot(plot.x - this.x, plot.y - this.y))) return `E — поговорить с ${this.folk[folkNear.id].name}`;
		if (tree && (!s || tree.d < Math.hypot(s.x - this.x, s.y - this.y)) && (!plot || tree.d < Math.hypot(plot.x - this.x, plot.y - this.y)) && tree.d < pd) {
			const left = this.swingsLeft(`${tree.tx},${tree.ty}`);
			return this.hasAxe() ? `E — топор, ещё ${left}` : `E — руками, ещё ${left}`;
		}
		if (plot && (!s || Math.hypot(plot.x - this.x, plot.y - this.y) < Math.hypot(s.x - this.x, s.y - this.y)) && Math.hypot(plot.x - this.x, plot.y - this.y) <= pd) return plot.left <= 0 ? "E — сорвать цветок" : "Цветок ещё растёт";
		if (give) return "E — предложить цветочки Маруре";
		if (partner && pd < 28) return "E — поговорить";
		if (ed < 26 && (!s || ed < Math.hypot(s.x - this.x, s.y - this.y)) && (!tree || ed < tree.d)) return "E — Егор Уитни";
		const water = this.nearestFishWater(26);
		if (water && (!tree || water.d < tree.d) && (!s || water.d < Math.hypot(s.x - this.x, s.y - this.y))) {
			return this.hand === "rod" ? "E — забросить удочку" : "Нужна удочка: ветка и два бревна в крафте";
		}
		if (this.hand === "seed" && this.seeds > 0 && !s) return "E — посадить на зелёную клетку";
		if (!this.seedLesson && this.seeds > 0 && this.hand !== "seed" && !s) return "Возьми семечко в руку";
		if (!s && this.hand === "empty") {
			const drop = this.nearestDrop(18, true);
			if (drop) return `E — поднять ${ITEMS[drop.item].name}`;
		}
		if (!s && this.canDropHand()) return `E — положить ${ITEMS[this.hand].name}`;
		if (!s) return null;
		return `E — ${s.kind === "sign" ? "прочитать" : s.kind === "gift" ? "заглянуть под пень" : s.kind === "flower" ? "подойти к цветку" : s.kind === "gate" ? "тронуть лозы" : s.kind === "lantern" ? "поправить фитиль" : s.kind === "log" ? "осмотреться" : s.kind === "mine" ? "спуститься в шахту" : s.kind === "exit" ? "подняться наверх" : s.kind === "curio" ? "рассмотреть блестяшку" : s.kind === "grove" ? "поискать под сакурой" : s.kind === "tablet" ? "прочитать надпись" : s.kind === "stash" ? "проверить тайник" : s.kind === "depth" ? "заглянуть в нишу" : "подойти к Маруре"}`;
	}
	extras() {
		const bits = [];
		if (this.taken.has("gift")) bits.push("записка");
		if (this.taken.has("flower")) bits.push("лепесток");
		return bits.join(" · ");
	}
	publish(force) {
		const dialog = this.queue[this.queueI] ?? null;
		const phase = this.phase();
		const choice = this.choiceSnap();
		const snap = {
			mode: this.mode,
			hasRun: this.save.hasRun || this.mode === "play" || this.cleared || this.taken.size > 0,
			music: this.sound.musicOn,
			sfx: this.sound.sfxOn,
			timeLabel: this.timeMode === "auto" ? `авто · ${PHASE_LABEL[phase]}` : PHASE_LABEL[phase],
			hearts: this.heartCount(),
			heartsTotal: this.forest.pickups.length,
			explored: this.exploredPct(),
			quest: this.quest(),
			hint: this.hint(),
			dialog,
			toast: this.toastT > 0 ? this.toast : null,
			achievements: ACHIEVEMENTS.map((a) => ({
				...a,
				done: this.achievements.has(a.id),
				progress: a.id === "lumberjack" ? `${this.logsCut} / 500 брёвен` : ""
			})),
			cleared: this.cleared,
			extras: this.extras(),
			garden: this.gardenLine(),
			seeds: this.seeds,
			blooms: this.blooms,
			canChop: this.nearestTree(26) !== null,
			inventory: this.inventory(),
			find: this.findT > 0 ? this.findNote : null,
			quests: this.questList(),
			questNote: this.questT > 0 ? this.questNote : null,
			choice,
			portrait: this.portraitSrc(dialog, choice),
			heroName: this.hero === "marura" ? "Марура" : this.saharHuman ? "Сахарок" : "Сахар",
			hand: this.hand,
			handLabel: this.handLabel(),
			springGift: this.hero === "sahar" && (this.stacks.blueflower ?? 0) > 0,
			elixirLeft: Math.ceil(this.elixirT),
			placing: this.placeKind || "",
			area: this.area,
			findKey: this.findKey,
			toastKey: this.toastKey,
			toastDur: this.toastDur,
			calendar: this.calendarLabel(),
			season: this.seasonKey(),
			banner: this.bannerT > 0 && this.banner ? this.banner : null,
			bannerKey: this.bannerKey,
			coins: this.coins | 0,
			trade: this.tradeSnap()
		};
		const key = JSON.stringify(snap);
		if (!force && key === this.lastSnap) return;
		this.lastSnap = key;
		this.onSnap(snap);
	}
	resetGarden() {
		this.seeds = 0;
		this.blooms = 0;
		this.given = 0;
		this.plots = [];
		this.plotSeq = 1;
		this.loose = [{
			id: "seed-start",
			x: 152,
			y: 456
		}];
	}
	applyGarden(save) {
		this.seeds = save.seeds;
		this.blooms = save.blooms;
		this.given = save.given;
		this.plots = save.plots.map((p) => ({
			...p,
			told: p.left <= 0
		}));
		this.loose = save.loose.map((s) => ({ ...s }));
		this.plotSeq = this.plots.reduce((m, p) => Math.max(m, p.id), 0) + 1;
	}
	applyItems(save) {
		this.stacks = {};
		for (const stack of save.stacks) {
			const id = normalizeItemId(stack.id);
			if (id && stack.n > 0) this.stacks[id] = (this.stacks[id] ?? 0) + stack.n;
		}
		this.coins = Math.max(0, Math.floor(Number(save.coins) || 0));
		this.drops = [];
		for (const drop of save.drops) {
			const item = normalizeItemId(drop.item);
			if (!item) continue;
			this.drops.push({
				id: drop.id,
				item,
				x: drop.x,
				y: drop.y,
				auto: drop.auto !== false,
				age: 0
			});
		}
		this.felled = new Set(save.felled);
		if (save.logsCut < 0) this.logsCut = this.felled.size;
		this.treeHp = new Map((save.bruised ?? []).filter((b) => b.hp > 0 && b.hp < 4).map((b) => [b.k, b.hp]));
		this.dropSeq = this.drops.length + 1;
		for (const key of this.felled) {
			const [xs, ys] = key.split(",");
			const x = Number(xs);
			const y = Number(ys);
			const cell = this.forest.cells[y]?.[x];
			if (cell?.s === "tree") cell.s = "";
		}
	}
	gain(item) {
		this.stacks[item] = (this.stacks[item] ?? 0) + 1;
		const def = ITEMS[item];
		this.happy = .45;
		this.hop = .3;
		if (def.rarity === "legendary") {
			this.shake = 3;
			this.sound.gold();
			this.burst(this.x, this.y - 8, 0xfff6ff);
		} else if (def.rarity === "rare") {
			this.sound.crystal();
			this.burst(this.x, this.y - 6, 8257488);
		} else {
			this.sound.pickup();
			this.puff(this.x, this.y - 4, item === "log" ? 0xc4844c : 0xe07a3d);
		}
		this.toastMsg(`${def.name} · ${this.stacks[item]}`);
		this.persist();
	}
	announceFind(item) {
		const def = ITEMS[item];
		const waiting = this.drops.filter((drop) => drop.item === item).length;
		const count = (this.stacks[item] ?? 0) + waiting;
		this.findQueue.push({
			name: def.name,
			rarity: def.rarity,
			count
		});
		this.pumpFind();
		this.sound.find(def.rarity);
		this.publish(true);
	}
	pumpFind() {
		if (this.findT > 0) return;
		const next = this.findQueue.shift();
		if (!next) {
			this.findNote = null;
			return;
		}
		this.findNote = next;
		this.findT = 1.8;
		this.findKey++;
	}
	maybeFind() {
		const find = rollFind();
		if (!find) return;
		const spot = this.placeNear(this.x, this.y);
		if (!spot) return;
		this.drops.push({
			id: `drop-${this.dropSeq++}`,
			item: find,
			x: spot.x,
			y: spot.y,
			auto: true,
			age: 0
		});
		const color = find === "crystalHeart" ? 0xfff0ff : find === "mushroom" ? 8257488 : 0xe07a3d;
		this.burst(spot.x, spot.y - 4, color);
		this.announceFind(find);
	}
	placeNear(x, y) {
		for (let ring = 1; ring <= 5; ring++) {
			const steps = 8;
			for (let i = 0; i < steps; i++) {
				const a = i / steps * Math.PI * 2 + ring;
				const sx = x + Math.cos(a) * ring * 8;
				const sy = y + Math.sin(a) * ring * 8;
				if (!this.blocked(sx, sy)) return {
					x: sx,
					y: sy
				};
			}
		}
		if (!this.blocked(x, y)) return {
			x,
			y
		};
		return null;
	}
	spawnDrop(item, x, y, auto = false) {
		const spots = [{ x, y }];
		for (let ring = 1; ring <= 3; ring++) {
			for (let i = 0; i < 8; i++) {
				const a = i / 8 * Math.PI * 2;
				spots.push({
					x: x + Math.cos(a) * ring * 12,
					y: y + Math.sin(a) * ring * 12
				});
			}
		}
		let fallback = null;
		let chosen = null;
		for (const spot of spots) {
			if (this.blocked(spot.x, spot.y)) continue;
			const crowded = this.drops.some((drop) => Math.hypot(drop.x - spot.x, drop.y - spot.y) < 12) || this.loose.some((seed) => Math.hypot(seed.x - spot.x, seed.y - spot.y) < 12);
			if (!fallback) fallback = spot;
			if (!crowded) {
				chosen = spot;
				break;
			}
		}
		const place = chosen || fallback || this.nearestDropSpot(x, y);
		if (!place) return null;
		this.drops.push({
			id: `drop-${this.dropSeq++}`,
			item,
			x: place.x,
			y: place.y,
			auto: !!auto,
			age: 0
		});
		return { x: place.x, y: place.y };
	}
	nearestDropSpot(x, y) {
		const tx0 = Math.floor(x / TILE);
		const ty0 = Math.floor(y / TILE);
		let best = null;
		let bestD = 1e9;
		for (let ty = ty0 - 4; ty <= ty0 + 4; ty++) {
			for (let tx = tx0 - 4; tx <= tx0 + 4; tx++) {
				const sx = tx * TILE + 8;
				const sy = ty * TILE + 8;
				if (this.blocked(sx, sy)) continue;
				const crowded = this.drops.some((drop) => Math.hypot(drop.x - sx, drop.y - sy) < 12) || this.loose.some((seed) => Math.hypot(seed.x - sx, seed.y - sy) < 12);
				const d = Math.hypot(sx - x, sy - y) + (crowded ? 64 : 0);
				if (d < bestD) {
					bestD = d;
					best = { x: sx, y: sy };
				}
			}
		}
		return best;
	}
	nearestTree(range) {
		const tx0 = Math.floor(this.x / 16);
		const ty0 = Math.floor(this.y / 16);
		let best = null;
		for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
			if (!this.canFell(tx, ty)) continue;
			const x = tx * 16 + 8;
			const y = ty * 16 + 10;
			const d = Math.hypot(x - this.x, y - this.y);
			if (d <= range && (!best || d < best.d)) best = {
				tx,
				ty,
				x,
				y,
				d
			};
		}
		return best;
	}
	canFell(tx, ty) {
		if (this.area !== "forest") return false;
		if (tx < 2 || ty < 2 || tx >= 46 || ty >= 34) return false;
		if (ty === 14 && !this.cleared) return false;
		const solid = this.forest.cells[ty]?.[tx]?.s;
		return solid === "tree";
	}
	fell(tree) {
		const cell = this.forest.cells[tree.ty]?.[tree.tx];
		if (!cell || cell.s !== "tree") return;
		const key = `${tree.tx},${tree.ty}`;
		const axe = this.hasAxe();
		const hp = (this.treeHp.get(key) ?? 4) - (axe ? 2 : 1);
		this.chopFlash = key;
		this.chopFlashT = 0.28;
		this.sound.click();
		this.burst(tree.x, tree.y - 14, 0xc4844c);
		if (hp > 0) {
			this.treeHp.set(key, hp);
			const left = Math.max(1, Math.ceil(hp / (axe ? 2 : 1)));
			this.toastMsg(`${axe ? "Топор" : "Руками"}. Ещё ${left} ${this.hitsWord(left)}`);
			this.persist();
			return;
		}
		this.treeHp.delete(key);
		cell.s = "";
		this.forest.walkable += 1;
		this.felled.add(key);
		const placed = this.spawnDrop("log", tree.x, tree.y, true) || this.spawnDrop("log", this.x, this.y, true);
		if (!placed) this.gain("log");
		this.noteLogs(1);
		if (Math.random() < this.potatoChance) {
			const potato = this.spawnDrop("potato", tree.x, tree.y, true) || this.spawnDrop("potato", this.x, this.y, true);
			if (!potato) this.gain("potato");
			else this.announceFind("potato");
		}
		this.maybeFind();
		this.shake = 2;
		this.hop = 0.2;
		this.burst(tree.x, tree.y - 10, 6984768);
		if (placed) this.toastMsg("Дерево срублено");
		this.syncMine();
		this.persist();
	}
	craft(id) {
		if (this.queue.length || this.mode !== "play") return;
		const recipe = RECIPES.find((item) => item.id === id);
		if (!recipe) return;
		if (!this.recipeReady(recipe)) {
			this.toastMsg(recipe.blooms ? "Не хватает цветков или материалов" : recipe.seeds ? "Не хватает семечек" : "Не хватает материалов");
			this.publish(true);
			return;
		}
		if (recipe.place) {
			if (this.area !== "forest") {
				this.toastMsg("Строить можно только в лесу");
				this.publish(true);
				return;
			}
			this.placeKind = recipe.place;
			this.toastMsg(recipe.place === "house" ? "Место для домика. E — поставить, Esc — отмена" : "Клетка для клумбы. E — поставить, Esc — отмена");
			this.publish(true);
			return;
		}
		this.payRecipe(recipe);
		this.stacks[recipe.result] = (this.stacks[recipe.result] ?? 0) + recipe.count;
		this.sound.gold();
		this.toastMsg(`Сделано: ${ITEMS[recipe.result].name}`);
		if (recipe.id === "axe") this.unlock("first-tool");
		if (recipe.id === "elixir") this.unlock("moon-alchemist");
		this.persist();
		this.publish(true);
	}
	hasAxe() {
		return this.hand === "axe";
	}
	swingsLeft(key) {
		const hp = this.treeHp.get(key) ?? 4;
		return Math.max(1, Math.ceil(hp / (this.hasAxe() ? 2 : 1)));
	}
	hitsWord(n) {
		const m = n % 10;
		if (n % 100 >= 11 && n % 100 <= 14) return "ударов";
		if (m === 1) return "удар";
		if (m >= 2 && m <= 4) return "удара";
		return "ударов";
	}
	drawDrop(ctx, drop, camX, camY, bob) {
		const x = drop.x - camX;
		const y = drop.y + bob - camY;
		const rarity = ITEMS[drop.item].rarity;
		const pulse = this.reduce ? .45 : .28 + Math.sin(this.time * (rarity === "legendary" ? 5 : 3) + drop.x) * .18;
		const radius = rarity === "legendary" ? 18 : rarity === "rare" ? 14 : 10;
		const color = rarity === "legendary" ? `rgba(255, 210, 245, ${pulse + .2})` : rarity === "rare" ? `rgba(150, 255, 210, ${pulse + .12})` : `rgba(255, 176, 80, ${pulse})`;
		ctx.save();
		ctx.globalCompositeOperation = "lighter";
		const grd = ctx.createRadialGradient(x, y, 1, x, y, radius);
		grd.addColorStop(0, color);
		grd.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = grd;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		const spr = drop.item === "log" ? this.sheet.wood : drop.item === "branch" ? this.sheet.branch : drop.item === "axe" ? this.sheet.axe : drop.item === "mushroom" ? this.sheet.mushroom : drop.item === "potato" ? this.sheet.potato : drop.item === "soup" ? this.sheet.soup : drop.item === "elixir" ? this.sheet.elixir : drop.item === "amethyst" ? this.sheet.amethyst : drop.item === "sapphire" ? this.sheet.sapphire : this.sheet.gemHeart;
		this.blitScale(ctx, spr, x, y, 1.3);
	}
	inventory() {
		const rows = [
			{
				id: "seed",
				name: "Семечко",
				count: this.seeds,
				rarity: "common"
			},
			{
				id: "bloom",
				name: "Цветок",
				count: this.blooms,
				rarity: "common"
			},
			{
				id: "log",
				name: ITEMS.log.name,
				count: this.stacks.log ?? 0,
				rarity: "common"
			}
		];
		for (const id of [
			"branch",
			"axe",
			"mushroom",
			"potato",
			"crystalHeart",
			"elixir",
			"soup",
			"amethyst",
			"sapphire",
			"chanterelle",
			"blueflower",
			"raspberry",
			"blueberry",
			"rod",
			"fish",
			"rarefish",
			"legendfish",
			"cobble",
			"pick"
		]) {
			const count = this.stacks[id] ?? 0;
			if (count > 0) rows.push({
				id,
				name: ITEMS[id].name,
				count,
				rarity: ITEMS[id].rarity
			});
		}
		return rows;
	}
	simGarden(dt) {
		for (const plot of this.plots) {
			if (plot.left <= 0) continue;
			const prev = Math.floor((1 - plot.left / 5) * this.sheet.grow.length);
			plot.left = Math.max(0, plot.left - dt);
			const next = plot.left <= 0 ? this.sheet.grow.length : Math.floor((1 - plot.left / 5) * this.sheet.grow.length);
			if (next !== prev) this.puff(plot.x, plot.y - 6 - next, plot.left <= 0 ? 0xf4a4c4 : 9424992);
			if (plot.left === 0 && !plot.told) {
				plot.told = true;
				this.grownFlowers = (this.grownFlowers | 0) + 1;
				this.toastMsg("Цветочек вырос — можно срывать");
				this.sound.pickup();
				this.syncQuests();
			}
		}
	}
	puff(x, y, color) {
		for (let i = 0; i < 5; i++) {
			const a = -Math.PI / 2 + (i - 2) * .45;
			this.parts.push({
				x,
				y,
				vx: Math.cos(a) * 14,
				vy: -16 - Math.random() * 18,
				life: .45,
				max: .45,
				kind: 1,
				color,
				size: 1,
				screen: false
			});
		}
	}
	nearestPlot(r) {
		let best = null;
		let bd = r;
		for (const plot of this.plots) {
			const d = Math.hypot(plot.x - this.x, plot.y - this.y);
			if (d < bd) {
				bd = d;
				best = plot;
			}
		}
		return best;
	}
	harvestNear() {
		const plot = this.nearestPlot(20);
		if (!plot || plot.left > 0) return false;
		this.plots = this.plots.filter((p) => p.id !== plot.id);
		this.blooms++;
		const n = 1 + Math.floor(Math.random() * 3);
		const placed = this.dropSeeds(plot.x, plot.y, n);
		this.hop = .45;
		this.happy = .6;
		this.sound.pickup();
		this.burst(plot.x, plot.y - 6, 0xf4a4c4);
		this.maybeFind();
		const pocket = n - placed;
		this.toastMsg(pocket > 0 ? `Цветок в руках. Семечки: ${placed} на земле, ${pocket} в кармане` : `Цветок в руках. На земле семечек: ${n}`);
		this.persist();
		return true;
	}
	dropSeeds(x, y, n) {
		let placed = 0;
		for (let i = 0; i < 12 && placed < n && this.loose.length < 24; i++) {
			const a = i / 8 * Math.PI * 2;
			const d = 16 + i % 3 * 8;
			const sx = x + Math.cos(a) * d;
			const sy = y + Math.sin(a) * d;
			if (this.blocked(sx, sy)) continue;
			if (this.loose.some((s) => Math.hypot(s.x - sx, s.y - sy) < 10)) continue;
			this.loose.push({
				id: `seed-${this.plotSeq}-${placed}-${i}`,
				x: sx,
				y: sy
			});
			placed++;
		}
		if (placed < n) this.seeds += n - placed;
		return placed;
	}
	giveBloom() {
		return false;
	}
	wantGift() {
		return this.hero === "sahar" && this.area === "forest" && this.blooms > 0 && this.given < FLOWER_GOAL && this.giftMax() > 0;
	}
	giftMax() {
		return Math.max(0, Math.min(this.blooms | 0, FLOWER_GOAL - (this.given | 0)));
	}
	openGift() {
		this.giftN = 1;
		this.choice = { kind: "gift", who: "marura" };
		this.sound.click();
		this.publish(true);
	}
	giftAnswer(id) {
		if (this.choice?.kind !== "gift" && this.choice?.kind !== "gift-n") return;
		if (id === "no" || id === "back") {
			this.choice = { kind: "partner", who: "marura" };
			this.publish(true);
			return;
		}
		if (id === "yes") {
			this.giftN = 1;
			this.choice = { kind: "gift-n", who: "marura" };
			this.publish(true);
			return;
		}
		if (id === "spring") {
			this.openSpring();
			return;
		}
		const max = this.giftMax();
		if (max <= 0) {
			this.choice = null;
			this.publish(true);
			return;
		}
		if (id === "minus") {
			this.giftN = Math.max(1, (this.giftN | 0) - 1);
			this.publish(true);
			return;
		}
		if (id === "plus") {
			this.giftN = Math.min(max, (this.giftN | 0) + 1);
			this.publish(true);
			return;
		}
		if (id === "give") this.commitGift(Math.min(max, Math.max(1, this.giftN | 0)));
	}
	commitGift(n) {
		const max = this.giftMax();
		const count = Math.max(0, Math.min(max, n | 0));
		if (!count) return;
		this.blooms -= count;
		if (this.blooms <= 0 && this.hand === "bloom") this.hand = "empty";
		this.given += count;
		const m = this.maruraPos();
		this.sound.gold();
		this.burst(m.x, m.y - 10, 0xf4a4c4);
		this.choice = null;
		this.persist();
		if (this.given >= FLOWER_GOAL) {
			this.humanizeT = 1.4;
			this.shake = 4;
			this.anchorMarura = true;
			this.partnerX = this.forest.marura.x;
			this.partnerY = this.forest.marura.y;
			this.sound.win();
			this.burst(m.x, m.y - 16, 0xfff6d0);
			this.burst(m.x, m.y - 8, 0xf4a4c4);
			this.say(LINES.human);
			this.unlock("human-heart");
			this.syncQuests();
			return;
		}
		this.say({ name: "Марура", text: `Спасибо. Ещё ${FLOWER_GOAL - this.given} цветочков, и я смогу стать собой.` });
		this.syncQuests();
	}
	springHave() {
		return this.stacks.blueflower ?? 0;
	}
	openSpring() {
		if (this.hero !== "sahar" || this.springHave() <= 0) return;
		this.giftN = 1;
		this.choice = { kind: "spring", who: "marura" };
		this.sound.click();
		this.publish(true);
	}
	springAnswer(id) {
		if (this.choice?.kind !== "spring" && this.choice?.kind !== "spring-n") return;
		if (id === "no" || id === "back") {
			this.choice = { kind: "partner", who: "marura" };
			this.publish(true);
			return;
		}
		if (id === "yes") {
			this.giftN = 1;
			this.choice = { kind: "spring-n", who: "marura" };
			this.publish(true);
			return;
		}
		const max = this.springHave();
		if (max <= 0) {
			this.choice = null;
			this.publish(true);
			return;
		}
		if (id === "minus") {
			this.giftN = Math.max(1, (this.giftN | 0) - 1);
			this.publish(true);
			return;
		}
		if (id === "plus") {
			this.giftN = Math.min(max, (this.giftN | 0) + 1);
			this.publish(true);
			return;
		}
		if (id === "give") this.commitSpring(Math.min(max, Math.max(1, this.giftN | 0)));
	}
	commitSpring(n) {
		const have = this.springHave();
		const count = Math.max(0, Math.min(have, n | 0));
		if (!count || !this.takeItem("blueflower", count)) return;
		const before = this.given | 0;
		const room = Math.max(0, FLOWER_GOAL - before);
		const counted = Math.min(count, room);
		this.given += counted;
		const m = this.maruraPos();
		this.sound.gold();
		this.burst(m.x, m.y - 10, 0x9fd4ff);
		this.choice = null;
		this.persist();
		if (before < FLOWER_GOAL && this.given >= FLOWER_GOAL) {
			this.humanizeT = 1.4;
			this.shake = 4;
			this.anchorMarura = true;
			this.partnerX = this.forest.marura.x;
			this.partnerY = this.forest.marura.y;
			this.sound.win();
			this.burst(m.x, m.y - 16, 0xfff6d0);
			this.burst(m.x, m.y - 8, 0xf4a4c4);
			this.say(LINES.human);
			this.unlock("human-heart");
			this.syncQuests();
			return;
		}
		if (counted > 0) {
			this.say({ name: "Марура", text: `Голубые, с тропы... Спасибо. Ещё ${FLOWER_GOAL - this.given} цветочков, и я смогу стать собой.` });
		} else {
			this.say({ name: "Марура", text: "Голубые... Как весна, которая не забыла дорогу. Спасибо, я оставлю их себе." });
		}
		this.syncQuests();
	}
	drawPlantMark(ctx, camX, camY) {
		if (this.placeKind || this.area !== "forest") return;
		if (this.mode !== "play" || this.hand !== "seed" || this.seeds <= 0) return;
		const spot = this.plantSpot();
		const ok = this.plots.length < 16 && this.canPlant(spot.x, spot.y);
		const x = spot.tx * 16 - camX;
		const y = spot.ty * 16 - camY;
		ctx.save();
		ctx.fillStyle = ok ? "rgba(90, 210, 90, 0.38)" : "rgba(210, 50, 50, 0.38)";
		ctx.fillRect(x + 1, y + 1, 14, 14);
		ctx.fillStyle = ok ? "rgba(210, 255, 170, 0.95)" : "rgba(255, 140, 140, 0.95)";
		ctx.fillRect(x, y, 16, 1);
		ctx.fillRect(x, y + 15, 16, 1);
		ctx.fillRect(x, y, 1, 16);
		ctx.fillRect(x + 15, y, 1, 16);
		ctx.restore();
	}
	plantSpot() {
		const step = {
			down: [0, 1],
			up: [0, -1],
			left: [-1, 0],
			right: [1, 0]
		};
		const [dx, dy] = step[this.facing] || [0, 1];
		const tx = Math.floor(this.x / 16) + dx;
		const ty = Math.floor(this.y / 16) + dy;
		return {
			tx,
			ty,
			x: tx * 16 + 8,
			y: ty * 16 + 8
		};
	}
	plantSeed() {
		if (this.area !== "forest") return;
		if (this.hand !== "seed" || this.seeds <= 0) return;
		const spot = this.plantSpot();
		if (this.plots.length >= 16 || !this.canPlant(spot.x, spot.y)) {
			this.toastMsg("Здесь семечко не взойдёт");
			return;
		}
		this.seeds--;
		if (this.seeds <= 0) this.hand = "empty";
		this.plots.push({
			id: this.plotSeq++,
			x: spot.x,
			y: spot.y,
			left: 5,
			told: false
		});
		this.sound.click();
		this.toastMsg("Семечко в земле. Цветок через 5 сек");
		this.persist();
	}
	canPlant(x, y) {
		if (this.area !== "forest") return false;
		if (this.blocked(x, y)) return false;
		const tx = Math.floor(x / 16);
		const ty = Math.floor(y / 16);
		const cell = this.world.cells[ty]?.[tx];
		if (!cell || cell.s || cell.g === "water" || cell.g === "bridge" || cell.g === "sand") return false;
		if (this.plots.some((p) => Math.hypot(p.x - x, p.y - y) < 22)) return false;
		const flower = this.world.spots.find((s) => s.kind === "flower");
		if (flower && this.flowerFate !== "cruel" && Math.hypot(flower.x - x, flower.y - y) < 24) return false;
		const partner = this.partnerBody();
		if (partner && Math.hypot(partner.x - x, partner.y - y) < 20) return false;
		return true;
	}
	gardenLine() {
		const ripe = this.plots.some((p) => p.left <= 0);
		const growing = this.plots.filter((p) => p.left > 0);
		if (this.blooms > 0) return `Цветков в руках ${this.blooms}. Марура заберёт только если сам отдашь`;
		if (this.grownFlowers < 5) return `Выращено цветочков ${Math.min(this.grownFlowers, 5)}/5`;
		if (ripe) return "Цветок вырос — сорви его";
		if (growing.length) {
			const left = Math.min(...growing.map((p) => p.left));
			return `Цветок растёт · ${Math.ceil(left)} сек`;
		}
		if (this.seeds > 0 && this.hand === "seed") return `Семечко в руке · ${this.seeds}. E на свободной траве`;
		if (this.seeds > 0) return this.seedLesson ? `Семечки ${this.seeds}` : `Семечки ${this.seeds}. Возьми в руку, чтобы посадить`;
		if (this.given >= FLOWER_GOAL) return `Марура стала собой · цветков ${this.given}`;
		if (this.loose.length) return "Найди семечко у тропы";
		if (this.given > 0) return `Маруре отдано ${this.given} из ${FLOWER_GOAL}`;
		return "Найди семечко";
	}
	resetStory() {
		this.hero = "sahar";
		this.anchorMarura = true;
		this.partnerX = this.forest.marura.x;
		this.partnerY = this.forest.marura.y;
		this.sparks = new Set();
		this.questSeen = new Set();
		this.questDone = new Set();
		this.questLegacy = false;
		this.choice = null;
		this.questNote = null;
		this.questT = 0;
		this.questQueue = [];
		this.humanizeT = 0;
		this.saharHuman = false;
		this.boyFormT = 0;
	}
	applyStory(save) {
		this.sparks = new Set(save.sparks || []);
		this.saharHuman = !!save.saharHuman;
		this.boyFormT = 0;
		const human = (save.given || 0) >= FLOWER_GOAL;
		if (!human) {
			this.hero = "sahar";
			this.anchorMarura = true;
			if (save.hero === "marura") {
				this.x = save.partnerX || this.world.spawn.x;
				this.y = save.partnerY || this.world.spawn.y;
			}
		} else {
			this.hero = save.hero === "marura" ? "marura" : "sahar";
			this.anchorMarura = this.hero === "marura" ? false : save.anchorMarura !== false;
		}
		this.partnerX = save.partnerX || this.forest.marura.x;
		this.partnerY = save.partnerY || this.forest.marura.y;
		this.choice = null;
		if (this.questLegacy) {
			const done = this.questList().filter((q) => q.status === "done").map((q) => q.id);
			this.questDone = new Set(done);
			this.questSeen = new Set(done);
			this.questLegacy = false;
			this.persist();
		} else {
			this.questSeen = new Set(save.questSeen || []);
			this.questDone = new Set(save.questDone || []);
		}
	}
	maruraPos() {
		if (this.hero === "marura") return { x: this.x, y: this.y };
		if (this.anchorMarura || this.given < FLOWER_GOAL) return { x: this.forest.marura.x, y: this.forest.marura.y };
		return { x: this.partnerX, y: this.partnerY };
	}
	saharPos() {
		if (this.hero === "sahar") return { x: this.x, y: this.y };
		return { x: this.partnerX, y: this.partnerY };
	}
	partnerBody() {
		return this.hero === "sahar" ? this.maruraPos() : this.saharPos();
	}
	questList() {
		const hearts = this.heartCount();
		const lamps = this.lamps.size;
		const sparks = this.sparks.size;
		const gate = hearts >= 3;
		const saved = this.given >= FLOWER_GOAL;
		const planted = this.grownFlowers >= 5;
		const oldChain = this.heartCount() > 0 || this.given > 0 || this.cleared || this.questSeen.has("hearts") || this.saharHuman || this.questDone.has("hearts");
		const found = sparks >= 3;
		const boy = this.saharHuman;
		const lit = lamps >= 5;
		const friend = this.rockForm ? "done" : boy ? "active" : "future";
		const status = {
			plant: planted ? "done" : "active",
			hearts: gate ? "done" : planted || oldChain ? "active" : "future",
			rescue: saved ? "done" : gate || this.given > 0 ? "active" : "future",
			where: !saved ? "future" : boy ? "done" : "active",
			lamps: !boy ? "future" : lit ? "done" : "active",
			bestfriend: friend
		};
		const progress = {
			plant: `${Math.min(this.grownFlowers, 5)}/5`,
			hearts: `${Math.min(hearts, 3)} из 3`,
			rescue: `${Math.min(this.given, FLOWER_GOAL)} из ${FLOWER_GOAL}`,
			where: boy ? "Сахарок человек" : found ? "3 из 3 · свари зелье" : `${Math.min(sparks, 3)} из 3`,
			lamps: `${Math.min(lamps, 5)} из 5`,
			bestfriend: !this.bunginoMet ? "Найди Бунгино в шахте" : !this.bunginoAsked ? `Разговоры: ${Math.min(this.bunginoChats, 3)} из 3` : this.rockForm ? "Скала Джонсона" : "Принеси грибной супчик"
		};
		return QUEST_DEFS.map((q) => ({
			id: q.id,
			title: q.title,
			text: q.text,
			reward: q.reward,
			progress: progress[q.id],
			status: status[q.id]
		})).concat(this.sideQuests());
	}
	syncQuests() {
		let changed = false;
		for (const q of this.questList()) {
			if (q.status === "active" && !this.questSeen.has(q.id)) {
				this.questSeen.add(q.id);
				this.questQueue.push({ kind: "new", title: q.title });
				changed = true;
			}
			if (q.status === "done" && !this.questDone.has(q.id)) {
				this.questDone.add(q.id);
				this.questQueue.push({ kind: "done", title: q.title });
				changed = true;
			}
			if (q.status === "done") this.unlockQuest(q.id);
		}
		if (!changed) return;
		if (this.questT <= 0 && this.questQueue.length) {
			this.questNote = this.questQueue.shift();
			this.questT = 3.5;
			this.sound.gold();
		}
		this.persist();
		this.publish(true);
	}
	openChoice() {
		this.choice = { kind: "partner", who: this.hero === "sahar" ? "marura" : "sahar" };
		this.publish(true);
	}
	choiceSnap() {
		if (!this.choice) return null;
		if (this.choice.kind === "gift" || this.choice.kind === "gift-n") {
			const max = this.giftMax();
			const counting = this.choice.kind === "gift-n";
			const spring = (this.stacks.blueflower ?? 0) > 0;
			return {
				kind: this.choice.kind,
				name: "Марура",
				blurb: counting
					? `Сколько подарить? Сейчас ${this.giftN}. Можно от 1 до ${max}. В руках ${this.blooms}, до пятнадцати осталось ${Math.max(0, FLOWER_GOAL - this.given)}.`
					: "Ой, у тебя есть цветочки! Хочешь подарить мне немного?",
				canSwitch: false,
				lock: "",
				options: counting
					? [
						{ id: "minus", label: "−" },
						{ id: "plus", label: "+" },
						{ id: "give", label: `Подарить ${this.giftN}` },
						{ id: "back", label: "Назад" }
					]
					: [
						{ id: "yes", label: "Да, подарить цветочки" },
						...(spring ? [{ id: "spring", label: "Подарить голубые цветочки" }] : []),
						{ id: "no", label: "Нет, оставить их себе" }
					]
			};
		}
		if (this.choice.kind === "spring" || this.choice.kind === "spring-n") {
			const max = this.springHave();
			const counting = this.choice.kind === "spring-n";
			const left = Math.max(0, FLOWER_GOAL - this.given);
			return {
				kind: this.choice.kind,
				name: "Марура",
				blurb: counting
					? `Сколько голубых? Сейчас ${this.giftN}. В сумке ${max}.${left > 0 ? ` До пятнадцати осталось ${left}.` : ""}`
					: "Голубые цветочки с весенней тропы тоже можно подарить. Они засчитаются в пятнадцать.",
				canSwitch: false,
				lock: "",
				options: counting
					? [
						{ id: "minus", label: "−" },
						{ id: "plus", label: "+" },
						{ id: "give", label: `Подарить ${this.giftN}` },
						{ id: "back", label: "Назад" }
					]
					: [
						{ id: "yes", label: "Да, подарить" },
						{ id: "no", label: "Нет, оставить в сумке" }
					]
			};
		}
		if (this.choice.kind === "guide") {
			const facts = this.guideFacts();
			return {
				kind: "guide",
				name: "Цветочек",
				blurb: guideBlurb(facts),
				canSwitch: false,
				lock: "",
				options: guideChoices(facts)
			};
		}
		if (this.choice.kind === "follow") {
			const who = this.choice.who === "bungino" ? "bungino" : "kisssa";
			const mine = this.follow === who && this.followOwner === this.hero;
			const name = who === "kisssa" ? "Kisssa" : this.rockForm ? "Скала Джонсона" : "Бунгино";
			const blurb = who === "kisssa"
				? (mine ? "Мрр. Kisssa уже идёт с тобой. Куда дальше, мяу?" : "Мяу. Kisssa слушает. Но только если ей будет интересно.")
				: (mine ? "Я уже составляю тебе компанию. Это, конечно, гениально." : "Ну? Говори. У меня как раз была свободная минута. Или две.");
			return {
				kind: "follow",
				name,
				blurb,
				canSwitch: false,
				lock: "",
				options: [
					{ id: "come", label: "Пойдёшь со мной?" },
					{ id: "stay", label: "Давай пока останемся здесь" },
					{ id: "chat", label: "Поболтать" },
					{ id: "bye", label: "Пока!" },
					...this.sideOptions(who)
				]
			};
		}
		if (this.choice.kind === "errand") {
			const who = this.choice.who === "kisssa" ? "kisssa" : "bungino";
			const name = who === "kisssa" ? "Kisssa" : (this.rockForm ? "Скала Джонсона" : "Бунгино");
			return {
				kind: "errand",
				name,
				blurb: who === "kisssa"
					? "Мяу. Если принёс что-то вкусное или хочешь спросить — Kisssa слушает."
					: "Супчик всё ещё гениальная идея. Если принёс что-то ещё, я, конечно, замечу.",
				canSwitch: false,
				lock: "",
				options: [
					...this.sideOptions(who),
					{ id: "soup", label: "Про супчик" },
					{ id: "bye", label: "Пока" }
				]
			};
		}
		if (this.choice.kind === "flower") return {
			kind: "flower",
			name: "Цветочек",
			blurb: "Маленький цветок у тропы смотрит тихо. Оставить его или сорвать?",
			canSwitch: false,
			lock: ""
		};
		if (this.choice.kind === "bungino") return {
			kind: "bungino",
			name: "Бунгино",
			blurb: "Я разработал гениальный план. Пока не могу рассказать: даже я ещё не готов к такой гениальности. Ты, конечно, уже в восторге?",
			canSwitch: false,
			lock: ""
		};
		if (this.choice.kind === "kisssa") return {
			kind: "kisssa",
			name: "Kisssa",
			blurb: KISSSA_CHOICE.blurb,
			canSwitch: false,
			lock: "",
			options: [...KISSSA_CHOICE.options, { id: "trade", label: "Продать находки" }]
		};
		if (this.choice.kind === "egor") return {
			kind: "egor",
			name: "Егор Уитни",
			blurb: "О, привет! Я тут у причала. Если есть улов — я посмотрю. Не каждый день попадается что-то стоящее.",
			canSwitch: false,
			lock: "",
			options: [
				{ id: "talk", label: "Поговорить" },
				{ id: "trade", label: "Продать рыбу" },
				{ id: "bye", label: "Пока" }
			]
		};
		if (this.choice.kind === "hero") {
			const card = this.heroCard();
			return {
				kind: "hero",
				name: card.name,
				blurb: card.blurb,
				canSwitch: false,
				lock: "",
				options: card.options
			};
		}
		const human = this.given >= FLOWER_GOAL;
		if (this.choice.who === "marura") return {
			kind: "partner",
			name: "Марура",
			blurb: human ? "Хочешь поговорить или пойти моими шагами?" : "Я ещё в лепестках. Пятнадцать цветков — и я смогу идти рядом.",
			canSwitch: human,
			lock: human ? "" : "Сначала квест «Спасение Маруры»"
		};
		return {
			kind: "partner",
			name: this.saharHuman ? "Сахарок" : "Сахар",
			blurb: this.saharHuman ? "Я вспомнил дорогу. Кого ведём?" : this.sparks.size >= 3 ? "Искорки есть. Не хватает лунного зелья." : "Шарф на месте. Кого ведём дальше?",
			canSwitch: true,
			lock: ""
		};
	}
	talkTo() {
		const who = this.choice?.who;
		this.choice = null;
		const key = this.partnerStoryKey(who);
		if (key === "ending") {
			this.beginEnding();
			return;
		}
		if (key && !this.partnerHeard.has(key)) {
			this.partnerHeard.add(key);
			this.persist();
			this.say(this.partnerStoryLine(key));
			return;
		}
		if (this.heroTalk % 4 === 3) {
			this.heroTalk++;
			this.choice = { kind: "hero", who: who || (this.hero === "sahar" ? "marura" : "sahar") };
			this.publish(true);
			return;
		}
		const lines = this.partnerFlavor();
		this.heroTalk++;
		this.sayLines(lines, false);
	}
	partnerStoryKey(who) {
		if (who === "sahar") {
			if (this.saharHuman) return "sahar-found";
			if (this.sparks.size >= 3) return "sahar-need";
			return "sahar-shy";
		}
		if (this.saharHuman) return "where-done";
		if (this.given >= FLOWER_GOAL && this.sparks.size >= 3) return "need-potion";
		if (this.given >= FLOWER_GOAL) return "after";
		if (this.heartCount() >= 3 && !this.cleared) return "ending";
		if (this.given > 0) return "bouquet";
		return "early";
	}
	partnerStoryLine(key) {
		if (key === "sahar-found") return LINES.saharFound;
		if (key === "sahar-need") return LINES.saharNeed;
		if (key === "sahar-shy") return LINES.saharShy;
		if (key === "where-done") return LINES.whereDone;
		if (key === "need-potion") return LINES.needPotion;
		if (key === "after") return LINES.after;
		if (key === "bouquet") return LINES.bouquet;
		return LINES.early;
	}
	storyFlags() {
		return {
			bungino: this.bunginoMet,
			rock: this.rockForm,
			kisssa: this.kisssaMet,
			cave: this.caveSeen || this.bunginoMet,
			human: this.given >= FLOWER_GOAL,
			boy: this.saharHuman
		};
	}
	partnerFlavor() {
		const flags = this.storyFlags();
		const pool = PARTNER_TALKS.filter((talk) => {
			if (talk.season !== undefined && talk.season !== this.calSeason) return false;
			return (talk.need || []).every((flag) => flags[flag]);
		});
		const source = pool.length ? pool : PARTNER_TALKS;
		let idx = this.heroTalk % source.length;
		if (source.length > 1 && idx === this.lastPartner) idx = (idx + 1) % source.length;
		this.lastPartner = idx;
		const talk = source[idx];
		return talk.lines;
	}
	heroCard() {
		const who = this.choice?.who;
		if (who === "sahar") {
			if (this.kisssaMet) return { name: "Сахар", ...SAHAR_KISS_CHOICE };
			return { name: this.saharHuman ? "Сахарок" : "Сахар", ...SAHAR_IDEA_CHOICE };
		}
		if (this.bunginoMet) return { name: "Марура", ...MARURA_BUNGINO_CHOICE };
		return { name: "Марура", ...MARURA_FLOWER_CHOICE };
	}
	heroAnswer(which) {
		if (this.choice?.kind !== "hero") return;
		this.choice = null;
		const lines = HERO_ANSWERS[which];
		if (!lines) return;
		this.sayLines(lines, false);
	}
	portraitSrc(dialog, choice) {
		const speaker = dialog?.name || choice?.name || "";
		if (speaker === "Егор Уитни") return "/assets/characters/egor-portrait.png?v=1";
		if (speaker === "Kisssa") return "/assets/characters/kisssa-portrait.png?v=1";
		if (speaker === "Марура") return "/assets/characters/marura-portrait.png?v=1";
		if (speaker === "Сахар" || speaker === "Сахарок") return "/assets/characters/sahar-portrait.png?v=1";
		if (speaker === "Gais") return "/assets/characters/gais-portrait.png?v=1";
		if (speaker === "Дкфлбр") return "/assets/characters/dkflbr-portrait.png?v=1";
		if (speaker === "Шувия") return "/assets/characters/shuviya-portrait.png?v=1";
		if (speaker === "Kvuri Deathblade") return "/assets/characters/kvuri-portrait.png?v=1";
		if (speaker === "Андрей") return "/assets/characters/andrey-portrait.png?v=1";
		if (speaker === "Хуори") return "/assets/characters/huori-portrait.png?v=1";
		if (this.rockForm && (speaker === "Бунгино" || speaker === "Скала Джонсона")) return "/assets/characters/rock-portrait.png";
		return null;
	}
	switchHero() {
		if (this.area !== "forest") {
			this.toastMsg("Сначала выйди из шахты");
			return;
		}
		if (this.given < FLOWER_GOAL) {
			this.toastMsg("Марура ещё цветок. Сначала пятнадцать цветков.");
			return;
		}
		this.parkCompanion();
		const dest = this.anchorMarura ? { x: this.forest.marura.x, y: this.forest.marura.y } : { x: this.partnerX, y: this.partnerY };
		this.partnerX = this.x;
		this.partnerY = this.y;
		this.anchorMarura = false;
		this.x = dest.x;
		this.y = dest.y;
		this.hero = this.hero === "sahar" ? "marura" : "sahar";
		this.facing = "down";
		this.moving = false;
		this.camX = this.x - 160;
		this.camY = this.y - 120;
		this.choice = null;
		this.queue = [];
		this.hop = .25;
		this.toastMsg(this.hero === "marura" ? "Теперь шаги Маруры" : "Теперь шаги Сахара");
		this.persist();
		this.publish(true);
	}
	loadCharacters() {
		Promise.all([
			loadImage("/assets/characters/marura.png?v=5"),
			loadImage("/assets/characters/saharok.png?v=4"),
			loadImage("/assets/characters/sahar-snow.png?v=1"),
			loadImage("/assets/characters/egor.png?v=1")
		]).then(([marura, saharok, snow, egor]) => {
			const m = sliceStrip(marura, CHAR_ANCHOR.cols, CHAR_ANCHOR.ax, CHAR_ANCHOR.ay);
			const s = sliceStrip(saharok, CHAR_ANCHOR.cols, CHAR_ANCHOR.ax, CHAR_ANCHOR.ay);
			const e = sliceStrip(egor, CHAR_ANCHOR.cols, CHAR_ANCHOR.ax, 41);
			if (m.length >= 6 && s.length >= 6) {
				this.sheet.maruraWalk = {
					down: [m[0], m[1]],
					right: [m[2], m[3]],
					up: [m[4], m[5]]
				};
				this.sheet.maruraGirl = [m[0], m[1], m[0]];
				this.sheet.saharok = {
					down: [s[0], s[1]],
					right: [s[2], s[3]],
					up: [s[4], s[5]]
				};
				this.maruraLeft = null;
				this.maruraLeftWalk = null;
				this.boyLeft = null;
				this.boyLeftWalk = null;
				this.maruraArt = true;
			}
			if (e.length >= 6) {
				this.egorSheet = {
					down: [e[0], e[1]],
					right: [e[2], e[3]],
					up: [e[4], e[5]]
				};
				this.egorLeft = null;
				this.egorLeftWalk = null;
			}
			const snowFrames = sliceStrip(snow, 3, 17, 41);
			if (snowFrames.length >= 3) {
				snowFrames[0].ax = 17;
				snowFrames[1].ax = 19;
				snowFrames[2].ax = 17;
				const step = (src) => {
					const c = document.createElement("canvas");
					c.width = src.c.width;
					c.height = src.c.height;
					const g = c.getContext("2d");
					if (!g) return src;
					g.imageSmoothingEnabled = false;
					g.drawImage(src.c, 0, -1);
					return { c, ax: src.ax, ay: src.ay };
				};
				const down = snowFrames[0];
				const sideLeft = snowFrames[1];
				const back = snowFrames[2];
				const sideRight = flipSprite(sideLeft);
				this.sheet.sahar = {
					down: [down, step(down)],
					up: [back, step(back)],
					right: [sideRight, step(sideRight)]
				};
				this.sheet.saharHappy = down;
				this.leftSheet = flipSprite(sideRight);
				this.leftWalkSpr = null;
				this.happyLeft = null;
				this.happyRight = null;
			}
			this.publish(true);
		}).catch(() => {});
	}
	loadTerrainArt() {
		this.terrain = createTerrain();
		Promise.all([
			loadImage("/assets/tiles/shore.png"),
			loadImage("/assets/tiles/sand.png"),
			loadImage("/assets/tiles/fish-meter.png")
		]).then(([shore, sand, meter]) => {
			buildTerrain(this.terrain, shore, sand);
			this.fishMeter = prepareFishMeter(meter);
			this.publish(true);
		}).catch(() => {});
	}
	applyExtras(save) {
		this.elixirT = Math.max(0, Math.min(20, Number(save.elixirT) || 0));
		const held = typeof save.hand === "string" ? save.hand : "empty";
		const heldItem = normalizeItemId(held);
		if (held === "seed" && (save.seeds || 0) > 0) this.hand = "seed";
		else if (held === "bloom" && (save.blooms || 0) > 0) this.hand = "bloom";
		else if (heldItem && (this.stacks[heldItem] ?? 0) > 0) this.hand = heldItem;
		else this.hand = "empty";
		const fate = save.flowerFate;
		this.flowerFate = fate === "kind" || fate === "cruel" ? fate : "";
		if (!this.flowerFate && (this.achievements.has("cruel") || this.achievements.has("kind"))) {
			this.flowerFate = this.achievements.has("cruel") ? "cruel" : "kind";
		}
		if (!this.flowerFate && this.taken.has("flower")) this.taken.delete("flower");
		if (this.flowerFate === "cruel") this.taken.add("flower");
		this.seedLesson = !!save.seedLesson;
		if (!this.seedLesson && (this.hand === "seed" || (save.plots?.length ?? 0) > 0 || (save.given || 0) > 0 || (save.blooms || 0) > 0)) {
			this.seedLesson = true;
		}
		this.bunginoMet = !!save.bunginoMet;
		this.bunginoChats = Math.max(0, Math.floor(Number(save.bunginoChats) || 0));
		this.bunginoAsked = !!save.bunginoAsked;
		this.bunginoTalk = Math.max(0, Math.floor(Number(save.bunginoTalk) || 0));
		this.rockForm = !!save.rockForm;
		this.kisssaMet = !!save.kisssaMet;
		this.kisssaChoice = !!save.kisssaChoice;
		this.kisssaLine = Math.max(0, Math.floor(Number(save.kisssaLine) || 0));
		this.gaisMet = !!save.gaisMet;
		this.gaisTalk = Math.max(0, Math.floor(Number(save.gaisTalk) || 0));
		this.caveSeen = !!save.caveSeen || !!save.bunginoMet;
		this.heroTalk = Math.max(0, Math.floor(Number(save.heroTalk) || 0));
		this.partnerHeard = new Set(Array.isArray(save.partnerHeard) ? save.partnerHeard : []);
		this.soupT = Math.max(0, Math.min(30, Number(save.soupT) || 0));
		if (save.logsCut < 0) this.logsCut = this.felled.size;
		else this.logsCut = Math.max(0, Math.floor(Number(save.logsCut) || 0));
		this.calYear = Math.max(1, Math.floor(Number(save.calYear) || 1));
		const season = Math.floor(Number(save.calSeason));
		this.calSeason = season >= 0 && season <= 3 ? season : 2;
		this.calDay = Math.min(7, Math.max(1, Math.floor(Number(save.calDay) || 1)));
		const left = Number(save.calLeft);
		this.calLeft = Number.isFinite(left) ? Math.max(0, Math.min(60, left)) : 60;
		this.seasonFrom = this.calSeason;
		this.seasonBlend = 1;
		const grown = Math.max(0, Math.floor(Number(save.grownFlowers) || 0));
		this.grownFlowers = Math.max(this.grownFlowers | 0, grown);
		this.applySide(save);
		if (this.logsCut >= 500) this.unlock("lumberjack");
	}
	storyFlower() {
		if (this.flowerFate === "cruel") return null;
		return this.forest.spots.find((s) => s.kind === "flower") ?? null;
	}
	setHand(hand) {
		if (hand === "empty") this.hand = "empty";
		else if (hand === "seed") {
			if (this.seeds <= 0) {
				this.hand = "empty";
				this.toastMsg("Семечек нет");
			} else {
				this.hand = "seed";
				this.seedLesson = true;
			}
		} else if (hand === "bloom") {
			if (this.blooms <= 0) {
				this.hand = "empty";
				this.toastMsg("Цветков нет");
			} else this.hand = "bloom";
		} else {
			const id = normalizeItemId(hand);
			if (!id || (this.stacks[id] ?? 0) <= 0) {
				this.hand = "empty";
				this.toastMsg("Этого нет в сумке");
			} else this.hand = id;
		}
		this.persist();
		this.publish(true);
	}
	handLabel() {
		if (this.hand === "seed") return "В руке семечко";
		if (this.hand === "bloom") return "В руке цветок";
		if (this.hand === "empty") return "Пустая рука";
		const id = normalizeItemId(this.hand);
		return id ? `В руке ${ITEMS[id].name}` : "Пустая рука";
	}
	canDropHand() {
		return this.hand === "log" || this.hand === "branch" || this.hand === "mushroom" || this.hand === "potato" || this.hand === "crystalHeart" || this.hand === "amethyst" || this.hand === "sapphire";
	}
	nearestDrop(range, manualOnly = false) {
		let best = null;
		let bestD = range;
		for (const drop of this.drops) {
			if (manualOnly && drop.auto) continue;
			const d = Math.hypot(drop.x - this.x, drop.y - this.y);
			if (d <= bestD) {
				best = drop;
				bestD = d;
			}
		}
		return best;
	}
	tryPickup() {
		const drop = this.nearestDrop(18);
		if (!drop) return false;
		const index = this.drops.indexOf(drop);
		if (index < 0) return false;
		this.drops.splice(index, 1);
		this.gain(drop.item);
		return true;
	}
	tryDrop() {
		if (!this.canDropHand()) return false;
		const id = this.hand;
		const n = this.stacks[id] ?? 0;
		if (n <= 0) {
			this.hand = "empty";
			this.persist();
			return false;
		}
		const step = {
			down: [0, 12],
			up: [0, -12],
			left: [-12, 0],
			right: [12, 0]
		};
		const [dx, dy] = step[this.facing] || [0, 12];
		let placed = this.spawnDrop(id, this.x + dx, this.y + dy);
		if (!placed) placed = this.spawnDrop(id, this.x, this.y);
		if (!placed) {
			this.toastMsg("Здесь нельзя положить");
			return true;
		}
		if (n <= 1) {
			delete this.stacks[id];
			this.hand = "empty";
		} else this.stacks[id] = n - 1;
		this.toastMsg(`${ITEMS[id].name} на земле`);
		this.sound.click();
		this.persist();
		return true;
	}
	useElixir() {
		if (this.mode !== "play" || (this.stacks.elixir ?? 0) <= 0) return;
		const story = this.sparks.size >= 3 && this.given >= FLOWER_GOAL && !this.saharHuman;
		this.stacks.elixir = (this.stacks.elixir ?? 0) - 1;
		if (this.stacks.elixir <= 0) {
			delete this.stacks.elixir;
			if (this.hand === "elixir") this.hand = "empty";
		}
		if (story) {
			this.saharHuman = true;
			this.boyFormT = 1.8;
			this.elixirT = 0;
			this.fx = { tint: "violet", t: 1.8, max: 1.8, vignette: true };
			this.shake = 4;
			this.hop = 0.4;
			this.sound.magic();
			this.burstMany(this.x, this.y - 14, [0xc084fc, 0xe9d5ff, 0x7c3aed, 0xfff6ea], 32);
			this.toastMsg("Лунное зелье вернуло лицо");
			this.say(LINES.saharFound);
			this.unlock("new-life");
			this.syncQuests();
		} else {
			this.elixirT = 20;
			this.sound.magic();
			this.toastMsg(this.saharHuman ? "Свет на 20 секунд. Лицо уже твоё" : "Лунный эликсир. Свет на 20 секунд");
		}
		this.syncMine();
		this.persist();
		this.publish(true);
	}
	flowerChoice(which) {
		if (this.flowerFate || this.mode !== "play") return;
		const flower = this.forest.spots.find((s) => s.kind === "flower");
		const x = flower ? flower.x : this.x;
		const y = flower ? flower.y - 8 : this.y - 8;
		this.choice = null;
		if (which === "cruel") {
			this.flowerFate = "cruel";
			this.taken.add("flower");
			this.fx = { tint: "red", t: 3.2, max: 3.2, vignette: true };
			this.shake = 3;
			this.burstMany(x, y, [0x8b1020, 0xff3040, 0x4a0610], 26);
			this.sound.omen();
			this.unlock("cruel");
			this.say(LINES.flowerCruel);
		} else {
			this.flowerFate = "kind";
			this.fx = { tint: "green", t: 1.8, max: 1.8, vignette: false };
			this.burstMany(x, y, [0x7dff9a, 0xc8f5a0, 0x3ecf6a], 22);
			this.sound.kindChime();
			this.unlock("petal");
			this.unlock("kind");
			this.say(LINES.flowerKind);
		}
		this.persist();
	}
	burstMany(x, y, colors, n) {
		for (let i = 0; i < n; i++) {
			const a = Math.random() * Math.PI * 2;
			const sp = 14 + Math.random() * 40;
			this.parts.push({
				x,
				y,
				vx: Math.cos(a) * sp,
				vy: Math.sin(a) * sp - 18,
				life: 1.1 + Math.random() * .9,
				max: 1.8,
				kind: 4,
				color: colors[i % colors.length],
				size: 2,
				screen: false
			});
		}
	}
	spawnElixirMote() {
		if (this.parts.length > 180) return;
		this.parts.push({
			x: this.x + (Math.random() - .5) * 16,
			y: this.y - 8 - Math.random() * 18,
			vx: (Math.random() - .5) * 8,
			vy: -12 - Math.random() * 10,
			life: .7 + Math.random() * .4,
			max: 1,
			kind: 4,
			color: Math.random() > .5 ? 0xc084fc : 0xe9d5ff,
			size: 2,
			screen: false
		});
	}
	spawnTransformMote() {
		if (this.parts.length > 180) return;
		this.parts.push({
			x: this.x + (Math.random() - .5) * 22,
			y: this.y - 6 - Math.random() * 22,
			vx: (Math.random() - .5) * 16,
			vy: -18 - Math.random() * 22,
			life: .8 + Math.random() * .5,
			max: 1.2,
			kind: 4,
			color: Math.random() > .4 ? 0xe9d5ff : 0xc084fc,
			size: 2,
			screen: false
		});
	}
	drawFx(ctx) {
		if (!this.fx || this.fx.t <= 0) return;
		const k = this.fx.t / this.fx.max;
		const a = this.fx.tint === "red" ? Math.pow(k, .65) : k;
		ctx.save();
		if (this.fx.tint === "green") {
			ctx.fillStyle = `rgba(90, 220, 120, ${a * .38})`;
			ctx.fillRect(0, 0, 320, 240);
		} else if (this.fx.tint === "violet") {
			ctx.fillStyle = `rgba(92, 28, 150, ${a * .5})`;
			ctx.fillRect(0, 0, 320, 240);
			const g = ctx.createRadialGradient(160, 120, 20, 160, 120, 170);
			g.addColorStop(0, `rgba(255, 230, 255, ${a * .55})`);
			g.addColorStop(1, "rgba(40, 0, 70, 0)");
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 320, 240);
		} else {
			ctx.fillStyle = `rgba(90, 8, 16, ${a * .48})`;
			ctx.fillRect(0, 0, 320, 240);
			if (this.fx.vignette) {
				const g = ctx.createRadialGradient(160, 120, 36, 160, 120, 180);
				g.addColorStop(0, "rgba(0,0,0,0)");
				g.addColorStop(1, `rgba(18, 0, 0, ${a * .88})`);
				ctx.fillStyle = g;
				ctx.fillRect(0, 0, 320, 240);
			}
		}
		ctx.restore();
	}
	mapW() {
		return this.world.cells[0].length;
	}
	mapH() {
		return this.world.cells.length;
	}
	fog() {
		return this.area === "cave" ? this.caveExplored : this.explored;
	}
	buildingAt(tx, ty) {
		for (const b of this.buildings) {
			for (const t of footprint(b.kind, b.tx, b.ty)) {
				if (t.tx === tx && t.ty === ty) return true;
			}
		}
		return false;
	}
	recipeReady(recipe) {
		for (const part of recipe.need) if ((this.stacks[part.id] ?? 0) < part.n) return false;
		if ((recipe.seeds || 0) > this.seeds) return false;
		if ((recipe.blooms || 0) > this.blooms) return false;
		return true;
	}
	payRecipe(recipe) {
		for (const part of recipe.need) {
			this.stacks[part.id] = (this.stacks[part.id] ?? 0) - part.n;
			if ((this.stacks[part.id] ?? 0) <= 0) {
				delete this.stacks[part.id];
				if (this.hand === part.id) this.hand = "empty";
			}
		}
		if (recipe.seeds) {
			this.seeds -= recipe.seeds;
			if (this.seeds <= 0 && this.hand === "seed") this.hand = "empty";
		}
		if (recipe.blooms) {
			this.blooms -= recipe.blooms;
			if (this.blooms <= 0 && this.hand === "bloom") this.hand = "empty";
		}
	}
	canPlace(kind, tx, ty) {
		if (this.area !== "forest") return false;
		if (kind !== "house" && kind !== "bed") return false;
		const tiles = footprint(kind, tx, ty);
		const playerTx = Math.floor(this.x / TILE);
		const playerTy = Math.floor(this.y / TILE);
		const partner = this.partnerBody();
		const partnerTx = Math.floor(partner.x / TILE);
		const partnerTy = Math.floor(partner.y / TILE);
		const partnerHere = Math.hypot(partner.x - this.x, partner.y - this.y) > 2;
		for (const t of tiles) {
			if (t.tx < 2 || t.ty < 2 || t.tx >= MAP_W - 2 || t.ty >= MAP_H - 2 || t.ty === GATE_Y) return false;
			const cell = this.forest.cells[t.ty]?.[t.tx];
			if (!cell || cell.s) return false;
			if (cell.g === "water" || cell.g === "puddle" || cell.g === "bridge") return false;
			if (t.tx === MINE_MOUTH.tx && t.ty === MINE_MOUTH.ty) return false;
			if (t.tx === playerTx && t.ty === playerTy) return false;
			if (partnerHere && t.tx === partnerTx && t.ty === partnerTy) return false;
			if (this.plots.some((p) => Math.floor(p.x / TILE) === t.tx && Math.floor(p.y / TILE) === t.ty)) return false;
			if (this.loose.some((s) => Math.floor(s.x / TILE) === t.tx && Math.floor(s.y / TILE) === t.ty)) return false;
			if (this.drops.some((d) => Math.floor(d.x / TILE) === t.tx && Math.floor(d.y / TILE) === t.ty)) return false;
			if (this.forest.spots.some((s) => s.tx === t.tx && s.ty === t.ty)) return false;
			if (this.forest.pickups.some((p) => !this.taken.has(p.id) && Math.floor(p.x / TILE) === t.tx && Math.floor(p.y / TILE) === t.ty)) return false;
			if (this.buildingAt(t.tx, t.ty)) return false;
		}
		return tiles.length === (kind === "house" ? 12 : 1);
	}
	confirmPlace() {
		if (!this.placeKind || this.mode !== "play" || this.area !== "forest") return;
		const recipe = RECIPES.find((item) => item.place === this.placeKind);
		const spot = this.plantSpot();
		if (!recipe || !this.canPlace(this.placeKind, spot.tx, spot.ty)) {
			this.toastMsg("Сюда нельзя поставить");
			this.publish(true);
			return;
		}
		if (!this.recipeReady(recipe)) {
			this.placeKind = null;
			this.toastMsg("Материалы кончились");
			this.publish(true);
			return;
		}
		const kind = this.placeKind;
		this.payRecipe(recipe);
		this.buildings.push({
			id: `${kind}-${this.buildSeq++}`,
			kind,
			tx: spot.tx,
			ty: spot.ty
		});
		this.placeKind = null;
		this.releaseBuildings();
		this.sound.gold();
		this.toastMsg(kind === "house" ? "Домик стоит" : "Клумба цветёт");
		this.persist();
		this.publish(true);
	}
	cancelPlace() {
		if (!this.placeKind) return;
		this.placeKind = null;
		this.toastMsg("Размещение отменено");
		this.publish(true);
	}
	drawPreview(ctx, camX, camY) {
		if (!this.placeKind || this.area !== "forest" || this.mode !== "play") return;
		const spot = this.plantSpot();
		const ok = this.canPlace(this.placeKind, spot.tx, spot.ty);
		ctx.save();
		ctx.globalAlpha = .45;
		ctx.fillStyle = ok ? "#3ecf6e" : "#e23b4a";
		for (const t of footprint(this.placeKind, spot.tx, spot.ty)) ctx.fillRect(t.tx * TILE - camX, t.ty * TILE - camY, TILE, TILE);
		ctx.globalAlpha = .62;
		const spr = this.placeKind === "house" ? this.sheet.house : this.sheet.bed;
		this.blit(ctx, spr, spot.tx * TILE + 8 - camX, spot.ty * TILE + 15 - camY);
		ctx.restore();
	}
	drawCaveLight(ctx, camX, camY) {
		const g = this.lightCtx;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, VIEW_W, VIEW_H);
		g.globalCompositeOperation = "source-over";
		g.fillStyle = "rgba(6, 4, 14, 0.84)";
		g.fillRect(0, 0, VIEW_W, VIEW_H);
		g.globalCompositeOperation = "destination-out";
		const glow = (wx, wy, radius) => {
			const x = wx - camX;
			const y = wy - camY;
			const grd = g.createRadialGradient(x, y, 2, x, y, radius);
			grd.addColorStop(0, "rgba(0,0,0,1)");
			grd.addColorStop(1, "rgba(0,0,0,0)");
			g.fillStyle = grd;
			g.beginPath();
			g.arc(x, y, radius, 0, Math.PI * 2);
			g.fill();
		};
		glow(this.x, this.y - 6, 48);
		const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
		const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
		const x1 = Math.min(this.mapW() - 1, Math.floor((camX + VIEW_W) / TILE) + 1);
		const y1 = Math.min(this.mapH() - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
		const gems = [];
		for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
			const solid = this.world.cells[ty]?.[tx]?.s;
			if (solid !== "amethyst" && solid !== "sapphire") continue;
			const wx = tx * TILE + 8;
			const wy = ty * TILE + 4;
			gems.push({ solid, wx, wy });
			glow(wx, wy, solid === "amethyst" ? 32 : 30);
		}
		const exit = this.cave.spots.find((s) => s.kind === "exit");
		if (exit) glow(exit.x, exit.y, 28);
		g.globalCompositeOperation = "source-over";
		ctx.drawImage(this.light, 0, 0, VIEW_W, VIEW_H);
		ctx.save();
		ctx.globalCompositeOperation = "lighter";
		for (const gem of gems) {
			const x = gem.wx - camX;
			const y = gem.wy - camY;
			const grd = ctx.createRadialGradient(x, y, 1, x, y, 18);
			if (gem.solid === "amethyst") {
				grd.addColorStop(0, "rgba(216, 180, 254, 0.55)");
				grd.addColorStop(1, "rgba(124, 58, 237, 0)");
			} else {
				grd.addColorStop(0, "rgba(186, 230, 253, 0.55)");
				grd.addColorStop(1, "rgba(37, 99, 235, 0)");
			}
			ctx.fillStyle = grd;
			ctx.beginPath();
			ctx.arc(x, y, 18, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	}
	exposeMouth() {
		const cell = this.forest.cells[MINE_MOUTH.ty]?.[MINE_MOUTH.tx];
		if (!cell || !cell.s) return;
		const key = `${MINE_MOUTH.tx},${MINE_MOUTH.ty}`;
		cell.s = "";
		if (!this.felled.has(key)) this.forest.walkable += 1;
	}
	ensureMineSpot() {
		if (this.forest.spots.some((s) => s.kind === "mine")) return;
		const tx = MINE_MOUTH.tx;
		const ty = MINE_MOUTH.ty;
		this.forest.spots.push({
			id: "mine",
			kind: "mine",
			tx,
			ty,
			x: tx * TILE + 8,
			y: ty * TILE + 8
		});
	}
	nearWestBank() {
		const tx = Math.floor(this.x / TILE);
		const ty = Math.floor(this.y / TILE);
		return tx >= 2 && tx <= 7 && ty >= 16 && ty <= 25;
	}
	syncMine() {
		const both = this.given >= FLOWER_GOAL && !!this.saharHuman;
		const covers = MINE_COVER.every((t) => this.felled.has(`${t.tx},${t.ty}`));
		if (this.mineOpen || (both && covers)) {
			const fresh = !this.mineOpen;
			this.mineOpen = true;
			this.exposeMouth();
			this.ensureMineSpot();
			if (fresh) {
				if (!this.queue.length) this.toastMsg("В земле открылся старый шахтный люк");
				this.persist();
			}
			return;
		}
		if (both && !this.mineTold && this.area === "forest" && this.nearWestBank()) {
			this.mineTold = true;
			this.toastMsg("Западный берег пруда. Два дерева прячут ход в землю");
			this.persist();
		}
	}
	enterMine() {
		if (!this.mineOpen || this.area !== "forest") return;
		this.returnX = this.x;
		this.returnY = this.y;
		this.area = "cave";
		this.world = this.cave;
		this.caveSeen = true;
		this.placeKind = null;
		this.choice = null;
		this.x = this.cave.spawn.x;
		this.y = this.cave.spawn.y;
		this.camX = this.x - 160;
		this.camY = this.y - 120;
		this.facing = "up";
		this.bringFollower();
		this.toastMsg("Старая шахта. Кристаллы светят сами");
		this.reveal();
		this.persist();
		this.publish(true);
	}
	exitMine() {
		if (this.area !== "cave") return;
		this.area = "forest";
		this.world = this.forest;
		this.x = this.returnX || MINE_MOUTH.tx * TILE + 8;
		this.y = this.returnY || MINE_MOUTH.ty * TILE + 8;
		this.camX = this.x - 160;
		this.camY = this.y - 120;
		this.bringFollower();
		this.toastMsg("Снова лес. Люк остаётся открытым");
		this.reveal();
		this.persist();
		this.publish(true);
	}
	applyBuildings(save) {
		const list = Array.isArray(save.buildings) ? save.buildings : [];
		const seen = new Set();
		this.buildings = [];
		for (const b of list) {
			if (!b || (b.kind !== "house" && b.kind !== "bed")) continue;
			const tx = b.tx | 0;
			const ty = b.ty | 0;
			const key = `${b.kind}:${tx}:${ty}`;
			if (seen.has(key)) continue;
			seen.add(key);
			this.buildings.push({
				id: b.id || `${b.kind}-${this.buildSeq++}`,
				kind: b.kind,
				tx,
				ty
			});
		}
		this.buildSeq = this.buildings.length + 1;
		this.mineOpen = !!save.mineOpen;
		this.mineTold = !!save.mineTold;
		this.returnX = typeof save.returnX === "number" ? save.returnX : 0;
		this.returnY = typeof save.returnY === "number" ? save.returnY : 0;
		this.caveExplored = unpackExplored(save.caveExplored || "", CAVE_W * CAVE_H);
		if (save.area === "cave") {
			this.area = "cave";
			this.world = this.cave;
		}
		this.syncMine();
		if (this.area === "cave" && !this.mineOpen) {
			this.area = "forest";
			this.world = this.forest;
			this.x = this.returnX || MINE_MOUTH.tx * TILE + 8;
			this.y = this.returnY || (MINE_MOUTH.ty + 1) * TILE + 8;
		}
		this.releaseBuildings();
	}
	loadHouse() {
		loadImage("/assets/buildings/house.png").then((img) => {
			if (img.naturalWidth !== 48 || img.naturalHeight !== 64) return;
			const c = document.createElement("canvas");
			c.width = 48;
			c.height = 64;
			const g = c.getContext("2d");
			if (!g) return;
			g.imageSmoothingEnabled = false;
			g.drawImage(img, 0, 0);
			this.sheet.house = { c, ax: 24, ay: 63 };
			this.houseArt = true;
		}).catch(() => {});
	}
	loadBungino() {
		loadImage("/assets/characters/bungino.png").then((img) => {
			if (img.naturalWidth !== 33 || img.naturalHeight !== 42) return;
			const frame = (dy) => {
				const c = document.createElement("canvas");
				c.width = 30;
				c.height = 42;
				const g = c.getContext("2d");
				if (!g) return null;
				g.imageSmoothingEnabled = false;
				g.drawImage(img, 2, 0, 30, 42, 0, dy, 30, 42);
				return { c, ax: 14, ay: 40 };
			};
			const idle = frame(0);
			const step = frame(-1);
			if (!idle || !step) return;
			this.sheet.bungino = {
				down: [idle, step],
				up: [idle, step],
				right: [idle, step],
				left: [flipSprite(idle), flipSprite(step)]
			};
			this.bunginoArt = true;
		}).catch(() => {});
	}
	cutFrames(img, boxes, width) {
		return boxes.map(([a, b]) => {
			const sw = b - a + 1;
			const c = document.createElement("canvas");
			c.width = width || sw;
			c.height = 42;
			const g = c.getContext("2d");
			if (!g) return null;
			g.imageSmoothingEnabled = false;
			const dx = width ? Math.floor((width - sw) / 2) : 0;
			g.drawImage(img, a, 0, sw, 42, dx, 0, sw, 42);
			return { c, ax: Math.floor(c.width / 2), ay: 40 };
		});
	}
	bobFrame(src) {
		const c = document.createElement("canvas");
		c.width = src.c.width;
		c.height = src.c.height;
		const g = c.getContext("2d");
		if (!g) return src;
		g.imageSmoothingEnabled = false;
		g.drawImage(src.c, 0, -1);
		return { c, ax: src.ax, ay: src.ay };
	}
	loadKisssa() {
		loadImage("/assets/characters/kisssa.png").then((img) => {
			if (img.naturalWidth !== 230 || img.naturalHeight !== 42) return;
			const frames = this.cutFrames(img, [[8, 40], [51, 84], [97, 132], [149, 179], [188, 221]], 0);
			if (frames.some((frame) => !frame)) return;
			const [front, walk, side, back] = frames;
			const right = [side, walk];
			this.sheet.cat = {
				down: [front, this.bobFrame(front)],
				up: [back, this.bobFrame(back)],
				right,
				left: [flipSprite(side), flipSprite(walk)]
			};
			this.kisssaArt = true;
		}).catch(() => {});
	}
	loadRock() {
		loadImage("/assets/characters/rock.png").then((img) => {
			if (img.naturalWidth !== 230 || img.naturalHeight !== 42) return;
			const frames = this.cutFrames(img, [[3, 28], [44, 68], [85, 103], [124, 144], [161, 188], [202, 224]], 30);
			if (frames.some((frame) => !frame)) return;
			const right = [frames[2], frames[3]];
			this.rockSheet = {
				down: [frames[0], frames[1]],
				up: [frames[4], frames[5]],
				right,
				left: [flipSprite(frames[2]), flipSprite(frames[3])]
			};
			this.rockArt = true;
		}).catch(() => {});
	}
	sayLines(lines, remap = true) {
		const who = this.hero === "marura" ? "Марура" : "Сахар";
		this.queue = lines.map((line) => ({
			name: remap && line.name === "Сахар" ? who : line.name,
			text: line.text
		}));
		this.queueI = 0;
		this.lineT = 0;
		this.bunginoHold = lines.some((line) => line.name === "Бунгино" || line.name === "Скала Джонсона");
		this.kisssaHold = lines.some((line) => line.name === "Kisssa");
		this.gaisHold = lines.some((line) => line.name === "Gais");
		this.folkHold = lines.some((line) => this.isFolkName(line.name));
		this.sound.click();
		this.publish(true);
	}
	simDrops(dt) {
		const ready = [];
		for (const drop of this.drops) {
			if (!drop.auto) continue;
			drop.age = (drop.age || 0) + dt;
			if (drop.age >= 0.85) ready.push(drop);
		}
		if (!ready.length) return;
		let tone = "common";
		const got = [];
		for (const drop of ready) {
			const index = this.drops.indexOf(drop);
			if (index < 0) continue;
			this.drops.splice(index, 1);
			const item = drop.item;
			if (!ITEMS[item]) continue;
			this.stacks[item] = (this.stacks[item] ?? 0) + 1;
			got.push(item);
			const rarity = ITEMS[item].rarity;
			if (rarity === "legendary") tone = "legendary";
			else if (rarity === "rare" && tone !== "legendary") tone = "rare";
		}
		if (!got.length) return;
		const seen = new Set();
		const text = [];
		for (const item of got) {
			if (seen.has(item)) continue;
			seen.add(item);
			text.push(`${ITEMS[item].name} · ${this.stacks[item]}`);
		}
		if (tone === "legendary") this.sound.gold();
		else if (tone === "rare") this.sound.crystal();
		else this.sound.pickup();
		this.happy = 0.3;
		this.hop = 0.2;
		this.toastMsg(text.join(", "));
		this.persist();
	}
	resetBungino() {
		const spot = this.bunginoSpot(17, 10) || this.bunginoSpot(13, 11) || this.bunginoSpot(18, 13) || { x: 17 * TILE + 8, y: 10 * TILE + 8 };
		this.bungino = {
			x: spot.x,
			y: spot.y,
			tx: spot.x,
			ty: spot.y,
			pause: 0.7,
			facing: "down",
			anim: 0,
			area: "cave",
			home: true,
			pose: "walk",
			ax: spot.x,
			ay: spot.y
		};
		this.bunginoHold = false;
	}
	bunginoSpot(tx, ty) {
		if (!this.bunginoTileOk(tx, ty)) return null;
		return { x: tx * TILE + 8, y: ty * TILE + 8 };
	}
	bunginoTileOk(tx, ty) {
		if (!isOpen(this.cave.cells, tx, ty, true)) return false;
		if (this.isCaveMouth(tx, ty)) return false;
		return true;
	}
	isCaveMouth(tx, ty) {
		const exit = this.cave?.spots?.find((s) => s.kind === "exit");
		if (!exit) return tx === 16 && (ty === 15 || ty === 16);
		return tx === exit.tx && (ty === exit.ty || ty === exit.ty - 1);
	}
	moverBlocked(px, py) {
		if (this.blocked(px, py)) return true;
		if (this.area !== "cave") return false;
		return this.isCaveMouth(Math.floor(px / TILE), Math.floor(py / TILE));
	}
	freeMouth(npc) {
		if (!npc || this.area !== "cave") return;
		const tx = Math.floor(npc.x / TILE);
		const ty = Math.floor(npc.y / TILE);
		if (!this.isCaveMouth(tx, ty)) return;
		const exit = this.cave.spots.find((s) => s.kind === "exit");
		if (!exit) return;
		const near = [
			[exit.tx - 1, exit.ty],
			[exit.tx + 1, exit.ty],
			[exit.tx - 1, exit.ty - 1],
			[exit.tx + 1, exit.ty - 1],
			[exit.tx, exit.ty - 2],
			[exit.tx - 2, exit.ty],
			[exit.tx + 2, exit.ty]
		];
		for (const [x, y] of near) {
			const px = x * TILE + 8;
			const py = y * TILE + 8;
			if (this.blocked(px, py) || this.isCaveMouth(x, y)) continue;
			npc.x = px;
			npc.y = py;
			npc.tx = px;
			npc.ty = py;
			if (typeof npc.ax === "number") {
				npc.ax = px;
				npc.ay = py;
			}
			return;
		}
	}
	bunginoDist() {
		if (!this.bungino || this.bungino.area !== this.area) return 99;
		return Math.hypot(this.bungino.x - this.x, this.bungino.y - this.y);
	}
	bunginoBlocked(px, py) {
		for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
			const tx = Math.floor((px + dx) / TILE);
			const ty = Math.floor((py + dy) / TILE);
			if (!this.bunginoTileOk(tx, ty)) return true;
		}
		return false;
	}
	pickBunginoTarget() {
		const stone = this.bungino;
		if (!stone) return;
		const tx0 = Math.floor(stone.x / TILE);
		const ty0 = Math.floor(stone.y / TILE);
		const options = [];
		for (let ty = ty0 - 4; ty <= ty0 + 4; ty++) {
			for (let tx = tx0 - 4; tx <= tx0 + 4; tx++) {
				if (tx === tx0 && ty === ty0) continue;
				if (!this.bunginoTileOk(tx, ty)) continue;
				const dist = Math.hypot(tx - tx0, ty - ty0);
				if (dist < 1.1 || dist > 4.2) continue;
				options.push({ tx, ty });
			}
		}
		if (!options.length) {
			stone.pause = 0.8;
			return;
		}
		const pick = options[Math.floor(Math.random() * options.length)];
		stone.tx = pick.tx * TILE + 8;
		stone.ty = pick.ty * TILE + 8;
	}
	simBungino(dt) {
		if (!this.bungino) this.resetBungino();
		const stone = this.bungino;
		if (!stone || stone.area !== this.area) return;
		this.freeMouth(stone);
		if (this.follow === "bungino" && this.followOwner === this.hero) {
			this.simFollower(stone, "bungino", dt);
			return;
		}
		if (!stone.home || stone.area !== "cave") {
			this.simWander(stone, "bungino", dt);
			return;
		}
		const talking = this.bunginoHold || this.choice?.kind === "bungino" || this.choice?.kind === "follow" || this.choice?.kind === "errand" || (this.queue.length > 0 && (this.queue[0]?.name === "Бунгино" || this.queue[0]?.name === "Скала Джонсона"));
		stone.anim += dt * (talking || stone.pause > 0 ? 1.2 : 5);
		if (talking) {
			if (!this.queue.length && this.choice?.kind !== "bungino") {
				this.bunginoHold = false;
				stone.pause = 0.45;
			}
			stone.tx = stone.x;
			stone.ty = stone.y;
			return;
		}
		if (stone.pause > 0) {
			stone.pause -= dt;
			if (stone.pause <= 0) this.pickBunginoTarget();
			return;
		}
		const dx = stone.tx - stone.x;
		const dy = stone.ty - stone.y;
		const dist = Math.hypot(dx, dy);
		const step = 20 * dt;
		if (dist <= step || dist < 0.4) {
			if (!this.bunginoBlocked(stone.tx, stone.ty)) {
				stone.x = stone.tx;
				stone.y = stone.ty;
			}
			stone.pause = 1.1 + Math.random() * 1.8;
			if (this.rockForm && Math.random() < 0.28) stone.facing = "down";
			return;
		}
		const nx = stone.x + (dx / dist) * step;
		const ny = stone.y + (dy / dist) * step;
		if (Math.abs(dx) > Math.abs(dy)) stone.facing = dx > 0 ? "right" : "left";
		else stone.facing = dy > 0 ? "down" : "up";
		if (this.bunginoBlocked(nx, ny)) {
			stone.pause = 0.35 + Math.random() * 0.4;
			stone.tx = stone.x;
			stone.ty = stone.y;
			return;
		}
		stone.x = nx;
		stone.y = ny;
		if (!this.reduce && Math.random() < dt * 3 && this.parts.length < 140) {
			this.parts.push({
				x: stone.x + (Math.random() - 0.5) * 6,
				y: stone.y,
				vx: (Math.random() - 0.5) * 6,
				vy: -3 - Math.random() * 4,
				life: 0.35,
				max: 0.35,
				kind: 1,
				color: 0x9a9488,
				size: 1,
				screen: false
			});
		}
	}
	talkBungino() {
		if (this.bunginoDist() >= 30 || this.queue.length || this.choice) return;
		const stone = this.bungino;
		if (stone) {
			stone.tx = stone.x;
			stone.ty = stone.y;
			stone.pause = 0;
		}
		this.bunginoHold = true;
		if (!this.bunginoMet) {
			this.bunginoMet = true;
			this.persist();
			this.sayLines(this.hero === "sahar" ? BUNGINO_HELLO : BUNGINO_HELLO_OTHER);
			return;
		}
		if (!this.bunginoAsked) {
			if (this.bunginoChats < 3) {
				const order = [0, 3, 1];
				const talk = BUNGINO_TALKS[order[this.bunginoChats]];
				if (talk.choice) {
					this.choice = { kind: "bungino" };
					this.publish(true);
					return;
				}
				this.bunginoChats++;
				this.persist();
				this.sayLines(talk.lines);
				return;
			}
			this.bunginoAsked = true;
			this.persist();
			this.sayLines(BUNGINO_SOUP);
			return;
		}
		if (!this.rockForm) {
			const extra = this.sideOptions("bungino");
			if (extra.length) {
				this.choice = { kind: "errand", who: "bungino" };
				this.publish(true);
				return;
			}
			this.sayLines(BUNGINO_SOUP_WAIT);
			return;
		}
		this.openFollow("bungino");
	}
	playBunginoChat() {
		const talk = ROCK_TALKS[this.bunginoTalk % ROCK_TALKS.length];
		const extra = BUNGINO_SEASON[this.calSeason] || [];
		if (extra.length && this.bunginoTalk % 4 === 3) {
			const pack = extra[Math.floor(this.bunginoTalk / 4) % extra.length];
			this.bunginoTalk++;
			this.persist();
			this.followMenu = "bungino";
			this.afterDialog = "follow";
			this.sayLines(pack);
			return;
		}
		this.bunginoTalk++;
		this.persist();
		if (talk.choice) {
			this.choice = { kind: "bungino" };
			this.publish(true);
			return;
		}
		this.followMenu = "bungino";
		this.afterDialog = "follow";
		this.sayLines(talk.lines);
	}
	giveSoup() {
		if (this.rockForm || !this.bunginoAsked || (this.stacks.soup ?? 0) <= 0) return;
		if (this.queue.length || this.choice) return;
		this.stacks.soup = (this.stacks.soup ?? 0) - 1;
		if (this.stacks.soup <= 0) {
			delete this.stacks.soup;
			if (this.hand === "soup") this.hand = "empty";
		}
		this.rockForm = true;
		const stone = this.bungino;
		if (stone) {
			stone.tx = stone.x;
			stone.ty = stone.y;
			stone.facing = "down";
		}
		this.bunginoHold = true;
		this.persist();
		this.syncQuests();
		this.sayLines([
			{ name: "Бунгино", text: "Грибной супчик. Я так и знал, что вселенная меня накормит." },
			{ name: "Бунгино", text: "НАААЙС." },
			{ name: "Сахар", text: "Бунгино? Ты стал шире." },
			{ name: "Бунгино", text: "Это не ошибка. Это авторский замысел. Я всё ещё твой камень. Просто теперь у камня есть плечи." }
		]);
	}
	useSoup() {
		if (this.mode !== "play" || (this.stacks.soup ?? 0) <= 0) return;
		if (!this.rockForm) {
			this.toastMsg("Сначала этот супчик ждёт Бунгино");
			this.publish(true);
			return;
		}
		this.stacks.soup = (this.stacks.soup ?? 0) - 1;
		if (this.stacks.soup <= 0) {
			delete this.stacks.soup;
			if (this.hand === "soup") this.hand = "empty";
		}
		this.soupT = 30;
		if (!this.soupMotes.length) this.seedSoup();
		this.sound.magic();
		this.toastMsg("Грибное помутнение. 30 секунд");
		this.persist();
		this.publish(true);
	}
	noteLogs(n) {
		if (n <= 0) return;
		const before = this.logsCut;
		this.logsCut += n;
		if (before < 500 && this.logsCut >= 500) this.unlock("lumberjack");
	}
	unlockQuest(id) {
		const map = {
			hearts: "three",
			rescue: "human-heart",
			where: "new-life",
			lamps: "all-lamps",
			bestfriend: "bestfriend"
		};
		const ach = map[id];
		if (ach) this.unlock(ach);
		this.grantSide(id);
	}
	calendarLabel() {
		const name = ["Весна", "Лето", "Осень", "Зима"][this.calSeason] || "Осень";
		return `${name} · День ${this.calDay} · Год ${this.calYear}`;
	}
	seasonKey() {
		return ["spring", "summer", "autumn", "winter"][this.calSeason] || "autumn";
	}
	mixSeason(table) {
		const a = table[this.seasonFrom] ?? 0;
		const b = table[this.calSeason] ?? 0;
		return a + (b - a) * this.seasonBlend;
	}
	snowAt(season, day) {
		const d = Math.min(7, Math.max(1, day | 0));
		if (season === 3) return [0.46, 0.46, 0.68, 0.68, 0.86, 0.86, 1][d - 1];
		if (season === 0) return [0.62, 0.4, 0.24, 0.14, 0.08, 0.04, 0.02][d - 1];
		return 0;
	}
	flakeAt(season, day) {
		const d = Math.min(7, Math.max(1, day | 0));
		if (season === 3) return [1.15, 1.15, 1.8, 1.8, 2.6, 2.6, 3.2][d - 1];
		if (season === 0) return [0.5, 0.28, 0.16, 0.08, 0, 0, 0][d - 1];
		if (season === 2) return 1;
		return 0;
	}
	snowCover() {
		const fromDay = this.seasonFrom === this.calSeason ? this.calDay : 7;
		const a = this.snowAt(this.seasonFrom, fromDay);
		const b = this.snowAt(this.calSeason, this.calDay);
		return a + (b - a) * this.seasonBlend;
	}
	bloomCover() {
		return this.mixSeason([1, 0.28, 0, 0]);
	}
	leafCover() {
		return this.mixSeason([0, 0, 1, 0]);
	}
	sunCover() {
		return this.mixSeason([0, 1, 0, 0]);
	}
	flakeFactor() {
		const fromDay = this.seasonFrom === this.calSeason ? this.calDay : 7;
		const a = this.flakeAt(this.seasonFrom, fromDay);
		const b = this.flakeAt(this.calSeason, this.calDay);
		return a + (b - a) * this.seasonBlend;
	}
	simCalendar(dt) {
		if (this.seasonBlend < 1) this.seasonBlend = Math.min(1, this.seasonBlend + dt / 2.5);
		this.calLeft -= dt;
		if (this.calLeft > 0) return;
		let guard = 0;
		while (this.calLeft <= 0 && guard < 3) {
			guard++;
			this.calLeft += 60;
			this.rollDay();
		}
	}
	rollDay() {
		this.calDay += 1;
		if (this.calDay <= 7) {
			this.persist();
			return;
		}
		this.calDay = 1;
		const prev = this.calSeason;
		const next = (prev + 1) % 4;
		this.seasonFrom = prev;
		this.calSeason = next;
		this.seasonBlend = 0;
		const arrive = ["Наступила весна!", "Наступило лето!", "Наступила осень!", "Наступила зима!"];
		let text = arrive[next];
		if (prev === 3) {
			this.calYear += 1;
			text = `Наступил новый год! ${arrive[next]}`;
			if (this.snowSahar || this.snowMarura) text += " Снежный облик растаял.";
			this.snowSahar = false;
			this.snowMarura = false;
		}
		this.grownNow = 0;
		this.ensureCycle();
		if (this.grownNow > 0) text += " Часть срубленных деревьев снова стоит.";
		this.toastMsg(text, 3.2);
		this.persist();
	}
	simSeason(dt) {
		if (this.reduce || (this.mode !== "play" && this.mode !== "ending")) return;
		const phase = this.phase();
		const base = phase === "night" ? 16 : phase === "sunset" ? 7 : 3;
		const flakes = this.flakeFactor();
		this.windT -= dt;
		if (this.windT <= 0) {
			this.windT = 2.2 + Math.random() * 3.4;
			this.windGoal = (Math.random() - 0.5) * (this.snowCover() > 0.75 ? 34 : 14);
		}
		this.wind += (this.windGoal - this.wind) * Math.min(1, dt);
		if (this.squall > 0) this.squall -= dt;
		else if (this.calSeason === 3 && this.calDay >= 5 && Math.random() < dt * 0.07) this.squall = 2 + Math.random() * 2.2;
		const burst = this.squall > 0 ? 2.35 : 1;
		if (flakes > 0.02 && Math.random() < dt * base * flakes * burst && this.parts.length < 170) {
			const big = Math.random() > 0.78;
			this.parts.push({
				x: Math.random() * 320,
				y: -4,
				vx: this.wind * 0.45 + (Math.random() - 0.5) * 8,
				vy: big ? 16 + Math.random() * 14 : 9 + Math.random() * 12,
				life: 7,
				max: 7,
				kind: 1,
				color: 0xffffff,
				size: big ? 2 : 1,
				screen: true
			});
		}
		if (this.area === "forest" && this.leafCover() > 0.4 && Math.random() < dt * 0.7 * this.leafCover()) this.spawnLeaf();
		if (this.bloomCover() > 0.45 && Math.random() < dt * 0.45 && this.parts.length < 140) {
			this.parts.push({
				x: this.camX + Math.random() * 340,
				y: this.camY - 6,
				vx: -8 + Math.random() * 16,
				vy: 8 + Math.random() * 10,
				life: 4,
				max: 4,
				kind: 0,
				color: Math.random() > 0.5 ? 0xf4a4c4 : 0xffd0ea,
				size: 2,
				screen: false
			});
		}
		const flies = this.parts.reduce((n, p) => n + (p.kind === 8 ? 1 : 0), 0);
		if (this.area === "forest" && this.sunCover() > 0.55 && flies < 6 && Math.random() < dt * 0.35) {
			this.parts.push({
				x: this.camX + 16 + Math.random() * 288,
				y: this.camY + 16 + Math.random() * 180,
				vx: -8 + Math.random() * 16,
				vy: -6 + Math.random() * 10,
				life: 9,
				max: 9,
				kind: 8,
				color: Math.random() > 0.5 ? 0xf0c050 : 0xf48cb0,
				size: 2,
				screen: false
			});
		}
		if (this.sunCover() > 0.5 && Math.random() < dt * 1.2 && this.parts.length < 150) {
			this.parts.push({
				x: Math.random() * 320,
				y: Math.random() * 240,
				vx: 0,
				vy: -4,
				life: 0.8,
				max: 0.8,
				kind: 1,
				color: 0xffe7a0,
				size: 1,
				screen: true
			});
		}
	}
	dressTile(ctx, cell, tx, ty, dx, dy) {
		const snow = this.snowCover();
		const bloom = this.bloomCover();
		const n = hash(tx, ty);
		const soft = cell.g === "grass" || cell.g === "meadow" || cell.g === "tall";
		const path = cell.g === "path" || cell.g === "bridge";
		if (soft && snow > 0.12 && cell.s !== "wall") {
			const cover = Math.min(0.98, (snow - 0.08) / 0.9);
			const specks = 2 + Math.floor(cover * 11);
			ctx.fillStyle = "rgba(246,251,255,0.95)";
			for (let i = 0; i < specks; i++) {
				const h = hash(tx + i * 3, ty + 11 + i * 5);
				if ((h % 100) / 100 > cover) continue;
				const w = snow > 0.82 && h % 5 === 0 ? 5 : snow > 0.55 ? 3 : 2;
				const ht = snow > 0.88 && h % 6 === 0 ? 2 : 1;
				ctx.fillRect(dx + (h % 13), dy + ((h >> 3) % 13), w, ht);
			}
			if (snow > 0.72 && !cell.s && n % 4 === 0) {
				ctx.fillStyle = "rgba(255,255,255,0.97)";
				ctx.fillRect(dx + 1, dy + 8, 12, 3);
				ctx.fillRect(dx + 3, dy + 6, 8, 2);
			} else if (snow > 0.18 && snow < 0.55 && !cell.s && n % 7 === 0) {
				ctx.fillStyle = "rgba(246,251,255,0.96)";
				ctx.fillRect(dx + 2 + (n % 6), dy + 5, 5, 2);
			}
		} else if (path && snow > 0.8) {
			ctx.fillStyle = "rgba(246,251,255,0.7)";
			if (n % 3 === 0) ctx.fillRect(dx + (n % 10), dy + 3, 4, 1);
			if (n % 4 === 1) ctx.fillRect(dx + 5, dy + 11, 5, 1);
		} else if (cell.g === "cave" && !cell.s && snow > 0.5) {
			ctx.fillStyle = "rgba(236,246,255,0.55)";
			if (n % 4 === 0) ctx.fillRect(dx + (n % 12), dy + ((n >> 2) % 12), 2, 1);
		}
		if (cell.g === "water" && !cell.s) {
			const t = this.time || 0;
			const sea = cell.v >= 16;
			ctx.fillStyle = sea ? "rgba(186,226,255,0.55)" : "rgba(220,245,255,0.28)";
			const wx = (tx * 3 + Math.floor(t * (sea ? 3 : 1.4)) + ty) % 12;
			ctx.fillRect(dx + wx, dy + 5 + (sea ? tx % 3 : 2), sea ? 5 : 3, 1);
			if (sea) {
				ctx.fillStyle = "rgba(12,70,130,0.35)";
				ctx.fillRect(dx + ((ty + Math.floor(t * 2)) % 13), dy + 11, 4, 1);
			}
		}
		if (cell.g === "sand") {
			const season = this.calSeason;
			if (season === 3 && snow > 0.2) {
				ctx.fillStyle = "rgba(246,251,255,0.92)";
				ctx.fillRect(dx + (n % 8), dy + (n % 7), snow > 0.7 ? 6 : 3, 2);
			} else if (season === 2 && n % 3 === 0) {
				ctx.fillStyle = "#e07a3d";
				ctx.fillRect(dx + 5, dy + 8, 2, 1);
			} else if (season === 0 && n % 4 === 0) {
				ctx.fillStyle = "#9fd8ff";
				ctx.fillRect(dx + 3, dy + 9, 2, 2);
				ctx.fillStyle = "#3f8f32";
				ctx.fillRect(dx + 3, dy + 11, 1, 2);
			} else if (season === 1 && n % 5 === 0) {
				ctx.fillStyle = "#fff6ea";
				ctx.fillRect(dx + 2, dy + 6, 2, 1);
			}
			if (n % 6 === 1 && season !== 3) {
				ctx.fillStyle = "#fff6ea";
				ctx.fillRect(dx + 7, dy + 12, 2, 1);
				ctx.fillStyle = "#e07a3d";
				ctx.fillRect(dx + 12, dy + 5, 1, 1);
			}
		}
		if (cell.g === "bridge" && ty < 14 && tx < 18) {
			ctx.fillStyle = "#6a4428";
			ctx.fillRect(dx + 1, dy + 1, 2, 1);
			ctx.fillStyle = "#c4844c";
			ctx.fillRect(dx + 12, dy + 11, 3, 2);
		}
		if (this.area === "forest" && this.sprouts.has(`${tx},${ty}`) && !cell.s) {
			ctx.fillStyle = "#3c7a32";
			ctx.fillRect(dx + 7, dy + 10, 1, 4);
			ctx.fillStyle = "#8ee06a";
			ctx.fillRect(dx + 6, dy + 8, 3, 2);
			ctx.fillStyle = "#d8f5a4";
			ctx.fillRect(dx + 6, dy + 7, 1, 1);
		}
		if (bloom > 0.2 && !cell.s && soft && n % 4 === 0 && snow < 0.55) {
			const colors = ["#f4a4c4", "#ffe08a", "#fff6fb", "#9fd8ff"];
			const px = dx + 3 + (n % 8);
			const py = dy + 9;
			ctx.fillStyle = colors[n % 4];
			ctx.fillRect(px, py, 2, 1);
			ctx.fillRect(px, py - 1, 1, 1);
			ctx.fillStyle = "#5f9a3c";
			ctx.fillRect(px, py + 1, 1, 2);
		}
	}
	drawSnowCap(ctx, x, y, kind) {
		const snow = this.snowCover();
		if (snow < 0.58) return;
		const top = kind === "bush" ? 12 : kind === "rock" ? 8 : kind === "sakura" ? 24 : 28;
		const wide = snow > 0.84 ? 4 : 0;
		ctx.fillStyle = `rgba(255,255,255,${0.9 * Math.min(1, snow)})`;
		ctx.fillRect(Math.round(x - 4 - wide / 2), Math.round(y - top), 6 + wide, 2);
		ctx.fillRect(Math.round(x - 2), Math.round(y - top - 1), 3 + (snow > 0.84 ? 2 : 0), 1);
		if (snow > 0.84 && kind !== "rock") ctx.fillRect(Math.round(x - 5), Math.round(y - top + 2), 3, 1);
	}
	drawSeasonWash(ctx) {
		const washes = [
			[110, 176, 96, 0.1],
			[255, 188, 72, 0.11],
			[0, 0, 0, 0],
			[168, 202, 230, 0.16]
		];
		const a = washes[this.seasonFrom] || washes[2];
		const b = washes[this.calSeason] || washes[2];
		const t = this.seasonBlend;
		const alpha = a[3] + (b[3] - a[3]) * t;
		if (alpha < 0.012) return;
		const r = a[0] + (b[0] - a[0]) * t;
		const g = a[1] + (b[1] - a[1]) * t;
		const bl = a[2] + (b[2] - a[2]) * t;
		ctx.fillStyle = `rgba(${r | 0},${g | 0},${bl | 0},${alpha})`;
		ctx.fillRect(0, 0, 320, 240);
	}
	sakuraTrees() {
		if (this._sakuraTrees) return this._sakuraTrees;
		const list = [];
		for (let y = 0; y < MAP_H; y++) {
			for (let x = 0; x < MAP_W; x++) {
				if (this.forest.cells[y]?.[x]?.s === "sakura") list.push([x, y]);
			}
		}
		this._sakuraTrees = list;
		return list;
	}
	seedSoup() {
		this.soupMotes = [];
		for (let i = 0; i < 18; i++) this.soupMotes.push(this.freshMote("spore"));
		for (let i = 0; i < 8; i++) this.soupMotes.push(this.freshMote("bubble"));
	}
	freshMote(kind) {
		return {
			kind,
			x: Math.random() * 320,
			y: Math.random() * 240,
			vx: -6 + Math.random() * 12,
			vy: kind === "bubble" ? -8 - Math.random() * 10 : -3 + Math.random() * 6,
			life: 2 + Math.random() * 4,
			max: 6,
			size: kind === "bubble" ? 3 : 1 + (Math.random() > 0.6 ? 1 : 0),
			color: kind === "bubble" ? 0xb6ffe4 : Math.random() > 0.5 ? 0x7dffa8 : 0xc8fff0
		};
	}
	simSoup(dt) {
		if (!this.soupMotes.length) this.seedSoup();
		for (const m of this.soupMotes) {
			m.life -= dt;
			m.x += m.vx * dt;
			m.y += m.vy * dt;
			m.vx += Math.sin(this.time * 1.4 + m.y * 0.08) * dt * 8;
			if (m.kind === "bubble") m.vy -= 6 * dt;
			if (m.life <= 0 || m.y < -10 || m.y > 250 || m.x < -10 || m.x > 330) {
				const next = this.freshMote(m.kind);
				m.x = next.x;
				m.y = m.kind === "bubble" ? 236 + Math.random() * 8 : next.y;
				m.vx = next.vx;
				m.vy = next.vy;
				m.life = next.life;
				m.size = next.size;
				m.color = next.color;
			}
		}
	}
	drawSoupMotes(ctx, fade) {
		for (const m of this.soupMotes) {
			const a = Math.max(0, Math.min(1, m.life / m.max)) * fade;
			const r = m.color >> 16 & 255;
			const g = m.color >> 8 & 255;
			const b = m.color & 255;
			const x = Math.round(m.x);
			const y = Math.round(m.y);
			if (m.kind === "bubble") {
				ctx.fillStyle = `rgba(${r},${g},${b},${0.45 * a})`;
				ctx.fillRect(x, y, m.size, 1);
				ctx.fillRect(x, y + m.size - 1, m.size, 1);
				ctx.fillRect(x, y, 1, m.size);
				ctx.fillRect(x + m.size - 1, y, 1, m.size);
			} else {
				ctx.fillStyle = `rgba(${r},${g},${b},${0.28 * a})`;
				ctx.fillRect(x - 1, y - 1, m.size + 2, m.size + 2);
				ctx.fillStyle = `rgba(230,255,210,${0.8 * a})`;
				ctx.fillRect(x, y, m.size, m.size);
			}
		}
	}
	warpSoupEdges(ctx, fade) {
		if (!this.soupBuf) {
			this.soupBuf = document.createElement("canvas");
			this.soupBuf.width = 320;
			this.soupBuf.height = 240;
		}
		const b = this.soupBuf.getContext("2d");
		if (!b) return;
		b.imageSmoothingEnabled = false;
		b.clearRect(0, 0, 320, 240);
		b.drawImage(this.canvas, 0, 0, 320, 240);
		const amp = 2 * fade;
		ctx.save();
		ctx.imageSmoothingEnabled = false;
		for (let y = 0; y < 24; y++) {
			const k = 1 - y / 24;
			const ox = Math.round(Math.sin(y * 0.55 + this.time * 2.2) * amp * k);
			ctx.drawImage(this.soupBuf, 0, y, 320, 1, ox, y, 320, 1);
			ctx.drawImage(this.soupBuf, 0, 239 - y, 320, 1, -ox, 239 - y, 320, 1);
		}
		for (let x = 0; x < 18; x++) {
			const k = 1 - x / 18;
			const oy = Math.round(Math.sin(x * 0.6 + this.time * 1.8) * amp * k);
			ctx.drawImage(this.soupBuf, x, 0, 1, 240, x, oy, 1, 240);
			ctx.drawImage(this.soupBuf, 319 - x, 0, 1, 240, 319 - x, -oy, 1, 240);
		}
		ctx.restore();
	}
	drawSoup(ctx) {
		if (this.soupT <= 0) return;
		const fade = this.soupT < 1.4 ? this.soupT / 1.4 : 1;
		if (!this.reduce) this.warpSoupEdges(ctx, fade);
		ctx.save();
		ctx.fillStyle = `rgba(64, 214, 176, ${0.14 * fade})`;
		ctx.fillRect(0, 0, 320, 240);
		const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.6);
		ctx.fillStyle = `rgba(190, 255, 150, ${0.045 * fade * pulse})`;
		ctx.fillRect(40, 28, 240, 184);
		for (let i = 0; i < 7; i++) {
			ctx.fillStyle = `rgba(30, 120, 96, ${0.035 * fade * (1 - i / 7)})`;
			ctx.fillRect(i * 2, i * 2, 320 - i * 4, 2);
			ctx.fillRect(i * 2, 238 - i * 2, 320 - i * 4, 2);
			ctx.fillRect(i * 2, i * 2, 2, 240 - i * 4);
			ctx.fillRect(318 - i * 2, i * 2, 2, 240 - i * 4);
		}
		ctx.restore();
		this.drawSoupMotes(ctx, fade);
	}
	bunginoAnswer(which) {
		if (this.choice?.kind !== "bungino") return;
		this.choice = null;
		if (!this.rockForm && !this.bunginoAsked && this.bunginoChats < 3) this.bunginoChats++;
		this.persist();
		if (which === "laugh") {
			this.sayLines([
				{ name: "Бунгино", text: "Ты смеёшься? Прекрасно. Смейся. Через некоторое время ты поймёшь, насколько ошибался. Возможно, через несколько лет. Возможно, никогда." },
				{ name: "Бунгино", text: "Ладно. Я не злюсь. Камни вообще редко злятся. Просто я прав, и это немного тяжело." }
			]);
			return;
		}
		this.sayLines([
			{ name: "Бунгино", text: "Наконец-то кто-то с достаточным умом. Я знал, что рядом со мной окажутся правильные люди." },
			{ name: "Бунгино", text: "Когда план дозреет, ты узнаешь первым. Или вторым. Я ещё не решил, кто важнее: ты или я." }
		]);
	}
	applyMined(list) {
		this.mined = new Set();
		const raw = Array.isArray(list) ? list : [];
		for (const key of raw) {
			if (typeof key !== "string") continue;
			const split = key.split(":");
			const kind = split[0];
			const coord = split[1];
			if ((kind !== "amethyst" && kind !== "sapphire" && kind !== "vein") || !coord) continue;
			const [xs, ys] = coord.split(",");
			const x = Number(xs);
			const y = Number(ys);
			if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
			const cell = this.cave.cells[y]?.[x];
			if (!cell) continue;
			if (kind === "vein") {
				if (cell.s === "vein") cell.s = "";
				this.mined.add(`${kind}:${x},${y}`);
				continue;
			}
			if (cell.s && cell.s !== kind) continue;
			cell.s = "";
			this.mined.add(`${kind}:${x},${y}`);
		}
	}
	nearestCrystal(range) {
		if (this.area !== "cave") return null;
		const tx0 = Math.floor(this.x / TILE);
		const ty0 = Math.floor(this.y / TILE);
		let best = null;
		for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) {
			for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
				const solid = this.cave.cells[ty]?.[tx]?.s;
				if (solid !== "amethyst" && solid !== "sapphire") continue;
				const x = tx * TILE + 8;
				const y = ty * TILE + 10;
				const d = Math.hypot(x - this.x, y - this.y);
				if (d <= range && (!best || d < best.d)) best = { tx, ty, kind: solid, x, y, d };
			}
		}
		return best;
	}
	gatherCrystal(gem) {
		const cell = this.cave.cells[gem.ty]?.[gem.tx];
		if (!cell || (cell.s !== "amethyst" && cell.s !== "sapphire")) return;
		const kind = cell.s;
		cell.s = "";
		this.mined.add(`${kind}:${gem.tx},${gem.ty}`);
		this.stacks[kind] = (this.stacks[kind] ?? 0) + 1;
		this.happy = 0.4;
		this.hop = 0.25;
		this.sound.crystal();
		this.burst(gem.x, gem.y - 6, kind === "amethyst" ? 0xc084fc : 0x7dd3fc);
		this.announceFind(kind);
		this.persist();
	}
	inGrove(tx, ty) {
		const dx = tx + 0.5 - SAKURA.cx;
		const dy = ty + 0.5 - SAKURA.cy;
		return dx * dx + dy * dy <= SAKURA.r * SAKURA.r;
	}
	groveOpen(tx, ty) {
		if (!this.inGrove(tx, ty)) return false;
		if (!isOpen(this.forest.cells, tx, ty, true)) return false;
		if (this.buildingAt(tx, ty)) return false;
		return true;
	}
	resetKisssa() {
		const spots = [
			[24, 8],
			[24, 9],
			[23, 8],
			[25, 8],
			[23, 7]
		];
		let pick = null;
		for (const [tx, ty] of spots) {
			if (!this.groveOpen(tx, ty)) continue;
			pick = { x: tx * TILE + 8, y: ty * TILE + 8 };
			break;
		}
		if (!pick) pick = { x: 24 * TILE + 8, y: 8 * TILE + 8 };
		this.kisssa = {
			x: pick.x,
			y: pick.y,
			tx: pick.x,
			ty: pick.y,
			pause: 0.8,
			facing: "down",
			anim: 0,
			area: "forest",
			home: true,
			pose: "walk",
			ax: pick.x,
			ay: pick.y
		};
	}
	kisssaDist() {
		if (!this.kisssa || this.kisssa.area !== this.area) return 99;
		return Math.hypot(this.kisssa.x - this.x, this.kisssa.y - this.y);
	}
	kisssaBlocked(px, py) {
		const r = 2;
		for (const [dx, dy] of [
			[0, 0],
			[r, 0],
			[-r, 0],
			[0, r],
			[0, -r]
		]) {
			const tx = Math.floor((px + dx) / TILE);
			const ty = Math.floor((py + dy) / TILE);
			if (!this.groveOpen(tx, ty)) return true;
		}
		return false;
	}
	pickKisssaTarget() {
		const cat = this.kisssa;
		if (!cat) return;
		for (let i = 0; i < 10; i++) {
			const ang = Math.random() * Math.PI * 2;
			const dist = 8 + Math.random() * 16;
			const x = cat.x + Math.cos(ang) * dist;
			const y = cat.y + Math.sin(ang) * dist;
			if (Math.hypot(x - cat.x, y - cat.y) > 26) continue;
			if (this.kisssaBlocked(x, y)) continue;
			cat.tx = x;
			cat.ty = y;
			return;
		}
		cat.pause = 0.7 + Math.random() * 0.8;
	}
	simKisssa(dt) {
		if (!this.kisssa) this.resetKisssa();
		const cat = this.kisssa;
		if (!cat || cat.area !== this.area) return;
		this.freeMouth(cat);
		if (this.follow === "kisssa" && this.followOwner === this.hero) {
			this.simFollower(cat, "kisssa", dt);
			return;
		}
		if (!cat.home) {
			this.simWander(cat, "kisssa", dt);
			return;
		}
		cat.anim += dt * (cat.pause > 0 || this.kisssaHold ? 1.4 : 3.2);
		const talking = this.kisssaHold || this.choice?.kind === "kisssa" || this.choice?.kind === "follow" || (this.queue.length > 0 && this.queue[0]?.name === "Kisssa");
		if (talking) {
			if (!this.queue.length && this.choice?.kind !== "kisssa") this.kisssaHold = false;
			cat.tx = cat.x;
			cat.ty = cat.y;
			return;
		}
		if (cat.pause > 0) {
			cat.pause -= dt;
			if (cat.pause <= 0) this.pickKisssaTarget();
			return;
		}
		const dx = cat.tx - cat.x;
		const dy = cat.ty - cat.y;
		const dist = Math.hypot(dx, dy);
		if (dist < 0.6) {
			cat.x = cat.tx;
			cat.y = cat.ty;
			cat.pause = 0.85 + Math.random() * 1.5;
			return;
		}
		const step = Math.min(dist, 15 * dt);
		const nx = cat.x + (dx / dist) * step;
		const ny = cat.y + (dy / dist) * step;
		if (Math.abs(dx) > Math.abs(dy)) cat.facing = dx > 0 ? "right" : "left";
		else cat.facing = dy > 0 ? "down" : "up";
		if (this.kisssaBlocked(nx, ny)) {
			cat.pause = 0.45;
			return;
		}
		cat.x = nx;
		cat.y = ny;
	}
	talkKisssa() {
		if (this.kisssaDist() >= 28 || this.queue.length || this.choice) return;
		const cat = this.kisssa;
		if (cat) {
			cat.tx = cat.x;
			cat.ty = cat.y;
		}
		this.kisssaHold = true;
		if (!this.kisssaMet) {
			this.kisssaMet = true;
			this.persist();
			this.sayLines(this.hero === "marura" ? KISSSA_HELLO_MARURA : KISSSA_HELLO);
			return;
		}
		if (!this.kisssaChoice) {
			this.choice = { kind: "kisssa" };
			this.publish(true);
			return;
		}
		this.openFollow("kisssa");
	}
	playKisssaChat() {
		if (!this.kIntro) {
			this.kIntro = true;
			this.kisssaLine++;
			this.followMenu = "kisssa";
			this.afterDialog = "follow";
			this.persist();
			this.sayLines(KISSSA_INTRO);
			this.syncQuests();
			return;
		}
		const extra = KISSSA_SEASON[this.calSeason] || [];
		const pool = KISSSA_TALKS.concat(extra);
		let idx = this.kisssaLine % pool.length;
		if (pool.length > 1 && idx === this.kisssaLast) idx = (idx + 1) % pool.length;
		this.kisssaLast = idx;
		this.kisssaLine++;
		this.followMenu = "kisssa";
		this.afterDialog = "follow";
		this.persist();
		this.sayLines(pool[idx]);
	}
	kisssaAnswer(which) {
		if (this.choice?.kind !== "kisssa") return;
		if (which === "trade") {
			this.openTrade("kisssa");
			return;
		}
		const lines = KISSSA_ANSWERS[which];
		if (!lines) return;
		this.choice = null;
		this.kisssaChoice = true;
		this.kisssaHold = true;
		this.followMenu = "kisssa";
		this.afterDialog = "follow";
		this.persist();
		this.sayLines(lines);
	}
	spawnPetals(dt) {
		if (this.reduce || this.parts.length > 150) return;
		const gx = SAKURA.cx * TILE;
		const gy = SAKURA.cy * TILE;
		if (Math.hypot(this.x - gx, this.y - gy) > 210) return;
		if (Math.random() > dt * 9) return;
		const trees = this.sakuraTrees();
		if (!trees.length) return;
		const [tx, ty] = trees[Math.floor(Math.random() * trees.length)];
		this.parts.push({
			x: tx * TILE + 6 + Math.random() * 8,
			y: ty * TILE - 4,
			vx: -6 + Math.random() * 12,
			vy: 8 + Math.random() * 10,
			life: 2.6,
			max: 2.6,
			kind: 0,
			color: Math.random() > 0.5 ? 0xf4a4c4 : 0xffd0ea,
			size: 2,
			screen: false
		});
	}
	openGuide() {
		if (this.flowerFate === "cruel") return;
		this.choice = { kind: "guide" };
		this.sound.click();
		this.publish(true);
	}
	guideFacts() {
		const coverOpen = SAKURA_COVER.every((tile) => this.felled.has(`${tile.tx},${tile.ty}`));
		return {
			groveOpen: coverOpen,
			kisssaMet: !!this.kisssaMet,
			saharHuman: !!this.saharHuman,
			mineOpen: !!this.mineOpen,
			bunginoMet: !!this.bunginoMet,
			rockForm: !!this.rockForm,
			given: this.given | 0,
			flowerGoal: FLOWER_GOAL,
			sparks: this.sparks.size,
			hearts: this.heartCount(),
			cleared: !!this.cleared,
			season: this.calSeason | 0,
			day: this.calDay | 0,
			asks: this.guideTick | 0,
			snowSuited: this.hero === "sahar" ? !!this.snowSahar : !!this.snowMarura,
			fate: this.flowerFate === "kind" || this.flowerFate === "cruel" ? this.flowerFate : ""
		};
	}
	guideAnswer(id) {
		if (this.choice?.kind !== "guide" || this.mode !== "play") return;
		if (id === "bye") {
			this.choice = null;
			this.afterDialog = null;
			this.publish(true);
			return;
		}
		if (id === "spare") {
			this.afterDialog = "guide";
			this.flowerChoice("kind");
			return;
		}
		if (id === "pick") {
			this.afterDialog = "guide";
			this.flowerChoice("cruel");
			return;
		}
		if (id === "snow") {
			this.becomeSnow();
			return;
		}
		if (id === "unsnow") {
			this.clearSnowSuit();
			return;
		}
		const lines = guideReply(id, this.guideFacts());
		this.guideTick++;
		this.afterDialog = "guide";
		this.choice = null;
		this.sayLines(lines, false);
	}
	becomeSnow() {
		if (this.calSeason !== 3 || this.mode !== "play") return;
		if (this.hero === "sahar") {
			if (this.snowSahar) return;
			this.snowSahar = true;
		} else {
			if (this.snowMarura) return;
			this.snowMarura = true;
		}
		this.snowFx = 1.5;
		this.shake = 2;
		this.burstMany(this.x, this.y - 12, [0xffffff, 0xd7f3ff, 0xb9d4ea], 20);
		this.afterDialog = "guide";
		this.choice = null;
		this.sayLines([{ name: "Цветочек", text: "Ооо! Хочешь почувствовать себя настоящим зимним жителем? Конечно! Сейчас устроим тебе снежное перевоплощение! ☃️" }], false);
		this.persist();
	}
	clearSnowSuit() {
		if (this.mode !== "play") return;
		if (this.hero === "sahar") this.snowSahar = false;
		else this.snowMarura = false;
		this.snowFx = 0;
		this.burstMany(this.x, this.y - 10, [0xfff6ea, 0xf4a4c4, 0xc8f5a0], 14);
		this.afterDialog = "guide";
		this.choice = null;
		this.sayLines([{ name: "Цветочек", text: "Уже соскучился по своему обычному облику? Хи-хи! Хорошо, сейчас всё вернём!" }], false);
		this.persist();
	}
	openFollow(who) {
		this.followMenu = who === "bungino" ? "bungino" : "kisssa";
		this.choice = { kind: "follow", who: this.followMenu };
		this.publish(true);
	}
	followAnswer(id) {
		if (this.choice?.kind !== "follow" || this.mode !== "play") return;
		if (this.giveSide(id)) return;
		const who = this.choice.who === "bungino" ? "bungino" : "kisssa";
		if (id === "bye") {
			this.choice = null;
			this.afterDialog = null;
			if (who === "kisssa") this.kisssaHold = false;
			else this.bunginoHold = false;
			this.publish(true);
			return;
		}
		if (id === "stay") {
			this.choice = null;
			if (this.follow === who && this.followOwner === this.hero) {
				this.parkCompanion();
				this.sayLines(who === "kisssa"
					? [{ name: "Kisssa", text: "Мрр. Ладно. Kisssa посиди здесь. Не потеряйся без меня, мяу." }]
					: [{ name: "Бунгино", text: "Хорошо. Я останусь и буду выглядеть солидно на этом самом месте." }], false);
			} else {
				this.toastMsg(who === "kisssa" ? "Kisssa и так никуда не спешит" : "Бунгино и так стоит здесь");
				this.openFollow(who);
			}
			this.persist();
			return;
		}
		if (id === "chat") {
			this.choice = null;
			if (who === "kisssa") this.playKisssaChat();
			else this.playBunginoChat();
			return;
		}
		if (id === "come") {
			if (this.follow && this.follow !== who) {
				this.toastMsg("Сначала нужно попрощаться с тем, кто уже путешествует с тобой!");
				this.publish(true);
				return;
			}
			if (this.follow === who && this.followOwner === this.hero) {
				this.toastMsg(who === "kisssa" ? "Kisssa уже идёт рядом" : "Бунгино уже идёт рядом");
				return;
			}
			this.follow = who;
			this.followOwner = this.hero;
			const npc = who === "kisssa" ? this.kisssa : this.bungino;
			if (npc) {
				npc.home = false;
				npc.area = this.area;
				npc.pose = "walk";
				npc.pause = 0;
				const slot = this.followSlot();
				if (!this.moverBlocked(slot.x, slot.y)) {
					npc.x = slot.x;
					npc.y = slot.y;
				} else {
					npc.x = this.x;
					npc.y = this.y + 12;
				}
				npc.tx = npc.x;
				npc.ty = npc.y;
			}
			this.choice = null;
			this.followLineT = 10;
			this.sayLines(who === "kisssa"
				? [{ name: "Kisssa", text: "Мрр... Ладно. Только не топай. Kisssa идёт, но по своим правилам, мяу." }]
				: [{ name: "Бунгино", text: this.rockForm ? "НАААЙС. Я составлю тебе компанию. Это тоже часть гениального плана." : "Идём. Я всё равно собирался случайно оказаться в том же направлении." }], false);
			this.persist();
		}
	}
	parkCompanion() {
		if (!this.follow) return;
		const npc = this.follow === "kisssa" ? this.kisssa : this.bungino;
		if (npc) {
			npc.area = this.area;
			npc.home = false;
			npc.ax = npc.x;
			npc.ay = npc.y;
			npc.tx = npc.x;
			npc.ty = npc.y;
			npc.pose = "walk";
			npc.pause = 0.45;
		}
		this.follow = "";
		this.followOwner = "";
	}
	bringFollower() {
		if (!this.follow || this.followOwner !== this.hero) return;
		const npc = this.follow === "kisssa" ? this.kisssa : this.bungino;
		if (!npc) return;
		npc.area = this.area;
		npc.home = false;
		const slot = this.followSlot();
		if (!this.moverBlocked(slot.x, slot.y)) {
			npc.x = slot.x;
			npc.y = slot.y;
		} else {
			npc.x = this.x;
			npc.y = this.y + 10;
		}
		npc.tx = npc.x;
		npc.ty = npc.y;
	}
	followSlot() {
		const back = this.facing === "up" ? [12, 18] : this.facing === "left" ? [18, 10] : this.facing === "right" ? [-18, 10] : [12, -18];
		return { x: this.x + back[0], y: this.y + back[1] };
	}
	simFollower(npc, who, dt) {
		const named = who === "kisssa" ? "Kisssa" : "Бунгино";
		const dialog = this.choice?.kind === "follow"
			|| (who === "kisssa" && this.choice?.kind === "kisssa")
			|| (who === "bungino" && this.choice?.kind === "bungino")
			|| (this.queue.length > 0 && this.queue[0]?.name === named);
		if (!dialog) {
			if (who === "kisssa") this.kisssaHold = false;
			else this.bunginoHold = false;
		}
		npc.anim += dt * (dialog ? 1.3 : 3);
		npc.area = this.area;
		if (dialog) {
			npc.tx = npc.x;
			npc.ty = npc.y;
			return;
		}
		if (npc.pause > 0) {
			npc.pause -= dt;
			if (who === "kisssa") npc.pose = "sit";
			return;
		}
		npc.pose = "walk";
		const slot = this.followSlot();
		let dx = slot.x - npc.x;
		let dy = slot.y - npc.y;
		let dist = Math.hypot(dx, dy);
		const playerDist = Math.hypot(this.x - npc.x, this.y - npc.y);
		if (playerDist > 210) {
			this.nudgeFollower(npc);
			return;
		}
		if (dist < 5) {
			if (who === "kisssa" && Math.random() < dt * 0.18) {
				npc.pause = 1.1 + Math.random() * 0.8;
				npc.pose = "sit";
			} else if (who === "bungino" && Math.random() < dt * 0.1) {
				npc.pause = 0.7 + Math.random() * 0.5;
				this.maybeFollowLine(who);
			}
			return;
		}
		let speed = who === "bungino" ? 58 : 72;
		if (playerDist > 64) speed = 100;
		if (playerDist > 120) speed = 124;
		const step = Math.min(dist, speed * dt);
		let nx = npc.x + (dx / dist) * step;
		let ny = npc.y + (dy / dist) * step;
		if (this.moverBlocked(nx, ny)) {
			if (!this.moverBlocked(nx, npc.y)) ny = npc.y;
			else if (!this.moverBlocked(npc.x, ny)) nx = npc.x;
			else {
				npc.pause = 0.2;
				if (playerDist > 96) this.nudgeFollower(npc);
				return;
			}
		}
		if (Math.abs(nx - npc.x) > Math.abs(ny - npc.y)) npc.facing = nx > npc.x ? "right" : "left";
		else if (Math.abs(ny - npc.y) > 0.2) npc.facing = ny > npc.y ? "down" : "up";
		npc.x = nx;
		npc.y = ny;
		this.followLineT -= dt;
		if (this.followLineT <= 0) {
			this.maybeFollowLine(who);
			this.followLineT = 18 + Math.random() * 16;
		}
	}
	nudgeFollower(npc) {
		const tx = Math.floor(this.x / TILE);
		const ty = Math.floor(this.y / TILE);
		for (let r = 1; r <= 3; r++) {
			for (let y = ty - r; y <= ty + r; y++) {
				for (let x = tx - r; x <= tx + r; x++) {
					const px = x * TILE + 8;
					const py = y * TILE + 8;
					if (this.moverBlocked(px, py)) continue;
					if (Math.hypot(px - this.x, py - this.y) < 12) continue;
					npc.x = px;
					npc.y = py;
					npc.area = this.area;
					return;
				}
			}
		}
	}
	simIdleNpc(npc, dt) {
		npc.anim += dt * 1.2;
		npc.pose = "walk";
		if (npc.pause > 0) npc.pause -= dt;
	}
	simWander(npc, who, dt) {
		if (!npc.ax && !npc.ay) {
			npc.ax = npc.x;
			npc.ay = npc.y;
		}
		npc.anim += dt * (who === "bungino" ? 2.1 : 2.6);
		const named = who === "kisssa" ? "Kisssa" : "Бунгино";
		const talking = (who === "kisssa" && (this.kisssaHold || this.choice?.kind === "kisssa"))
			|| (who === "bungino" && (this.bunginoHold || this.choice?.kind === "bungino" || this.choice?.kind === "errand"))
			|| this.choice?.kind === "follow"
			|| (this.queue.length > 0 && (this.queue[0]?.name === named || (who === "bungino" && this.queue[0]?.name === "Скала Джонсона")));
		if (talking) {
			npc.tx = npc.x;
			npc.ty = npc.y;
			return;
		}
		if (npc.pause > 0) {
			npc.pause -= dt;
			if (npc.pause <= 0) this.pickWander(npc, who);
			return;
		}
		npc.pose = "walk";
		const dx = npc.tx - npc.x;
		const dy = npc.ty - npc.y;
		const dist = Math.hypot(dx, dy);
		if (dist < 1.2) {
			this.pickWander(npc, who);
			return;
		}
		const speed = who === "bungino" ? 22 : 28;
		const step = Math.min(dist, speed * dt);
		let nx = npc.x + (dx / dist) * step;
		let ny = npc.y + (dy / dist) * step;
		if (this.moverBlocked(nx, ny)) {
			if (!this.moverBlocked(nx, npc.y)) ny = npc.y;
			else if (!this.moverBlocked(npc.x, ny)) nx = npc.x;
			else {
				npc.pause = 0.3;
				this.pickWander(npc, who);
				return;
			}
		}
		if (Math.hypot(nx - npc.ax, ny - npc.ay) > 84) {
			this.pickWander(npc, who);
			return;
		}
		npc.facing = Math.abs(nx - npc.x) > Math.abs(ny - npc.y) ? (nx > npc.x ? "right" : "left") : (ny > npc.y ? "down" : "up");
		npc.x = nx;
		npc.y = ny;
	}
	pickWander(npc, who) {
		if (who === "kisssa" && Math.random() < 0.22) {
			npc.pose = Math.random() < 0.35 ? "lie" : "sit";
			npc.pause = 1.1 + Math.random() * 1.4;
			npc.tx = npc.x;
			npc.ty = npc.y;
			if (Math.random() < 0.22 && !this.queue.length && !this.choice && this.mode === "play") {
				this.toastMsg(npc.pose === "lie" ? "Kisssa: мррр…" : "Kisssa: Мяу", 1.3);
			}
			return;
		}
		const tx0 = Math.floor((npc.ax || npc.x) / TILE);
		const ty0 = Math.floor((npc.ay || npc.y) / TILE);
		const options = [];
		for (let ty = ty0 - 5; ty <= ty0 + 5; ty++) {
			for (let tx = tx0 - 5; tx <= tx0 + 5; tx++) {
				const x = tx * TILE + 8;
				const y = ty * TILE + 8;
				if (Math.hypot(x - npc.x, y - npc.y) < 20) continue;
				if (Math.hypot(x - (npc.ax || npc.x), y - (npc.ay || npc.y)) > 76) continue;
				if (this.moverBlocked(x, y)) continue;
				const cell = this.world.cells[ty]?.[tx];
				if (!cell || cell.g === "water" || cell.g === "bridge") continue;
				if (this.world.spots.some((spot) => spot.kind === "exit" && spot.tx === tx && spot.ty === ty)) continue;
				options.push({ x, y });
			}
		}
		if (!options.length) {
			npc.pause = 0.5;
			npc.tx = npc.x;
			npc.ty = npc.y;
			return;
		}
		const pick = options[Math.floor(Math.random() * options.length)];
		npc.tx = pick.x;
		npc.ty = pick.y;
		npc.pose = "walk";
	}
	maybeFollowLine(who) {
		if (this.queue.length || this.choice || this.mode !== "play") return;
		const winter = this.calSeason === 3;
		const summer = this.calSeason === 1;
		if (who === "bungino") {
			const lines = [
				"Бунгино: Мы куда-то идём?",
				"Бунгино: Я просто хотел сказать, что выгляжу очень солидно.",
				"Бунгино: Кажется, я видел здесь что-то подозрительное… Или это был камень?"
			];
			if (this.rockForm) lines.push("Бунгино: НАААЙС!");
			if (winter) lines.push("Бунгино: Холодно. Я, конечно, камень. Но всё равно холодно.");
			if (summer) lines.push("Бунгино: Солнце. Я принимаю его лично.");
			this.toastMsg(lines[Math.floor(Math.random() * lines.length)], 2.4);
			return;
		}
		const lines = ["Kisssa: Мяу!", "Kisssa: Мррр…", "Kisssa: Мяу-мяу!", "Кажется, ей здесь нравится."];
		if (winter) lines.push("Kisssa: Мяу?! Снег холодный.");
		if (summer) lines.push("Kisssa: Мрр. Бабочка. Потом.");
		this.toastMsg(lines[Math.floor(Math.random() * lines.length)], 2.2);
	}
	regrowCellOk(key) {
		if (!this.felled.has(key)) return false;
		const [xs, ys] = key.split(",");
		const x = Number(xs);
		const y = Number(ys);
		if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
		if (x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2) return false;
		if (y === GATE_Y) return false;
		if (SAKURA_COVER.some((tile) => tile.tx === x && tile.ty === y)) return false;
		if (MINE_COVER.some((tile) => tile.tx === x && tile.ty === y)) return false;
		if (MINE_MOUTH.tx === x && MINE_MOUTH.ty === y) return false;
		const cell = this.forest.cells[y]?.[x];
		if (!cell || cell.s) return false;
		if (cell.g === "water" || cell.g === "path" || cell.g === "bridge" || cell.g === "cave" || cell.g === "puddle" || cell.g === "sand") return false;
		if (this.buildingAt(x, y)) return false;
		if (this.forest.spots.some((spot) => spot.tx === x && spot.ty === y)) return false;
		return true;
	}
	seedSprouts() {
		const next = new Set();
		for (const key of this.felled) if (this.regrowCellOk(key)) next.add(key);
		this.sprouts = next;
		this.regrowSpring = this.calYear;
	}
	growSummer() {
		const ready = [...this.sprouts].filter((key) => this.regrowCellOk(key));
		ready.sort((a, b) => {
			const [ax, ay] = a.split(",").map(Number);
			const [bx, by] = b.split(",").map(Number);
			return hash(ax, ay + this.calYear * 3) - hash(bx, by + this.calYear * 3);
		});
		const n = Math.round(ready.length * 0.15);
		for (let i = 0; i < n; i++) this.restoreTree(ready[i]);
		this.sprouts = new Set();
		this.regrowSummer = this.calYear;
		this.grownNow = n;
		return n;
	}
	restoreTree(key) {
		const [x, y] = key.split(",").map(Number);
		const cell = this.forest.cells[y]?.[x];
		if (!cell || cell.s) return;
		cell.s = "tree";
		this.felled.delete(key);
		this.treeHp.delete(key);
		this.sprouts.delete(key);
		this.forest.walkable = Math.max(0, (this.forest.walkable || 0) - 1);
		this.finds = this.finds.filter((find) => !(find.area === "forest" && Math.floor(find.x / TILE) === x && Math.floor(find.y / TILE) === y));
	}
	ensureCycle() {
		if (this.calSeason === 0 && this.regrowSpring !== this.calYear) this.seedSprouts();
		if (this.calSeason === 1 && this.regrowSummer !== this.calYear) this.growSummer();
		const stamp = `${this.calYear}-${this.calSeason}`;
		if (this.findStamp !== stamp) this.rollFinds();
	}
	rollFinds() {
		const stamp = `${this.calYear}-${this.calSeason}`;
		if (this.findStamp === stamp) return;
		this.finds = [];
		this.findStamp = stamp;
		if (this.calSeason === 2) this.spawnFinds("chanterelle", 8, true);
		else if (this.calSeason === 0) this.spawnFinds("blueflower", 8, false);
		else if (this.calSeason === 1) {
			this.spawnFinds("raspberry", 5, false);
			this.spawnFinds("blueberry", 5, false);
		}
	}
	spawnFinds(kind, count, nearTree) {
		const spots = [];
		for (let y = 2; y < MAP_H - 2; y++) {
			for (let x = 2; x < MAP_W - 2; x++) {
				const cell = this.forest.cells[y]?.[x];
				if (!cell || cell.s) continue;
				if (cell.g !== "grass" && cell.g !== "meadow" && cell.g !== "tall") continue;
				if (this.buildingAt(x, y)) continue;
				if (this.forest.spots.some((spot) => Math.abs(spot.tx - x) + Math.abs(spot.ty - y) <= 1)) continue;
				if (this.sprouts.has(`${x},${y}`)) continue;
				if (nearTree && !this.treeNeighbor(x, y)) continue;
				const px = x * TILE + 8;
				const py = y * TILE + 8;
				if (Math.hypot(px - this.x, py - this.y) < 28) continue;
				spots.push({ x: px, y: py, h: hash(x + kind.length * 5, y + this.calYear * 9 + this.calSeason * 4) });
			}
		}
		spots.sort((a, b) => a.h - b.h);
		let placed = 0;
		for (const spot of spots) {
			if (placed >= count) break;
			if (this.finds.some((find) => Math.hypot(find.x - spot.x, find.y - spot.y) < 36)) continue;
			placed++;
			this.finds.push({
				id: `${kind}-${this.calYear}-${this.calSeason}-${placed}`,
				kind,
				x: spot.x,
				y: spot.y,
				area: "forest"
			});
		}
	}
	treeNeighbor(x, y) {
		for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
			const solid = this.forest.cells[y + dy]?.[x + dx]?.s;
			if (solid === "tree" || solid === "bush" || solid === "sakura") return true;
		}
		return false;
	}
	simFinds(dt) {
		if (this.mode !== "play") return;
		for (const find of this.finds) {
			if (find.area !== this.area) continue;
			if (Math.hypot(find.x - this.x, find.y - this.y) <= 13) {
				this.collectFind(find);
				return;
			}
		}
	}
	collectFind(find) {
		const id = normalizeItemId(find.kind);
		if (!id) {
			this.finds = this.finds.filter((item) => item.id !== find.id);
			return;
		}
		this.finds = this.finds.filter((item) => item.id !== find.id);
		this.gain(id);
		this.toastMsg(`Собрано: ${ITEMS[id].name}`);
		this.persist();
	}
	drawFind(ctx, find, camX, camY, bob) {
		const x = Math.round(find.x - camX);
		const y = Math.round(find.y + bob - camY);
		if (find.kind === "chanterelle") {
			ctx.fillStyle = "#e08a20";
			ctx.fillRect(x - 2, y - 4, 5, 3);
			ctx.fillStyle = "#f6c14a";
			ctx.fillRect(x - 1, y - 2, 3, 2);
			ctx.fillStyle = "#f3e2a0";
			ctx.fillRect(x, y, 1, 3);
		} else if (find.kind === "blueflower") {
			ctx.fillStyle = "#2f6adf";
			ctx.fillRect(x - 2, y - 3, 2, 2);
			ctx.fillRect(x + 1, y - 3, 2, 2);
			ctx.fillRect(x - 1, y - 4, 2, 2);
			ctx.fillStyle = "#9fd8ff";
			ctx.fillRect(x, y - 3, 1, 1);
			ctx.fillStyle = "#3f8f32";
			ctx.fillRect(x, y - 1, 1, 3);
		} else if (find.kind === "raspberry") {
			ctx.fillStyle = "#3f8f32";
			ctx.fillRect(x - 3, y - 1, 7, 3);
			ctx.fillStyle = "#e23b4a";
			ctx.fillRect(x - 2, y - 4, 2, 2);
			ctx.fillRect(x + 1, y - 5, 2, 2);
			ctx.fillRect(x, y - 2, 2, 2);
		} else {
			ctx.fillStyle = "#2f6a3a";
			ctx.fillRect(x - 3, y, 7, 2);
			ctx.fillStyle = "#3a4ad0";
			ctx.fillRect(x - 2, y - 3, 2, 2);
			ctx.fillRect(x + 1, y - 4, 2, 2);
			ctx.fillStyle = "#9fd8ff";
			ctx.fillRect(x, y - 2, 1, 1);
		}
	}
	applyLiving(save) {
		this.sprouts = new Set(Array.isArray(save.sprouts) ? save.sprouts : []);
		this.regrowSpring = save.regrowSpring | 0;
		this.regrowSummer = save.regrowSummer | 0;
		this.lumberSeen = !!save.lumberSeen || this.achievements.has("lumberjack");
		this.snowSahar = !!save.snowSahar && this.calSeason === 3;
		this.snowMarura = !!save.snowMarura && this.calSeason === 3;
		this.follow = save.follow === "bungino" || save.follow === "kisssa" ? save.follow : "";
		this.followOwner = save.followOwner === "sahar" || save.followOwner === "marura" ? save.followOwner : "";
		if (save.kisssaArea === "forest" || save.kisssaArea === "cave") {
			this.kisssa.x = Number(save.kisssaX) || this.kisssa.x;
			this.kisssa.y = Number(save.kisssaY) || this.kisssa.y;
			this.kisssa.tx = this.kisssa.x;
			this.kisssa.ty = this.kisssa.y;
			this.kisssa.area = save.kisssaArea;
			this.kisssa.home = !!save.kisssaHome && this.follow !== "kisssa";
			this.kisssa.ax = Number(save.kisssaAx) || this.kisssa.x;
			this.kisssa.ay = Number(save.kisssaAy) || this.kisssa.y;
		}
		if (save.bunginoArea === "forest" || save.bunginoArea === "cave") {
			this.bungino.x = Number(save.bunginoX) || this.bungino.x;
			this.bungino.y = Number(save.bunginoY) || this.bungino.y;
			this.bungino.tx = this.bungino.x;
			this.bungino.ty = this.bungino.y;
			this.bungino.area = save.bunginoArea;
			this.bungino.home = !!save.bunginoHome && this.follow !== "bungino";
			this.bungino.ax = Number(save.bunginoAx) || this.bungino.x;
			this.bungino.ay = Number(save.bunginoAy) || this.bungino.y;
		}
		this.findStamp = typeof save.findStamp === "string" ? save.findStamp : "";
		this.finds = Array.isArray(save.finds) ? save.finds.map((find) => ({ ...find })) : [];
		if (this.follow && this.followOwner !== this.hero) {
			this.follow = "";
			this.followOwner = "";
		} else if (this.follow && this.followOwner === this.hero) {
			const npc = this.follow === "kisssa" ? this.kisssa : this.bungino;
			if (npc && npc.area !== this.area) this.bringFollower();
		}
		this.grownNow = 0;
		this.ensureCycle();
		this.grownNow = 0;
	}
	nearestFishWater(range) {
		if (this.area !== "forest") return null;
		const tx0 = Math.floor(this.x / TILE);
		const ty0 = Math.floor(this.y / TILE);
		let best = null;
		for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
			const cell = this.forest.cells[ty]?.[tx];
			if (!cell || cell.g !== "water") continue;
			const x = tx * TILE + 8;
			const y = ty * TILE + 8;
			const d = Math.hypot(x - this.x, y - this.y);
			if (d <= range && (!best || d < best.d)) best = { d, x, y, kind: cell.v >= 16 ? "sea" : "lake" };
		}
		return best;
	}
	tryFishPointer(px, py) {
		if (this.mode !== "play" || this.area !== "forest" || this.queue.length || this.choice || this.fishing) return false;
		const rect = this.canvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return false;
		const x = (px - rect.left) / rect.width * VIEW_W + this.camX;
		const y = (py - rect.top) / rect.height * VIEW_H + this.camY;
		const tx = Math.floor(x / TILE);
		const ty = Math.floor(y / TILE);
		const cell = this.forest.cells[ty]?.[tx];
		if (!cell || cell.g !== "water") return false;
		const d = Math.hypot(tx * TILE + 8 - this.x, ty * TILE + 8 - this.y);
		if (d > 46) {
			this.toastMsg("Подойди ближе к воде");
			this.publish(true);
			return true;
		}
		if (this.hand !== "rod" || (this.stacks.rod ?? 0) <= 0) {
			this.toastMsg("Сначала нужна удочка. Крафт: ветка и два бревна");
			this.publish(true);
			return true;
		}
		this.startFish(cell.v >= 16 ? "sea" : "lake");
		return true;
	}
	startFish(kind) {
		if (this.fishing || this.mode !== "play" || this.queue.length || this.choice) return;
		if (this.hand !== "rod" || (this.stacks.rod ?? 0) <= 0) {
			this.toastMsg("Сначала нужна удочка. Крафт: ветка и два бревна");
			this.publish(true);
			return;
		}
		this.fishing = { pos: 0, dir: 1, cast: 0.45, kind: kind === "sea" ? "sea" : "lake" };
		this.moving = false;
		this.toastMsg(kind === "sea" ? "Заброс в море" : "Заброс в озеро");
		this.publish(true);
	}
	simFish(dt) {
		if (!this.fishing) return;
		if (this.fishing.cast > 0) {
			this.fishing.cast = Math.max(0, this.fishing.cast - dt);
			return;
		}
		this.fishing.pos += this.fishing.dir * 0.72 * dt;
		if (this.fishing.pos >= 1) {
			this.fishing.pos = 1;
			this.fishing.dir = -1;
		} else if (this.fishing.pos <= 0) {
			this.fishing.pos = 0;
			this.fishing.dir = 1;
		}
	}
	reel() {
		if (!this.fishing || this.fishing.cast > 0) return;
		const hit = this.fishing.pos >= 0.4 && this.fishing.pos <= 0.6;
		this.fishing = null;
		if (!hit) {
			this.toastMsg("Рыбка сорвалась!");
			this.sound.click();
			this.publish(true);
			return;
		}
		const roll = Math.random();
		const id = roll < 0.75 ? "fish" : roll < 0.95 ? "rarefish" : "legendfish";
		if (id === "fish") this.fishN++;
		else if (id === "rarefish") {
			this.rareN++;
			this.unlock("rare-catch");
		} else {
			this.legendN++;
			this.unlock("lake-legend");
		}
		let extra = "";
		if (!this.trinket && this.kisssaLine >= 3 && this.curios.size >= 3) {
			this.trinket = true;
			extra = " В воде блеснула странная вещица.";
		}
		this.gain(id);
		const msg = id === "fish" ? "Поймана рыба!" : id === "rarefish" ? "Невероятно! Редкая рыбка!" : "ЛЕГЕНДАРНАЯ РЫБА!";
		this.toastMsg(msg + extra, id === "legendfish" || extra ? 2.8 : 2);
		if (id === "legendfish") {
			this.shake = 4;
			this.burst(this.x, this.y - 18, 0xffe08a);
			this.burst(this.x, this.y - 10, 0xfff6ea);
			this.sound.gold();
		} else if (id === "rarefish") this.burst(this.x, this.y - 12, 0x7dffd0);
		else this.burst(this.x, this.y - 10, 0x7ec8e8);
		this.publish(true);
	}
	drawFish(ctx) {
		if (!this.fishing) return;
		const meter = this.fishMeter;
		if (!meter) {
			const x = 78;
			const y = 172;
			const w = 164;
			const h = 10;
			ctx.fillStyle = "rgba(16,10,18,0.88)";
			ctx.fillRect(x - 6, y - 16, w + 12, 32);
			ctx.fillStyle = "#5c3418";
			ctx.fillRect(x - 6, y - 16, w + 12, 2);
			ctx.fillStyle = "#f4a4c4";
			ctx.fillRect(x, y, w, h);
			ctx.fillStyle = "#7dff9a";
			ctx.fillRect(x + Math.round(w * 0.4), y, Math.round(w * 0.2), h);
			ctx.fillStyle = "#14301c";
			ctx.fillRect(x + Math.round(w * 0.4), y, 1, h);
			ctx.fillRect(x + Math.round(w * 0.6), y, 1, h);
			if (this.fishing.cast > 0) {
				ctx.fillStyle = "#fff6ea";
				ctx.font = "8px Unifont";
				ctx.fillText("заброс", x + 4, y - 4);
				return;
			}
			const px = x + this.fishing.pos * (w - 3);
			ctx.fillStyle = "#fff6ea";
			ctx.fillRect(Math.round(px), y - 3, 3, h + 6);
			ctx.font = "8px Unifont";
			ctx.fillText("E", x + w - 14, y - 4);
			return;
		}
		const x = Math.round((320 - meter.w) / 2);
		const y = Math.round(240 - meter.h - 4);
		ctx.drawImage(meter.canvas, x, y);
		const tx = x + meter.track.x;
		const ty = y + meter.track.y;
		const tw = meter.track.w;
		const th = meter.track.h;
		ctx.fillStyle = meter.pink;
		ctx.fillRect(Math.round(tx), Math.round(ty), Math.round(tw), Math.round(th));
		const gx = Math.round(tx + tw * 0.4);
		const gw = Math.round(tw * 0.2);
		ctx.fillStyle = meter.green;
		ctx.fillRect(gx, Math.round(ty), gw, Math.round(th));
		ctx.fillStyle = "#14301c";
		ctx.fillRect(gx, Math.round(ty), 1, Math.round(th));
		ctx.fillRect(gx + gw, Math.round(ty), 1, Math.round(th));
		ctx.font = "8px Unifont";
		ctx.fillStyle = "#fff6ea";
		if (this.fishing.cast > 0) {
			ctx.fillText("заброс", Math.round(tx + 4), Math.round(ty - 3));
			return;
		}
		const px = tx + this.fishing.pos * tw;
		if (meter.knob) {
			const kx = Math.round(px - meter.knobAnchor.x);
			const ky = Math.round(ty + th / 2 - meter.knobAnchor.y);
			ctx.drawImage(meter.knob, kx, ky);
		} else {
			ctx.fillStyle = "#fff6ea";
			ctx.fillRect(Math.round(px), Math.round(ty - 3), 3, Math.round(th + 6));
		}
		ctx.fillStyle = "#fff6ea";
		ctx.fillText("E", Math.round(tx + tw - 12), Math.round(ty - 3));
	}
	resetSide() {
		this.curios = new Set();
		this.fishToCat = 0;
		this.groveSecret = false;
		this.stonesGiven = 0;
		this.scienceDone = false;
		this.logsGiven = 0;
		this.rockStrong = false;
		this.rockLegend = false;
		this.rockMore = false;
		this.caveWalk = 0;
		this.tabletSeen = false;
		this.stashOpen = false;
		this.depthSeen = false;
		this.fishN = 0;
		this.rareN = 0;
		this.legendN = 0;
		this.trinket = false;
		this.trinketTold = false;
		this.kIntro = false;
		this.whereTalked = false;
		this.sidePaid = new Set();
	}
	applySide(save) {
		const s = save?.side || {};
		this.curios = new Set(Array.isArray(s.curios) ? s.curios : []);
		this.fishToCat = Math.max(0, s.fishToCat | 0);
		this.groveSecret = !!s.grove;
		this.stonesGiven = Math.max(0, s.stones | 0);
		this.scienceDone = !!s.science;
		this.logsGiven = Math.max(0, s.logs | 0);
		this.rockStrong = !!s.strong;
		this.rockLegend = !!s.legend;
		this.rockMore = !!s.more;
		this.caveWalk = Math.max(0, s.walk | 0);
		this.tabletSeen = !!s.tablet;
		this.stashOpen = !!s.stash;
		this.depthSeen = !!s.depth;
		this.fishN = Math.max(0, s.fishN | 0);
		this.rareN = Math.max(0, s.rareN | 0);
		this.legendN = Math.max(0, s.legendN | 0);
		this.trinket = !!s.trinket;
		this.trinketTold = !!s.told;
		this.kIntro = !!s.intro || (save?.kisssaLine | 0) > 0;
		this.whereTalked = !!s.where;
		this.sidePaid = new Set(Array.isArray(s.paid) ? s.paid : []);
	}
	sideSave() {
		return {
			curios: [...this.curios],
			fishToCat: this.fishToCat | 0,
			grove: !!this.groveSecret,
			stones: this.stonesGiven | 0,
			science: !!this.scienceDone,
			logs: this.logsGiven | 0,
			strong: !!this.rockStrong,
			legend: !!this.rockLegend,
			more: !!this.rockMore,
			walk: Math.round(this.caveWalk || 0),
			tablet: !!this.tabletSeen,
			stash: !!this.stashOpen,
			depth: !!this.depthSeen,
			fishN: this.fishN | 0,
			rareN: this.rareN | 0,
			legendN: this.legendN | 0,
			trinket: !!this.trinket,
			told: !!this.trinketTold,
			intro: !!this.kIntro,
			where: !!this.whereTalked,
			paid: [...this.sidePaid]
		};
	}
	curiousOpen() {
		return !!this.kisssaMet && this.kisssaLine >= 3;
	}
	gemCount(kind) {
		let n = 0;
		for (const key of this.mined) if (String(key).startsWith(`${kind}:`)) n++;
		return n;
	}
	takeItem(id, n) {
		const have = this.stacks[id] ?? 0;
		if (have < n || n <= 0) return false;
		const left = have - n;
		if (left <= 0) {
			delete this.stacks[id];
			if (this.hand === id) this.hand = "empty";
		} else this.stacks[id] = left;
		return true;
	}
	sideQuests() {
		const ame = this.gemCount("amethyst");
		const sap = this.gemCount("sapphire");
		const total = (this.fishN | 0) + (this.rareN | 0) + (this.legendN | 0);
		const rod = (this.stacks.rod ?? 0) > 0 || total > 0;
		const kMeet = !this.kisssaMet ? "future" : this.kisssaLine >= 3 ? "done" : "active";
		const curious = kMeet !== "done" ? "future" : this.curios.size >= 3 ? "done" : "active";
		const fishq = curious !== "done" ? "future" : this.fishToCat >= 3 ? "done" : "active";
		const where = fishq !== "done" ? "future" : this.whereTalked ? "done" : "active";
		const grove = where !== "done" ? "future" : this.groveSecret ? "done" : "active";
		const stones = !this.bunginoAsked ? "future" : this.stonesGiven >= 3 ? "done" : "active";
		const science = stones !== "done" ? "future" : this.scienceDone ? "done" : "active";
		const plan = science !== "done" ? "future" : this.logsGiven >= 5 ? "done" : "active";
		const strong = !this.rockForm ? "future" : this.rockStrong ? "done" : "active";
		const legend = strong !== "done" ? "future" : this.tabletSeen ? "done" : "active";
		const more = legend !== "done" ? "future" : this.rockMore ? "done" : "active";
		const down = !this.mineOpen ? "future" : this.caveWalk >= 80 ? "done" : "active";
		const shine = down !== "done" ? "future" : ame >= 3 && sap >= 3 ? "done" : "active";
		const tablet = down !== "done" ? "future" : this.tabletSeen ? "done" : "active";
		const stash = !this.tabletSeen ? "future" : this.stashOpen ? "done" : "active";
		const depth = down !== "done" ? "future" : this.depthSeen ? "done" : "active";
		const first = !rod ? "future" : total >= 1 ? "done" : "active";
		const three = first !== "done" ? "future" : this.fishN >= 3 ? "done" : "active";
		const rare = three !== "done" ? "future" : this.rareN >= 1 ? "done" : "active";
		const leg = rare !== "done" ? "future" : this.legendN >= 1 ? "done" : "active";
		const all = first !== "done" ? "future" : this.fishN >= 1 && this.rareN >= 1 && this.legendN >= 1 ? "done" : "active";
		const relicDone = this.trinketTold && this.tabletSeen && this.stashOpen;
		const relic = !this.trinket ? "future" : relicDone ? "done" : "active";
		const status = {
			"k-meet": kMeet,
			"k-curious": curious,
			"k-fish": fishq,
			"k-where": where,
			"k-grove": grove,
			"b-stones": stones,
			"b-science": science,
			"b-plan": plan,
			"r-strong": strong,
			"r-legend": legend,
			"r-more": more,
			"c-down": down,
			"c-shine": shine,
			"c-tablet": tablet,
			"c-stash": stash,
			"c-depth": depth,
			"f-first": first,
			"f-three": three,
			"f-rare": rare,
			"f-legend": leg,
			"f-all": all,
			relic
		};
		const progress = {
			"k-meet": `${Math.min(this.kisssaLine | 0, 3)}/3`,
			"k-curious": `${Math.min(this.curios.size, 3)}/3`,
			"k-fish": `${Math.min(this.fishToCat, 3)}/3`,
			"k-where": this.whereTalked ? "Разговор состоялся" : "Спроси Kisssa",
			"k-grove": this.groveSecret ? "Тайник найден" : "Осмотри поляну",
			"b-stones": `${Math.min(this.stonesGiven, 3)}/3`,
			"b-science": this.scienceDone ? "Открытие сделано" : "Аметист и сапфир",
			"b-plan": `${Math.min(this.logsGiven, 5)}/5`,
			"r-strong": this.rockStrong ? "Сила проверена" : "3 ветки",
			"r-legend": this.tabletSeen ? "Надпись найдена" : "Ищи надпись в шахте",
			"r-more": this.rockMore ? "Разговор состоялся" : "Поговори со Скалой",
			"c-down": this.caveWalk >= 80 ? "Шахта осмотрена" : "Пройди немного вглубь",
			"c-shine": `${Math.min(ame, 3)} аметиста · ${Math.min(sap, 3)} сапфира`,
			"c-tablet": this.tabletSeen ? "Надпись прочитана" : "Найди табличку",
			"c-stash": this.stashOpen ? "Тайник открыт" : "Ищи нишу после надписи",
			"c-depth": this.depthSeen ? "Ниша найдена" : "Исследуй шахту",
			"f-first": total >= 1 ? "Первая рыба поймана" : "Поймай рыбу",
			"f-three": `${Math.min(this.fishN, 3)}/3`,
			"f-rare": this.rareN >= 1 ? "Редкая рыбка есть" : "Ждёт редкий улов",
			"f-legend": this.legendN >= 1 ? "Легенда поймана" : "Очень редкий улов",
			"f-all": `${this.fishN >= 1 ? "обычная" : "—"} · ${this.rareN >= 1 ? "редкая" : "—"} · ${this.legendN >= 1 ? "легенда" : "—"}`,
			relic: !this.trinketTold ? "Покажи Бунгино" : !this.tabletSeen ? "Знак в шахте" : this.stashOpen ? "Тайник найден" : "Открой тайник"
		};
		return SIDE_QUESTS.filter((q) => status[q.id] !== "future").map((q) => ({
			id: q.id,
			title: q.title,
			text: q.text,
			reward: q.reward,
			progress: progress[q.id],
			status: status[q.id]
		}));
	}
	grantSide(id) {
		if (!this.sidePaid.has(id)) {
			this.sidePaid.add(id);
			if (id === "k-curious") this.seeds += 2;
			if (id === "k-grove") {
				this.seeds += 3;
				this.unlock("sakura-secret");
			}
			if (id === "c-stash") this.stacks.mushroom = (this.stacks.mushroom ?? 0) + 1;
			if (id === "c-depth") {
				this.seeds += 5;
				this.unlock("cave-deep");
			}
			if (id === "c-shine") this.unlock("cave-light");
			if (id === "f-rare") this.unlock("rare-catch");
			if (id === "f-legend") this.unlock("lake-legend");
			if (id === "f-all") this.unlock("fish-box");
		}
		const owns = (ids) => ids.every((q) => this.questDone.has(q));
		if (owns(["k-meet", "k-curious", "k-fish", "k-where", "k-grove"])) this.unlock("kisssa-bond");
		if (owns(["b-stones", "b-science", "b-plan"])) this.unlock("genius-pack");
		if (owns(["r-strong", "r-legend", "r-more"])) this.unlock("rock-nice");
	}
	sideOptions(who) {
		const opts = [];
		if (who === "kisssa") {
			opts.push({ id: "trade", label: "Продать находки" });
			if (this.curios.size >= 3 && this.fishToCat < 3 && (this.stacks.fish ?? 0) > 0) opts.push({ id: "give-fish", label: "Отдать рыбку" });
			if (this.fishToCat >= 3 && !this.whereTalked) opts.push({ id: "ask-marura", label: "Спросить про Маруру" });
		}
		if (who === "bungino") {
			opts.push({ id: "trade", label: "Продать материалы" });
			if (!this.rockForm && this.bunginoAsked && (this.stacks.soup ?? 0) > 0) opts.push({ id: "give-soup", label: "Отдать грибной супчик" });
			const crystals = (this.stacks.amethyst ?? 0) + (this.stacks.sapphire ?? 0);
			if (this.bunginoAsked && this.stonesGiven < 3 && crystals > 0) opts.push({ id: "give-stone", label: `Отдать кристалл (${this.stonesGiven}/3)` });
			if (this.stonesGiven >= 3 && !this.scienceDone && (this.stacks.amethyst ?? 0) > 0 && (this.stacks.sapphire ?? 0) > 0) opts.push({ id: "give-science", label: "Отдать аметист и сапфир" });
			if (this.scienceDone && this.logsGiven < 5 && (this.stacks.log ?? 0) >= 5) opts.push({ id: "give-logs", label: "Отдать 5 брёвен" });
			if (this.trinket && !this.trinketTold && (this.bunginoAsked || this.rockForm)) opts.push({ id: "show-trinket", label: "Показать находку из воды" });
			if (this.rockForm && !this.rockStrong && (this.stacks.branch ?? 0) >= 3) opts.push({ id: "rock-strong", label: "Отдать 3 ветки" });
			if (this.rockForm && this.rockStrong && this.tabletSeen && !this.rockLegend) opts.push({ id: "rock-legend", label: "Рассказать про надпись" });
			if (this.rockForm && this.rockStrong && this.tabletSeen && !this.rockMore) opts.push({ id: "rock-more", label: "Поговорить о новой форме" });
		}
		return opts;
	}
	errandAnswer(id) {
		if (this.choice?.kind !== "errand") return;
		if (id === "bye") {
			this.choice = null;
			this.bunginoHold = false;
			this.publish(true);
			return;
		}
		if (id === "soup") {
			this.choice = null;
			this.sayLines(BUNGINO_SOUP_WAIT);
			return;
		}
		this.giveSide(id);
	}
	giveSide(id) {
		const name = this.rockForm ? "Скала Джонсона" : "Бунгино";
		if (id === "trade") {
			const who = this.choice?.who === "kisssa" ? "kisssa" : "bungino";
			this.openTrade(who);
			return true;
		}
		if (id === "give-soup") {
			this.choice = null;
			this.giveSoup();
			return true;
		}
		if (id === "give-fish") {
			if (this.curios.size < 3 || this.fishToCat >= 3 || (this.stacks.fish ?? 0) < 1) return true;
			this.takeItem("fish", 1);
			this.fishToCat++;
			this.choice = null;
			const left = 3 - this.fishToCat;
			this.sayLines(this.fishToCat >= 3
				? [{ name: "Kisssa", text: "Три рыбки! Kisssa официально довольна. Не гладь, пока я ем взглядом, мяу." }]
				: [{ name: "Kisssa", text: `Мрр. Рыбка. Спасибо, мяу. Ещё ${left}.` }]);
			this.syncQuests();
			return true;
		}
		if (id === "ask-marura") {
			if (this.whereTalked || this.fishToCat < 3) return true;
			this.whereTalked = true;
			this.choice = null;
			const lines = this.hero === "marura" ? KISSSA_WHERE_HERE : this.given >= FLOWER_GOAL ? KISSSA_WHERE_LATE : KISSSA_WHERE_EARLY;
			this.sayLines(lines);
			this.syncQuests();
			return true;
		}
		if (id === "give-stone") {
			if (!this.bunginoAsked || this.stonesGiven >= 3) return true;
			const gem = (this.stacks.amethyst ?? 0) > 0 ? "amethyst" : (this.stacks.sapphire ?? 0) > 0 ? "sapphire" : "";
			if (!gem || !this.takeItem(gem, 1)) return true;
			this.stonesGiven++;
			this.choice = null;
			this.sayLines([{
				name,
				text: this.stonesGiven >= 3
					? "Три. Теперь это официально коллекция, а не карман. Никому не рассказывай, что она блестит."
					: `Камень номер ${this.stonesGiven}. Коллекция великого гения стала ещё величественнее.`
			}]);
			this.syncQuests();
			return true;
		}
		if (id === "give-science") {
			if (this.scienceDone || this.stonesGiven < 3) return true;
			if ((this.stacks.amethyst ?? 0) < 1 || (this.stacks.sapphire ?? 0) < 1) return true;
			this.takeItem("amethyst", 1);
			this.takeItem("sapphire", 1);
			this.scienceDone = true;
			this.choice = null;
			this.sayLines([{ name, text: this.rockForm ? "НАААЙС. Аметист и сапфир разные. Я это открыл, и вселенная должна аплодировать." : "Аметист и сапфир в одной теории. Я открыл, что они разные. Это изменит всё, что я ещё не придумал." }]);
			this.syncQuests();
			return true;
		}
		if (id === "give-logs") {
			if (!this.scienceDone || this.logsGiven >= 5 || (this.stacks.log ?? 0) < 5) return true;
			this.takeItem("log", 5);
			this.logsGiven = 5;
			this.choice = null;
			this.sayLines([{ name, text: "Пять брёвен. Гениальный план начинается. Он в том, чтобы торжественно сложить их и сказать, что план сработал." }]);
			this.syncQuests();
			return true;
		}
		if (id === "show-trinket") {
			if (!this.trinket || this.trinketTold) return true;
			this.trinketTold = true;
			this.choice = null;
			this.sayLines([
				{ name: "Бунгино", text: "Ого. На этой штуке знак. Я видел такой в шахте, на старой стене." },
				{ name: "Бунгино", text: "Не трогай его лопатой. Просто посмотри. Если знак совпадёт, где-то рядом прячется ниша." }
			]);
			this.syncQuests();
			return true;
		}
		if (id === "rock-strong") {
			if (!this.rockForm || this.rockStrong || (this.stacks.branch ?? 0) < 3) return true;
			this.takeItem("branch", 3);
			this.rockStrong = true;
			this.choice = null;
			this.sayLines([
				{ name: "Скала Джонсона", text: "Три ветки. Я держу. Ты выглядишь полезным." },
				{ name: "Скала Джонсона", text: "НАААЙС. Ветки выдержали. Я тоже. Это научный факт." }
			]);
			this.syncQuests();
			return true;
		}
		if (id === "rock-legend") {
			if (!this.tabletSeen || this.rockLegend) return true;
			this.rockLegend = true;
			this.choice = null;
			this.sayLines([
				{ name: "Скала Джонсона", text: "Эта надпись — про прежнего меня. Камень, шахта и слишком много мнений о пыли." },
				{ name: "Скала Джонсона", text: "НАААЙС, что ты дошёл. Плечи новые, память старая. Я всё ещё твой камень." }
			]);
			this.syncQuests();
			return true;
		}
		if (id === "rock-more") {
			if (this.rockMore || !this.rockForm || !this.rockStrong || !this.tabletSeen) return true;
			this.rockMore = true;
			this.choice = null;
			this.sayLines([
				{ name: "Скала Джонсона", text: "Я больше не просто камень. У меня плечи, мнение и право говорить НАААЙС." },
				{ name: this.hero === "marura" ? "Марура" : "Сахар", text: "Ты всё ещё Бунгино." },
				{ name: "Скала Джонсона", text: "НАААЙС. Это лучший диагноз." }
			]);
			this.syncQuests();
			return true;
		}
		return false;
	}
	drawMark(ctx, spot, camX, camY) {
		const x = Math.round(spot.x - camX);
		const y = Math.round(spot.y - camY);
		const bob = Math.sin(this.time * 3 + spot.x) * 1;
		if (spot.kind === "curio" || spot.kind === "grove") {
			ctx.fillStyle = spot.kind === "grove" ? "#f4a4c4" : "#ffe08a";
			ctx.fillRect(x - 1, y - 6 + bob, 2, 2);
			ctx.fillStyle = "#fff6ea";
			ctx.fillRect(x, y - 7 + bob, 1, 1);
			return;
		}
		ctx.fillStyle = spot.kind === "depth" ? "#7f93a8" : spot.kind === "stash" ? "#6a4a78" : "#8d8478";
		ctx.fillRect(x - 4, y - 8, 8, 6);
		ctx.fillStyle = "#2a241c";
		ctx.fillRect(x - 2, y - 6, 4, 1);
		if (spot.kind === "tablet" || (spot.kind === "stash" && this.tabletSeen)) {
			ctx.fillStyle = "#f0c050";
			ctx.fillRect(x - 1, y - 5, 2, 2);
		}
	}
	egorDist() {
		if (this.area !== "forest") return 99;
		return Math.hypot(PIER.tx * TILE + 8 - this.x, PIER.ty * TILE + 10 - this.y);
	}
	openEgor() {
		this.choice = { kind: "egor", who: "egor" };
		this.publish(true);
	}
	egorAnswer(id) {
		if (this.choice?.kind !== "egor") return;
		if (id === "bye") {
			this.choice = null;
			this.publish(true);
			return;
		}
		if (id === "trade") {
			this.openTrade("egor");
			return;
		}
		const lines = [
			[{ name: "Егор Уитни", text: "Тихая вода сегодня. Такие дни я люблю больше шторма: рыба сама решает, скучно ей или нет." }],
			[{ name: "Егор Уитни", text: "Причал старый, зато свой. Если поймаешь что-то редкое — неси. Я отличу сказку от плотвы." }],
			[{ name: "Егор Уитни", text: "Удочка, терпение и карман, куда не жалко положить монеты. Вот и вся наука." }]
		];
		this.choice = null;
		this.sayLines(lines[this.shopI.egor % lines.length]);
		this.shopI.egor++;
	}
	gaisDist() {
		if (this.area !== "forest") return 99;
		return Math.hypot(GAIS.tx * TILE + 8 - this.x, GAIS.ty * TILE + 8 - this.y);
	}
	talkGais() {
		if (!this.gaisMet) {
			this.gaisMet = true;
			const insult = this.hero === "marura"
				? (this.given >= FLOWER_GOAL ? "А ТЫ ПРОСТО ДЕВОЧКА С ШАРФОМ. Не начинай." : "А ТЫ ПРОСТО ЦВЕТОК. Не начинай.")
				: "А ТЫ ПРОСТО СНЕГОВИК. Не начинай.";
			this.sayLines([...GAIS_HELLO, { name: "Gais", text: insult }]);
			this.persist();
			return;
		}
		const season = GAIS_SEASON[this.calSeason] || [];
		const pool = [...season, ...GAIS_TALKS];
		const talk = pool[this.gaisTalk % pool.length];
		this.gaisTalk++;
		this.sayLines(talk);
		this.persist();
	}
	drawGais(ctx, x, y) {
		const talking = !!(this.gaisHold && this.queue.length);
		const hop = talking ? Math.abs(Math.sin(this.time * 8)) * 2 : 0;
		const shiver = talking ? (Math.sin(this.time * 24) > 0 ? 1 : 0) : 0;
		const px = Math.round(x + shiver);
		const py = Math.round(y - hop);
		const rows = [[-2, 2], [-6, 6], [-8, 8], [-9, 9], [-10, 10], [-10, 10], [-9, 9], [-8, 8], [-6, 6], [-4, 4]];
		const top = py - 9;
		ctx.fillStyle = "rgba(20,24,32,0.3)";
		ctx.fillRect(px - 8, py + 1, 16, 2);
		for (let i = 0; i < rows.length; i++) {
			const [a, b] = rows[i];
			for (let dx = a; dx <= b; dx++) {
				const edge = i === 0 || i === rows.length - 1 || dx === a || dx === b;
				const rim = edge || dx === a + 1 || dx === b - 1 || i === 1;
				let color = rim ? (edge ? "#f4fbff" : "#c5ecf8") : ((dx + i) & 1 ? "#7ec8ea" : "#4f97c8");
				if (!rim && (dx + i * 3) % 7 === 0) color = "#d7f4ff";
				ctx.fillStyle = color;
				ctx.fillRect(px + dx, top + i, 1, 1);
			}
		}
		ctx.fillStyle = "#1c2430";
		ctx.fillRect(px - 5, top + 3, 2, 1);
		ctx.fillRect(px + 2, top + 3, 2, 1);
		ctx.fillRect(px - 5, top + 2, 2, 1);
		ctx.fillRect(px + 3, top + 2, 1, 1);
		ctx.fillRect(px - 3, top + 5, 2, 1);
		ctx.fillRect(px - 1, top + 6, 3, 1);
		ctx.fillRect(px + 2, top + 5, 2, 1);
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(px - 6 + (Math.floor(this.time * 2) % 4), top + 2, 1, 1);
		const season = this.calSeason;
		if (season === 3) {
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(px - 8, top + 2, 1, 1);
			ctx.fillRect(px + 8, top + 3, 1, 1);
		} else if (season === 0) {
			ctx.fillStyle = "#9fd4ea";
			ctx.fillRect(px, py + 1, 1, 2);
		} else if (season === 1) {
			ctx.fillStyle = "#f6e27a";
			ctx.fillRect(px + 8, top + 2, 1, 1);
			ctx.fillStyle = "#d7f3ff";
			ctx.fillRect(px + 9, top + 3, 1, 2);
		} else {
			ctx.fillStyle = "#e07030";
			ctx.fillRect(px - 8, top + 2, 2, 1);
			ctx.fillStyle = "#f0c050";
			ctx.fillRect(px - 7, top + 1, 1, 1);
		}
	}
	drawEgor(ctx, x, y) {
		const pack = this.egorSheet;
		if (!pack) return;
		const step = Math.floor(this.egorAnim * 1.6) % 2;
		const spr = step ? this.egorLeftStep() : this.egorLeftIdle();
		if (!spr) return;
		ctx.fillStyle = "rgba(40,24,20,0.35)";
		ctx.fillRect(Math.round(x - 6), Math.round(y - 1), 12, 2);
		ctx.fillRect(Math.round(x - 4), Math.round(y - 2), 8, 1);
		this.blit(ctx, spr, x, y);
	}
	egorLeftIdle() {
		if (!this.egorLeft && this.egorSheet) this.egorLeft = flipSprite(this.egorSheet.right[0]);
		return this.egorLeft;
	}
	egorLeftStep() {
		if (!this.egorLeftWalk && this.egorSheet) this.egorLeftWalk = flipSprite(this.egorSheet.right[1]);
		return this.egorLeftWalk;
	}
	nearestVein(range) {
		if (this.area !== "cave") return null;
		const tx0 = Math.floor(this.x / TILE);
		const ty0 = Math.floor(this.y / TILE);
		let best = null;
		for (let ty = ty0 - 2; ty <= ty0 + 2; ty++) {
			for (let tx = tx0 - 2; tx <= tx0 + 2; tx++) {
				if (this.cave.cells[ty]?.[tx]?.s !== "vein") continue;
				const x = tx * TILE + 8;
				const y = ty * TILE + 10;
				const d = Math.hypot(x - this.x, y - this.y);
				if (d <= range && (!best || d < best.d)) best = { tx, ty, x, y, d };
			}
		}
		return best;
	}
	mineVein(vein) {
		const cell = this.cave.cells[vein.ty]?.[vein.tx];
		if (!cell || cell.s !== "vein") return;
		if (this.hand !== "pick") {
			this.toastMsg((this.stacks.pick ?? 0) > 0 ? "Возьми кирку в руку" : "Сначала сделай кирку: 2 ветки и 2 бревна");
			return;
		}
		const key = `${vein.tx},${vein.ty}`;
		const left = (this.veinHp.get(key) ?? 3) - 1;
		this.chopFlash = key;
		this.chopFlashT = 0.28;
		this.mineT = 0.2;
		this.shake = 1;
		this.sound.crystal();
		this.burst(vein.x, vein.y - 6, 0xb0a090);
		for (let i = 0; i < 4; i++) {
			this.parts.push({
				x: vein.x + (Math.random() - 0.5) * 6,
				y: vein.y - 6,
				vx: (Math.random() - 0.5) * 16,
				vy: -8 - Math.random() * 10,
				life: 0.35,
				max: 0.35,
				kind: 1,
				color: i % 2 ? 0x6a5a4a : 0xd8d0c4,
				size: 1,
				screen: false
			});
		}
		if (left > 0) {
			this.veinHp.set(key, left);
			this.toastMsg(`Ещё ${left}`);
			return;
		}
		cell.s = "";
		this.veinHp.delete(key);
		this.mined.add(`vein:${vein.tx},${vein.ty}`);
		this.stacks.cobble = (this.stacks.cobble ?? 0) + 2;
		this.happy = 0.3;
		this.hop = 0.2;
		this.toastMsg(`Булыжник · ${this.stacks.cobble}`);
		this.persist();
	}
	merchantAt(who) {
		if (who === "egor") {
			if (this.area !== "forest") return null;
			return { x: PIER.tx * TILE + 8, y: PIER.ty * TILE + 10 };
		}
		if (who === "kisssa") {
			if (!this.kisssa || this.kisssa.area !== this.area) return null;
			return { x: this.kisssa.x, y: this.kisssa.y };
		}
		if (!this.bungino || this.bungino.area !== this.area) return null;
		return { x: this.bungino.x, y: this.bungino.y };
	}
	shopName(who) {
		if (who === "egor") return "Егор Уитни";
		if (who === "kisssa") return "Kisssa";
		return this.rockForm ? "Скала Джонсона" : "Бунгино";
	}
	shopHello(who) {
		const bungino = [
			"О! Ты принёс материалы для моей великой коллекции!",
			"Этот камушек выглядит очень перспективно...",
			"Думаю, я знаю, что с этим сделать. Наверное.",
			"Сделка века!"
		];
		const rock = [
			"НАААЙС! Вот это камни!",
			"Ты знаешь толк в хороших материалах!",
			"ХА! Эти булыжники почти такие же крепкие, как я!"
		];
		const kisssa = [
			"Мяу! Какие красивые цветочки!",
			"Ой, грибочки!",
			"М-м-м... ягодки!",
			"Мррр, мне нравится твой улов... ой, находки!"
		];
		const egor = [
			"О, привет! Есть что-нибудь интересное из улова?",
			"Неплохая рыбка!",
			"Такую рыбу не каждый день увидишь!",
			"Ого! Да это же настоящий трофей!"
		];
		const pool = who === "egor" ? egor : who === "kisssa" ? kisssa : this.rockForm ? rock : bungino;
		const line = pool[this.shopI[who] % pool.length];
		this.shopI[who]++;
		return line;
	}
	shopSold(who, rows) {
		if (who === "egor") {
			if (rows.some((row) => row.id === "legendfish")) return "Ого! Да это же настоящий трофей!";
			if (rows.some((row) => row.id === "rarefish")) return "Такую рыбу не каждый день увидишь!";
			return "Неплохая рыбка!";
		}
		if (who === "kisssa") {
			if (rows.some((row) => row.id === "blueflower")) return "Мяу! Какие красивые цветочки!";
			if (rows.some((row) => row.id === "mushroom" || row.id === "chanterelle")) return "Ой, грибочки!";
			if (rows.some((row) => row.id === "raspberry" || row.id === "blueberry")) return "М-м-м... ягодки!";
			return "Мррр, мне нравится твой улов... ой, находки!";
		}
		if (this.rockForm) {
			if (rows.some((row) => row.id === "cobble")) return "ХА! Эти булыжники почти такие же крепкие, как я!";
			return "НАААЙС! Вот это камни!";
		}
		return rows.length ? "Сделка века!" : "Думаю, я знаю, что с этим сделать. Наверное.";
	}
	shopEmpty(who) {
		if (who === "egor") return "Пустой садок. Приходи, когда клюнет.";
		if (who === "kisssa") return "Мяу... у тебя нет ничего блестящего или вкусного.";
		if (this.rockForm) return "НАААЙС... было бы, если бы у тебя были камни.";
		return "Пустые карманы? Даже гений не купит воздух.";
	}
	sellWarn(id) {
		if (id === "blueflower" && this.given < FLOWER_GOAL) return "Голубые цветы можно подарить Маруре. Продажа не засчитается как подарок.";
		if (id === "mushroom" && ((!this.rockForm && this.bunginoAsked && (this.stacks.soup ?? 0) === 0) || (!this.saharHuman && (this.stacks.elixir ?? 0) === 0))) return "Лунные грибы нужны для супчика или эликсира.";
		if (id === "branch" && this.rockForm && !this.rockStrong) return "Скале ещё могут понадобиться ветки.";
		if ((id === "amethyst" || id === "sapphire") && this.bunginoAsked && !this.scienceDone) return "Кристаллы ещё нужны Бунгино для его коллекции и теории.";
		if (id === "log" && this.scienceDone && this.logsGiven < 5) return "Бунгино ещё ждёт брёвна для плана.";
		if (id === "fish" && this.kisssaMet && this.fishToCat < 3 && this.curiousOpen()) return "Kisssa ещё ждёт рыбу в подарок. Продажа Егору — это не тот подарок.";
		return "";
	}
	openTrade(who) {
		const spot = this.merchantAt(who);
		if (!spot) return;
		const has = SHOP[who].some((id) => (this.stacks[id] ?? 0) > 0 && (PRICE[id] ?? 0) > 0);
		this.choice = null;
		this.trade = { who, qty: {}, armed: false, blurb: has ? this.shopHello(who) : this.shopEmpty(who) };
		this.publish(true);
	}
	closeTrade() {
		this.trade = null;
		this.publish(true);
	}
	tradeQty(id, next) {
		if (!this.trade) return;
		const have = this.stacks[id] ?? 0;
		const qty = Math.max(0, Math.min(have, next | 0));
		if (qty <= 0) delete this.trade.qty[id];
		else this.trade.qty[id] = qty;
		this.trade.armed = false;
		this.publish(true);
	}
	tradeSnap() {
		if (!this.trade) return null;
		const who = this.trade.who;
		const rows = [];
		for (const id of SHOP[who]) {
			const have = this.stacks[id] ?? 0;
			const price = PRICE[id] ?? 0;
			if (have <= 0 || price <= 0) continue;
			const qty = Math.max(0, Math.min(have, this.trade.qty[id] ?? 0));
			rows.push({ id, name: ITEMS[id].name, have, price, qty, warn: this.sellWarn(id) });
		}
		const total = rows.reduce((sum, row) => sum + row.qty * row.price, 0);
		const warns = rows.filter((row) => row.qty > 0 && row.warn).map((row) => row.warn);
		return {
			name: this.shopName(who),
			blurb: this.trade.blurb,
			coins: this.coins | 0,
			total,
			empty: rows.length === 0,
			warn: this.trade.armed && warns.length ? warns[0] : "",
			rows
		};
	}
	tradeConfirm() {
		if (!this.trade) return;
		const view = this.tradeSnap();
		if (!view || view.empty || view.total <= 0) return;
		const risky = view.rows.some((row) => row.qty > 0 && row.warn);
		if (risky && !this.trade.armed) {
			this.trade.armed = true;
			this.publish(true);
			return;
		}
		const sold = [];
		for (const row of view.rows) {
			if (row.qty <= 0) continue;
			if (!this.takeItem(row.id, row.qty)) continue;
			this.coins += row.qty * row.price;
			sold.push(row);
		}
		if (!sold.length) return;
		this.trade.qty = {};
		this.trade.armed = false;
		this.trade.blurb = this.shopSold(this.trade.who, sold);
		this.sound.gold();
		this.persist();
		this.publish(true);
	}
	isFolkName(name) {
		return name === "Дкфлбр" || name === "Шувия" || name === "Kvuri Deathblade" || name === "Андрей" || name === "Хуори";
	}
	resetFolk() {
		const names = {
			kvuri: "Kvuri Deathblade",
			andrey: "Андрей",
			shuviya: "Шувия",
			dkflbr: "Дкфлбр",
			huori: "Хуори"
		};
		this.folk = {};
		for (const id of Object.keys(FOLK)) {
			const spot = FOLK[id];
			this.folk[id] = {
				id,
				name: names[id],
				x: spot.tx * TILE + 8,
				y: spot.ty * TILE + 8,
				met: false,
				talk: 0
			};
		}
		this.folkHold = false;
	}
	applyFolk(save) {
		if (!this.folk) this.resetFolk();
		const bag = save.folk && typeof save.folk === "object" ? save.folk : {};
		for (const id of Object.keys(this.folk)) {
			const row = bag[id];
			if (!row) continue;
			this.folk[id].met = !!row.met;
			this.folk[id].talk = Math.max(0, Math.floor(Number(row.talk) || 0));
			const x = Number(row.x);
			const y = Number(row.y);
			if (x > 32 && y > 32 && x < MAP_W * TILE && y < MAP_H * TILE) {
				this.folk[id].x = x;
				this.folk[id].y = y;
			}
		}
	}
	folkSave() {
		const out = {};
		for (const id of Object.keys(this.folk || {})) {
			const npc = this.folk[id];
			out[id] = { x: Math.round(npc.x), y: Math.round(npc.y), met: !!npc.met, talk: npc.talk | 0 };
		}
		return out;
	}
	loadFolk() {
		const ids = Object.keys(FOLK);
		Promise.all(ids.map((id) => loadImage(`/assets/characters/${id}.png?v=1`))).then((imgs) => {
			ids.forEach((id, i) => {
				const ay = id === "kvuri" ? 33 : CHAR_ANCHOR.ay;
				const frames = sliceStrip(imgs[i], CHAR_ANCHOR.cols, CHAR_ANCHOR.ax, ay);
				if (frames.length < 6) return;
				this.folkSheets[id] = {
					down: [frames[0], frames[1]],
					right: [frames[2], frames[3]],
					up: [frames[4], frames[5]]
				};
			});
			this.folkLeftCache = {};
		}).catch(() => {});
	}
	nearestFolk(range) {
		if (this.area !== "forest" || !this.folk) return null;
		let best = null;
		for (const id of Object.keys(this.folk)) {
			const npc = this.folk[id];
			const d = Math.hypot(npc.x - this.x, npc.y - this.y);
			if (d <= range && (!best || d < best.d)) best = { id, d };
		}
		return best;
	}
	talkFolk(id) {
		const npc = this.folk?.[id];
		const hello = FOLK_HELLO[id];
		const pool = FOLK_TALKS[id];
		if (!npc || !hello) return;
		if (!npc.met) {
			npc.met = true;
			this.sayLines(hello);
			this.persist();
			return;
		}
		if (!pool?.length) return;
		const talk = pool[npc.talk % pool.length];
		npc.talk++;
		this.sayLines(talk);
		this.persist();
	}
	folkLeft(id, frame) {
		const key = `${id}:${frame}`;
		if (!this.folkLeftCache[key] && this.folkSheets[id]) this.folkLeftCache[key] = flipSprite(this.folkSheets[id].right[frame]);
		return this.folkLeftCache[key];
	}
	drawOneFolk(ctx, id, camX, camY) {
		const npc = this.folk?.[id];
		const pack = this.folkSheets[id];
		if (!npc || !pack) return;
		const talking = !!(this.folkHold && this.queue.some((line) => line.name === npc.name));
		const dx = this.x - npc.x;
		const dy = this.y - npc.y;
		let facing = "down";
		if (Math.hypot(dx, dy) < 52) {
			if (Math.abs(dx) > Math.abs(dy)) facing = dx > 0 ? "right" : "left";
			else facing = dy < 0 ? "up" : "down";
		}
		const frame = talking ? Math.floor(this.time * 4) % 2 : 0;
		const spr = facing === "left" ? this.folkLeft(id, frame) : pack[facing][frame];
		if (!spr) return;
		const hop = talking ? Math.abs(Math.sin(this.time * 8)) : 0;
		const x = npc.x - camX;
		const y = npc.y - hop - camY;
		ctx.fillStyle = "rgba(40,24,20,0.35)";
		ctx.fillRect(Math.round(x - 6), Math.round(y - 1), 12, 2);
		this.blit(ctx, spr, x, y);
	}
	drawGladeBloom(ctx, x, y, n) {
		const sway = Math.sin(this.time * 2 + n) * 0.4;
		ctx.fillStyle = n % 2 ? "#e07088" : "#f0d060";
		ctx.fillRect(Math.round(x + sway), Math.round(y - 4), 2, 2);
		ctx.fillStyle = "#3e7a32";
		ctx.fillRect(Math.round(x + sway), Math.round(y - 2), 1, 3);
	}
	drawCafe(ctx, x, y) {
		ctx.fillStyle = "rgba(40,24,20,0.35)";
		ctx.fillRect(Math.round(x - 8), Math.round(y - 1), 16, 2);
		ctx.fillStyle = "#8a5a34";
		ctx.fillRect(Math.round(x - 7), Math.round(y - 6), 14, 3);
		ctx.fillStyle = "#6a4428";
		ctx.fillRect(Math.round(x - 6), Math.round(y - 3), 2, 3);
		ctx.fillRect(Math.round(x + 4), Math.round(y - 3), 2, 3);
		ctx.fillStyle = "#f4efe4";
		ctx.fillRect(Math.round(x - 5), Math.round(y - 8), 3, 2);
		ctx.fillRect(Math.round(x + 2), Math.round(y - 8), 3, 2);
		ctx.fillStyle = "#c47848";
		ctx.fillRect(Math.round(x - 4), Math.round(y - 8), 1, 1);
		ctx.fillStyle = "#5a4030";
		ctx.fillRect(Math.round(x - 1), Math.round(y - 11), 3, 4);
		ctx.fillStyle = "#d8d0c4";
		ctx.fillRect(Math.round(x - 1), Math.round(y - 12), 3, 1);
		const steam = Math.floor(this.time * 3) % 3;
		ctx.fillStyle = "rgba(255,255,255,0.75)";
		ctx.fillRect(Math.round(x), Math.round(y - 14 - steam), 1, 1);
		ctx.fillRect(Math.round(x + 1), Math.round(y - 16 - steam), 1, 1);
	}
	persist() {
		this.save = {
			v: 1,
			music: this.sound.musicOn,
			sfx: this.sound.sfxOn,
			timeMode: this.timeMode,
			hasRun: true,
			x: this.x,
			y: this.y,
			taken: [...this.taken],
			lamps: [...this.lamps],
			achievements: [...this.achievements],
			explored: packExplored(this.explored),
			cleared: this.cleared,
			nightSec: this.nightSec,
			seeds: this.seeds,
			blooms: this.blooms,
			given: this.given,
			plots: this.plots.map((p) => ({
				id: p.id,
				x: p.x,
				y: p.y,
				left: Math.round(p.left * 10) / 10
			})),
			loose: this.loose.map((s) => ({ ...s })),
			stacks: Object.keys(this.stacks).filter((id) => (this.stacks[id] ?? 0) > 0).map((id) => ({
				id,
				n: this.stacks[id]
			})),
			drops: this.drops.map((d) => ({ ...d })),
			felled: [...this.felled],
			bruised: [...this.treeHp.entries()].filter(([, hp]) => hp > 0 && hp < 4).map(([k, hp]) => ({ k, hp })),
			hero: this.hero,
			partnerX: this.partnerX,
			partnerY: this.partnerY,
			anchorMarura: this.anchorMarura,
			sparks: [...this.sparks],
			questSeen: [...this.questSeen],
			questDone: [...this.questDone],
			flowerFate: this.flowerFate === "kind" || this.flowerFate === "cruel" ? this.flowerFate : "",
			hand: this.hand || "empty",
			elixirT: Math.round(this.elixirT * 10) / 10,
			saharHuman: this.saharHuman,
			buildings: this.buildings.map((b) => ({ id: b.id, kind: b.kind, tx: b.tx, ty: b.ty })),
			mineOpen: this.mineOpen,
			mineTold: this.mineTold,
			area: this.area,
			returnX: Math.round(this.returnX),
			returnY: Math.round(this.returnY),
			caveExplored: packExplored(this.caveExplored),
			seedLesson: !!this.seedLesson,
			mined: [...this.mined],
			bunginoMet: !!this.bunginoMet,
			bunginoChats: this.bunginoChats | 0,
			bunginoAsked: !!this.bunginoAsked,
			bunginoTalk: this.bunginoTalk | 0,
			rockForm: !!this.rockForm,
			kisssaMet: !!this.kisssaMet,
			kisssaChoice: !!this.kisssaChoice,
			kisssaLine: this.kisssaLine | 0,
			gaisMet: !!this.gaisMet,
			gaisTalk: this.gaisTalk | 0,
			folk: this.folkSave(),
			caveSeen: !!this.caveSeen,
			heroTalk: this.heroTalk | 0,
			partnerHeard: [...this.partnerHeard],
			soupT: Math.round(this.soupT * 10) / 10,
			logsCut: this.logsCut | 0,
			calYear: this.calYear | 0,
			calSeason: this.calSeason | 0,
			calDay: this.calDay | 0,
			calLeft: Math.round(this.calLeft * 10) / 10,
			sprouts: [...this.sprouts],
			regrowSpring: this.regrowSpring | 0,
			regrowSummer: this.regrowSummer | 0,
			lumberSeen: !!this.lumberSeen || this.achievements.has("lumberjack"),
			snowSahar: !!this.snowSahar,
			snowMarura: !!this.snowMarura,
			follow: this.follow === "bungino" || this.follow === "kisssa" ? this.follow : "",
			followOwner: this.followOwner === "sahar" || this.followOwner === "marura" ? this.followOwner : "",
			kisssaX: Math.round(this.kisssa?.x || 0),
			kisssaY: Math.round(this.kisssa?.y || 0),
			kisssaArea: this.kisssa?.area === "cave" ? "cave" : "forest",
			kisssaHome: !!this.kisssa?.home,
			kisssaAx: Math.round(this.kisssa?.ax || this.kisssa?.x || 0),
			kisssaAy: Math.round(this.kisssa?.ay || this.kisssa?.y || 0),
			bunginoX: Math.round(this.bungino?.x || 0),
			bunginoY: Math.round(this.bungino?.y || 0),
			bunginoArea: this.bungino?.area === "forest" ? "forest" : "cave",
			bunginoHome: !!this.bungino?.home,
			bunginoAx: Math.round(this.bungino?.ax || this.bungino?.x || 0),
			bunginoAy: Math.round(this.bungino?.ay || this.bungino?.y || 0),
			finds: this.finds.map((find) => ({ ...find })),
			findStamp: this.findStamp || "",
			grownFlowers: this.grownFlowers | 0,
			coins: Math.max(0, this.coins | 0),
			side: this.sideSave()
		};
		writeSave(this.save);
	}
}

