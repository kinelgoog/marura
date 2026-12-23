export type Rarity = "common" | "rare" | "legendary";

export type ItemId =
  | "log"
  | "branch"
  | "mushroom"
  | "crystalHeart"
  | "axe"
  | "elixir"
  | "amethyst"
  | "sapphire"
  | "potato"
  | "soup"
  | "chanterelle"
  | "blueflower"
  | "raspberry"
  | "blueberry"
  | "rod"
  | "fish"
  | "rarefish"
  | "legendfish"
  | "cobble"
  | "pick";

export type ItemDef = {
  id: ItemId;
  name: string;
  rarity: Rarity;
  blurb: string;
  tags: ("wood" | "find" | "craft" | "tool")[];
};

export const ITEMS: Record<ItemId, ItemDef> = {
  log: {
    id: "log",
    name: "Бревно",
    rarity: "common",
    blurb: "Толстое дерево. Нужно для крафта.",
    tags: ["wood", "craft"],
  },
  branch: {
    id: "branch",
    name: "Ветка",
    rarity: "common",
    blurb: "Тонкая, но крепкая. Для рукояти.",
    tags: ["wood", "find", "craft"],
  },
  mushroom: {
    id: "mushroom",
    name: "Лунный гриб",
    rarity: "rare",
    blurb: "Редкий гриб, впитавший лунный свет.",
    tags: ["find"],
  },
  crystalHeart: {
    id: "crystalHeart",
    name: "Кристальное сердечко",
    rarity: "legendary",
    blurb: "Редкая искра леса.",
    tags: ["find"],
  },
  axe: {
    id: "axe",
    name: "Топор",
    rarity: "common",
    blurb: "Дерево падает в два удара.",
    tags: ["tool", "craft"],
  },
  elixir: {
    id: "elixir",
    name: "Лунный эликсир",
    rarity: "legendary",
    blurb: "Пять лунных грибов и кристальное сердце. Короткий свет, а после трёх искорок — лицо Сахарка навсегда.",
    tags: ["craft"],
  },
  amethyst: {
    id: "amethyst",
    name: "Аметист",
    rarity: "rare",
    blurb: "Фиолетовый кристалл из старой шахты.",
    tags: ["find"],
  },
  sapphire: {
    id: "sapphire",
    name: "Сапфир",
    rarity: "rare",
    blurb: "Синий кристалл из старой шахты.",
    tags: ["find"],
  },
  potato: {
    id: "potato",
    name: "Картошка",
    rarity: "rare",
    blurb: "Редкая картошка. Иногда выпадает из обычного дерева.",
    tags: ["find", "craft"],
  },
  soup: {
    id: "soup",
    name: "Грибной супчик",
    rarity: "legendary",
    blurb: "Пять лунных грибов и одна картошка. Для Бунгино, а потом — зелёный свет на тридцать секунд.",
    tags: ["craft"],
  },
  chanterelle: {
    id: "chanterelle",
    name: "Лисичка",
    rarity: "common",
    blurb: "Осенний гриб у корней. Пригодится, когда появятся грибные блюда.",
    tags: ["find"],
  },
  blueflower: {
    id: "blueflower",
    name: "Голубой цветочек",
    rarity: "common",
    blurb: "Весенний цветок с тропы. Его можно подарить Маруре — засчитается в пятнадцать.",
    tags: ["find"],
  },
  raspberry: {
    id: "raspberry",
    name: "Малина",
    rarity: "common",
    blurb: "Летняя ягода. Пахнет солнцем и чуть-чуть вареньем.",
    tags: ["find"],
  },
  blueberry: {
    id: "blueberry",
    name: "Черника",
    rarity: "common",
    blurb: "Летняя синяя ягода. От малины отличается сразу.",
    tags: ["find"],
  },
  rod: {
    id: "rod",
    name: "Удочка",
    rarity: "common",
    blurb: "Ветка и два бревна. С ней можно удить в озере и в море.",
    tags: ["tool", "craft"],
  },
  fish: {
    id: "fish",
    name: "Рыба",
    rarity: "common",
    blurb: "Обычный улов. Пригодится, когда появятся рыбные блюда.",
    tags: ["find"],
  },
  rarefish: {
    id: "rarefish",
    name: "Редкая рыбка",
    rarity: "rare",
    blurb: "Необычная окраска. Такой улов приятно достать из воды.",
    tags: ["find"],
  },
  legendfish: {
    id: "legendfish",
    name: "Легендарная рыба",
    rarity: "legendary",
    blurb: "Почти сказка. Светится даже в сумке.",
    tags: ["find"],
  },
  cobble: {
    id: "cobble",
    name: "Булыжник",
    rarity: "common",
    blurb: "Камень из стены шахты. Бунгино такое покупает.",
    tags: ["find"],
  },
  pick: {
    id: "pick",
    name: "Кирка",
    rarity: "common",
    blurb: "Две ветки и два бревна. Ею добывают булыжник в шахте.",
    tags: ["tool", "craft"],
  },
};

