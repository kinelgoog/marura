import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Game } from "@/game/engine";
import { ITEMS, RECIPES } from "@/game/items";
import type { Snap } from "@/game/types";

const INITIAL: Snap = {
  mode: "play",
  hasRun: false,
  music: true,
  sfx: true,
  timeLabel: "авто · День",
  hearts: 0,
  heartsTotal: 7,
  explored: 0,
  quest: "Сердечки для лоз: 0/3",
  hint: null,
  dialog: null,
  toast: null,
  achievements: [],
  cleared: false,
  extras: "",
  garden: "Найди семечко у тропы",
  seeds: 0,
  blooms: 0,
  canChop: false,
  inventory: [],
  find: null,
  quests: [],
  questNote: null,
  choice: null,
  portrait: null,
  heroName: "Сахар",
  hand: "empty",
  handLabel: "Пустая рука",
  springGift: false,
  elixirLeft: 0,
  placing: "",
  area: "forest",
  findKey: 0,
  toastKey: 0,
  toastDur: 1.8,
  calendar: "Осень · День 1 · Год 1",
  season: "autumn",
  banner: null,
  bannerKey: 0,
  coins: 0,
  trade: null,
};

const UI_STEPS = [0.55, 0.7, 0.85, 1, 1.15, 1.3];
const UI_KEY = "sahar-ui-scale";

function readUi(): number {
  try {
    const n = Number(localStorage.getItem(UI_KEY));
    const found = UI_STEPS.find((step) => Math.abs(step - n) < 0.01);
    if (found) return found;
  } catch {
    /* ignore */
  }
  if (window.matchMedia("(max-width: 700px)").matches) return 0.7;
  return 1;
}

