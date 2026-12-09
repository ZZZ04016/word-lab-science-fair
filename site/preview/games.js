/* =========================================================
   Word Lab · 机体专属玩法模块
   公共规则 / HUD / 反馈 / 三态结算 + 五种独立核心交互
   反应堆沿用 app.js 的实时拦截，其余 5 套在此实现
   ========================================================= */

(() => {
  "use strict";

  const bridge = () => window.WordLab || {};
  const $id = (id) => document.getElementById(id);
  const NORMAL_HIGH = 1450;
  const NORMAL_MID = 850;

  let active = null;

  /* ---------- 基础工具 ---------- */

  const rnd = (n) => Math.floor(Math.random() * n);

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = rnd(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function esc(value) {
    return String(value).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  }

  function words() {
    return (bridge().GAME_WORDS || []).slice();
  }

  function entityOf(id) {
    return (bridge().ENTITIES || []).find((item) => item.id === id) || {};
  }

  function metaOf(id) {
    const all = bridge().PLAY_META || {};
    return all[id] || { tag: "单词训练", brief: "完成本局单词训练。", rules: {} };
  }

  function mascot(entity) {
    try {
      return entity && typeof entity.art === "function" ? entity.art() : "";
    } catch (error) {
      return "";
    }
  }

  function sound(name) {
    const api = bridge();
    if (api.playSound) api.playSound(name);
  }

  function speakWord(text, rate) {
    try {
      if (bridge().soundOn === false || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return false;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = rate || 0.82;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch (error) {
      return false;
    }
  }

  function starsText(count) {
    return "★★★".slice(0, count) + "☆☆☆".slice(0, 3 - count);
  }

  function starsFor(score, high, mid) {
    return score >= high ? 3 : score >= mid ? 2 : 1;
  }

  function multiplier(combo) {
    return 1 + Math.min(combo, 5) * 0.2;
  }

  function formatMultiplier(value) {
    return `×${Math.round(value * 10) / 10}`;
  }

  const PACES = [
    { name: "热身段", sub: "跟着高亮提示，找到操作节奏" },
    { name: "加速段", sub: "加入干扰与移动变化，保持连击" },
    { name: "冲刺段", sub: "节奏加快，向三星发起冲刺" }
  ];

  function setPace(dom, index, total) {
    const phase = index >= Math.ceil(total * 0.75) ? 2 : index >= Math.ceil(total * 0.35) ? 1 : 0;
    if (dom.pace === phase) return phase;
    const previous = dom.pace;
    dom.pace = phase;
    dom.root.dataset.phase = String(phase);
    if (dom.paceLabel) dom.paceLabel.textContent = `${phase + 1}/3 · ${PACES[phase].name}`;
    if (previous >= 0 && phase > previous) {
      banner(dom, PACES[phase].name, PACES[phase].sub, phase === 2 ? "fire" : "hot");
      sound("unlock");
    }
    return phase;
  }

  /* ---------- 游戏化反馈：任务引导 / 飘字 / 庆祝 / 震动 / 记录 ---------- */

  const BEST_KEY = "wordlab-best-v1";
  const PREFIX_IDS = { rk: "rocket", st: "sorter", ci: "circuit", vo: "voice", qm: "quantum" };

  function readBests() {
    try {
      return JSON.parse(window.localStorage.getItem(BEST_KEY) || "{}") || {};
    } catch (error) {
      return {};
    }
  }

  function saveBest(id, score) {
    const all = readBests();
    const prev = Number(all[id]) || 0;
    if (score <= prev) return { best: prev, isNew: false };
    try {
      all[id] = score;
      window.localStorage.setItem(BEST_KEY, JSON.stringify(all));
    } catch (error) {
      /* 存档不可用不影响本局 */
    }
    return { best: score, isNew: prev > 0 };
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (error) {
      /* 设备不支持震动则静默 */
    }
  }

  function popScore(dom, gain) {
    if (!dom || !dom.score) return;
    const pop = document.createElement("span");
    pop.className = "mini-pop";
    pop.textContent = `+${gain}`;
    dom.score.parentElement.appendChild(pop);
    window.setTimeout(() => pop.remove(), 900);
  }

  function burst(dom, count) {
    const host = dom && dom.game;
    if (!host) return;
    const layer = document.createElement("span");
    layer.className = "mini-burst";
    layer.setAttribute("aria-hidden", "true");
    const n = count || 10;
    for (let i = 0; i < n; i += 1) {
      const bit = document.createElement("i");
      bit.style.setProperty("--a", `${Math.round((360 / n) * i + rnd(16))}deg`);
      bit.style.setProperty("--d", `${42 + rnd(36)}px`);
      bit.style.animationDelay = `${rnd(60)}ms`;
      layer.appendChild(bit);
    }
    host.appendChild(layer);
    window.setTimeout(() => layer.remove(), 820);
  }

  function banner(dom, title, sub, kind) {
    if (!dom || !dom.root) return;
    const node = document.createElement("div");
    node.className = `mini-banner ${kind || "hot"}`;
    node.setAttribute("aria-hidden", "true");
    node.innerHTML = `<b>${esc(title)}</b><small>${esc(sub)}</small>`;
    dom.root.appendChild(node);
    window.setTimeout(() => node.remove(), 1500);
  }

  function cheer(dom, combo, correct) {
    if (combo === 3) {
      banner(dom, "FEVER!", "连击加成 ×1.6", "hot");
      vibrate(12);
      return;
    }
    if (combo === 5) {
      banner(dom, "ON FIRE!", "连击加成 ×2.0", "fire");
      vibrate([10, 24, 10]);
      return;
    }
    if (correct === 5) banner(dom, "半程达成!", "保持节奏，冲刺三星");
  }

  function setQuest(dom, title, sub) {
    if (!dom || !dom.questTitle) return;
    dom.questTitle.textContent = title;
    dom.questSub.textContent = sub || "";
  }

  function hitFx(dom, kind) {
    if (!dom || !dom.game) return;
    dom.game.classList.remove("is-hit");
    void dom.game.offsetWidth;
    dom.game.classList.add("is-hit");
    window.setTimeout(() => dom.game.classList.remove("is-hit"), 340);
    vibrate(kind === "good" ? 12 : [22, 34, 22]);
  }

  function gradeFor(state, score, high, mid) {
    if (state === "failed") return "F";
    if (state === "perfect" && score >= high) return "S";
    if (score >= high) return "A";
    if (score >= mid) return "B";
    return "C";
  }

  function missedMarkup(wrongList, prefix) {
    const unique = [];
    wrongList.forEach((item) => {
      if (!unique.some((entry) => entry.word === item.word)) unique.push(item);
    });
    if (!unique.length) return "";
    return `<div class="mini-missed ${prefix}-missed">
      <b>易错词复习 · 已去重</b>
      <p>${unique.map((item) => `<span>${esc(item.word)} <small>${esc(item.meaning)}</small></span>`).join("")}</p>
    </div>`;
  }

  function createTimers() {
    let ids = [];
    return {
      later(fn, ms) {
        const id = window.setTimeout(() => {
          ids = ids.filter((entry) => entry !== id);
          fn();
        }, ms);
        ids.push(id);
        return id;
      },
      clear() {
        ids.forEach((id) => window.clearTimeout(id));
        ids = [];
      }
    };
  }

  /* ---------- 公共界面骨架 ---------- */

  const RULE_LABELS = {
    goal: "目标",
    controls: "操作",
    mistake: "失误",
    fail: "边界",
    scoring: "计分"
  };

  function createShell(root, ctx, options) {
    const { id, total, resource, body, feedback } = options;
    const prefix = id === "rocket" ? "rk" : id === "sorter" ? "st" : id === "circuit" ? "ci" : id === "voice" ? "vo" : "qm";
    const entity = entityOf(id);
    const meta = metaOf(id);
    const rules = meta.rules || {};

    root.style.setProperty("--mini-accent", entity.accent || "#b8f24a");
    root.style.setProperty("--mini-accent-soft", entity.accentSoft || "#eeffd0");
    root.innerHTML = `
      <header class="mini-top ${prefix}-top">
        <div class="mini-brand ${prefix}-brand">
          <span class="mini-mascot ${prefix}-mascot" aria-hidden="true">${mascot(entity)}</span>
          <div>
            <span class="mini-kicker">${esc(entity.en || "WORD LAB")}</span>
            <h1 id="miniGameTitle">${esc(entity.name || "单词训练")}</h1>
            <em>${esc(meta.tag)} · ${esc(meta.sub || "WORD PRACTICE")}</em>
          </div>
        </div>
        <div class="mini-hud ${prefix}-hud" aria-label="本局状态">
          <span class="mini-chip mini-progress ${prefix}-count">进度 <b><span data-progress data-count>0</span>/<span data-total>${total}</span></b></span>
          <span class="mini-chip mini-score ${prefix}-score">积分 <b data-score>0</b></span>
          <span class="mini-chip mini-combo ${prefix}-combo" data-combo data-hot="false">连击 <b data-combo-value>0</b><small data-multiplier>×1</small></span>
          <span class="mini-chip mini-resource ${prefix}-resource" data-resource-chip>
            ${esc(resource.label)} <b data-resource-value>${resource.count}</b>
            <span class="mini-pips" aria-hidden="true">${Array.from({ length: resource.count }, () => `<i data-resource-pip data-${resource.attribute}></i>`).join("")}</span>
          </span>
          <button class="mini-exit" type="button" aria-label="退出玩法" data-exit>✕</button>
        </div>
      </header>
      <details class="mini-rules" data-rules>
        <summary><span>怎么玩</span><small>随时查看 · 不暂停当前操作</small><i aria-hidden="true">＋</i></summary>
        <div class="mini-rules-content">
          <p class="mini-rules-intro">${esc(meta.brief)}</p>
          <div class="mini-rules-grid">
            ${Object.entries(RULE_LABELS).map(([key, label]) => `<section><b>${label}</b><p>${esc(rules[key] || "按界面提示完成本局。")}</p></section>`).join("")}
          </div>
        </div>
      </details>
      <section class="mini-quest ${prefix}-quest" data-quest aria-live="off">
        <span class="mini-quest-mark" aria-hidden="true">◎</span>
        <div class="mini-quest-copy">
          <b data-quest-title>任务准备中</b>
          <small data-quest-sub>连击 3 次触发 FEVER 加成</small>
        </div>
        <em class="mini-goal" data-goal>目标 · 5 连击 0/5</em>
        <em class="mini-stage-label" data-stage-label>1/3 · 热身段</em>
        <span class="mini-quest-dots" data-quest-dots aria-hidden="true">${Array.from({ length: total }, () => "<i></i>").join("")}</span>
      </section>
      <section class="mini-game ${prefix}-game" aria-label="${esc(entity.name || "单词")}作答区">${body}</section>
      <p class="mini-feedback ${prefix}-feedback" data-feedback role="status" aria-live="polite" aria-atomic="true">${esc(feedback || "准备就绪")}</p>`;

    const dom = {
      root,
      prefix,
      progress: root.querySelector("[data-progress]"),
      score: root.querySelector("[data-score]"),
      combo: root.querySelector("[data-combo]"),
      comboValue: root.querySelector("[data-combo-value]"),
      multiplier: root.querySelector("[data-multiplier]"),
      resourceChip: root.querySelector("[data-resource-chip]"),
      resourceValue: root.querySelector("[data-resource-value]"),
      pips: Array.from(root.querySelectorAll("[data-resource-pip]")),
      rules: root.querySelector("[data-rules]"),
      questTitle: root.querySelector("[data-quest-title]"),
      questSub: root.querySelector("[data-quest-sub]"),
      questDots: root.querySelector("[data-quest-dots]"),
      goal: root.querySelector("[data-goal]"),
      paceLabel: root.querySelector("[data-stage-label]"),
      pace: -1,
      game: root.querySelector(".mini-game"),
      feedback: root.querySelector("[data-feedback]"),
      exit: root.querySelector("[data-exit]")
    };
    dom.rules.open = false;
    dom.exit.addEventListener("click", () => ctx.close());
    return dom;
  }

  function syncShell(dom, state) {
    dom.progress.textContent = String(Math.max(0, state.processed));
    dom.score.textContent = String(state.score);
    dom.comboValue.textContent = String(state.combo);
    dom.combo.dataset.hot = String(state.combo >= 3);
    dom.multiplier.textContent = formatMultiplier(multiplier(state.combo));
    dom.multiplier.title = "下一题基础连击倍率";
    dom.resourceValue.textContent = String(Math.max(0, state.resource));
    dom.resourceChip.dataset.empty = String(state.resource <= 0);
    dom.pips.forEach((pip, index) => pip.classList.toggle("is-off", index >= state.resource));
    if (dom.questDots) {
      Array.from(dom.questDots.children).forEach((dot, index) => {
        dot.classList.toggle("is-on", index < state.processed);
        dot.classList.toggle("is-now", index === state.processed);
      });
    }
    if (dom.goal) {
      const bestCombo = Math.max(state.maxCombo || 0, state.combo || 0);
      const reached = bestCombo >= 5;
      dom.goal.dataset.done = String(reached);
      dom.goal.textContent = reached ? "★ 5 连击达成" : `目标 · 5 连击 ${Math.min(bestCombo, 5)}/5`;
    }
  }

  function setFeedback(dom, text, state) {
    dom.feedback.textContent = text;
    dom.feedback.dataset.state = state || "neutral";
  }

  function showResult(root, ctx, options) {
    if (root.querySelector(".mini-result")) return;
    const prefix = root.querySelector(".mini-top").classList[1].split("-")[0];
    const processed = Math.min(options.total, Math.max(0, options.processed));
    const completed = !options.failed && processed >= options.total;
    const perfect = completed && options.correct >= options.total && options.wrongList.length === 0;
    const state = options.failed ? "failed" : perfect ? "perfect" : "mixed";
    const high = options.high || NORMAL_HIGH;
    const mid = options.mid || NORMAL_MID;
    const stars = starsFor(options.score, high, mid);
    const grade = gradeFor(state, options.score, high, mid);
    const record = completed ? saveBest(PREFIX_IDS[prefix], options.score) : { best: Number(readBests()[PREFIX_IDS[prefix]]) || 0, isNew: false };
    const bestLabel = completed
      ? (record.isNew ? `新纪录！${record.best}` : `本机最佳 ${record.best}`)
      : "本局未计入最佳";
    const gap = Math.max(0, high - options.score);
    const nextGoal = state === "failed"
      ? "调整节奏后再来一次，先稳住连击"
      : options.score >= high ? "三星达成，挑战零失误完美通关" : `再拿 ${gap} 分即可三星`;
    const confetti = state === "perfect"
      ? `<span class="mini-confetti" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="left:${4 + i * 7}%;animation-delay:${(i % 5) * 70}ms;background:${["#b8f24a", "#ffd84d", "#ff9a7a", "#7dd3fc"][i % 4]}"></i>`).join("")}</span>`
      : "";
    const titles = options.titles;
    const title = state === "failed" ? titles.failed : state === "perfect" ? titles.perfect : titles.mixed;
    const kicker = state === "failed" ? "MISSION STOPPED · 资源耗尽" : state === "perfect" ? "PERFECT CLEAR · 无失误完成" : "DECK COMPLETE · 有失误完成";
    const desc = state === "failed" ? "本局已终止，调整节奏后再试一次。" : state === "perfect" ? "全部作答无失误，三星节奏已验证。" : "本组单词已处理完成，复习错词后再挑战完美通关。";
    const legacyCard = { rk: "rk-card", st: "st-ticket", ci: "ci-panel", vo: "vo-card", qm: "qm-panel" }[prefix];

    root.querySelectorAll(".mini-top, .mini-rules, .mini-game, .mini-feedback").forEach((node) => {
      node.inert = true;
    });

    const result = document.createElement("div");
    result.className = `mini-result ${prefix}-result`;
    result.dataset.resultState = state;
    result.innerHTML = `
      <section class="mini-result-card ${legacyCard}" tabindex="-1" aria-labelledby="miniResultTitle">
        <span class="mini-result-kicker">${kicker}</span>
        <h2 id="miniResultTitle">${esc(title)}</h2>
        <p class="mini-result-stars ${prefix}-stars" aria-label="${stars} 星">${starsText(stars)}</p>
        <div class="mini-result-ranks">
          <span class="mini-grade" data-grade aria-label="评级 ${grade}">${grade}</span>
          <span class="mini-best ${record.isNew ? "is-new" : ""}" data-best>${esc(bestLabel)}</span>
        </div>
        <p class="mini-result-desc">${desc}</p>
        <div class="mini-result-stats">
          <div><span>已处理</span><b data-result-progress>${processed}/${options.total}</b></div>
          <div><span>答对</span><b data-result-correct>${options.correct}/${options.total}</b></div>
          <div><span>最高连击</span><b data-result-combo>${options.maxCombo}</b></div>
          <div><span>最终得分</span><b data-result-score>${options.score}</b></div>
        </div>
        <p class="mini-result-next" data-next>${esc(nextGoal)}</p>
        <p class="mini-result-sum ${prefix}-sum" aria-hidden="true">进度 <b>${processed}/${options.total}</b> · 答对 <b>${options.correct}/${options.total}</b> · 最高连击 <b>${options.maxCombo}</b> · 得分 <b>${options.score}</b></p>
        ${missedMarkup(options.wrongList, prefix)}
        ${confetti}
        <div class="mini-result-actions ${prefix}-actions">
          <button class="mini-btn is-main ${prefix}-btn is-main" type="button" data-again>${esc(options.againLabel)}</button>
          <button class="mini-btn ${prefix}-btn" type="button" data-exit-result>返回机库</button>
        </div>
      </section>`;
    root.appendChild(result);
    result.querySelector("[data-again]").addEventListener("click", () => ctx.restart());
    result.querySelector("[data-exit-result]").addEventListener("click", () => ctx.close());
    result.querySelector(".mini-result-card").focus({ preventScroll: true });
    sound(state === "failed" ? "error" : "unlock");
  }

  /* =========================================================
     1 · 星际火箭 · 字母推进
     ========================================================= */

  const ROCKET_SVG = `
    <svg viewBox="0 0 60 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path class="rk-flame" d="M24 68h12l-6 30Z" fill="#ffd84d"/>
      <path d="M16 66l-9 24 13-7Z" fill="#c4b5fd" stroke="#1b2438" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M44 66l9 24-13-7Z" fill="#c4b5fd" stroke="#1b2438" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M30 4c13 15 18 38 15 66H15C12 42 17 19 30 4Z" fill="#fff6f0" stroke="#1b2438" stroke-width="3"/>
      <path d="M30 4c7 9 11 20 13 32H17C19 24 23 13 30 4Z" fill="#ff9a7a" stroke="#1b2438" stroke-width="2.5"/>
      <circle cx="30" cy="49" r="10" fill="#7dd3fc" stroke="#1b2438" stroke-width="2.5"/>
      <circle cx="26.5" cy="48" r="2" fill="#1b2438"/>
      <circle cx="33.5" cy="48" r="2" fill="#1b2438"/>
    </svg>`;

  function buildRocket(root, ctx) {
    const timers = createTimers();
    const deck = shuffle(words());
    const total = deck.length;
    const shell = createShell(root, ctx, {
      id: "rocket",
      total,
      resource: { label: "燃料", attribute: "fuel", count: 3 },
      feedback: "按高亮顺序装填字母，舱外字母不会扣燃料",
      body: `
        <div class="rk-body">
          <div class="rk-rail">
            <div class="rk-alt"><span>ALTITUDE</span><b data-alt>0</b><em>km</em></div>
            <div class="rk-track" data-track>
              <div class="rk-fill" data-fill></div>
              <div class="rk-rocket">${ROCKET_SVG}</div>
            </div>
            <p class="rk-rail-note">每完成 1 词，火箭向记忆轨道前进一步。</p>
          </div>
          <div class="rk-console">
            <div class="rk-target">
              <span>FLIGHT DESTINATION · 飞行目的地</span>
              <h2 data-word>—</h2>
              <p data-meaning>—</p>
              <p class="rk-phon" data-phon></p>
            </div>
            <div class="rk-slots" data-slots role="group" aria-label="火箭装填舱，拖入字母或点按发射"></div>
            <div class="rk-bay" data-bay role="group" aria-label="漂浮字母能量舱"></div>
            <p class="rk-hint">拖动字母到发光舱位，或点按字母直接发射 · 拖错位置会弹回不扣燃料</p>
          </div>
        </div>`
    });

    const dom = {
      ...shell,
      alt: root.querySelector("[data-alt]"),
      track: root.querySelector("[data-track]"),
      slots: root.querySelector("[data-slots]"),
      bay: root.querySelector("[data-bay]"),
      word: root.querySelector("[data-word]"),
      meaning: root.querySelector("[data-meaning]"),
      phon: root.querySelector("[data-phon]")
    };

    let index = 0;
    let fuel = 3;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let correct = 0;
    let typed = 0;
    let locked = false;
    let cur = null;
    const wrongList = [];

    function syncHud() {
      syncShell(dom, { processed: correct, score, combo, resource: fuel });
    }

    function lift() {
      if (!cur) return;
      const inWord = cur.word.length > 1 ? (typed - 1) / (cur.word.length - 1) : 1;
      const progress = (index + Math.max(0, inWord)) / total;
      dom.track.style.setProperty("--lift", `${4 + progress * 64}%`);
      dom.alt.textContent = String(Math.round(progress * 384));
    }

    function updateNextSlot() {
      dom.slots.querySelectorAll(".is-next").forEach((slot) => slot.classList.remove("is-next"));
      const next = dom.slots.querySelector(`[data-slot="${typed}"]`);
      if (next) {
        next.classList.add("is-next");
        next.setAttribute("aria-label", `第 ${typed + 1} 个字母，待填`);
      }
    }

    function renderSlots() {
      dom.slots.innerHTML = cur.word.split("").map((letter, i) => {
        if (i === 0) return `<span class="rk-slot is-filled" aria-label="首字母 ${esc(letter)}">${esc(letter.toUpperCase())}</span>`;
        return `<span class="rk-slot" data-slot="${i}" aria-label="第 ${i + 1} 个字母，待填"></span>`;
      }).join("");
      updateNextSlot();
    }

    function decoyCount() {
      return index >= 8 ? 3 : index >= 5 ? 2 : index >= 2 ? 1 : 0;
    }

    function renderBay() {
      const banned = new Set(cur.word.split(""));
      const decoys = shuffle("abcdefghijklmnopqrstuvwxyz".split("").filter((ch) => !banned.has(ch))).slice(0, decoyCount());
      const letters = shuffle([...cur.word.slice(1).split(""), ...decoys]);
      dom.bay.innerHTML = letters.map((letter, i) => (
        `<button class="rk-letter" type="button" data-letter="${esc(letter)}" data-index="${i}" style="--float-delay:${(i % 5) * -0.23}s" aria-label="字母 ${esc(letter.toUpperCase())}，拖到高亮舱位或点按发射">${esc(letter.toUpperCase())}<small>${String(i + 1).padStart(2, "0")}</small></button>`
      )).join("");
    }

    function startRound() {
      if (index >= total) {
        finish(false);
        return;
      }
      cur = deck[index];
      typed = 1;
      locked = false;
      setPace(dom, index, total);
      dom.word.textContent = cur.meaning;
      dom.meaning.textContent = "收集字母能量，点亮这段航线";
      dom.phon.textContent = cur.phonetic;
      renderSlots();
      renderBay();
      syncHud();
      lift();
      setFeedback(dom, `找到 ${cur.word[typed].toUpperCase()}，把它送进发光舱位`, "neutral");
      setQuest(dom, `拖动字母，为「${cur.meaning}」补充推进能量`, `${PACES[dom.pace].name} · 干扰舱 ${decoyCount()} 个 · 点按也能直接发射`);
    }

    function markSlot(position, letter) {
      const slot = dom.slots.querySelector(`[data-slot="${position}"]`);
      if (slot) {
        slot.textContent = letter.toUpperCase();
        slot.classList.remove("is-next");
        slot.classList.add("is-filled");
        slot.setAttribute("aria-label", `第 ${position + 1} 个字母 ${letter.toUpperCase()}，已装填`);
      }
    }

    function handleLetter(button) {
      if (locked || !cur || !button) return;
      if (button.classList.contains("is-used")) {
        setFeedback(dom, "这个字母已装填，不扣燃料；请继续高亮位置。", "neutral");
        return;
      }
      const need = cur.word[typed];
      if (!need) return;
      if (button.dataset.letter === need) {
        button.classList.add("is-used");
        dom.bay.querySelectorAll(".is-hint").forEach((item) => item.classList.remove("is-hint"));
        button.setAttribute("aria-disabled", "true");
        button.tabIndex = -1;
        sound("tick");
        typed += 1;
        markSlot(typed - 1, need);
        updateNextSlot();
        lift();
        if (typed >= cur.word.length) {
          completeWord();
        } else {
          setFeedback(dom, `能量接入！下一枚是 ${cur.word[typed].toUpperCase()}`, "good");
        }
      } else {
        button.classList.add("is-wrong");
        timers.later(() => button.classList.remove("is-wrong"), 340);
        failLetter(need);
      }
    }

    function completeWord() {
      locked = true;
      const gain = Math.round(100 * multiplier(combo));
      score += gain;
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      correct += 1;
      syncHud();
      sound("correct");
      popScore(dom, gain);
      burst(dom, 8);
      vibrate(12);
      const rocket = root.querySelector(".rk-rocket");
      if (rocket) {
        rocket.classList.add("is-boost");
        timers.later(() => rocket.classList.remove("is-boost"), 620);
      }
      cheer(dom, combo, correct);
      dom.meaning.textContent = `${cur.word} · ${cur.meaning}`;
      setFeedback(dom, `推进力拉满！${cur.word} · ${cur.meaning} · +${gain}`, "good");
      timers.later(() => {
        index += 1;
        startRound();
      }, 780);
    }

    function failLetter(need) {
      locked = true;
      combo = 0;
      fuel -= 1;
      wrongList.push(cur);
      syncHud();
      sound("wrong");
      hitFx(dom, "bad");
      setFeedback(dom, `轻擦了一下！需要 ${need.toUpperCase()}，辅助导航已标记`, "bad");
      setQuest(dom, `继续为「${cur.meaning}」补充能量`, `失误保护已开启 · 跟随脉冲字母 · 燃料 ${Math.max(0, fuel)} 格`);
      if (fuel <= 0) {
        timers.later(() => finish(true), 560);
      } else {
        timers.later(() => {
          locked = false;
          dom.bay.querySelectorAll(`[data-letter="${need}"]:not(.is-used)`).forEach((item) => item.classList.add("is-hint"));
          setFeedback(dom, `跟着脉冲提示，把 ${need.toUpperCase()} 送进发光舱位`, "neutral");
        }, 380);
      }
    }

    function finish(failed) {
      locked = true;
      showResult(root, ctx, {
        failed,
        total,
        processed: correct,
        correct,
        maxCombo,
        score,
        wrongList,
        titles: { perfect: "记忆轨道完美锁定！", mixed: "飞行完成，记得检修拼写！", failed: "推进器熄火了" },
        againLabel: "再飞一次"
      });
    }

    let drag = null;

    function resetRocketDrag() {
      if (!drag) return;
      drag.button.classList.remove("is-grabbed");
      drag.button.style.removeProperty("--drag-x");
      drag.button.style.removeProperty("--drag-y");
      drag = null;
    }

    dom.bay.addEventListener("pointerdown", (event) => {
      const button = event.target.closest("[data-letter]");
      if (!button || locked || button.classList.contains("is-used") || event.button !== 0) return;
      drag = { button, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      button.setPointerCapture(event.pointerId);
      button.classList.add("is-grabbed");
      event.preventDefault();
    });

    dom.bay.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 7) drag.moved = true;
      if (!drag.moved) return;
      event.preventDefault();
      drag.button.style.setProperty("--drag-x", `${dx}px`);
      drag.button.style.setProperty("--drag-y", `${dy}px`);
      dom.slots.classList.add("is-ready");
    });

    dom.bay.addEventListener("pointerup", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const current = drag;
      const button = current.button;
      if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
      dom.slots.classList.remove("is-ready");
      resetRocketDrag();
      if (!current.moved) {
        handleLetter(button);
        return;
      }
      button.style.pointerEvents = "none";
      const target = document.elementFromPoint(event.clientX, event.clientY);
      button.style.removeProperty("pointer-events");
      if (target && target.closest(".rk-slot.is-next")) {
        handleLetter(button);
      } else {
        setFeedback(dom, "能量舱轻轻弹回，没有扣除燃料", "neutral");
        sound("cellTap");
      }
    });
    dom.bay.addEventListener("pointercancel", () => {
      dom.slots.classList.remove("is-ready");
      resetRocketDrag();
    });
    dom.bay.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      const button = event.target.closest("[data-letter]");
      if (button) handleLetter(button);
    });

    function onKey(event) {
      if (!/^[a-z]$/i.test(event.key) || locked || !cur) return;
      event.preventDefault();
      const letter = event.key.toLowerCase();
      const buttons = Array.from(dom.bay.querySelectorAll("[data-letter]"));
      const button = buttons.find((item) => !item.classList.contains("is-used") && item.dataset.letter === letter);
      if (button) {
        handleLetter(button);
      } else if (buttons.some((item) => item.classList.contains("is-used") && item.dataset.letter === letter)) {
        setFeedback(dom, `字母 ${letter.toUpperCase()} 已装填，不扣燃料。`, "neutral");
      } else {
        setFeedback(dom, `字母 ${letter.toUpperCase()} 不在推进舱，不扣燃料。`, "neutral");
      }
    }

    startRound();
    return { destroy() { timers.clear(); resetRocketDrag(); }, onKey };
  }

  /* =========================================================
     2 · 分拣机器人 · 传送带分拣
     ========================================================= */

  const BINS = [
    { id: "short", label: "1 拍", name: "单音节" },
    { id: "mid", label: "2 拍", name: "双音节" },
    { id: "long", label: "3+ 拍", name: "多音节" }
  ];

  // The science-fair deck is explicit so pronunciation skill, not letter count, drives sorting.
  const SYLLABLES = Object.freeze({ robot: 2, machine: 2, energy: 3, light: 1, sound: 1, move: 1, fast: 1, smart: 1, power: 2, future: 2 });

  function syllablesOf(word) {
    const key = String(word || "").toLowerCase();
    return SYLLABLES[key] || Math.max(1, (key.match(/[aeiouy]+/g) || []).length);
  }

  function binOf(word) {
    const count = syllablesOf(word);
    if (count <= 1) return "short";
    if (count === 2) return "mid";
    return "long";
  }

  function buildSorter(root, ctx) {
    const timers = createTimers();
    const deck = shuffle(words());
    const total = deck.length;
    const binTotals = { short: 0, mid: 0, long: 0 };
    deck.forEach((item) => { binTotals[binOf(item.word)] += 1; });

    const shell = createShell(root, ctx, {
      id: "sorter",
      total,
      resource: { label: "卡料余量", attribute: "jam", count: 4 },
      feedback: "听读音节拍，把单词送进 1 拍、2 拍或 3+ 拍的料斗",
      body: `
        <div class="st-floor">
          <div class="st-bins">
            ${BINS.map((bin, index) => `
              <button class="st-bin" type="button" data-bin="${bin.id}" aria-label="${index + 1} 号料斗，${bin.name}，${bin.label}">
                <b>${bin.label}</b>
                <span>${bin.name} · ${bin.id.toUpperCase()}</span>
                <small data-bin-count="${bin.id}">0/${binTotals[bin.id]} 正确入仓</small>
                <i class="st-fill" data-fill="${bin.id}"></i>
              </button>`).join("")}
          </div>
          <div class="st-belt-wrap">
            <div class="st-belt" data-belt>
              <div class="st-card" data-card role="group" aria-label="英文词卡，可拖动到音节料斗" aria-grabbed="false">
                <b data-card-word>—</b>
                <span class="st-pron-line"><span data-card-phon></span><button class="st-pronounce" type="button" data-pronounce aria-label="播放单词发音">▶</button></span>
                <em data-card-meaning></em>
              </div>
              <span class="st-operator" aria-hidden="true">${mascot(entityOf("sorter"))}<i>分拣搭档 · BOT 02</i></span>
              <span class="st-next">下一张 <b data-next-word>—</b></span>
              <span class="st-belt-end">END · 收料口</span>
              <div class="st-time" data-time role="progressbar" aria-label="当前卡片剩余时间" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i data-time-fill></i></div>
            </div>
          </div>
          <p class="st-hint">听清单词的发音节拍，再把卡片拖进料斗；也可点料斗快速投递。拖动不会减慢传送带。</p>
        </div>`
    });

    const dom = {
      ...shell,
      belt: root.querySelector("[data-belt]"),
      operator: root.querySelector(".st-operator"),
      card: root.querySelector("[data-card]"),
      pronounce: root.querySelector("[data-pronounce]"),
      word: root.querySelector("[data-card-word]"),
      phon: root.querySelector("[data-card-phon]"),
      meaning: root.querySelector("[data-card-meaning]"),
      nextWord: root.querySelector("[data-next-word]"),
      time: root.querySelector("[data-time]"),
      timeFill: root.querySelector("[data-time-fill]"),
      bins: Array.from(root.querySelectorAll("[data-bin]")),
      fills: {},
      binCounts: {}
    };
    root.querySelectorAll("[data-fill]").forEach((fill) => { dom.fills[fill.dataset.fill] = fill; });
    root.querySelectorAll("[data-bin-count]").forEach((node) => { dom.binCounts[node.dataset.binCount] = node; });

    let index = 0;
    let jams = 4;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let correct = 0;
    let processed = 0;
    let counts = { short: 0, mid: 0, long: 0 };
    let cur = null;
    let pos = 0;
    let duration = 6000;
    let resolved = true;
    let running = true;
    let rafId = 0;
    let lastTs = 0;
    let assist = 0;
    let dragging = null;
    const wrongList = [];

    function syncHud() {
      syncShell(dom, { processed, score, combo, resource: jams });
      BINS.forEach((bin) => {
        const totalForBin = binTotals[bin.id];
        const percent = totalForBin > 0 ? Math.min(100, (counts[bin.id] / totalForBin) * 100) : 0;
        dom.fills[bin.id].style.setProperty("--fill", `${percent}%`);
        dom.binCounts[bin.id].textContent = `${counts[bin.id]}/${totalForBin} 正确入仓`;
      });
    }

    function positionCard() {
      dom.card.style.left = `${88 - pos * 76}%`;
      const remaining = Math.max(0, Math.round((1 - pos) * 100));
      dom.timeFill.style.transform = `scaleX(${remaining / 100})`;
      dom.time.setAttribute("aria-valuenow", String(remaining));
      dom.time.setAttribute("aria-valuetext", `约 ${Math.ceil((1 - pos) * duration / 1000)} 秒`);
    }

    function startCard() {
      if (index >= total) {
        finish(false);
        return;
      }
      cur = deck[index];
      resetSorterDrag();
      pos = 0;
      resolved = false;
      lastTs = 0;
      setPace(dom, index, total);
      duration = [6400, 5200, 4200][dom.pace] + Math.round(assist * 1000);
      dom.word.textContent = cur.word;
      dom.phon.textContent = cur.phonetic;
      dom.meaning.textContent = cur.meaning;
      dom.nextWord.textContent = deck[index + 1] ? deck[index + 1].word : "最后一张";
      dom.card.classList.remove("is-wrong", "is-sorted");
      dom.card.setAttribute("aria-label", `英文词卡 ${cur.word}，${cur.meaning}，可拖动到音节料斗`);
      dom.pronounce.setAttribute("aria-label", `播放 ${cur.word} 的发音`);
      dom.belt.classList.remove("is-jam");
      positionCard();
      setFeedback(dom, `${cur.word} 上带了！抓住卡片，送它进料斗`, "neutral");
      setQuest(dom, `听「${cur.word}」有几拍，再投进对应音节料斗`, `${PACES[dom.pace].name} · ${(duration / 1000).toFixed(1)} 秒传送时间${assist > 0 ? " · 下一张缓冲" : ""}`);
      dom.belt.dataset.rush = String(index >= 5);
      running = true;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const delta = Math.min(64, ts - lastTs);
      lastTs = ts;
      if (!resolved) {
        pos += delta / duration;
        if (pos >= 1) {
          pos = 1;
          positionCard();
          missCard();
          return;
        }
        positionCard();
      }
      rafId = requestAnimationFrame(loop);
    }

    function stopCard() {
      running = false;
      cancelAnimationFrame(rafId);
    }

    function flashJam(text) {
      dom.belt.classList.add("is-jam");
      const flash = document.createElement("span");
      flash.className = "st-flash is-on";
      flash.textContent = text;
      dom.belt.appendChild(flash);
      timers.later(() => flash.remove(), 620);
    }

    function afterResolved(delay) {
      if (jams <= 0) {
        timers.later(() => finish(true), delay);
      } else {
        timers.later(nextCard, delay);
      }
    }

    function penalize(message, flashText) {
      combo = 0;
      jams -= 1;
      processed += 1;
      assist = 1;
      wrongList.push(cur);
      dom.card.classList.add("is-wrong");
      dom.operator.classList.remove("is-cheer");
      dom.operator.classList.add("is-jam");
      timers.later(() => dom.operator.classList.remove("is-jam"), 520);
      flashJam(flashText);
      sound("wrong");
      hitFx(dom, "bad");
      syncHud();
      setFeedback(dom, `${message} · 下一张获得短暂缓冲，传送速度不受拖动影响`, "bad");
      afterResolved(660);
    }

    function missCard() {
      if (resolved) return;
      resolved = true;
      stopCard();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      penalize(`差一点！${cur.word} 有 ${syllablesOf(cur.word)} 拍，应进入${BINS.find((bin) => bin.id === binOf(cur.word)).name}料斗`, "溜走了");
    }

    function answer(binId) {
      if (resolved || !running || !cur) return;
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      resetSorterDrag();
      resolved = true;
      stopCard();
      const right = binOf(cur.word);
      if (binId === right) {
        const gain = Math.round(100 * multiplier(combo));
        score += gain;
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        correct += 1;
        processed += 1;
        assist = Math.max(0, assist - 0.34);
        counts[right] += 1;
        dom.card.classList.add("is-sorted");
        dom.operator.classList.remove("is-jam");
        dom.operator.classList.add("is-cheer");
        timers.later(() => dom.operator.classList.remove("is-cheer"), 620);
        const bin = dom.bins.find((item) => item.dataset.bin === right);
        if (bin) {
          bin.classList.remove("is-snap");
          void bin.offsetWidth;
          bin.classList.add("is-snap");
        }
        sound("correct");
        popScore(dom, gain);
        burst(dom, 8);
        vibrate(12);
        cheer(dom, combo, correct);
        syncHud();
        setFeedback(dom, `${combo >= 3 ? "顺滑连投！" : "漂亮入仓！"} ${cur.word} · +${gain}`, "good");
        afterResolved(500);
      } else {
        penalize(`弹出来了！${cur.word} 有 ${syllablesOf(cur.word)} 拍，应去${BINS.find((bin) => bin.id === right).name}料斗`, "弹回");
      }
    }

    function nextCard() {
      index += 1;
      startCard();
    }

    function finish(failed) {
      stopCard();
      resolved = true;
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      showResult(root, ctx, {
        failed,
        total,
        processed,
        correct,
        maxCombo,
        score,
        wrongList,
        titles: { perfect: "全部卡片精准入仓！", mixed: "本班完成，错投记录已归档", failed: "传送带卡死了" },
        againLabel: "再开一班"
      });
    }

    function resetSorterDrag() {
      dragging = null;
      dom.card.classList.remove("is-grabbed");
      dom.card.setAttribute("aria-grabbed", "false");
      dom.card.style.removeProperty("--drag-x");
      dom.card.style.removeProperty("--drag-y");
      dom.bins.forEach((bin) => bin.classList.remove("is-armed", "is-target"));
    }

    function binAt(x, y) {
      return dom.bins.find((bin) => {
        const rect = bin.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      });
    }

    dom.card.addEventListener("pointerdown", (event) => {
      if (event.target.closest("[data-pronounce]")) return;
      if (resolved || !running || event.button !== 0) return;
      dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      dom.card.setPointerCapture(event.pointerId);
      dom.card.classList.add("is-grabbed");
      dom.card.setAttribute("aria-grabbed", "true");
      dom.bins.forEach((bin) => bin.classList.add("is-armed"));
      event.preventDefault();
    });

    dom.card.addEventListener("pointermove", (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      const dx = event.clientX - dragging.x;
      const dy = event.clientY - dragging.y;
      if (Math.hypot(dx, dy) > 7) dragging.moved = true;
      dom.card.style.setProperty("--drag-x", `${dx}px`);
      dom.card.style.setProperty("--drag-y", `${dy}px`);
      const over = binAt(event.clientX, event.clientY);
      dom.bins.forEach((bin) => bin.classList.toggle("is-target", bin === over));
    });

    dom.card.addEventListener("pointerup", (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      const moved = dragging.moved;
      const target = binAt(event.clientX, event.clientY);
      if (dom.card.hasPointerCapture(event.pointerId)) dom.card.releasePointerCapture(event.pointerId);
      resetSorterDrag();
      if (moved && target) {
        answer(target.dataset.bin);
      } else if (moved) {
        setFeedback(dom, "卡片弹回传送带，没有造成卡料", "neutral");
        sound("cellTap");
      } else {
        setFeedback(dom, "按住卡片拖到料斗，或点一个料斗快速投递", "neutral");
      }
    });
    dom.card.addEventListener("pointercancel", resetSorterDrag);

    dom.pronounce.addEventListener("click", (event) => {
      event.stopPropagation();
      if (!cur || resolved) return;
      if (speakWord(cur.word, 0.78)) {
        setFeedback(dom, `听 ${cur.word} 的发音节拍，再把卡片送进料斗。`, "neutral");
      } else {
        setFeedback(dom, `当前无法播放语音，可根据音标 ${cur.phonetic} 判断节拍。`, "neutral");
      }
    });

    dom.bins.forEach((bin) => bin.addEventListener("click", () => answer(bin.dataset.bin)));

    function onKey(event) {
      const map = { 1: "short", 2: "mid", 3: "long" };
      const binId = map[event.key];
      if (!binId) return;
      event.preventDefault();
      answer(binId);
    }

    syncHud();
    startCard();
    return {
      destroy() {
        timers.clear();
        resetSorterDrag();
        stopCard();
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      },
      onKey
    };
  }

  /* =========================================================
     3 · 电路精灵 · 连线通电
     ========================================================= */

  function buildCircuit(root, ctx) {
    const timers = createTimers();
    const deck = shuffle(words());
    const total = deck.length;
    const roundSizes = [4, 6];
    let perRound = roundSizes[0];
    const shell = createShell(root, ctx, {
      id: "circuit",
      total,
      resource: { label: "保险丝", attribute: "fuse", count: 3 },
      feedback: "从任意一端拖出导线，连接到对应的单词或释义",
      body: `
        <div class="ci-board" data-board>
          <span class="ci-sprite" aria-hidden="true">${mascot(entityOf("circuit"))}<i>电路精灵 · CIRCUIT-01</i></span>
          <svg class="ci-wires" data-wires aria-hidden="true"></svg>
          <svg class="ci-wires ci-preview-layer" data-preview-svg aria-hidden="true"><path class="ci-preview" data-preview></path></svg>
          <div class="ci-col ci-left" data-left></div>
          <div class="ci-col ci-right" data-right></div>
        </div>`
    });
    shell.feedback.dataset.log = "";

    const dom = {
      ...shell,
      board: root.querySelector("[data-board]"),
      wires: root.querySelector("[data-wires]"),
      previewSvg: root.querySelector("[data-preview-svg]"),
      preview: root.querySelector("[data-preview]"),
      sprite: root.querySelector(".ci-sprite"),
      left: root.querySelector("[data-left]"),
      right: root.querySelector("[data-right]")
    };

    let round = 0;
    let fuses = 3;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let correct = 0;
    let pairsDone = 0;
    let selected = null;
    let locked = false;
    let redrawRaf = 0;
    let dragging = null;
    const wrongList = [];
    const wires = [];

    function processedCount() {
      return Math.min(total, (round === 0 ? 0 : roundSizes[0]) + pairsDone);
    }

    function syncHud() {
      syncShell(dom, { processed: processedCount(), score, combo, resource: fuses });
    }

    function buildRound() {
      if (round >= roundSizes.length) {
        finish(false);
        return;
      }
      perRound = roundSizes[round];
      const offset = round === 0 ? 0 : roundSizes[0];
      const pool = deck.slice(offset, offset + perRound);
      const mixed = shuffle(pool);
      dom.board.style.setProperty("--pairs", String(perRound));
      dom.left.innerHTML = pool.map((item) => (
        `<button class="ci-node" type="button" data-side="left" data-word="${esc(item.word)}" aria-pressed="false">${esc(item.word)}</button>`
      )).join("");
      dom.right.innerHTML = mixed.map((item) => (
        `<button class="ci-node" type="button" data-side="right" data-word="${esc(item.word)}">${esc(item.meaning)}</button>`
      )).join("");
      selected = null;
      pairsDone = 0;
      locked = false;
      resetCircuitDrag();
      setPace(dom, processedCount(), total);
      dom.wires.innerHTML = "";
      wires.length = 0;
      dom.board.classList.remove("is-live");
      dom.board.style.setProperty("--done", "0");
      syncHud();
      setFeedback(dom, round === 0 ? "先接通 4 条线路，任意一端都能起笔" : "大电路板展开！6 条线路等你点亮", "neutral");
      setQuest(dom, `拖动插头，点亮${round === 0 ? "小型" : "完整"}电路板`, `${PACES[dom.pace].name} · 本组 ${perRound} 条 · 点选两端也可以连接`);
    }

    function drawWire(a, b) {
      const boardRect = dom.board.getBoundingClientRect();
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const x1 = ra.right - boardRect.left;
      const y1 = ra.top - boardRect.top + ra.height / 2;
      const x2 = rb.left - boardRect.left;
      const y2 = rb.top - boardRect.top + rb.height / 2;
      const mid = (x1 + x2) / 2;
      const d = `M${x1} ${y1} C${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
      dom.wires.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
      dom.wires.insertAdjacentHTML("beforeend", `
        <path class="ci-wire-halo" d="${d}" stroke="#1b2438" stroke-width="7"></path>
        <path class="ci-wire" d="${d}" stroke="var(--mini-accent)" stroke-width="3"></path>`);
    }

    function selectNode(node) {
      if (selected && selected !== node) {
        selected.classList.remove("is-active");
        selected.setAttribute("aria-pressed", "false");
      }
      selected = node;
      node.classList.add("is-active");
      node.setAttribute("aria-pressed", "true");
      setFeedback(dom, `插头已拿起，连接另一端的${node.dataset.side === "left" ? "释义" : "单词"}`, "neutral");
      sound("cellTap");
    }

    function connectNodes(source, target) {
      const left = source.dataset.side === "left" ? source : target;
      const right = source.dataset.side === "right" ? source : target;
      const word = left.dataset.word;
      if (left.dataset.word === right.dataset.word) {
        [left, right].forEach((node) => {
          node.classList.remove("is-active", "is-hint");
          node.classList.add("is-linked");
          node.setAttribute("aria-pressed", "false");
          node.disabled = true;
        });
        drawWire(left, right);
        dom.sprite.classList.remove("is-shocked");
        dom.sprite.classList.add("is-powered");
        wires.push([left, right]);
        selected = null;
        const gain = Math.round(100 * multiplier(combo));
        score += gain;
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        correct += 1;
        pairsDone += 1;
        setPace(dom, processedCount(), total);
        syncHud();
        sound("correct");
        popScore(dom, gain);
        burst(dom, 6);
        vibrate(12);
        cheer(dom, combo, correct);
        dom.board.style.setProperty("--done", String(pairsDone / perRound));
        dom.board.classList.toggle("is-live", pairsDone >= perRound);
        setFeedback(dom, `${combo >= 3 ? "电流连成一片！" : "啪嗒，通电！"} ${word} · +${gain}`, "good");
        if (pairsDone >= perRound) {
          locked = true;
          banner(dom, "整板点亮！", round === 0 ? "下一块电路板即将展开" : "所有线路稳定运行", "hot");
          timers.later(() => {
            round += 1;
            buildRound();
          }, 900);
        }
        return;
      }

      const current = deck.find((item) => item.word === word);
      fuses -= 1;
      combo = 0;
      locked = true;
      wrongList.push(current);
      [left, right].forEach((node) => {
        node.classList.remove("is-active");
        node.setAttribute("aria-pressed", "false");
      });
      selected = left;
      left.classList.add("is-active");
      left.setAttribute("aria-pressed", "true");
      syncHud();
      sound("wrong");
      hitFx(dom, "bad");
      dom.board.classList.add("is-short");
      dom.sprite.classList.remove("is-powered");
      dom.sprite.classList.add("is-shocked");
      right.classList.add("is-shorted");
      setFeedback(dom, "小火花！插头弹回，当前单词仍为你保留", "bad");
      timers.later(() => {
        dom.board.classList.remove("is-short");
        dom.sprite.classList.remove("is-shocked");
        right.classList.remove("is-shorted");
        if (fuses <= 0) {
          finish(true);
        } else {
          locked = false;
          const match = dom.right.querySelector(`[data-word="${CSS.escape(word)}"]`);
          if (match) {
            match.classList.add("is-hint");
            timers.later(() => match.classList.remove("is-hint"), 1100);
          }
          setFeedback(dom, `辅助电流已标出 ${word} 的对应接口`, "neutral");
        }
      }, 560);
    }

    function pickNode(node) {
      if (locked || !node) return;
      if (node.disabled || node.classList.contains("is-linked")) {
        setFeedback(dom, "这条线路已经通电，试试其他插头", "neutral");
        return;
      }
      if (!selected) {
        selectNode(node);
        return;
      }
      if (selected === node) {
        node.classList.remove("is-active");
        node.setAttribute("aria-pressed", "false");
        selected = null;
        setFeedback(dom, "插头已放下，随便挑一端重新开始", "neutral");
        return;
      }
      if (selected.dataset.side === node.dataset.side) {
        selectNode(node);
        return;
      }
      connectNodes(selected, node);
    }

    function finish(failed) {
      locked = true;
      showResult(root, ctx, {
        failed,
        total,
        processed: failed ? processedCount() : total,
        correct,
        maxCombo,
        score,
        wrongList,
        titles: { perfect: "全电路无失误通电！", mixed: "电路已修复，短路记录已保存", failed: "保险丝烧断了" },
        againLabel: "重新接线"
      });
    }

    function redrawWires() {
      cancelAnimationFrame(redrawRaf);
      redrawRaf = requestAnimationFrame(() => {
        dom.wires.innerHTML = "";
        wires.forEach(([a, b]) => drawWire(a, b));
      });
    }

    function resetCircuitDrag() {
      dragging = null;
      dom.board.classList.remove("is-wiring");
      if (dom.preview) dom.preview.setAttribute("d", "");
    }

    function updatePreview(node, x, y) {
      const boardRect = dom.board.getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      const fromLeft = node.dataset.side === "left";
      const x1 = (fromLeft ? rect.right : rect.left) - boardRect.left;
      const y1 = rect.top - boardRect.top + rect.height / 2;
      const x2 = x - boardRect.left;
      const y2 = y - boardRect.top;
      const bend = Math.max(35, Math.abs(x2 - x1) * 0.45) * (fromLeft ? 1 : -1);
      dom.previewSvg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
      dom.preview.setAttribute("d", `M${x1} ${y1} C${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`);
    }

    dom.board.addEventListener("pointerdown", (event) => {
      const node = event.target.closest(".ci-node");
      if (!node || node.disabled || locked || event.button !== 0) return;
      dragging = { node, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      node.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    dom.board.addEventListener("pointermove", (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      if (!dragging.moved && Math.hypot(event.clientX - dragging.x, event.clientY - dragging.y) > 7) {
        dragging.moved = true;
        selectNode(dragging.node);
        dom.board.classList.add("is-wiring");
      }
      if (dragging.moved) {
        event.preventDefault();
        updatePreview(dragging.node, event.clientX, event.clientY);
      }
    });

    dom.board.addEventListener("pointerup", (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      const current = dragging;
      if (current.node.hasPointerCapture(event.pointerId)) current.node.releasePointerCapture(event.pointerId);
      if (!current.moved) {
        resetCircuitDrag();
        pickNode(current.node);
        return;
      }
      const target = document.elementsFromPoint(event.clientX, event.clientY)
        .map((item) => item.closest ? item.closest(".ci-node") : null)
        .find((node) => node && node !== current.node && !node.disabled && node.dataset.side !== current.node.dataset.side);
      resetCircuitDrag();
      if (target) {
        connectNodes(current.node, target);
      } else {
        setFeedback(dom, "导线轻轻弹回，空白处松手不会短路", "neutral");
        sound("cellTap");
      }
    });
    dom.board.addEventListener("pointercancel", resetCircuitDrag);
    dom.board.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      const node = event.target.closest(".ci-node");
      if (node) pickNode(node);
    });
    window.addEventListener("resize", redrawWires);
    dom.rules.addEventListener("toggle", redrawWires);

    syncHud();
    buildRound();
    return {
      destroy() {
        timers.clear();
        resetCircuitDrag();
        cancelAnimationFrame(redrawRaf);
        window.removeEventListener("resize", redrawWires);
      }
    };
  }

  /* =========================================================
     4 · 声波指挥官 · 听音辨词
     ========================================================= */

  function buildVoice(root, ctx) {
    const timers = createTimers();
    const deck = shuffle(words());
    const total = deck.length;
    const waveBars = Array.from({ length: 18 }, (_, i) => {
      const height = 14 + Math.round(Math.abs(Math.sin(i * 1.7)) * 62);
      const delay = (i % 7) * 0.07;
      return `<i style="height:${height}%;animation-delay:${delay}s"></i>`;
    }).join("");
    const shell = createShell(root, ctx, {
      id: "voice",
      total,
      resource: { label: "信号", attribute: "signal", count: 3 },
      feedback: "播放发音并听完整段后，雷达选项才会解锁",
      body: `
        <div class="vo-radio">
          <div class="vo-wave" data-wave aria-hidden="true">${waveBars}</div>
          <p class="vo-round" data-round>SIGNAL 01 / ${total}</p>
          <button class="vo-play" type="button" data-play>▶ 播放发音</button>
          <p class="vo-phonetic" data-phonetic hidden></p>
          <p class="vo-hint">声波亮起后，捕捉对应的漂浮信号</p>
          <div class="vo-radar" data-radar>
            <span class="vo-radar-ring" aria-hidden="true"></span>
            <span class="vo-listener" aria-hidden="true">${mascot(entityOf("voice"))}<i>声波接收器 · VOX</i></span>
            <div class="vo-options" data-options></div>
          </div>
          <p class="vo-note" data-note>先播放并听清目标，再捕捉信号 · 数字键 1–4</p>
        </div>`
    });

    const dom = {
      ...shell,
      wave: root.querySelector("[data-wave]"),
      round: root.querySelector("[data-round]"),
      play: root.querySelector("[data-play]"),
      phonetic: root.querySelector("[data-phonetic]"),
      radar: root.querySelector("[data-radar]"),
      options: root.querySelector("[data-options]"),
      listener: root.querySelector(".vo-listener"),
      note: root.querySelector("[data-note]")
    };

    let index = 0;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let correctCount = 0;
    let processed = 0;
    let signal = 3;
    let locked = true;
    let heard = false;
    let cur = null;
    let waveTimer = 0;
    let speechToken = 0;
    const wrongList = [];
    const speechOK = Boolean(window.speechSynthesis) && typeof SpeechSynthesisUtterance !== "undefined";

    function syncHud() {
      syncShell(dom, { processed, score, combo, resource: signal });
    }

    function stopWave() {
      dom.wave.classList.remove("is-playing");
      window.clearTimeout(waveTimer);
    }

    function pulseWave(ms) {
      stopWave();
      dom.wave.classList.add("is-playing");
      waveTimer = window.setTimeout(() => dom.wave.classList.remove("is-playing"), ms || 1300);
    }

    function usePhonetic(reason) {
      speechToken += 1;
      stopWave();
      if (speechOK) window.speechSynthesis.cancel();
      heard = true;
      dom.wave.dataset.mode = "phonetic";
      dom.phonetic.hidden = false;
      dom.phonetic.textContent = `音标 ${cur.phonetic} · ${cur.meaning}`;
      dom.note.textContent = `${reason} · 已切换为音标辨词，不显示虚假播放动效`;
      dom.play.textContent = "音标辨词模式";
      dom.play.disabled = true;
      dom.options.querySelectorAll("[data-word]").forEach((item) => { item.disabled = false; });
      dom.listener.classList.remove("is-listening");
      dom.listener.classList.add("is-heard");
      setFeedback(dom, `${reason}，请根据音标选择拼写。`, "neutral");
    }

    function playWord() {
      if (!cur || locked) return false;
      if (bridge().soundOn === false) {
        usePhonetic("音效已关闭");
        return false;
      }
      if (!speechOK) {
        usePhonetic("当前浏览器不支持语音");
        return false;
      }
      heard = false;
      dom.options.querySelectorAll("[data-word]").forEach((item) => { item.disabled = true; });
      const token = ++speechToken;
      const spokenWord = cur.word;
      let utterance;
      try {
        window.speechSynthesis.cancel();
        utterance = new SpeechSynthesisUtterance(spokenWord);
      } catch (error) {
        usePhonetic("语音播放失败");
        return false;
      }
      utterance.lang = "en-US";
      utterance.rate = 0.78;
      utterance.onstart = () => {
        if (token !== speechToken || locked || cur.word !== spokenWord) return;
        dom.listener.classList.add("is-listening");
        dom.wave.dataset.mode = "audio";
        dom.radar.classList.remove("is-pinging");
        void dom.radar.offsetWidth;
        dom.radar.classList.add("is-pinging");
        timers.later(() => dom.radar.classList.remove("is-pinging"), 900);
        pulseWave(1800);
      };
      utterance.onend = () => {
        if (token !== speechToken || locked || cur.word !== spokenWord) return;
        dom.listener.classList.remove("is-listening");
        dom.listener.classList.add("is-heard");
        timers.later(() => dom.listener.classList.remove("is-heard"), 700);
        heard = true;
        dom.options.querySelectorAll("[data-word]").forEach((item) => { item.disabled = false; });
        dom.note.textContent = "已听完整段发音 · 重播可再次核对，再捕捉拼写";
        setFeedback(dom, "声波接收完成，捕捉你刚刚听到的拼写。", "neutral");
      };
      utterance.onerror = () => {
        if (token === speechToken && !heard && !locked) usePhonetic("语音播放失败");
      };
      try {
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        usePhonetic("语音播放失败");
        return false;
      }
      timers.later(() => {
        if (token === speechToken && !heard && !locked && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          usePhonetic("语音未能启动");
        }
      }, 4000);
      dom.wave.dataset.mode = "audio";
      dom.phonetic.hidden = true;
      dom.play.disabled = false;
      dom.play.textContent = "▶ 重播声波";
      dom.note.textContent = "正在播放 · 播放完成后信号才会解锁";
      sound("tick");
      return true;
    }

    function pickOthers(item, count) {
      const pool = deck.filter((entry) => entry.word !== item.word);
      if (index < 4) return shuffle(pool).slice(0, count);
      const similar = pool.filter((entry) => entry.word.length === item.word.length || entry.word[0] === item.word[0]);
      return shuffle(similar.length >= count ? similar : pool).slice(0, count);
    }

    function startRound() {
      if (index >= total) {
        finish(false);
        return;
      }
      cur = deck[index];
      setPace(dom, index, total);
      const choiceCount = dom.pace + 2;
      const others = pickOthers(cur, choiceCount - 1);
      const options = shuffle([cur, ...others]);
      heard = false;
      dom.listener.classList.remove("is-listening", "is-heard", "is-clear", "is-static");
      dom.radar.classList.remove("is-captured");
      dom.radar.style.setProperty("--signals", String(choiceCount));
      dom.round.textContent = `SIGNAL ${String(index + 1).padStart(2, "0")} / ${total}`;
      dom.options.innerHTML = options.map((item, i) => (
        `<button class="vo-opt" type="button" data-word="${esc(item.word)}" style="--signal-index:${i}" aria-label="信号 ${i + 1}，${esc(item.word)}" disabled>
          ${esc(item.word)}<span class="vo-ch">SIG.${String(i + 1).padStart(2, "0")}</span>
        </button>`
      )).join("");
      dom.note.textContent = "选项已锁定 · 点播放后才能捕捉";
      dom.play.textContent = "▶ 播放发音";
      dom.play.disabled = false;
      dom.phonetic.hidden = true;
      dom.wave.dataset.mode = "audio";
      locked = false;
      syncHud();
      setFeedback(dom, "新信号进入雷达，听声波并捕捉对应拼写", "neutral");
      setQuest(dom, `捕捉 ${choiceCount} 枚漂浮信号中的目标`, `${PACES[dom.pace].name} · 重播不扣分 · 相似拼写会逐步加入`);
    }

    function choose(word, button) {
      if (locked || !heard || !cur || !button) return;
      locked = true;
      speechToken += 1;
      processed += 1;
      stopWave();
      if (speechOK) window.speechSynthesis.cancel();
      dom.options.querySelectorAll("[data-word]").forEach((item) => { item.disabled = true; });
      if (word === cur.word) {
        dom.listener.classList.add("is-clear");
        timers.later(() => dom.listener.classList.remove("is-clear"), 700);
        const gain = Math.round(100 * multiplier(combo));
        score += gain;
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        correctCount += 1;
        button.classList.add("is-correct");
        dom.radar.classList.add("is-captured");
        if (combo === 5 && signal < 3) {
          signal += 1;
          banner(dom, "信号回充！", "五连捕捉修复 1 格信号", "hot");
        }
        setFeedback(dom, `${combo >= 3 ? "连续捕捉！" : "抓到了！"} ${cur.word} · ${cur.meaning} · +${gain}`, "good");
        sound("correct");
        popScore(dom, gain);
        burst(dom, 8);
        vibrate(12);
        cheer(dom, combo, correctCount);
        syncHud();
        timers.later(nextRound, 900);
      } else {
        dom.listener.classList.add("is-static");
        timers.later(() => dom.listener.classList.remove("is-static"), 560);
        signal -= 1;
        combo = 0;
        wrongList.push(cur);
        button.classList.add("is-wrong");
        const right = Array.from(dom.options.querySelectorAll("[data-word]")).find((item) => item.dataset.word === cur.word);
        if (right) right.classList.add("is-correct");
        setFeedback(dom, `信号溜走了！目标是 ${cur.word} · ${cur.meaning}，下一段继续`, "bad");
        sound("wrong");
        hitFx(dom, "bad");
        syncHud();
        if (signal <= 0) {
          timers.later(() => finish(true), 1050);
        } else {
          timers.later(nextRound, 1250);
        }
      }
    }

    function nextRound() {
      index += 1;
      speechToken += 1;
      startRound();
    }

    function finish(failed) {
      locked = true;
      speechToken += 1;
      stopWave();
      if (speechOK) window.speechSynthesis.cancel();
      showResult(root, ctx, {
        failed,
        total,
        processed,
        correct: correctCount,
        maxCombo,
        score,
        wrongList,
        titles: { perfect: "所有指令清晰接收！", mixed: "信号接收完成，错词已标记", failed: "信号中断了" },
        againLabel: "再听一轮"
      });
    }

    dom.play.addEventListener("click", playWord);
    dom.options.addEventListener("click", (event) => {
      const button = event.target.closest("[data-word]");
      if (button) choose(button.dataset.word, button);
    });

    function onKey(event) {
      if (locked) return;
      const indexKey = Number(event.key);
      if (!indexKey || indexKey < 1 || indexKey > dom.options.children.length) return;
      if (!heard) {
        event.preventDefault();
        setFeedback(dom, "先播放并听清目标，信号才会解锁。", "neutral");
        return;
      }
      event.preventDefault();
      const button = dom.options.querySelectorAll("[data-word]")[indexKey - 1];
      if (button) choose(button.dataset.word, button);
    }

    syncHud();
    startRound();
    return {
      destroy() {
        timers.clear();
        stopWave();
        if (speechOK) window.speechSynthesis.cancel();
      },
      onKey
    };
  }

  /* =========================================================
     5 · 量子猫 · 叠加坍缩
     ========================================================= */

  function buildQuantum(root, ctx) {
    const timers = createTimers();
    const deck = shuffle(words());
    const total = deck.length;
    const shell = createShell(root, ctx, {
      id: "quantum",
      total,
      resource: { label: "相干层", attribute: "layer", count: 3 },
      feedback: "连续答对 3 次后，从下一题起得分双倍",
      body: `
        <div class="qm-stage" data-stage>
          <div class="qm-rings" aria-hidden="true"><i></i><i></i><i></i></div>
          <span class="qm-cat" aria-hidden="true">${mascot(entityOf("quantum"))}<i>量子观测者 · Q-01</i></span>
          <div class="qm-ask">
            <span>OBSERVE THE MEANING</span>
            <h2 class="qm-mean" data-meaning>—</h2>
            <p class="qm-round" data-round>SUPERPOSITION 01 / ${total}</p>
          </div>
          <div class="qm-cards">
            <button class="qm-card" type="button" data-card="0"><span data-word></span><em>STATE A · 按住稳定</em></button>
            <button class="qm-card" type="button" data-card="1"><span data-word></span><em>STATE B · 按住稳定</em></button>
          </div>
          <div class="qm-charge"><span>ENTANGLE</span><i data-charge></i><span data-charge-text>×1 · 已连击 0/3</span></div>
          <p class="qm-hint">按住状态直到相干环闭合 · 松开会回弹不扣层 · 键盘 1 / 2 也需持续按住</p>
        </div>
        <span class="qm-flash" data-flash aria-hidden="true"></span>`
    });

    const dom = {
      ...shell,
      stage: root.querySelector("[data-stage]"),
      meaning: root.querySelector("[data-meaning]"),
      round: root.querySelector("[data-round]"),
      cards: Array.from(root.querySelectorAll("[data-card]")),
      charge: root.querySelector("[data-charge]"),
      chargeText: root.querySelector("[data-charge-text]"),
      flash: root.querySelector("[data-flash]"),
      cat: root.querySelector(".qm-cat")
    };

    let index = 0;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let correctCount = 0;
    let processed = 0;
    let layers = 3;
    let locked = true;
    let cur = null;
    let holding = null;
    let holdRaf = 0;
    const wrongList = [];

    function charged() {
      return combo >= 3;
    }

    function syncHud() {
      syncShell(dom, { processed, score, combo, resource: layers });
      const stage = Math.min(3, combo);
      dom.charge.style.setProperty("--q", `${(stage / 3) * 100}%`);
      dom.chargeText.textContent = charged() ? "×2 · 下一题双倍已激活" : `×1 · 已连击 ${combo}/3`;
      dom.stage.classList.toggle("is-charged", charged());
    }

    function startRound() {
      if (index >= total) {
        finish(false);
        return;
      }
      cur = deck[index];
      setPace(dom, index, total);
      const pool = deck.filter((item) => item.word !== cur.word);
      let decoy;
      if (index < 5) {
        decoy = pool[rnd(pool.length)];
      } else {
        const similar = pool.filter((item) => item.word.length === cur.word.length || item.word[0] === cur.word[0]);
        const source = similar.length ? similar : pool;
        decoy = source[rnd(source.length)];
      }
      const wordsPair = Math.random() < 0.5 ? [cur, decoy] : [decoy, cur];
      dom.meaning.textContent = cur.meaning;
      dom.round.textContent = `SUPERPOSITION ${String(index + 1).padStart(2, "0")} / ${total}`;
      dom.cat.classList.remove("is-stable", "is-glitch");
      dom.cards.forEach((card, i) => {
        card.classList.remove("is-correct", "is-wrong", "is-gone", "is-holding", "is-waiting");
        card.style.setProperty("--hold", "0");
        card.disabled = false;
        const wordNode = card.querySelector("[data-word]");
        wordNode.textContent = wordsPair[i].word;
        wordNode.dataset.word = wordsPair[i].word;
        card.setAttribute("aria-label", `状态 ${i === 0 ? "A" : "B"}，${wordsPair[i].word}，按住稳定后观测`);
        card.querySelector("em").textContent = `STATE ${i === 0 ? "A" : "B"} · 按住稳定`;
      });
      locked = false;
      syncHud();
      setFeedback(dom, "选择一张叠加卡，按住直到光圈充满", "neutral");
      setQuest(
        dom,
        `按住稳定「${cur.meaning}」对应的叠加态`,
        `${PACES[dom.pace].name} · ${charged() ? "双倍坍缩已激活" : `再连续稳定 ${3 - combo} 次激活双倍`}`
      );
    }

    function observe(slot) {
      if (locked || !cur || !dom.cards[slot]) return;
      cancelQuantumHold(false);
      locked = true;
      processed += 1;
      dom.cards.forEach((item) => { item.disabled = true; });
      const card = dom.cards[slot];
      const word = card.querySelector("[data-word]").textContent;
      const isRight = word === cur.word;
      const wasCharged = charged();
      dom.flash.classList.remove("is-on");
      void dom.flash.offsetWidth;

      if (isRight) {
        dom.cat.classList.remove("is-glitch");
        dom.cat.classList.add("is-stable");
        const gain = Math.round(100 * multiplier(combo) * (wasCharged ? 2 : 1));
        score += gain;
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        correctCount += 1;
        card.classList.add("is-correct");
        card.querySelector("em").textContent = "STATE · 稳定坍缩";
        dom.cards[1 - slot].classList.add("is-gone");
        dom.flash.classList.add("is-on");
        sound("correct");
        popScore(dom, gain);
        burst(dom, 10);
        vibrate(12);
        cheer(dom, combo, correctCount);
        syncHud();
        setFeedback(dom, `${wasCharged ? "双倍坍缩！" : "稳定观测！"} ${cur.word} · ${cur.meaning} · +${gain}`, "good");
        timers.later(nextRound, 900);
      } else {
        dom.cat.classList.remove("is-stable");
        dom.cat.classList.add("is-glitch");
        layers -= 1;
        combo = 0;
        wrongList.push(cur);
        card.classList.add("is-wrong");
        card.querySelector("em").textContent = "STATE · 错误坍缩";
        const right = dom.cards.find((item) => item !== card);
        if (right) {
          right.classList.add("is-correct");
          right.querySelector("em").textContent = `正确答案 · ${cur.word}`;
        }
        sound("wrong");
        syncHud();
        hitFx(dom, "bad");
        setFeedback(dom, `发生退相干！${cur.word} 才是「${cur.meaning}」，已为你记录`, "bad");
        if (layers <= 0) {
          timers.later(() => finish(true), 1100);
        } else {
          timers.later(nextRound, 1200);
        }
      }
    }

    function nextRound() {
      index += 1;
      startRound();
    }

    function finish(failed) {
      locked = true;
      showResult(root, ctx, {
        failed,
        total,
        processed,
        correct: correctCount,
        maxCombo,
        score,
        wrongList,
        high: 2600,
        mid: 1500,
        titles: { perfect: "叠加态完美坍缩！", mixed: "观测完成，退相干词已记录", failed: "量子退相干了" },
        againLabel: "再次叠加"
      });
    }

    function cancelQuantumHold(showHint) {
      cancelAnimationFrame(holdRaf);
      holding = null;
      dom.cards.forEach((card, slot) => {
        card.classList.remove("is-holding", "is-waiting");
        card.style.setProperty("--hold", "0");
        if (!card.classList.contains("is-correct") && !card.classList.contains("is-wrong")) {
          card.querySelector("em").textContent = `STATE ${slot === 0 ? "A" : "B"} · 按住稳定`;
        }
      });
      if (showHint && !locked) setFeedback(dom, "观测中断，继续按住直到相干环闭合", "neutral");
    }

    function holdTick(now) {
      if (!holding || locked) return;
      const current = holding;
      const duration = [680, 900, 1120][dom.pace];
      const progress = Math.min(1, (now - current.started) / duration);
      current.card.style.setProperty("--hold", String(progress));
      if (progress >= 1) {
        const slot = current.slot;
        cancelQuantumHold(false);
        vibrate(8);
        observe(slot);
        return;
      }
      holdRaf = requestAnimationFrame(holdTick);
    }

    dom.cards.forEach((card, slot) => {
      card.addEventListener("pointerdown", (event) => {
        if (locked || event.button !== 0) return;
        cancelQuantumHold(false);
        holding = { card, slot, id: event.pointerId, started: performance.now() };
        card.setPointerCapture(event.pointerId);
        card.classList.add("is-holding");
        dom.cards[1 - slot].classList.add("is-waiting");
        card.querySelector("em").textContent = "稳定中 · 保持按住";
        holdRaf = requestAnimationFrame(holdTick);
        event.preventDefault();
      });
      card.addEventListener("pointerup", (event) => {
        if (!holding || holding.id !== event.pointerId) return;
        if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
        card.querySelector("em").textContent = `STATE ${slot === 0 ? "A" : "B"} · 按住稳定`;
        cancelQuantumHold(true);
      });
      card.addEventListener("pointercancel", () => cancelQuantumHold(false));
    });

    function onKey(event) {
      if (locked || event.repeat) return;
      let slot = event.key === "1" ? 0 : event.key === "2" ? 1 : -1;
      if ((event.key === " " || event.key === "Enter") && dom.cards.includes(document.activeElement)) {
        slot = dom.cards.indexOf(document.activeElement);
      }
      if (slot < 0) return;
      event.preventDefault();
      const card = dom.cards[slot];
      cancelQuantumHold(false);
      holding = { card, slot, id: `key-${event.key}`, started: performance.now(), key: event.key };
      card.classList.add("is-holding");
      dom.cards[1 - slot].classList.add("is-waiting");
      card.querySelector("em").textContent = "稳定中 · 持续按住按键";
      holdRaf = requestAnimationFrame(holdTick);
    }

    function onKeyUp(event) {
      if (!holding || holding.key !== event.key) return;
      cancelQuantumHold(true);
    }

    const onWindowBlur = () => cancelQuantumHold(false);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    syncHud();
    startRound();
    return {
      destroy() {
        timers.clear();
        cancelQuantumHold(false);
        document.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onWindowBlur);
      },
      onKey
    };
  }

  /* =========================================================
     生命周期 / 弹层焦点 / 背景隔离
     ========================================================= */

  const GAMES = {
    rocket: { build: buildRocket },
    sorter: { build: buildSorter },
    circuit: { build: buildCircuit },
    voice: { build: buildVoice },
    quantum: { build: buildQuantum }
  };

  function setBackgroundInert(value) {
    [document.querySelector(".page"), $id("gameOverlay")].forEach((node) => {
      if (node) node.inert = value;
    });
  }

  function launch(id, options) {
    const def = GAMES[id];
    const overlay = $id("miniOverlay");
    const mount = $id("miniMount");
    if (!def || !overlay || !mount) return;

    const returnFocus = (options && options.returnFocus) || (active && active.returnFocus) || document.activeElement;
    if (active) close({ restoreFocus: false });

    const entity = entityOf(id);
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("mini-open");
    setBackgroundInert(true);
    mount.innerHTML = "";

    const root = document.createElement("div");
    root.className = `mini-root mini-${id}`;
    mount.appendChild(root);

    const ctx = {
      id,
      entity,
      close: () => close(),
      restart: () => {
        const target = active ? active.returnFocus : returnFocus;
        close({ restoreFocus: false });
        launch(id, { returnFocus: target });
      }
    };

    const api = def.build(root, ctx) || {};
    active = { id, api, root, returnFocus };
    mount.focus({ preventScroll: true });
  }

  function close(options) {
    if (!active) return;
    const restoreFocus = !options || options.restoreFocus !== false;
    const returnFocus = active.returnFocus;
    try {
      if (active.api.destroy) active.api.destroy();
    } catch (error) {
      /* 清理失败不阻塞退出 */
    }
    active = null;

    const overlay = $id("miniOverlay");
    const mount = $id("miniMount");
    if (mount) mount.innerHTML = "";
    if (overlay) {
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
    }
    document.body.classList.remove("mini-open");
    setBackgroundInert(false);
    if (restoreFocus) {
      const target = returnFocus && returnFocus.isConnected ? returnFocus : $id("startGameBtn");
      if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
    }
  }

  function focusableNodes() {
    const mount = $id("miniMount");
    if (!mount) return [];
    return Array.from(mount.querySelectorAll('button, summary, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((node) => (
      !node.disabled && node.getAttribute("aria-disabled") !== "true" && !node.closest("[inert]") && node.getClientRects().length > 0
    ));
  }

  document.addEventListener("keydown", (event) => {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      const nodes = focusableNodes();
      if (!nodes.length) {
        event.preventDefault();
        $id("miniMount").focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement;
      if (!nodes.includes(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (active.api.onKey) active.api.onKey(event);
  });

  window.MiniGames = {
    launch,
    close,
    isOpen: () => !!active,
    activeId: () => (active ? active.id : null)
  };
})();