export type Recipe = {
  id: string;
  result?: ItemId;
  count: number;
  need: { id: ItemId; n: number }[];
  seeds?: number;
  blooms?: number;
  place?: "house" | "bed";
  label?: string;
};

export const RECIPES: Recipe[] = [
  {
    id: "axe",
    result: "axe",
    count: 1,
    need: [
      { id: "branch", n: 1 },
      { id: "log", n: 3 },
    ],
  },
  {
    id: "elixir",
    result: "elixir",
    count: 1,
    need: [
      { id: "mushroom", n: 5 },
      { id: "crystalHeart", n: 1 },
    ],
  },
  {
    id: "soup",
    result: "soup",
    count: 1,
    need: [
      { id: "mushroom", n: 5 },
      { id: "potato", n: 1 },
    ],
  },
  {
    id: "rod",
    result: "rod",
    count: 1,
    need: [
      { id: "branch", n: 1 },
      { id: "log", n: 2 },
    ],
  },
  {
    id: "pick",
    result: "pick",
    count: 1,
    need: [
      { id: "branch", n: 2 },
      { id: "log", n: 2 },
    ],
  },
  {
    id: "seed-heart",
    result: "crystalHeart",
    count: 1,
    need: [],
    seeds: 25,
  },
  {
    id: "house",
    count: 1,
    place: "house",
    label: "Деревянный домик",
    need: [
      { id: "log", n: 50 },
      { id: "branch", n: 10 },
    ],
  },
  {
    id: "bed",
    count: 1,
    place: "bed",
    label: "Клумба",
    need: [{ id: "log", n: 10 }],
    blooms: 3,
  },
];

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "обычный",
  rare: "редкий",
  legendary: "легендарный",
};

export const PRICE: Partial<Record<ItemId, number>> = {
  branch: 2,
  cobble: 3,
  log: 5,
  blueflower: 4,
  chanterelle: 5,
  raspberry: 3,
  blueberry: 3,
  mushroom: 10,
  amethyst: 12,
  sapphire: 15,
  fish: 6,
  rarefish: 15,
  legendfish: 35,
};

export type ShopId = "bungino" | "kisssa" | "egor";

export const SHOP: Record<ShopId, ItemId[]> = {
  bungino: ["amethyst", "sapphire", "cobble", "log", "branch"],
  kisssa: ["blueflower", "mushroom", "raspberry", "blueberry", "chanterelle"],
  egor: ["fish", "rarefish", "legendfish"],
};

const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export function normalizeItemId(id: string): ItemId | null {
  if (id === "leaf") return "branch";
  return ITEM_IDS.includes(id as ItemId) ? (id as ItemId) : null;
}

export function isItemId(id: string): id is ItemId {
  return normalizeItemId(id) === id;
}

/** Extra find when a flower is picked or a tree falls. Nothing most of the time. */
export function rollFind(): ItemId | null {
  const r = Math.random();
  if (r < 0.012) return "crystalHeart";
  if (r < 0.072) return "mushroom";
  if (r < 0.292) return "branch";
  return null;
}