export function GameScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [snap, setSnap] = useState<Snap>(INITIAL);
  const [panel, setPanel] = useState<null | "bag" | "craft" | "quests" | "map">(null);
  const [qtab, setQtab] = useState<"active" | "done" | "future">("active");
  const [ui, setUi] = useState(1);
  const [askReset, setAskReset] = useState(false);
  const mapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setUi(readUi());
  }, []);

  const bumpUi = (dir: -1 | 1) => {
    setUi((current) => {
      const index = UI_STEPS.findIndex((step) => Math.abs(step - current) < 0.01);
      const next = UI_STEPS[Math.min(UI_STEPS.length - 1, Math.max(0, index + dir))] ?? current;
      try {
        localStorage.setItem(UI_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const frame = frameRef.current;
    if (!canvas || !stage || !frame) return;
    const game = new Game(canvas, stage, frame, setSnap);
    gameRef.current = game;
    game.start();
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      if (panel) {
        e.preventDefault();
        e.stopPropagation();
        setPanel(null);
        return;
      }
      if (snap.mode === "help") {
        e.preventDefault();
        e.stopPropagation();
        gameRef.current?.closeHelp();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel, snap.mode]);

  useEffect(() => {
    if (snap.placing) setPanel(null);
  }, [snap.placing]);

  useEffect(() => {
    if (panel !== "map") return;
    let raf = 0;
    const tick = () => {
      const canvas = mapRef.current;
      if (canvas) gameRef.current?.paintMap(canvas);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [panel]);

  const game = () => gameRef.current;
  const playing = snap.mode === "play" || snap.mode === "ending";
  const overlay = snap.mode === "menu" || snap.mode === "pause" || snap.mode === "won" || snap.mode === "ach" || snap.mode === "help";
  const togglePanel = (id: "bag" | "craft" | "quests" | "map") => {
    setPanel((open) => (open === id ? null : id));
  };

  const hold = (dir: "up" | "down" | "left" | "right") => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      game()?.setTouch(dir, true);
    },
    onPointerUp: () => game()?.setTouch(dir, false),
    onPointerCancel: () => game()?.setTouch(dir, false),
    onLostPointerCapture: () => game()?.setTouch(dir, false),
    onContextMenu: (e: ReactPointerEvent<HTMLButtonElement>) => e.preventDefault(),
  });

  const hotSlots = [
    { id: "empty", title: "Пустая рука", count: null as number | null, ico: "hand" },
    ...snap.inventory
      .filter((row) => row.count > 0)
      .map((row) => ({ id: row.id, title: row.name, count: row.count, ico: row.id })),
  ];

  return (
    <main className="shell" style={{ ["--ui" as string]: String(ui) }}>
      <div className="stage" ref={stageRef}>
        <div className="frame" ref={frameRef}>
          <canvas ref={canvasRef} width={320} height={240} aria-label="Осенний лес" />
          {playing && (
            <div className="hud">
              <div className="hud-row">
                <span className="heart" aria-hidden>
                  ♥
                </span>
                <span>
                  {snap.hearts}/{snap.heartsTotal}
                </span>
                <span className="muted">лес {snap.explored}%</span>
                <span className="muted">{snap.heroName}</span>
                <span className="muted">монеты {snap.coins}</span>
                <button type="button" className="pxbtn hud-btn" onClick={() => game()?.pause()}>
                  Пауза
                </button>
                <button type="button" className={panel === "quests" ? "pxbtn hud-btn pxbtn-on" : "pxbtn hud-btn"} onClick={() => togglePanel("quests")}>
                  Квесты
                </button>
                <button type="button" className={panel === "bag" ? "pxbtn hud-btn pxbtn-on" : "pxbtn hud-btn"} onClick={() => togglePanel("bag")}>
                  Сумка
                </button>
                <button type="button" className={panel === "craft" ? "pxbtn hud-btn pxbtn-on" : "pxbtn hud-btn"} onClick={() => togglePanel("craft")}>
                  Крафт
                </button>
                <button type="button" className={panel === "map" ? "pxbtn hud-btn pxbtn-on" : "pxbtn hud-btn"} onClick={() => togglePanel("map")}>
                  Карта
                </button>
                <button type="button" className="pxbtn hud-btn" onClick={() => bumpUi(-1)} aria-label="Меньше">
                  −
                </button>
                <button type="button" className="pxbtn hud-btn" onClick={() => bumpUi(1)} aria-label="Больше">
                  +
                </button>
              </div>
              <div className="cal" aria-label="Календарь">
                <span className={`cal-ico cal-${snap.season}`} aria-hidden />
                <span>{snap.calendar}</span>
              </div>
              <div className="chip">{snap.hint || snap.garden || snap.quest}</div>
            </div>
          )}
          {snap.banner ? (
            <button type="button" key={snap.bannerKey} className="achieve-banner" onClick={() => game()?.dismissBanner()}>
              <span className="achieve-kicker">{snap.banner.kicker}</span>
              <b>{snap.banner.title}</b>
              <span>{snap.banner.text}</span>
            </button>
          ) : null}
          {snap.toast ? (
            <div key={snap.toastKey} className="toast" style={{ animationDuration: `${snap.toastDur}s` }}>
              {snap.toast}
            </div>
          ) : null}
          {snap.questNote ? (
            <div className={`quest-note kind-${snap.questNote.kind}`}>
              <b>{snap.questNote.kind === "done" ? "Квест выполнен" : "Новый квест"}</b>
              <span>{snap.questNote.title}</span>
            </div>
          ) : null}
          {snap.find ? (
            <div key={snap.findKey} className={`find-note rarity-${snap.find.rarity}`} style={{ animationDuration: "1.8s" }}>
              <b>Находка</b>
              <span>{snap.find.name}</span>
              <span className="muted">уже {snap.find.count}</span>
            </div>
          ) : null}
          {playing && (
            <div className="dock">
              {snap.choice?.options?.length ? (
                <div className="dialog">
                  {snap.portrait ? <img className="npc-portrait" src={snap.portrait} alt="" /> : null}
                  <div>
                    <b>{snap.choice.name}</b>
                    <p>{snap.choice.blurb}</p>
                  </div>
                  <div className="choice-col">
                    {snap.choice.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="pxbtn"
                        onClick={() => {
                          const kind = snap.choice?.kind;
                          const g = game();
                          if (!g) return;
                          if (kind === "kisssa") g.kisssaAnswer(opt.id);
                          else if (kind === "guide") g.guideAnswer(opt.id);
                          else if (kind === "follow") g.followAnswer(opt.id);
                          else if (kind === "gift" || kind === "gift-n") g.giftAnswer(opt.id);
                          else if (kind === "spring" || kind === "spring-n") g.springAnswer(opt.id);
                          else if (kind === "egor") g.egorAnswer(opt.id);
                          else if (kind === "errand") g.errandAnswer(opt.id);
                          else g.heroAnswer(opt.id);
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : snap.choice?.kind === "flower" ? (
                <div className="dialog">
                  <div>
                    <b>{snap.choice.name}</b>
                    <p>{snap.choice.blurb}</p>
                  </div>
                  <div className="choice-col">
                    <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.flowerChoice("kind")}>
                      Поговорить
                    </button>
                    <button type="button" className="pxbtn" onClick={() => game()?.flowerChoice("cruel")}>
                      Сорвать
                    </button>
                  </div>
                </div>
              ) : snap.choice?.kind === "bungino" ? (
                <div className="dialog">
                  {snap.portrait ? <img className="npc-portrait" src={snap.portrait} alt="" /> : null}
                  <div>
                    <b>{snap.choice.name}</b>
                    <p>{snap.choice.blurb}</p>
                  </div>
                  <div className="choice-col">
                    <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.bunginoAnswer("agree")}>
                      Это гениально
                    </button>
                    <button type="button" className="pxbtn" onClick={() => game()?.bunginoAnswer("laugh")}>
                      Ха-ха
                    </button>
                    <button type="button" className="pxbtn" onClick={() => game()?.openTrade("bungino")}>
                      Продать материалы
                    </button>
                  </div>
                </div>
              ) : snap.choice ? (
                <div className="dialog">
                  {snap.portrait ? <img className="npc-portrait" src={snap.portrait} alt="" /> : null}
                  <div>
                    <b>{snap.choice.name}</b>
                    <p>{snap.choice.blurb}</p>
                  </div>
                  <div className="choice-col">
                    <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.talkTo()}>
                      Поговорить
                    </button>
                    {snap.springGift && snap.choice.name === "Марура" ? (
                      <button type="button" className="pxbtn" onClick={() => game()?.openSpring()}>
                        Подарить голубые цветочки
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="pxbtn"
                      disabled={!snap.choice.canSwitch}
                      onClick={() => game()?.switchHero()}
                    >
                      Сменить персонажа
                    </button>
                    {snap.choice.lock ? <span className="muted lock-note">{snap.choice.lock}</span> : null}
                  </div>
                </div>
              ) : snap.dialog ? (
                <div className="dialog">
                  {snap.portrait ? <img className="npc-portrait" src={snap.portrait} alt="" /> : null}
                  <div>
                    <b>{snap.dialog.name}</b>
                    <p>{snap.dialog.text}</p>
                  </div>
                  <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.interact()}>
                    Дальше
                  </button>
                </div>
              ) : null}
              <div className="touchbar">
                <div className="pad">
                  <button type="button" className="pxbtn up" aria-label="Вверх" {...hold("up")}>
                    ↑
                  </button>
                  <button type="button" className="pxbtn left" aria-label="Влево" {...hold("left")}>
                    ←
                  </button>
                  <button type="button" className="pxbtn right" aria-label="Вправо" {...hold("right")}>
                    →
                  </button>
                  <button type="button" className="pxbtn down" aria-label="Вниз" {...hold("down")}>
                    ↓
                  </button>
                </div>
                <div className="hotbar" onContextMenu={(e) => e.preventDefault()}>
                  <span className="hand-label">
                    <span className={`ico ico-${snap.hand === "empty" ? "hand" : snap.hand}`} />
                    {snap.handLabel}
                    {snap.elixirLeft > 0 ? ` · эликсир ${snap.elixirLeft}с` : ""}
                  </span>
                  <div className="hot-row">
                    {hotSlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        className={snap.hand === slot.id ? "slot slot-on" : "slot"}
                        title={slot.title}
                        onClick={() => game()?.setHand(slot.id)}
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <span className={`ico ico-${slot.ico}`} />
                        {slot.count !== null ? <b>{slot.count}</b> : null}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="pxbtn pxbtn-primary act"
                  aria-label="Взаимодействие"
                  onClick={() => game()?.interact()}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  E
                </button>
              </div>
            </div>
          )}
          {playing && snap.trade ? (
            <div className="window-layer">
              <section className="window" role="dialog" aria-label="Торговля">
                <div className="window-head">
                  <b>{snap.trade.name} · {snap.trade.coins} монет</b>
                  <button type="button" className="pxbtn hud-btn" onClick={() => game()?.closeTrade()}>
                    Выйти
                  </button>
                </div>
                <div className="window-body">
                  <p>{snap.trade.blurb}</p>
                  {snap.trade.empty ? <p className="muted">Сейчас продавать нечего.</p> : null}
                  {snap.trade.rows.map((row) => (
                    <div key={row.id} className="trade-row">
                      <p>
                        <b>{row.name}</b>
                        <span className="muted"> · у тебя {row.have} · {row.price} монет</span>
                      </p>
                      <div className="trade-actions">
                        <button type="button" className="pxbtn hud-btn" onClick={() => game()?.tradeQty(row.id, row.qty - 1)}>−</button>
                        <b>{row.qty}</b>
                        <button type="button" className="pxbtn hud-btn" onClick={() => game()?.tradeQty(row.id, row.qty + 1)}>+</button>
                        <button type="button" className="pxbtn hud-btn" onClick={() => game()?.tradeQty(row.id, row.have)}>Все</button>
                      </div>
                      {row.warn && row.qty > 0 ? <p className="muted">{row.warn}</p> : null}
                    </div>
                  ))}
                  {snap.trade.warn ? <p>{snap.trade.warn} Продать всё равно?</p> : null}
                </div>
                <div className="window-foot">
                  <button
                    type="button"
                    className="pxbtn pxbtn-primary"
                    disabled={snap.trade.empty || snap.trade.total <= 0}
                    onClick={() => game()?.tradeConfirm()}
                  >
                    {snap.trade.warn ? "Всё равно продать" : `Продать за ${snap.trade.total}`}
                  </button>
                </div>
              </section>
            </div>
          ) : null}
          {playing && panel && (
            <div className="window-layer">
              <section className="window" role="dialog" aria-label={panel === "bag" ? "Инвентарь" : panel === "craft" ? "Крафт" : panel === "map" ? "Карта" : "Задания"}>
                <div className="window-head">
                  <b>{panel === "bag" ? `Инвентарь · ${snap.coins} монет` : panel === "craft" ? "Крафт" : panel === "map" ? "Карта" : "Задания"}</b>
                  <button type="button" className="pxbtn hud-btn" onClick={() => setPanel(null)}>
                    Закрыть
                  </button>
                </div>
                {panel === "bag" ? (
                  <>
                    <p className="hand-line">{snap.handLabel}</p>
                    <div className="window-body">
                      <div className="inv-grid">
                        <button
                          type="button"
                          className={snap.hand === "empty" ? "inv-slot inv-on" : "inv-slot"}
                          onClick={() => game()?.setHand("empty")}
                        >
                          <span className="ico ico-hand" />
                          <em>Пустая рука</em>
                        </button>
                        {snap.inventory.map((row) => (
                          <button
                            key={row.id}
                            type="button"
                            className={`inv-slot rarity-${row.rarity}${snap.hand === row.id ? " inv-on" : ""}`}
                            disabled={row.count <= 0}
                            title={row.name}
                            onClick={() => game()?.setHand(row.id)}
                          >
                            <span className={`ico ico-${row.id}`} />
                            <em>{row.name}</em>
                            <b>{row.count}</b>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="window-foot">
                      <button
                        type="button"
                        className="pxbtn hud-btn"
                        disabled={snap.hand !== "elixir" && snap.hand !== "soup"}
                        onClick={() => (snap.hand === "soup" ? game()?.useSoup() : game()?.useElixir())}
                      >
                        Выпить
                      </button>
                    </div>
                  </>
                ) : null}
                {panel === "craft" ? (
                  <div className="window-body">
                    {RECIPES.map((recipe) => {
                      const seedNeed = recipe.seeds ?? 0;
                      const bloomNeed = recipe.blooms ?? 0;
                      const ready =
                        snap.seeds >= seedNeed &&
                        snap.blooms >= bloomNeed &&
                        recipe.need.every((part) => (snap.inventory.find((row) => row.id === part.id)?.count ?? 0) >= part.n);
                      const need = [
                        ...recipe.need.map((part) => `${ITEMS[part.id].name} ${part.n}`),
                        ...(seedNeed ? [`Семечко ${seedNeed}`] : []),
                        ...(bloomNeed ? [`Цветочек ${bloomNeed}`] : []),
                      ].join(" + ");
                      const label = recipe.label ?? (recipe.result ? ITEMS[recipe.result].name : "Предмет");
                      const ico = recipe.place ?? recipe.result ?? "log";
                      return (
                        <div key={recipe.id} className="craft-row">
                          <span className="craft-need">
                            {seedNeed ? <span className="ico ico-seed" /> : null}
                            {bloomNeed ? <span className="ico ico-bloom" /> : null}
                            <span className={`ico ico-${ico}`} />
                            {need} → {label}
                          </span>
                          <button type="button" className="pxbtn hud-btn" disabled={!ready} onClick={() => game()?.craft(recipe.id)}>
                            {recipe.place ? "Поставить" : "Сделать"}
                          </button>
                        </div>
                      );
                    })}
                    <p className="muted">Топор: ветка и 3 бревна. Кирка: 2 ветки и 2 бревна. Лунное зелье: 5 грибов и кристальное сердце. Грибной супчик: 5 грибов и картошка. 25 семечек — одно кристальное сердечко. Домик: 50 брёвен и 10 веточек. Клумба: 3 цветка и 10 брёвен.</p>
                  </div>
                ) : null}
                {panel === "quests" ? (
                  <>
                    <div className="quest-tabs">
                      {(
                        [
                          ["active", "Активные"],
                          ["done", "Готовые"],
                          ["future", "Потом"],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={qtab === id ? "pxbtn hud-btn pxbtn-on" : "pxbtn hud-btn"}
                          onClick={() => setQtab(id)}
                        >
                          {label}
                          <span className="qcount">{snap.quests.filter((q) => q.status === id).length}</span>
                        </button>
                      ))}
                    </div>
                    <div className="window-body" data-quest-count={snap.quests.length}>
                      {snap.quests.length === 0 ? (
                        <p className="muted">Задания ещё не пришли из леса.</p>
                      ) : snap.quests.filter((q) => q.status === qtab).length === 0 ? (
                        <p className="muted">В этой вкладке пока пусто.</p>
                      ) : (
                        snap.quests
                          .filter((q) => q.status === qtab)
                          .map((q) => (
                            <article key={q.id} className={`quest-card status-${q.status}`}>
                              <b>{q.title}</b>
                              <p>{q.text}</p>
                              <span>{q.progress}</span>
                              <span className="muted">Награда: {q.reward}</span>
                            </article>
                          ))
                      )}
                    </div>
                  </>
                ) : null}
                {panel === "map" ? (
                  <div className="window-body">
                    <canvas ref={mapRef} className="map-canvas" aria-label="Карта леса" />
                    <p className="muted">
                      {snap.area === "cave"
                        ? "Шахта. Фиолетовое — аметисты, синее — сапфиры. E собирает кристалл. Светлое пятно — ты."
                        : `Лес открыт на ${snap.explored}%. Тёмные клетки ещё не хожены. Розовое — ты.`}
                    </p>
                  </div>
                ) : null}
              </section>
            </div>
          )}
        </div>
      </div>

      {overlay && (
        <div className="screen">
          {snap.mode === "menu" && (
            <section className="card">
              <button type="button" className="pxbtn pxbtn-primary" onClick={() => (snap.hasRun ? setAskReset(true) : game()?.newGame())}>
                Новая прогулка
              </button>
              {snap.hasRun ? (
                <button type="button" className="pxbtn" onClick={() => game()?.continueGame()}>
                  Продолжить
                </button>
              ) : null}
              <h1 className="title">
                Сахар <span className="heart">♥</span> Марура
              </h1>
              <p className="muted">Снеговик ищет свой цветок в осеннем лесу, где уже идёт первый снег.</p>
              <button type="button" className="pxbtn" onClick={() => game()?.showAch()}>
                Достижения
              </button>
              <button
                type="button"
                className="pxbtn"
                onClick={() => {
                  setPanel(null);
                  game()?.showHelp();
                }}
              >
                Инструкция
              </button>
              <Settings snap={snap} game={game} />
              <p className="muted">Стрелки или WASD — шаг. Кнопка E — действие. Esc — пауза.</p>
            </section>
          )}

          {snap.mode === "pause" && (
            <section className="card">
              <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.resume()}>
                Продолжить
              </button>
              <h2 className="title">Пауза</h2>
              <p className="muted">{snap.quest}</p>
              <div className="stack">
                <button type="button" className="pxbtn" onClick={() => game()?.showAch()}>
                  Достижения
                </button>
                <button
                  type="button"
                  className="pxbtn"
                  onClick={() => {
                    setPanel(null);
                    game()?.showHelp();
                  }}
                >
                  Инструкция
                </button>
                <button type="button" className="pxbtn" onClick={() => setAskReset(true)}>
                  Начать сначала
                </button>
                <button type="button" className="pxbtn" onClick={() => game()?.toMenu()}>
                  В меню
                </button>
              </div>
              <Settings snap={snap} game={game} />
            </section>
          )}

          {snap.mode === "won" && (
            <section className="card">
              <h2 className="title">
                Вы вместе <span className="heart">♥</span>
              </h2>
              <p>Марура рядом. Снег садится на лепестки, и тропа больше не торопит.</p>
              <div className="stack">
                <button type="button" className="pxbtn pxbtn-primary" onClick={() => game()?.roam()}>
                  Остаться в лесу
                </button>
                <button type="button" className="pxbtn" onClick={() => game()?.toMenu()}>
                  В меню
                </button>
              </div>
            </section>
          )}

          {snap.mode === "help" && (
            <section className="card help-card">
              <h2 className="title">Инструкция</h2>
              <div className="help-block">
                <h3>Управление</h3>
                <p>Стрелки, WASD или экранные кнопки двигают персонажа. E — собрать, посадить, поговорить, рубить, войти и выйти. Esc — пауза. После пятнадцати цветков подойди к спутнику и нажми «Сменить персонажа».</p>
              </div>
              <div className="help-block">
                <h3>Инвентарь и рука</h3>
                <p>Сумка открывается кнопкой «Сумка» и закрывается кнопкой «Закрыть» или Esc. Предмет берётся в руку нажатием на ячейку. Пустая рука ничего не сажает и не ускоряет рубку. E кладёт выбранный обычный предмет на землю: он останется, пока не поднимешь. Выпавшее само залетает в сумку.</p>
              </div>
              <div className="help-block">
                <h3>Сбор</h3>
                <p>Сердечки, семечки и искорки подбираются, когда подходишь вплотную. Цветок срывается по E, когда вырос. Бревно, ветка, гриб, картошка и кристальное сердце сначала падают на землю, и через мгновение сами оказываются в сумке — число пишется в подсказке. Аметист и сапфир в шахте по-прежнему берутся по E.</p>
              </div>
              <div className="help-block">
                <h3>Рубка</h3>
                <p>Пустая рука рубит дерево за 4 удара. Топор в руке — за 2. Топор в сумке, но не в руке, не ускоряет рубку. После встречи с Марурой рубится и ряд у лоз. Сами лозы, сакуры и край леса не рубятся.</p>
              </div>
              <div className="help-block">
                <h3>Посадка</h3>
                <p>И Сахарок, и Марура сажают одинаково: выбери семечко, встань к свободной траве, смотри на зелёную клетку перед собой и нажми E. Семечко пропадёт на 1. Красная клетка — сюда нельзя, семя не тратится. Первый квест считает пять выросших цветков. Марура сама цветы не забирает: если хочешь, подари ей сколько скажешь.</p>
              </div>
              <div className="help-block">
                <h3>Крафт</h3>
                <p>Кнопка «Крафт» показывает рецепты. Если материалов мало, создать нельзя. Топор — ветка и три бревна, топор не тратится при рубке. Удочка — ветка и два бревна. Лунное зелье — пять грибов и кристальное сердце. Грибной супчик — пять грибов и одна картошка. 25 семечек дают кристальное сердце. Домик и клумба после крафта ждут место, а не сразу появляются в сумке.</p>
              </div>
              <div className="help-block">
                <h3>Постройки</h3>
                <p>Домик: 50 брёвен и 10 веток. Клумба: 10 брёвен и 3 цветка. Встань к югу от места и смотри вверх. Зелёная клетка — можно, красная — занято. E ставит, Esc отменяет. Материалы списываются только когда постройка встала. Сквозь стены не пройти, вокруг можно обойти.</p>
              </div>
              <div className="help-block">
                <h3>Квесты и достижения</h3>
                <p>Достижения лежат в паузе и в меню. Завершённый квест отмечает своё достижение один раз. Плашка достижения маленькая и гаснет сама через пару секунд. «Вырубщик лесов...» считает все срубленные брёвна, даже если их потом потратить. Дополнительные задания Kisssa, Бунгино, Скалы, шахты и рыбалки появляются в журнале только когда до них доходит очередь. Рыбу, кристаллы, ветки и брёвна забирают лишь после подтверждения. Календарь вверху: один игровой день — одна минута, сезон — семь дней. Зимой снег копится по дням, весной тает, а на местах рубки всходят ростки. Летом часть из них снова становится деревьями.</p>
              </div>
              <div className="help-block">
                <h3>Особые места</h3>
                <p>Лунное зелье в руке и E: если уже есть три искорки и Марура человек, Сахарок навсегда возвращает лицо. Иначе зелье светит 20 секунд. Шахта на западном берегу пруда открывается, когда оба человека и срублены два дерева над люком. Когда Сахарок снова человек, в шахте ищется Бунгино: три разговора, потом грибной супчик. После супчика он становится Скалой, а новый супчик даёт грибное помутнение на 30 секунд. Сакура-полянка спрятана к северу от лоз: сруби деревья у края тропы, внутри гуляет маленькая белая кошечка Kisssa. Цветочек у начала тропы отвечает на вопросы. С Kisssa и Бунгино можно пойти вместе, но только с одним. Если оставить спутника, он гуляет рядом с этим местом и не уходит в другую локацию. Осенью у деревьев лежат лисички, весной голубые цветочки, летом малина и черника. Зимой Цветочек может на время сделать из тебя снеговика. На северо-западе, за лозами, пляж и море. Удочку забрасывают у озера и у моря: E в зелёную середину шкалы. Улов копит отдельные рыбацкие задания, они не нужны для основной истории. В шахте есть старая надпись, тайник и дальняя ниша.</p>
              </div>
              <button type="button" className="pxbtn" onClick={() => game()?.closeHelp()}>
                Назад
              </button>
            </section>
          )}

          {snap.mode === "ach" && (
            <section className="card">
              <h2 className="title">Достижения</h2>
              <div className="list">
                {snap.achievements.map((a) => {
                  const shown = a.done || !!a.progress;
                  const title = !shown ? "???" : a.progress ? `${a.title} — ${a.progress}` : a.title;
                  const detail = a.done ? a.detail : a.progress ? "Ещё копится" : "Ещё не открыто";
                  return (
                  <div key={a.id} className={a.done ? "ach ach-done" : "ach"}>
                    <div>{title}</div>
                    <div className="muted">{detail}</div>
                  </div>
                  );
                })}
              </div>
              <button type="button" className="pxbtn" onClick={() => game()?.closeAch()}>
                Назад
              </button>
            </section>
          )}
        </div>
      )}
      {askReset && (
        <div className="screen confirm-screen">
          <section className="card confirm-card" role="dialog" aria-labelledby="reset-title">
            <h2 id="reset-title" className="title">
              Новая игра
            </h2>
            <p>Ты действительно хочешь начать новую игру? Весь текущий прогресс будет сброшен.</p>
            <div className="row">
              <button type="button" className="pxbtn" onClick={() => setAskReset(false)}>
                Отмена
              </button>
              <button
                type="button"
                className="pxbtn pxbtn-primary"
                onClick={() => {
                  setAskReset(false);
                  setPanel(null);
                  game()?.restart();
                }}
              >
                Начать заново
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function Settings({ snap, game }: { snap: Snap; game: () => Game | null }) {
  return (
    <div className="row">
      <button type="button" className={snap.music ? "pxbtn pxbtn-on" : "pxbtn"} onClick={() => game()?.toggleMusic()}>
        Музыка {snap.music ? "вкл" : "выкл"}
      </button>
      <button type="button" className={snap.sfx ? "pxbtn pxbtn-on" : "pxbtn"} onClick={() => game()?.toggleSfx()}>
        Звуки {snap.sfx ? "вкл" : "выкл"}
      </button>
      <button type="button" className="pxbtn" onClick={() => game()?.cycleTime()}>
        {snap.timeLabel}
      </button>
    </div>
  );
}
