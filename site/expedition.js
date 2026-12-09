(() => {
  "use strict";

  const api = () => window.WordLab || {};
  const q = (selector, root) => (root || document).querySelector(selector);
  const LOW_POWER = document.body.classList.contains("performance-lite");
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffled = (items) => {
    const out = (items || []).slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = rand(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  const MODES = {
    reactor: { name: "反应堆小子", skill: "EMP 脉冲", style: "在陨石雨中躲闪，判断信号舱落点并抢在撞击前截获。蓄满能量释放 EMP，清空危险并攻击首领。", color: "#b8f24a", kind: "signal" },
    rocket: { name: "火箭队长", skill: "助推冲刺", style: "在开放星域里自由飞行，按顺序追逐字母碎片拼出单词。没有固定选项轨道；走错字母会打乱拼写。", color: "#ff9a7a", kind: "spell" },
    sorter: { name: "分拣大师", skill: "时序减速", style: "货舱沿传送带横向驶来。读词、判断长度，在抵达闸门前把机械臂对准短词、中词或长词仓。", color: "#7dd3fc", kind: "sort" },
    circuit: { name: "电路精灵", skill: "节点校准", style: "点击旋转立体电路模块，把断开的能量路径接通。每个词都生成一块新的电路板；满能量时可校准一个错位节点。", color: "#ffd84d", kind: "signal" },
    voice: { name: "声波博士", skill: "声纳脉冲", style: "听取飞船播报的英文词，在移动声波回波中追踪正确的中文信标。用手指或键盘操纵声纳探针，不靠屏幕选答案。", color: "#c4b5fd", kind: "voice" },
    quantum: { name: "量子猫", skill: "切换维度", style: "驾驶探针穿梭于 EN 与中文双层世界。先触碰英文回声，再切换相位追上它的中文回声，完成一次双维回收。", color: "#f0abfc", kind: "quantum" }
  };

  const ROUTES = {
    patrol: { name: "科研巡航", desc: "护盾充足 · 适合首次体验", shields: 4, hazard: 0.88, score: 0.9 },
    rescue: { name: "紧急救援", desc: "标准护盾 · 奖励提高", shields: 3, hazard: 1, score: 1.25 },
    rift: { name: "深空裂隙", desc: "危险加速 · 高分挑战", shields: 2, hazard: 1.28, score: 1.8 }
  };

  let ui = null;
  let resizeObserver = null;
  let raf = 0;
  let lastFrame = 0;
  let selectedMode = "reactor";
  let selectedRoute = "patrol";
  let game = null;

  function findMode() {
    const chip = q('.game-chip[aria-pressed="true"]');
    const id = chip && chip.dataset.id;
    return MODES[id] ? id : "reactor";
  }

  function buildUI() {
    if (ui) return ui;
    const overlay = document.createElement("div");
    overlay.className = "expedition-overlay";
    overlay.id = "expeditionOverlay";
    overlay.hidden = true;
    overlay.innerHTML = [
      '<div class="ex-window" role="dialog" aria-modal="true" aria-labelledby="exTitle">',
        '<header class="ex-header">',
          '<div><p class="ex-eyebrow">WORD LAB · FIELD OPERATIONS</p><h1 id="exTitle" data-title>星环远征</h1></div>',
          '<button class="ex-exit" type="button" data-action="close">返回机库 <span aria-hidden="true">×</span></button>',
        '</header>',
        '<section class="ex-screen ex-brief" data-screen="brief">',
          '<div class="ex-brief-grid">',
            '<div class="ex-brief-main">',
              '<p class="ex-eyebrow">MISSION BRIEFING · 任务简报</p>',
              '<h2 data-mode-name>反应堆小子</h2>',
              '<p class="ex-style" data-mode-style></p>',
              '<div class="ex-mission-flow" data-flow><span>躲避陨石</span><i>→</i><span>截获信号</span><i>→</i><span>装配强化</span><i>→</i><span>击破守卫</span></div>',
              '<div class="ex-brief-note"><b>操作</b><span data-brief-controls>方向键 / A D 驾驶 · 手指拖动 · 空格释放技能</span></div>',
              '<div class="ex-brief-note"><b>任务</b><span>三波远征；前两波可选装备，最后一波击破首领。失误会损失护盾。</span></div>',
            '</div>',
            '<aside class="ex-contracts">',
              '<p class="ex-eyebrow">CHOOSE YOUR ROUTE · 选择航线</p>',
              '<button class="ex-route is-selected" type="button" data-route="patrol"><span class="ex-route-icon">◎</span><span><b>科研巡航</b><small>4 格护盾 · 新手友好</small></span><em>推荐</em></button>',
              '<button class="ex-route" type="button" data-route="rescue"><span class="ex-route-icon">↗</span><span><b>紧急救援</b><small>3 格护盾 · 得分 ×1.25</small></span></button>',
              '<button class="ex-route" type="button" data-route="rift"><span class="ex-route-icon">✦</span><span><b>深空裂隙</b><small>2 格护盾 · 得分 ×1.8</small></span></button>',
              '<button class="ex-launch" type="button" data-action="launch">启动远征 <span>→</span></button>',
            '</aside>',
          '</div>',
        '</section>',
        '<section class="ex-screen ex-play" data-screen="play" hidden>',
          '<div class="ex-hud">',
            '<div class="ex-hud-cell"><small>航段</small><strong data-wave>1 / 3</strong></div>',
            '<div class="ex-hud-cell ex-hud-goal"><small data-goal-label>回收信号</small><strong data-goal>0 / 4</strong></div>',
            '<div class="ex-hud-cell"><small>护盾</small><strong data-shields>♥♥♥♥</strong></div>',
            '<div class="ex-hud-cell"><small>能量</small><div class="ex-charge"><span data-charge-bar></span></div></div>',
            '<div class="ex-hud-cell"><small>得分</small><strong data-score>0</strong></div>',
            '<div class="ex-boss-hud" data-boss hidden><div><small>RIFT GUARDIAN</small><strong>裂隙守卫</strong></div><span><i data-boss-bar></i></span><b data-boss-text>6 / 6</b></div>',
          '</div>',
          '<div class="ex-target-strip"><div class="ex-target-copy"><small data-target-label>INTERCEPT</small><strong data-target>robot</strong><span data-target-hint>驾驶飞船截获对应信号舱</span></div><div class="ex-target-extra" data-extra></div></div>',
          '<div class="ex-stage-shell">',
            '<canvas class="ex-canvas" data-canvas aria-label="远征游戏场景"></canvas>',
            '<div class="ex-stage-label" data-stage-label>环形空间站 · 信号扫描中</div>',
            '<div class="ex-pause-curtain" data-pause hidden><div><b>远征已暂停</b><span>休息一下，再继续守护星环。</span><button type="button" data-action="resume">继续任务</button></div></div>',
            '<div class="ex-stage-flash" data-flash aria-live="polite"></div>',
          '</div>',
          '<div class="ex-controls">',
            '<div class="ex-control-hint"><span data-control-main>← → / A D 驾驶</span><span data-control-sub>按住画面也可移动</span></div>',
            '<div class="ex-control-actions">',
              '<button class="ex-skill" type="button" data-action="skill"><span>技能</span><b data-skill-label>EMP 脉冲</b><i data-skill-meter></i></button>',
              '<button class="ex-phase" type="button" data-action="phase" hidden>切换相位 <b data-phase>EN</b></button>',
              '<button class="ex-listen" type="button" data-action="listen" hidden>▶ 播放信标</button>',
              '<button class="ex-pause" type="button" data-action="pause">Ⅱ 暂停</button>',
            '</div>',
          '</div>',
        '</section>',
        '<section class="ex-screen ex-upgrade" data-screen="upgrade" hidden>',
          '<p class="ex-eyebrow">INTERMISSION · 航段整备</p>',
          '<h2 data-upgrade-title>第一波完成</h2>',
          '<p>选择一件装备，改变接下来的战斗方式。</p>',
          '<div class="ex-upgrade-cards" data-upgrades></div>',
        '</section>',
        '<section class="ex-screen ex-result" data-screen="result" hidden>',
          '<p class="ex-eyebrow" data-result-kicker>MISSION COMPLETE</p>',
          '<h2 data-result-title>星环安全了！</h2>',
          '<p class="ex-result-stars" data-stars>★★★</p>',
          '<p data-result-copy></p>',
          '<div class="ex-result-stats"><span>成功截获<strong data-result-captures>0</strong></span><span>最高连击<strong data-result-combo>0</strong></span><span>最终得分<strong data-result-score>0</strong></span></div>',
          '<div class="ex-result-words"><small>本次回收的词汇</small><div data-result-words></div></div>',
          '<div class="ex-result-actions"><button class="ex-launch" type="button" data-action="again">再来一趟 →</button><button class="ex-secondary" type="button" data-action="close">返回机库</button></div>',
        '</section>',
      '</div>'
    ].join("");
    document.body.appendChild(overlay);

    ui = {
      overlay: overlay,
      canvas: q("[data-canvas]", overlay),
      ctx: null,
      screens: Array.from(overlay.querySelectorAll("[data-screen]")),
      title: q("[data-title]", overlay),
      modeName: q("[data-mode-name]", overlay),
      modeStyle: q("[data-mode-style]", overlay),
      missionFlow: q("[data-flow]", overlay),
      briefControls: q("[data-brief-controls]", overlay),
      routeButtons: Array.from(overlay.querySelectorAll("[data-route]")),
      wave: q("[data-wave]", overlay),
      goalLabel: q("[data-goal-label]", overlay),
      goal: q("[data-goal]", overlay),
      shields: q("[data-shields]", overlay),
      chargeBar: q("[data-charge-bar]", overlay),
      score: q("[data-score]", overlay),
      boss: q("[data-boss]", overlay),
      bossBar: q("[data-boss-bar]", overlay),
      bossText: q("[data-boss-text]", overlay),
      targetLabel: q("[data-target-label]", overlay),
      target: q("[data-target]", overlay),
      targetHint: q("[data-target-hint]", overlay),
      extra: q("[data-extra]", overlay),
      stageLabel: q("[data-stage-label]", overlay),
      controlMain: q("[data-control-main]", overlay),
      controlSub: q("[data-control-sub]", overlay),
      pause: q("[data-pause]", overlay),
      flash: q("[data-flash]", overlay),
      skill: q('[data-action="skill"]', overlay),
      skillLabel: q("[data-skill-label]", overlay),
      skillMeter: q("[data-skill-meter]", overlay),
      phaseButton: q('[data-action="phase"]', overlay),
      phaseText: q("[data-phase]", overlay),
      listenButton: q('[data-action="listen"]', overlay),
      upgrades: q("[data-upgrades]", overlay),
      upgradeTitle: q("[data-upgrade-title]", overlay),
      resultKicker: q("[data-result-kicker]", overlay),
      resultTitle: q("[data-result-title]", overlay),
      resultCopy: q("[data-result-copy]", overlay),
      resultStars: q("[data-stars]", overlay),
      resultCaptures: q("[data-result-captures]", overlay),
      resultCombo: q("[data-result-combo]", overlay),
      resultScore: q("[data-result-score]", overlay),
      resultWords: q("[data-result-words]", overlay)
    };
    ui.ctx = ui.canvas.getContext("2d", { alpha: false });

    overlay.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp);
    ui.canvas.addEventListener("pointerdown", handlePointerDown);
    ui.canvas.addEventListener("pointermove", handlePointerMove);
    ui.canvas.addEventListener("pointerup", handlePointerUp);
    ui.canvas.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resizeCanvas);
      resizeObserver.observe(ui.canvas.parentElement);
    }
    resizeCanvas();
    return ui;
  }

  function showScreen(name) {
    buildUI();
    ui.screens.forEach((screen) => { screen.hidden = screen.dataset.screen !== name; });
  }

  function openBriefing() {
    selectedMode = findMode();
    const routeChoice = q(".mode-option.is-active");
    selectedRoute = routeChoice && routeChoice.dataset.mode === "overclock"
      ? "rift"
      : routeChoice && routeChoice.dataset.mode === "cruise"
        ? "rescue"
        : "patrol";
    const mode = MODES[selectedMode];
    buildUI();
    ui.overlay.hidden = false;
    ui.overlay.setAttribute("aria-hidden", "false");
    ui.overlay.dataset.mode = selectedMode;
    ui.overlay.style.setProperty("--ex-accent", mode.color);
    ui.title.textContent = "星环远征";
    ui.modeName.textContent = mode.name;
    ui.modeStyle.textContent = mode.style;
    const briefFlows = {
      reactor: ["躲避陨石", "截获信号", "构筑护盾", "击破守卫"],
      rocket: ["自由飞行", "按序拼词", "装配助推", "冲击守卫"],
      sorter: ["读取词长", "校准料仓", "及时入库", "稳定生产"],
      circuit: ["旋转模块", "接通电路", "校准节点", "电弧破敌"],
      voice: ["播放播报", "追踪回波", "锁定信标", "声纳压制"],
      quantum: ["切入 EN", "收集词语", "切换中文", "闭合双界"]
    }[selectedMode];
    ui.missionFlow.innerHTML = briefFlows.map((label, index) => (index ? "<i>→</i>" : "") + "<span>" + label + "</span>").join("");
    ui.briefControls.textContent = {
      reactor: "方向键 / A D 移动 · 手指拖动 · 空格释放 EMP",
      rocket: "方向键 / WASD 自由飞行 · 手指拖动 · 空格助推",
      sorter: "↑ ↓ / W S 调整机械臂 · 手指拖至上、中、下料仓",
      circuit: "点击 / 触摸错位模块旋转 · 满能量时可校准一个节点",
      voice: "先播放英文播报 · 方向键 / WASD 或手指拖动探针",
      quantum: "方向键 / WASD 飞行 · 空格或按钮切换相位"
    }[selectedMode];
    ui.routeButtons.forEach((button) => button.classList.toggle("is-selected", button.dataset.route === selectedRoute));
    showScreen("brief");
    document.body.classList.add("expedition-open");
    const launch = q('[data-action="launch"]', ui.overlay);
    if (launch) launch.focus({ preventScroll: true });
    if (api().playSound) api().playSound("select");
  }

  function makeState() {
    const route = ROUTES[selectedRoute];
    const mode = MODES[selectedMode];
    const deck = shuffled(api().GAME_WORDS || []);
    return {
      active: true,
      paused: false,
      modeId: selectedMode,
      routeId: selectedRoute,
      route: route,
      mode: mode,
      deck: deck.length ? deck : [{ word: "robot", meaning: "机器人", phonetic: "" }],
      wordIndex: 0,
      current: null,
      spellPos: 0,
      row: null,
      rowDelay: 0.65,
      hazards: [],
      particles: [],
      stars: Array.from({ length: 46 }, (_, i) => ({ x: ((i * 73) % 997) / 997, y: ((i * 137) % 991) / 991, s: 0.7 + (i % 4) * 0.35, v: 10 + (i % 5) * 6 })),
      width: 0,
      height: 0,
      time: 0,
      elapsed: 0,
      player: { x: 0, targetX: 0, y: 0, targetY: 0, speed: 360 },
      keys: { left: false, right: false, up: false, down: false },
      pointerDown: false,
      shields: route.shields,
      maxShields: route.shields,
      score: 0,
      captures: 0,
      combo: 0,
      maxCombo: 0,
      charge: 0,
      wave: 1,
      clearedInWave: 0,
      waveGoal: mode.kind === "spell" ? 3 : 4,
      bossHp: 6,
      bossMax: 6,
      bossReady: false,
      invulnerable: 0,
      abilityTime: 0,
      slowTime: 0,
      chargeCost: 50,
      upgrade: { speed: 0, safety: 0, bonus: 0 },
      hits: [],
      spoken: false,
      phase: 0,
      lastHudAt: 0,
      wordsCaught: [],
      orbs: [],
      beacons: [],
      circuit: null,
      circuitClock: 0,
      sortWord: null,
      quantumCore: null,
      quantumStep: 0,
      hazardsNext: 1.8,
      spawnJitter: 0
    };
  }

  function startRun() {
    const mode = MODES[selectedMode] ? MODES[selectedMode] : MODES.reactor;
    game = makeState();
    game.player.x = 0;
    game.player.targetX = 0;
    ui.overlay.dataset.mode = selectedMode;
    ui.overlay.style.setProperty("--ex-accent", mode.color);
    ui.pause.hidden = true;
    ui.phaseButton.hidden = mode.kind !== "quantum";
    ui.listenButton.hidden = mode.kind !== "voice";
    ui.skill.hidden = mode.kind === "quantum";
    ui.skillLabel.textContent = mode.skill;
    ui.resultWords.innerHTML = "";
    ui.boss.hidden = true;
    showScreen("play");
    document.body.classList.add("expedition-open");
    setQuestion();
    resizeCanvas();
    prepareModeObjects();
    updateHud(true);
    flash("第一航段已开启");
    playSound("levelStart");
    lastFrame = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function setQuestion() {
    if (!game || !game.deck.length) return;
    game.current = game.deck[game.wordIndex % game.deck.length];
    game.spellPos = 0;
    game.spoken = false;
    game.orbs = [];
    game.beacons = [];
    game.circuit = null;
    game.sortWord = null;
    game.quantumCore = null;
    const cur = game.current;
    const kind = game.mode.kind;
    if (kind === "sort") {
      ui.targetLabel.textContent = "SORTING BAY · 分拣航道";
      ui.target.textContent = cur.word;
      ui.targetHint.textContent = "判断单词长度，在货舱抵达闸门前对准正确仓位";
      ui.goalLabel.textContent = "完成分拣";
      ui.stageLabel.textContent = "横向传送带 · 把机械臂对准正确料仓";
      ui.extra.textContent = "短词 ≤ 4 字母　中词 5–6 字母　长词 ≥ 7 字母";
      ui.controlMain.textContent = "↑ ↓ / W S 对准分拣仓";
      ui.controlSub.textContent = "触屏拖到上 / 中 / 下料仓";
    } else if (kind === "spell") {
      ui.targetLabel.textContent = "SPELLING RUN · 字母回收";
      ui.target.textContent = new Array(cur.word.length + 1).join("＿");
      ui.targetHint.textContent = "自由飞行追逐下一个字母，按顺序完成拼写";
      ui.goalLabel.textContent = "完成拼写";
      ui.stageLabel.textContent = "开放星域 · 字母碎片正在漂流";
      ui.extra.textContent = cur.meaning;
      ui.controlMain.textContent = "方向键 / WASD 自由飞行";
      ui.controlSub.textContent = "在画面中拖动追逐字母";
    } else if (kind === "voice") {
      ui.targetLabel.textContent = "AUDIO BEACON · 声音信标";
      ui.target.textContent = "准备接收";
      ui.targetHint.textContent = "播放英文播报，追上对应的中文声波回波";
      ui.goalLabel.textContent = "成功锁定";
      ui.stageLabel.textContent = "声纳室 · 追踪脉冲回波";
      ui.extra.textContent = "点击播放语音，然后拖动探针追踪正确回波";
      ui.controlMain.textContent = "方向键 / WASD 操纵声纳探针";
      ui.controlSub.textContent = "拖动探针追上对应的中文回波";
      ui.listenButton.textContent = game.spoken ? "↻ 重播信标" : "▶ 播放信标";
    } else if (kind === "quantum") {
      setQuantumQuestion();
      ui.goalLabel.textContent = "稳定量子";
      ui.stageLabel.textContent = "双层星域 · 先收 EN，再切换中文回声";
      ui.controlMain.textContent = "方向键 / WASD 驾驶 · 空格切换维度";
      ui.controlSub.textContent = "先收英文回声，再收中文回声";
    } else {
      ui.targetLabel.textContent = game.modeId === "circuit" ? "CIRCUIT FORGE · 电路校准" : "SIGNAL LOCK · 锁定信号";
      ui.target.textContent = cur.word;
      ui.targetHint.textContent = game.modeId === "circuit" ? "点击旋转模块，让能量从左侧核心接通右侧出口" : "驾驶飞船截获与目标词匹配的释义信号舱";
      ui.goalLabel.textContent = game.modeId === "circuit" ? "接通节点" : "回收信号";
      ui.stageLabel.textContent = game.modeId === "circuit" ? "触控电路板 · 旋转每块立体模块" : "环形空间站 · 信号扫描中";
      ui.extra.textContent = game.modeId === "circuit" ? cur.meaning : (cur.phonetic || "保持机动，避开碎石");
      ui.controlMain.textContent = game.modeId === "circuit" ? "点击 / 触摸电路模块旋转" : "← → / A D 驾驶飞船";
      ui.controlSub.textContent = game.modeId === "circuit" ? "接通左侧核心与右侧出口" : "拖动飞船躲开陨石并截获信号";
    }
    game.rowDelay = Math.min(game.rowDelay, 0.5);
    prepareModeObjects();
  }

  function setQuantumQuestion() {
    if (!game || !game.current) return;
    const englishPhase = game.phase === 0;
    ui.targetLabel.textContent = game.quantumStep === 0 ? "TWIN ECHO · 第一层回声" : "TWIN ECHO · 第二层回声";
    ui.target.textContent = game.current.word;
    ui.targetHint.textContent = game.quantumStep === 0 ? "在 EN 相位触碰英文回声，随后切换到中文相位" : "英文回声已收集 · 切换到中文相位追上释义回声";
    ui.extra.textContent = game.quantumStep === 0 ? "EN 回声 · " + game.current.word : "中文回声 · " + game.current.meaning;
    ui.phaseText.textContent = englishPhase ? "EN" : "中文";
  }

  function prepareModeObjects() {
    if (!game || !game.width || !game.height) return;
    if (game.modeId === "rocket") createRocketOrbs();
    if (game.modeId === "voice") createVoiceBeacons();
    if (game.modeId === "circuit") createCircuit();
    if (game.modeId === "sorter" && !game.sortWord) game.sortWord = { x: -60, lane: wordBin(game.current.word) };
    if (game.modeId === "quantum" && !game.quantumCore) createQuantumCore();
  }

  function createRocketOrbs() {
    if (!game || !game.current || !game.width || !game.height) return;
    const expected = game.current.word.charAt(game.spellPos).toUpperCase();
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const values = [expected];
    while (values.length < 5) {
      const letter = letters.charAt(rand(letters.length));
      if (values.indexOf(letter) < 0) values.push(letter);
    }
    const padX = Math.min(58, game.width * 0.14);
    const padY = Math.min(58, game.height * 0.16);
    game.orbs = shuffled(values).map((letter, i) => ({
      value: letter,
      correct: letter === expected,
      x: clamp(game.width * .5 + Math.cos((Math.PI * 2 * i) / values.length + .35) * Math.min(game.width, game.height) * .31, padX, game.width - padX),
      y: clamp(game.height * .5 + Math.sin((Math.PI * 2 * i) / values.length + .35) * Math.min(game.width, game.height) * .31, padY, game.height - padY),
      vx: (Math.random() - 0.5) * 22,
      vy: (Math.random() - 0.5) * 22,
      phase: Math.random() * Math.PI * 2,
      r: i === 0 ? 23 : 18
    }));
  }

  function createVoiceBeacons() {
    if (!game || !game.current || !game.width || !game.height) return;
    const decoys = randomDecoyWords(3, game.current.word);
    const options = shuffled([game.current].concat(decoys));
    const minX = Math.min(76, game.width * 0.2);
    const maxX = Math.max(minX + 30, game.width - minX);
    const minY = Math.min(70, game.height * 0.22);
    const maxY = Math.max(minY + 30, game.height - minY);
    game.beacons = options.map((item, i) => {
      const angle = (Math.PI * 2 * i) / options.length + Math.random() * 0.6;
      const speed = (18 + Math.random() * 22) * game.route.hazard;
      return { word: item.word, meaning: item.meaning, correct: item.word === game.current.word,
        x: clamp(game.width * (i % 2 ? .74 : .26) + (Math.random() - .5) * game.width * .1, minX, maxX),
        y: clamp(game.height * (i > 1 ? .72 : .3) + (Math.random() - .5) * game.height * .1, minY, maxY),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, pulse: Math.random() * 6, r: 31 };
    });
  }

  function circuitPorts(tile) {
    return tile.base.map((dir) => (dir + tile.turn) % 4);
  }

  function createCircuit() {
    if (!game || !game.width || !game.height) return;
    const path = [[0, 1], [1, 1], [1, 0], [2, 0], [2, 1], [3, 1]];
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const board = Array.from({ length: 3 }, (_, row) => Array.from({ length: 4 }, (_, col) => ({ row, col, base: [], turn: 0, active: false, solution: 0 })));
    path.forEach(([col, row], index) => {
      const ports = [];
      if (index === 0) ports.push(3);
      if (index === path.length - 1) ports.push(1);
      const prev = path[index - 1];
      const next = path[index + 1];
      [[prev, true], [next, false]].forEach(([other]) => {
        if (!other) return;
        const dx = other[0] - col, dy = other[1] - row;
        ports.push(dirs.findIndex((dir) => dir[0] === dx && dir[1] === dy));
      });
      const tile = board[row][col];
      tile.base = ports;
      tile.active = true;
      tile.solution = 0;
      tile.turn = 1 + rand(3);
    });
    game.circuit = board;
    game.circuitClock = 44 / game.route.hazard;
  }

  function circuitConnected() {
    if (!game || !game.circuit) return false;
    const queue = [[0, 1]], seen = new Set(["0,1"]);
    while (queue.length) {
      const [col, row] = queue.shift();
      const tile = game.circuit[row] && game.circuit[row][col];
      if (!tile) continue;
      const ports = circuitPorts(tile);
      if (col === 3 && row === 1 && ports.includes(1)) return true;
      ports.forEach((dir) => {
        const dc = [0, 1, 0, -1][dir], dr = [-1, 0, 1, 0][dir];
        const nc = col + dc, nr = row + dr;
        const next = game.circuit[nr] && game.circuit[nr][nc];
        if (!next || !next.active || !circuitPorts(next).includes((dir + 2) % 4)) return;
        const key = nc + "," + nr;
        if (!seen.has(key)) { seen.add(key); queue.push([nc, nr]); }
      });
    }
    return false;
  }

  function createQuantumCore() {
    if (!game || !game.width || !game.height || !game.current) return;
    const margin = 38;
    const mid = game.width / 2;
    const minX = game.quantumStep === 0 ? margin : mid + margin / 2;
    const maxX = game.quantumStep === 0 ? Math.max(minX + 20, mid - margin / 2) : game.width - margin;
    game.quantumCore = { x: minX + Math.random() * Math.max(20, maxX - minX),
      y: margin + Math.random() * Math.max(20, game.height - margin * 2), phase: game.quantumStep === 0 ? 0 : 1,
      vx: (Math.random() - 0.5) * 44 * game.route.hazard, vy: (Math.random() - 0.5) * 44 * game.route.hazard, pulse: 0 };
  }

  function nextQuestion() {
    game.wordIndex += 1;
    game.current = game.deck[game.wordIndex % game.deck.length];
    game.spellPos = 0;
    game.phase = 0;
    game.quantumStep = 0;
    game.quantumCore = null;
    setQuestion();
  }

  function laneX(lane) {
    return game.width * (lane === 0 ? 0.2 : lane === 1 ? 0.5 : 0.8);
  }

  function randomDecoyWords(count, excludeWord) {
    const list = shuffled(game.deck.filter((item) => item.word !== excludeWord));
    return list.slice(0, count);
  }

  function createRow() {
    const kind = game.mode.kind;
    const row = { y: -40, resolved: false, mode: kind, tokens: [], correctLane: 1 };
    if (kind === "sort") {
      const wordLength = game.current.word.replace(/[^a-z]/gi, "").length;
      row.correctLane = wordLength <= 4 ? 0 : wordLength <= 6 ? 1 : 2;
      row.tokens = [{ lane: 1, correct: true, word: game.current.word, meaning: game.current.meaning, value: game.current.word }];
    } else if (kind === "spell") {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const expected = game.current.word.charAt(game.spellPos).toUpperCase();
      const decoys = [];
      while (decoys.length < 2) {
        const c = letters.charAt(rand(letters.length));
        if (c !== expected && decoys.indexOf(c) < 0) decoys.push(c);
      }
      const values = shuffled([expected].concat(decoys));
      row.tokens = values.map((value, lane) => ({ lane: lane, correct: value === expected, word: value, meaning: value, value: value }));
    } else if (kind === "voice") {
      const decoys = randomDecoyWords(2, game.current.word);
      const choices = shuffled([game.current].concat(decoys));
      row.tokens = choices.map((item, lane) => ({ lane: lane, correct: item.word === game.current.word, word: item.word, meaning: item.meaning, value: item.word }));
    } else {
      const decoys = randomDecoyWords(2, game.current.word);
      const choices = shuffled([game.current].concat(decoys));
      row.tokens = choices.map((item, lane) => ({ lane: lane, correct: item.word === game.current.word, word: item.word, meaning: item.meaning, value: item.meaning }));
    }
    return row;
  }

  function frame(ts) {
    if (!game || !game.active || game.paused || document.hidden) {
      raf = 0;
      return;
    }
    if (lastFrame && ts - lastFrame < (LOW_POWER ? 34 : 24)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    if (!lastFrame) lastFrame = ts;
    const dt = Math.min(0.045, (ts - lastFrame) / 1000);
    lastFrame = ts;
    update(dt);
    draw();
    if (ts - game.lastHudAt > 160) {
      updateHud(false);
      game.lastHudAt = ts;
    }
    raf = requestAnimationFrame(frame);
  }

  function update(dt) {
    game.time += dt;
    game.elapsed += dt;
    game.invulnerable = Math.max(0, game.invulnerable - dt);
    game.abilityTime = Math.max(0, game.abilityTime - dt);
    game.slowTime = Math.max(0, game.slowTime - dt);
    const p = game.player;
    if (game.modeId === "rocket") { updateRocket(dt); return; }
    if (game.modeId === "sorter") { updateSorter(dt); return; }
    if (game.modeId === "circuit") { updateCircuit(dt); return; }
    if (game.modeId === "voice") { updateVoice(dt); return; }
    if (game.modeId === "quantum") { updateQuantum(dt); return; }
    const moveSpeed = p.speed * (1 + game.upgrade.speed) * (game.modeId === "rocket" && game.abilityTime > 0 ? 1.8 : 1);
    if (game.keys.left) p.targetX -= moveSpeed * dt;
    if (game.keys.right) p.targetX += moveSpeed * dt;
    p.targetX = clamp(p.targetX, 30, game.width - 30);
    const dx = p.targetX - p.x;
    p.x += clamp(dx, -moveSpeed * dt, moveSpeed * dt);
    p.y = game.height - 62;

    const slowFactor = game.slowTime > 0 ? 0.38 : 1;
    if (game.row) {
      game.row.y += (112 + game.wave * 14) * game.route.hazard * slowFactor * dt;
      const collisionY = p.y - 12;
      if (!game.row.resolved && game.row.y >= collisionY) {
        const lane = nearestLane(p.x);
        if (game.row.mode === "sort") {
          const binDistance = Math.abs(laneX(game.row.correctLane) - p.x);
          if (binDistance <= game.width * (0.16 + game.upgrade.safety)) resolveRow(true);
          else resolveRow(false, "分拣仓错误");
        } else {
          let token = game.row.tokens.find((item) => item.lane === lane);
          if ((!token || !token.correct) && game.upgrade.safety > 0) {
            const assistRange = game.width * game.upgrade.safety;
            const assisted = game.row.tokens.find((item) => item.correct && Math.abs(laneX(item.lane) - p.x) <= assistRange);
            if (assisted) token = assisted;
          }
          if (token) resolveRow(token.correct, token.correct ? "" : "信号舱识别错误");
          else resolveRow(false, "错过了信号舱");
        }
      }
      if (game.row && game.row.y > p.y + 35) {
        const missed = game.row.mode === "sort" || game.row.tokens.some((item) => item.correct);
        if (missed) resolveRow(false, "目标穿过了航道");
        else game.row = null;
      }
    } else {
      game.rowDelay -= dt;
      if (game.rowDelay <= 0) game.row = createRow();
    }

    game.hazardsNext -= dt;
    if (game.hazardsNext <= 0) {
      spawnHazard();
      game.hazardsNext = Math.max(0.7, (game.bossReady ? 1.05 : 1.8 - game.wave * 0.17) / game.route.hazard) * (0.78 + Math.random() * 0.55);
    }
    game.hazards.forEach((hazard) => {
      hazard.y += hazard.speed * slowFactor * dt;
      hazard.spin += dt * 1.2;
      if (!hazard.hit && game.invulnerable <= 0 && hazard.y > p.y - 19 && hazard.y < p.y + 20 && Math.abs(hazard.x - p.x) < 26) {
        hazard.hit = true;
        damage("陨石撞击");
      }
    });
    game.hazards = game.hazards.filter((hazard) => hazard.y < game.height + 40 && !hazard.hit);
    game.particles.forEach((particle) => {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
    });
    game.particles = game.particles.filter((particle) => particle.life > 0);
  }

  function moveArenaPlayer(dt, options) {
    const p = game.player;
    const opts = options || {};
    const speed = p.speed * (1 + game.upgrade.speed) * (game.abilityTime > 0 ? 1.55 : 1);
    if (game.keys.left) p.targetX -= speed * dt;
    if (game.keys.right) p.targetX += speed * dt;
    if (game.keys.up) p.targetY -= speed * dt;
    if (game.keys.down) p.targetY += speed * dt;
    if (opts.fixedX !== undefined) p.targetX = opts.fixedX;
    p.targetX = clamp(p.targetX, opts.minX || 26, opts.maxX || game.width - 26);
    p.targetY = clamp(p.targetY, opts.minY || 28, opts.maxY || game.height - 28);
    const follow = Math.min(1, dt * (opts.follow || 8));
    p.x += (p.targetX - p.x) * follow;
    p.y += (p.targetY - p.y) * follow;
  }

  function updateParticles(dt) {
    game.particles.forEach((particle) => {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
    });
    game.particles = game.particles.filter((particle) => particle.life > 0);
  }

  function triggerArcadeHit(correct, reason) {
    if (!game || !game.active || game.row) return;
    game.row = { mode: game.mode.kind, resolved: false, tokens: [], y: 0 };
    resolveRow(correct, reason);
  }

  function updateRocket(dt) {
    const p = game.player;
    moveArenaPlayer(dt, { follow: 5 });
    if (!game.orbs.length) createRocketOrbs();
    game.orbs.forEach((orb) => {
      orb.phase += dt * 2;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 34 || orb.x > game.width - 34) orb.vx *= -1;
      if (orb.y < 38 || orb.y > game.height - 34) orb.vy *= -1;
      orb.x = clamp(orb.x, 34, game.width - 34);
      orb.y = clamp(orb.y, 38, game.height - 34);
    });
    const hit = game.orbs.find((orb) => Math.hypot(orb.x - p.x, orb.y - p.y) < orb.r + 15);
    if (hit) {
      game.orbs = [];
      triggerArcadeHit(hit.correct, hit.correct ? "" : "字母错误 · 拼写路线重置");
    }
    updateParticles(dt);
  }

  function nearestVerticalLane(y) {
    const centers = [game.height * 0.24, game.height * 0.5, game.height * 0.76];
    let nearest = 0;
    centers.forEach((center, index) => { if (Math.abs(center - y) < Math.abs(centers[nearest] - y)) nearest = index; });
    return nearest;
  }

  function updateSorter(dt) {
    const gateX = game.width * 0.77;
    moveArenaPlayer(dt, { fixedX: gateX, minX: gateX, maxX: gateX, follow: 10, minY: 48, maxY: game.height - 42 });
    if (!game.sortWord) game.sortWord = { x: -55, lane: wordBin(game.current.word) };
    game.sortWord.x += (108 + game.wave * 13) * game.route.hazard * (game.slowTime > 0 ? 0.42 : 1) * dt;
    if (game.sortWord.x >= gateX) {
      const correct = nearestVerticalLane(game.player.y) === game.sortWord.lane;
      game.sortWord = null;
      triggerArcadeHit(correct, "分拣闸门错位 · 货舱未能入仓");
    }
    updateParticles(dt);
  }

  function wordBin(word) {
    const length = String(word || "").replace(/[^a-z]/gi, "").length;
    return length <= 4 ? 0 : length <= 6 ? 1 : 2;
  }

  function updateCircuit(dt) {
    game.circuitClock = Math.max(0, game.circuitClock - dt);
    if (game.circuitClock <= 0) {
      createCircuit();
      damage("电路过载 · 模块重新洗牌");
    }
    updateParticles(dt);
  }

  function updateVoice(dt) {
    const p = game.player;
    moveArenaPlayer(dt, { follow: 8 });
    const minX = Math.min(76, game.width * 0.2), maxX = game.width - minX;
    const minY = Math.min(70, game.height * 0.22), maxY = game.height - minY;
    const beaconSpeed = game.slowTime > 0 ? .34 : 1;
    game.beacons.forEach((beacon) => {
      beacon.pulse += dt * 3;
      beacon.x += beacon.vx * dt * beaconSpeed;
      beacon.y += beacon.vy * dt * beaconSpeed;
      if (beacon.x < minX || beacon.x > maxX) beacon.vx *= -1;
      if (beacon.y < minY || beacon.y > maxY) beacon.vy *= -1;
      beacon.x = clamp(beacon.x, minX, maxX);
      beacon.y = clamp(beacon.y, minY, maxY);
    });
    const hit = game.beacons.find((beacon) => Math.hypot(beacon.x - p.x, beacon.y - p.y) < beacon.r + 8);
    if (hit) triggerArcadeHit(hit.correct, hit.correct ? "" : "追错声波 · 信标逸散");
    updateParticles(dt);
  }

  function updateQuantum(dt) {
    const p = game.player;
    moveArenaPlayer(dt, { follow: 7 });
    if (!game.quantumCore) createQuantumCore();
    const core = game.quantumCore;
    if (core) {
      core.pulse += dt * 3;
      core.x += core.vx * dt;
      core.y += core.vy * dt;
      const mid = game.width / 2;
      const minX = core.phase === 0 ? 24 : mid + 12;
      const maxX = core.phase === 0 ? Math.max(minX + 20, mid - 12) : game.width - 24;
      if (core.x < minX || core.x > maxX) core.vx *= -1;
      if (core.y < 42 || core.y > game.height - 42) core.vy *= -1;
      core.x = clamp(core.x, minX, maxX);
      core.y = clamp(core.y, 42, game.height - 42);
      if (Math.hypot(core.x - p.x, core.y - p.y) < 36 && game.phase === core.phase) {
        game.quantumCore = null;
        triggerArcadeHit(true, "");
      }
    }
    updateParticles(dt);
  }

  function nearestLane(x) {
    let nearest = 0;
    let dist = Infinity;
    for (let i = 0; i < 3; i += 1) {
      const next = Math.abs(laneX(i) - x);
      if (next < dist) { dist = next; nearest = i; }
    }
    return nearest;
  }

  function spawnHazard() {
    const lane = rand(3);
    game.hazards.push({
      x: laneX(lane) + (Math.random() - 0.5) * Math.min(32, game.width * 0.04),
      y: -18,
      r: 8 + Math.random() * 7,
      speed: (86 + Math.random() * 38 + game.wave * 12) * game.route.hazard,
      spin: Math.random() * 6,
      hit: false
    });
  }

  function resolveRow(correct, reason) {
    if (!game || !game.row || game.row.resolved) return;
    const row = game.row;
    row.resolved = true;
    game.row = null;
    if (!correct) {
      game.combo = 0;
      if (game.mode.kind === "spell") game.spellPos = 0;
      if (game.mode.kind === "quantum") game.phase = 1 - game.phase;
      setQuestion();
      damage(reason || "信号未能回收");
      game.rowDelay = 0.48;
      updateHud(true);
      return;
    }

    game.combo += 1;
    game.maxCombo = Math.max(game.maxCombo, game.combo);
    const base = 90 + Math.min(120, game.combo * 12) + game.upgrade.bonus;
    game.score += Math.round(base * game.route.score);
    game.captures += 1;
    game.charge = Math.min(100, game.charge + (game.modeId === "circuit" ? 23 : 17));
    if (game.modeId === "circuit" && game.combo % 3 === 0) clearHazards(false);
    game.invulnerable = Math.max(game.invulnerable, 0.22);
    game.hits.push({ x: game.player.x, y: game.player.y - 18, life: 0.42 });
    if (game.wordsCaught.indexOf(game.current.word) < 0) game.wordsCaught.push(game.current.word);
    particles(game.player.x, game.player.y - 8, game.mode.color, 11);
    if (api().playSound) api().playSound(game.combo > 1 ? "correctCombo" : "correct");

    if (game.mode.kind === "spell") {
      game.spellPos += 1;
      const word = game.current.word;
      if (game.spellPos >= word.length) {
        completeCargo();
        nextQuestion();
      } else {
        ui.target.textContent = word.slice(0, game.spellPos).toUpperCase() + new Array(word.length - game.spellPos + 1).join("＿");
        ui.extra.textContent = game.current.meaning + " · " + word.toUpperCase().slice(0, game.spellPos) + " / " + word.length;
      }
    } else if (game.modeId === "quantum" && game.quantumStep === 0) {
      game.quantumStep = 1;
      game.phase = 1;
      createQuantumCore();
      setQuantumQuestion();
      flash("英文回声已收集 · 切换维度，追上中文回声");
    } else {
      completeCargo();
      nextQuestion();
    }
    game.rowDelay = 0.7;
    updateHud(true);
  }

  function completeCargo() {
    game.clearedInWave += 1;
    if (game.wave === 3 && game.bossReady) {
      const damage = game.modeId === "circuit" && game.combo >= 3 ? 2 : 1;
      game.bossHp = Math.max(0, game.bossHp - damage);
      flash(damage > 1 ? "电网连锁！首领受到重创" : "命中首领 · 护盾正在瓦解");
      if (game.bossHp <= 0) {
        endRun(true);
        return;
      }
    } else if (game.clearedInWave >= game.waveGoal) {
      if (game.wave < 3) openUpgrade();
      else {
        game.wave = 3;
        game.bossReady = true;
        game.bossHp = game.bossMax;
        game.clearedInWave = 0;
        ui.boss.hidden = false;
        ui.goalLabel.textContent = "首领耐久";
        flash("裂隙守卫出现！截获目标信号，攻击首领");
      }
    }
    updateHud(true);
  }

  function damage(reason) {
    if (!game || game.invulnerable > 0 || !game.active) return;
    game.shields = Math.max(0, game.shields - 1);
    game.invulnerable = 1.05;
    game.combo = 0;
    game.charge = Math.max(0, game.charge - 10);
    flash(reason + " · 护盾 -1");
    particles(game.player.x, game.player.y, "#ff7a59", 12);
    if (api().playSound) api().playSound("error");
    updateHud(true);
    if (game.shields <= 0) endRun(false);
  }

  function clearHazards(bossDamage) {
    if (!game) return;
    const count = game.hazards.length;
    game.hazards.forEach((hazard) => particles(hazard.x, hazard.y, game.mode.color, 5));
    game.hazards = [];
    if (bossDamage && game.bossReady) {
      game.bossHp = Math.max(0, game.bossHp - 1);
      if (game.bossHp <= 0) { endRun(true); return; }
    }
    flash(count ? "技能释放 · 危险区域已清空" : bossDamage ? "技能释放 · 首领遭受电击" : "电弧连锁 · 航道已稳定");
    updateHud(true);
  }

  function useSkill() {
    if (!game || !game.active || game.paused) return;
    const mode = game.modeId;
    if (mode === "quantum") {
      game.phase = 1 - game.phase;
      setQuantumQuestion();
      flash("相位切换 · " + (game.phase === 0 ? "EN 维度" : "中文维度"));
      updateHud(true);
      return;
    }
    if (game.charge < game.chargeCost) {
      flash("能量未满 · 再截获几枚信号");
      return;
    }
    game.charge -= game.chargeCost;
    if (mode === "rocket") {
      game.abilityTime = 3.2;
      game.invulnerable = Math.max(game.invulnerable, 1.4);
      flash("助推器全开 · 冲过危险区");
    } else if (mode === "sorter") {
      game.slowTime = 4.5;
      flash("时序减速 · 看清传送轨迹");
    } else if (mode === "voice") {
      game.slowTime = 4.2;
      playVoice();
      flash("声纳扫描 · 危险减速");
    } else if (mode === "circuit") {
      const tile = game.circuit && game.circuit.flat().find((item) => item.active && item.turn !== item.solution);
      if (tile) tile.turn = tile.solution;
      if (circuitConnected()) {
        triggerArcadeHit(true, "");
      } else {
        flash("节点自动校准 · 继续接通线路");
      }
    } else {
      clearHazards(true);
      return;
    }
    updateHud(true);
  }

  function playVoice() {
    if (!game || !game.current) return;
    const spoken = api().speak && api().speak(game.current.word, 0.78);
    game.spoken = true;
    ui.listenButton.textContent = "↻ 重播信标";
    if (!spoken) {
      ui.target.textContent = game.current.word;
      ui.extra.textContent = "浏览器语音不可用 · 请老师朗读目标词";
      flash("浏览器没有可用语音 · 请老师朗读屏幕目标词");
    }
  }

  function openUpgrade() {
    if (!game) return;
    game.active = false;
    game.row = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    game.wave += 1;
    game.clearedInWave = 0;
    const options = shuffled([
      { id: "thruster", icon: "➤", name: "矢量推进器", desc: "机动速度提升 25%", apply: () => { game.upgrade.speed += 0.25; } },
      { id: "shield", icon: "⬡", name: "备用护盾", desc: "恢复 1 格护盾，最高增加到 5 格", apply: () => { game.maxShields = Math.min(5, game.maxShields + 1); game.shields = Math.min(game.maxShields, game.shields + 1); } },
      { id: "coil", icon: "ϟ", name: "储能线圈", desc: "立即充能 30%，并让技能蓄能更快", apply: () => { game.charge = Math.min(100, game.charge + 30); game.chargeCost = Math.max(35, game.chargeCost - 5); } },
      { id: "hull", icon: "◈", name: "强化装甲", desc: "碰撞后无敌时间延长，当前护盾恢复 1 格", apply: () => { game.invulnerable = Math.max(game.invulnerable, 0.8); game.shields = Math.min(game.maxShields, game.shields + 1); } },
      { id: "score", icon: "✦", name: "信号增幅器", desc: "之后每次截获额外获得 35 分", apply: () => { game.upgrade.bonus += 35; } },
      { id: "safety", icon: "⌖", name: "引力捕捉环", desc: "更容易拾取相邻航道的目标舱", apply: () => { game.upgrade.safety += 0.12; } }
    ]);
    const chosen = options.slice(0, 3);
    ui.upgradeTitle.textContent = "第 " + (game.wave - 1) + " 波完成 · 选择航段装备";
    ui.upgrades.innerHTML = chosen.map((item, index) => (
      '<button class="ex-upgrade-card" type="button" data-upgrade="' + index + '">' +
        '<span>' + item.icon + '</span><b>' + item.name + '</b><small>' + item.desc + '</small><em>装配 →</em></button>'
    )).join("");
    game.pendingUpgrades = chosen;
    showScreen("upgrade");
    playSound("unlock");
  }

  function applyUpgrade(index) {
    if (!game || !game.pendingUpgrades || !game.pendingUpgrades[index]) return;
    game.pendingUpgrades[index].apply();
    game.pendingUpgrades = null;
    game.active = true;
    if (game.wave === 3) {
      game.bossReady = true;
      game.bossHp = game.bossMax;
      game.clearedInWave = 0;
      ui.boss.hidden = false;
      ui.goalLabel.textContent = "首领耐久";
      flash("裂隙守卫出现！截获目标信号，攻击首领");
    } else {
      flash("装备完成 · 第二航段开始");
    }
    showScreen("play");
    game.rowDelay = 1;
    updateHud(true);
    lastFrame = 0;
    raf = requestAnimationFrame(frame);
  }

  function endRun(won) {
    if (!game || !game.active) return;
    game.active = false;
    game.paused = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ui.pause.hidden = true;
    const key = "wordlab-expedition-best-v1";
    let bests = {};
    try { bests = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (error) { bests = {}; }
    const previous = Number(bests[game.modeId]) || 0;
    const record = Math.max(previous, game.score);
    bests[game.modeId] = record;
    try { localStorage.setItem(key, JSON.stringify(bests)); } catch (error) {}
    const stars = won ? (game.shields >= Math.ceil(game.maxShields * 0.65) ? 3 : game.shields > 0 ? 2 : 1) : game.captures >= 4 ? 1 : 0;
    ui.resultKicker.textContent = won ? "MISSION COMPLETE" : "MISSION FAILED";
    ui.resultTitle.textContent = won ? "星环守卫战完成！" : "护盾耗尽 · 任务撤离";
    ui.resultStars.textContent = stars ? new Array(stars + 1).join("★") + new Array(4 - stars).join("☆") : "☆☆☆";
    ui.resultCopy.textContent = (won ? "你击退了裂隙守卫。" : "飞船已安全撤离。") + " 本局记录 " + game.score + " 分" + (game.score >= previous && previous > 0 ? "，刷新机体纪录！" : "。") + " 本机最佳 " + record + " 分。";
    ui.resultCaptures.textContent = String(game.captures);
    ui.resultCombo.textContent = String(game.maxCombo);
    ui.resultScore.textContent = String(game.score);
    ui.resultWords.innerHTML = game.wordsCaught.length
      ? game.wordsCaught.map((word) => "<span>" + escapeHtml(word) + "</span>").join("")
      : "<span>尚未回收词汇</span>";
    showScreen("result");
    if (won && api().launchConfetti) api().launchConfetti();
  }

  function updateHud(force) {
    if (!game || !ui) return;
    ui.wave.textContent = game.wave + " / 3";
    ui.goal.textContent = game.wave === 3 && game.bossReady
      ? game.bossHp + " / " + game.bossMax
      : game.clearedInWave + " / " + game.waveGoal;
    ui.shields.textContent = new Array(game.shields + 1).join("♥") + new Array(Math.max(0, game.maxShields - game.shields) + 1).join("♡");
    ui.score.textContent = String(game.score);
    ui.chargeBar.style.width = game.charge + "%";
    ui.skillLabel.textContent = game.mode.skill + (game.modeId === "rocket" && game.abilityTime > 0 ? " · BOOST" : "");
    ui.skillMeter.style.width = (game.modeId === "quantum" ? 100 : game.charge) + "%";
    ui.skill.disabled = game.modeId !== "quantum" && game.charge < game.chargeCost;
    ui.skill.classList.toggle("is-ready", game.modeId === "quantum" || game.charge >= game.chargeCost);
    ui.boss.hidden = !game.bossReady;
    if (game.bossReady) {
      ui.bossBar.style.width = (game.bossHp / game.bossMax * 100) + "%";
      ui.bossText.textContent = game.bossHp + " / " + game.bossMax;
    }
    if (game.modeId === "quantum") ui.phaseText.textContent = game.phase === 0 ? "EN" : "中文";
    if (force) {
      ui.overlay.style.setProperty("--ex-progress", (game.clearedInWave / game.waveGoal * 100) + "%");
    }
  }

  function draw() {
    if (!game || !ui.ctx || !game.width || !game.height) return;
    const ctx = ui.ctx;
    const w = game.width;
    const h = game.height;
    if (game.modeId === "rocket") { drawRocketScene(ctx, w, h); return; }
    if (game.modeId === "sorter") { drawSorterScene(ctx, w, h); return; }
    if (game.modeId === "circuit") { drawCircuitScene(ctx, w, h); return; }
    if (game.modeId === "voice") { drawVoiceScene(ctx, w, h); return; }
    if (game.modeId === "quantum") { drawQuantumScene(ctx, w, h); return; }
    ctx.fillStyle = "#07101c";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(137, 180, 212, .08)";
    ctx.lineWidth = 1;
    const gridStep = 52;
    for (let x = 0; x <= w; x += gridStep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridStep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    game.stars.forEach((star) => {
      const sy = (star.y * h + game.time * star.v) % h;
      ctx.fillStyle = "rgba(201, 225, 245, .58)";
      ctx.fillRect(star.x * w, sy, star.s, star.s);
    });
    drawLaneGuides(ctx, w, h);
    if (game.mode.kind === "sort") drawSortBins(ctx, w, h);
    if (game.bossReady) drawBoss(ctx, w);
    if (game.row) drawRow(ctx, w, h);
    game.hazards.forEach((hazard) => drawHazard(ctx, hazard));
    game.particles.forEach((particle) => {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.s, particle.s);
    });
    ctx.globalAlpha = 1;
    drawShip(ctx, game.player.x, game.player.y, game.mode.color, game.invulnerable > 0);
    if (game.abilityTime > 0) {
      ctx.strokeStyle = game.mode.color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(game.player.x, game.player.y, 29 + Math.sin(game.time * 9) * 3, 0, Math.PI * 2); ctx.stroke();
    }
    if (game.modeId === "quantum") drawPhaseRift(ctx, w, h);
  }

  function sceneBase(ctx, w, h, top, bottom) {
    const bg = ctx.createLinearGradient(0, 0, w * 0.25, h);
    bg.addColorStop(0, top);
    bg.addColorStop(1, bottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * 0.52, h * 0.42, 8, w * 0.52, h * 0.42, Math.max(w, h) * 0.72);
    glow.addColorStop(0, "rgba(68, 115, 164, .17)");
    glow.addColorStop(1, "rgba(3, 8, 16, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    game.stars.forEach((star) => {
      const sy = (star.y * h + game.time * star.v) % h;
      ctx.fillStyle = "rgba(205, 226, 244, .52)";
      ctx.fillRect(star.x * w, sy, star.s, star.s);
    });
  }

  function drawParticles(ctx) {
    game.particles.forEach((particle) => {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.s, particle.s);
    });
    ctx.globalAlpha = 1;
  }

  function drawArenaShip(ctx, x, y, tint, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(0, 15, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    const body = ctx.createLinearGradient(-14, -17, 16, 17);
    body.addColorStop(0, "#f8fcff"); body.addColorStop(.42, tint); body.addColorStop(1, "#263b54");
    ctx.fillStyle = body; ctx.strokeStyle = "rgba(230,245,255,.9)"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(16, 13); ctx.lineTo(0, 8); ctx.lineTo(-16, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#172535"; ctx.beginPath(); ctx.ellipse(0, -4, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,222,139,.9)"; ctx.beginPath(); ctx.moveTo(-5, 14); ctx.lineTo(0, 25 + Math.sin(game.time * 22) * 2); ctx.lineTo(5, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawOrb(ctx, x, y, r, tint, label, pulse) {
    ctx.save();
    ctx.translate(x, y);
    const bob = Math.sin(pulse || 0) * 2;
    ctx.fillStyle = "rgba(0,0,0,.34)";
    ctx.beginPath(); ctx.ellipse(0, r + 8, r * 1.05, r * .32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bob);
    ctx.fillStyle = tint; ctx.beginPath(); ctx.ellipse(0, 4, r * 1.12, r * .82, 0, 0, Math.PI * 2); ctx.fill();
    const sphere = ctx.createRadialGradient(-r * .36, -r * .38, 2, 0, 0, r * 1.15);
    sphere.addColorStop(0, "#ffffff"); sphere.addColorStop(.18, tint); sphere.addColorStop(1, "#17283a");
    ctx.fillStyle = sphere; ctx.strokeStyle = "rgba(238,248,255,.84)"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.42)"; ctx.beginPath(); ctx.ellipse(0, 0, r * .8, r * .32, -.22, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
    ctx.fillStyle = "#f8fbff"; ctx.font = "800 " + Math.max(11, Math.min(19, r * .75)) + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, 0, 1, r * 1.5);
    ctx.restore();
  }

  function drawRocketScene(ctx, w, h) {
    sceneBase(ctx, w, h, "#10243a", "#070b18");
    ctx.strokeStyle = "rgba(255,154,122,.11)"; ctx.lineWidth = 1;
    for (let i = 0; i < 8; i += 1) {
      const y = (i * h / 8 + game.time * 34) % h;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y - 20); ctx.stroke();
    }
    game.orbs.forEach((orb) => drawOrb(ctx, orb.x, orb.y, orb.r, orb.correct ? game.mode.color : "#5c718c", orb.value, orb.phase));
    drawArenaShip(ctx, game.player.x, game.player.y, game.mode.color, Math.atan2(game.player.targetY - game.player.y, game.player.targetX - game.player.x) * .16);
    drawParticles(ctx);
  }

  function drawSorterScene(ctx, w, h) {
    sceneBase(ctx, w, h, "#0b2636", "#08101e");
    const labels = ["SHORT · 短词仓", "MID · 中词仓", "LONG · 长词仓"];
    const ys = [h * .24, h * .5, h * .76];
    ys.forEach((y, lane) => {
      const active = nearestVerticalLane(game.player.y) === lane;
      const band = ctx.createLinearGradient(0, y - 38, 0, y + 38);
      band.addColorStop(0, active ? "rgba(125,211,252,.28)" : "rgba(115,149,171,.08)");
      band.addColorStop(.48, active ? "rgba(125,211,252,.1)" : "rgba(18,39,55,.55)");
      band.addColorStop(1, "rgba(0,0,0,.18)");
      ctx.fillStyle = band; ctx.fillRect(0, y - 38, w, 76);
      ctx.fillStyle = "rgba(164,195,215,.18)";
      for (let x = (game.time * 86) % 46 - 46; x < w; x += 46) {
        ctx.beginPath(); ctx.moveTo(x, y - 33); ctx.lineTo(x + 15, y - 33); ctx.lineTo(x + 27, y + 33); ctx.lineTo(x + 12, y + 33); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = active ? "rgba(125,211,252,.85)" : "rgba(126,157,177,.28)"; ctx.lineWidth = active ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(10, y - 39); ctx.lineTo(w, y - 39); ctx.moveTo(10, y + 39); ctx.lineTo(w, y + 39); ctx.stroke();
      const bx = w * .83, bw = Math.min(142, w * .35), bh = Math.min(55, h * .16);
      ctx.fillStyle = "rgba(0,0,0,.38)"; roundedRect(ctx, bx - bw / 2, y - bh / 2 + 8, bw, bh, 10); ctx.fill();
      const bin = ctx.createLinearGradient(bx, y - bh / 2, bx, y + bh / 2);
      bin.addColorStop(0, active ? "#b3eaff" : "#3b586c"); bin.addColorStop(.28, active ? "#24708d" : "#233b4f"); bin.addColorStop(1, "#111f31");
      ctx.fillStyle = bin; roundedRect(ctx, bx - bw / 2, y - bh / 2, bw, bh, 10); ctx.fill();
      ctx.strokeStyle = active ? "#a5e8ff" : "rgba(171,201,220,.38)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#eaf7ff"; ctx.font = "800 10px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(labels[lane], bx, y, bw - 12);
    });
    const gateX = w * .77;
    ctx.strokeStyle = "rgba(255,232,164,.72)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gateX, 14); ctx.lineTo(gateX, h - 12); ctx.stroke(); ctx.setLineDash([]);
    if (game.sortWord) {
      const x = game.sortWord.x, y = ys[1];
      ctx.fillStyle = "rgba(0,0,0,.45)"; roundedRect(ctx, x - 62, y - 23 + 9, 124, 46, 10); ctx.fill();
      const box = ctx.createLinearGradient(x, y - 23, x, y + 23);
      box.addColorStop(0, "#f5fbff"); box.addColorStop(.16, "#9ccce0"); box.addColorStop(1, "#32556b");
      ctx.fillStyle = box; roundedRect(ctx, x - 62, y - 23, 124, 46, 10); ctx.fill();
      ctx.strokeStyle = "rgba(235,250,255,.9)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#102239"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(game.current.word.toUpperCase(), x, y, 108);
    }
    drawArenaShip(ctx, gateX, game.player.y, game.mode.color, 0);
    drawParticles(ctx);
  }

  function circuitTileCenter(col, row) {
    const tileW = Math.min(94, game.width * .17);
    const tileH = Math.min(76, game.height * .2);
    const gapX = Math.min(16, game.width * .035), gapY = Math.min(16, game.height * .045);
    const totalW = tileW * 4 + gapX * 3, totalH = tileH * 3 + gapY * 2;
    return { x: (game.width - totalW) / 2 + col * (tileW + gapX) + tileW / 2,
      y: (game.height - totalH) / 2 + row * (tileH + gapY) + tileH / 2, w: tileW, h: tileH };
  }

  function drawCircuitScene(ctx, w, h) {
    sceneBase(ctx, w, h, "#1d2430", "#080e19");
    const board = game.circuit;
    if (!board) return;
    const left = circuitTileCenter(0, 1), right = circuitTileCenter(3, 1);
    const timeRatio = game.circuitClock / 44;
    ctx.fillStyle = "rgba(7,13,23,.8)"; roundedRect(ctx, 12, 12, w - 24, 9, 5); ctx.fill();
    const timer = ctx.createLinearGradient(12, 0, w - 12, 0); timer.addColorStop(0, timeRatio < .25 ? "#ff8e76" : "#f8d36c"); timer.addColorStop(1, "#8cf2dc");
    ctx.fillStyle = timer; roundedRect(ctx, 12, 12, (w - 24) * timeRatio, 9, 5); ctx.fill();
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.46)"; ctx.shadowBlur = 20;
    board.forEach((row) => row.forEach((tile) => {
      const c = circuitTileCenter(tile.col, tile.row);
      ctx.fillStyle = "rgba(0,0,0,.45)"; roundedRect(ctx, c.x - c.w / 2, c.y - c.h / 2 + 10, c.w, c.h, 13); ctx.fill();
      const face = ctx.createLinearGradient(c.x, c.y - c.h / 2, c.x, c.y + c.h / 2);
      face.addColorStop(0, tile.active ? "#50677b" : "#283748"); face.addColorStop(.25, tile.active ? "#24394d" : "#1c2a39"); face.addColorStop(1, "#101a28");
      ctx.fillStyle = face; roundedRect(ctx, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 13); ctx.fill();
      ctx.strokeStyle = tile.active ? (circuitPorts(tile).length ? "rgba(255,216,77,.62)" : "rgba(168,194,212,.38)") : "rgba(157,180,198,.16)";
      ctx.lineWidth = tile.active ? 1.5 : 1; ctx.stroke();
      if (!tile.active) {
        ctx.fillStyle = "rgba(210,225,237,.14)"; ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, Math.PI * 2); ctx.fill(); return;
      }
      const ports = circuitPorts(tile);
      const d = Math.min(c.w, c.h) * .34;
      ctx.strokeStyle = "#27303a"; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(c.x, c.y); ports.forEach((dir) => ctx.lineTo(c.x + [0, d, 0, -d][dir], c.y + [-d, 0, d, 0][dir])); ctx.stroke();
      const live = ctx.createLinearGradient(c.x - d, c.y - d, c.x + d, c.y + d); live.addColorStop(0, "#fff3ad"); live.addColorStop(.45, "#ffd84d"); live.addColorStop(1, "#e79531");
      ctx.strokeStyle = live; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(c.x, c.y); ports.forEach((dir) => ctx.lineTo(c.x + [0, d, 0, -d][dir], c.y + [-d, 0, d, 0][dir])); ctx.stroke();
      const hub = ctx.createRadialGradient(c.x - 4, c.y - 5, 1, c.x, c.y, 11); hub.addColorStop(0, "#fff8c5"); hub.addColorStop(1, "#d29431");
      ctx.fillStyle = hub; ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, Math.PI * 2); ctx.fill();
    }));
    ctx.restore();
    ctx.fillStyle = "#f7df86"; ctx.font = "900 9px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("CORE", Math.max(22, left.x - left.w * .72), left.y, 44);
    ctx.fillText("EXIT", Math.min(w - 22, right.x + right.w * .72), right.y, 38);
    drawParticles(ctx);
  }

  function drawVoiceScene(ctx, w, h) {
    sceneBase(ctx, w, h, "#1a1a3d", "#080d1b");
    const cx = w / 2, cy = h / 2;
    ctx.save();
    for (let r = 54; r < Math.max(w, h); r += 56) {
      ctx.strokeStyle = "rgba(181,165,255,.14)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    const a = (game.time * .72) % (Math.PI * 2);
    const sweep = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .7);
    sweep.addColorStop(0, "rgba(196,181,253,.17)"); sweep.addColorStop(1, "rgba(196,181,253,0)");
    ctx.fillStyle = sweep; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, Math.max(w, h) * .7, a - .25, a); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(196,181,253,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * Math.max(w, h), cy + Math.sin(a) * Math.max(w, h)); ctx.stroke();
    ctx.restore();
    game.beacons.forEach((beacon) => {
      const r = beacon.r + Math.sin(beacon.pulse) * 2;
      ctx.fillStyle = "rgba(0,0,0,.38)"; ctx.beginPath(); ctx.ellipse(beacon.x, beacon.y + r + 8, r * 1.1, 8, 0, 0, Math.PI * 2); ctx.fill();
      const face = ctx.createRadialGradient(beacon.x - 10, beacon.y - 14, 2, beacon.x, beacon.y, r * 1.4);
      face.addColorStop(0, "#f7f3ff"); face.addColorStop(.16, beacon.correct ? "#c4b5fd" : "#7081a7"); face.addColorStop(1, "#202749");
      ctx.fillStyle = face; ctx.strokeStyle = "rgba(227,219,255,.86)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(beacon.x, beacon.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.ellipse(beacon.x, beacon.y, r * .85, r * .32, -.2, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.fillStyle = "#f6f3ff"; ctx.font = "800 " + (beacon.meaning.length > 5 ? "12px" : "14px") + " system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(beacon.meaning, beacon.x, beacon.y, r * 1.55);
    });
    ctx.strokeStyle = "rgba(236,230,255,.86)"; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(game.player.x, game.player.y, 19 + Math.sin(game.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(196,181,253,.72)"; ctx.beginPath(); ctx.moveTo(game.player.x - 27, game.player.y); ctx.lineTo(game.player.x + 27, game.player.y); ctx.moveTo(game.player.x, game.player.y - 27); ctx.lineTo(game.player.x, game.player.y + 27); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(game.player.x, game.player.y, 3, 0, Math.PI * 2); ctx.fill();
    drawParticles(ctx);
  }

  function drawQuantumScene(ctx, w, h) {
    sceneBase(ctx, w, h, "#231932", "#090d1d");
    const mid = w / 2;
    const leftGlow = ctx.createLinearGradient(0, 0, mid, h); leftGlow.addColorStop(0, "rgba(109,193,255,.15)"); leftGlow.addColorStop(1, "rgba(109,193,255,.02)");
    ctx.fillStyle = leftGlow; ctx.fillRect(0, 0, mid, h);
    const rightGlow = ctx.createLinearGradient(mid, 0, w, h); rightGlow.addColorStop(0, "rgba(249,154,255,.02)"); rightGlow.addColorStop(1, "rgba(249,154,255,.16)");
    ctx.fillStyle = rightGlow; ctx.fillRect(mid, 0, w - mid, h);
    ctx.strokeStyle = "rgba(211,188,255,.36)"; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(mid, 0); ctx.lineTo(mid, h); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(171,220,255,.72)"; ctx.font = "900 10px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("EN WORLD", mid * .5, 24);
    ctx.fillStyle = "rgba(245,190,255,.72)"; ctx.fillText("中文 WORLD", mid + mid * .5, 24);
    for (let i = 0; i < 6; i += 1) {
      const y = ((i * h / 6 + game.time * 26) % h);
      ctx.strokeStyle = "rgba(190,164,235,.09)"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const core = game.quantumCore;
    if (core) {
      const active = core.phase === game.phase;
      ctx.save(); ctx.globalAlpha = active ? 1 : .22;
      ctx.strokeStyle = core.phase === 0 ? "#8ce0ff" : "#f1aaff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(core.x, core.y, 24 + Math.sin(core.pulse) * 4, 0, Math.PI * 2); ctx.stroke();
      drawOrb(ctx, core.x, core.y, 19, core.phase === 0 ? "#76cfff" : "#ee9fff", core.phase === 0 ? game.current.word : game.current.meaning, core.pulse);
      ctx.restore();
    }
    drawArenaShip(ctx, game.player.x, game.player.y, game.phase === 0 ? "#89dcff" : "#f0a5ff", 0);
    ctx.fillStyle = game.phase === 0 ? "#b7eaff" : "#f6c6ff"; ctx.font = "900 12px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("当前相位 · " + (game.phase === 0 ? "EN" : "中文"), w / 2, h - 15);
    drawParticles(ctx);
  }

  function drawLaneGuides(ctx, w, h) {
    for (let i = 0; i < 3; i += 1) {
      const x = laneX(i);
      ctx.strokeStyle = "rgba(139, 169, 190, .17)";
      ctx.setLineDash([4, 10]);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawSortBins(ctx, w, h) {
    const labels = ["SHORT", "MID", "LONG"];
    const zh = ["短词仓", "中词仓", "长词仓"];
    for (let i = 0; i < 3; i += 1) {
      const x = laneX(i);
      ctx.fillStyle = i === nearestLane(game.player.x) ? "rgba(184, 242, 74, .13)" : "rgba(255, 255, 255, .04)";
      roundedRect(ctx, x - w * 0.12, h - 52, w * 0.24, 38, 9);
      ctx.fill();
      ctx.strokeStyle = i === nearestLane(game.player.x) ? game.mode.color : "rgba(173, 192, 211, .32)";
      ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#e3edf6";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(labels[i] + " · " + zh[i], x, h - 29);
    }
  }

  function drawRow(ctx, w, h) {
    const row = game.row;
    if (row.mode === "sort") {
      drawToken(ctx, laneX(1), row.y, game.current.word, game.mode.color, 0.96);
      return;
    }
    row.tokens.forEach((token) => {
      const label = token.value;
      drawToken(ctx, laneX(token.lane), row.y, label, game.mode.color, 0.94);
    });
  }

  function drawToken(ctx, x, y, label, color, alpha) {
    const w = Math.min(156, Math.max(86, game.width * 0.25));
    const h = 50;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 13; ctx.shadowOffsetY = 8;
    ctx.fillStyle = "rgba(0,0,0,.48)"; roundedRect(ctx, x - w / 2, y - h / 2 + 7, w, h, 12); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const plate = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
    plate.addColorStop(0, "#f2f8fc"); plate.addColorStop(.08, color); plate.addColorStop(.2, "#344a5e"); plate.addColorStop(1, "#101b29");
    ctx.fillStyle = plate; roundedRect(ctx, x - w / 2, y - h / 2, w, h, 12); ctx.fill();
    ctx.strokeStyle = "rgba(237,248,255,.88)"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 2; roundedRect(ctx, x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 9); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.16)"; roundedRect(ctx, x - w / 2 + 8, y - h / 2 + 5, Math.max(14, w * .3), 3, 2); ctx.fill();
    ctx.fillStyle = "#f4f8fb";
    ctx.font = "700 " + (label.length > 10 ? "13px" : "16px") + " system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y, w - 16);
    ctx.restore();
  }

  function drawHazard(ctx, hazard) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.spin);
    const rock = ctx.createLinearGradient(-hazard.r, -hazard.r, hazard.r, hazard.r);
    rock.addColorStop(0, "#ffc092"); rock.addColorStop(.22, "#a2585b"); rock.addColorStop(1, "#382b45");
    ctx.fillStyle = rock;
    ctx.strokeStyle = "#ff9b78";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4;
      const radius = hazard.r * (i % 2 ? 0.78 : 1);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawShip(ctx, x, y, color, flashing) {
    if (flashing && Math.floor(game.time * 18) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,.36)"; ctx.beginPath(); ctx.ellipse(0, 15, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    const hull = ctx.createLinearGradient(-15, -18, 14, 17);
    hull.addColorStop(0, "#ffffff"); hull.addColorStop(.2, color); hull.addColorStop(.62, "#667d91"); hull.addColorStop(1, "#1b2838");
    ctx.fillStyle = hull;
    ctx.strokeStyle = "#dceaf4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(16, 15); ctx.lineTo(0, 9); ctx.lineTo(-16, 15); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.36)"; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 8); ctx.lineTo(-11, 11); ctx.closePath(); ctx.fill();
    const glass = ctx.createRadialGradient(-1, -3, 1, 0, 0, 7); glass.addColorStop(0, "#e8fbff"); glass.addColorStop(.45, "#79c5e4"); glass.addColorStop(1, "#274562");
    ctx.fillStyle = glass; ctx.strokeStyle = "rgba(255,255,255,.82)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -2, 5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255, 216, 77, .86)";
    ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(0, 24 + Math.sin(game.time * 24) * 2); ctx.lineTo(5, 16); ctx.fill();
    ctx.restore();
  }

  function drawBoss(ctx, w) {
    const x = w / 2;
    const y = 68;
    ctx.save();
    const shell = ctx.createLinearGradient(x - 58, y - 25, x + 48, y + 28);
    shell.addColorStop(0, "#f4d6ff"); shell.addColorStop(.18, "#8a5ab1"); shell.addColorStop(.7, "#39244f"); shell.addColorStop(1, "#170f29");
    ctx.fillStyle = shell;
    ctx.strokeStyle = "#e1a4ff";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 58, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 5, 40, 12, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = "#ff9a7a";
    ctx.beginPath(); ctx.arc(x - 18, y, 5, 0, Math.PI * 2); ctx.arc(x + 18, y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.fillRect(x - 36, y + 19, 72, 2);
    ctx.restore();
  }

  function drawPhaseRift(ctx, w, h) {
    ctx.strokeStyle = game.phase === 0 ? "rgba(125, 211, 252, .24)" : "rgba(255, 216, 77, .22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3 + Math.sin(game.time * 2) * 12);
    ctx.bezierCurveTo(w * 0.3, h * 0.24, w * 0.7, h * 0.36, w, h * 0.28);
    ctx.stroke();
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function particles(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      game.particles.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 150,
        vy: (Math.random() - 0.5) * 150,
        s: 2 + Math.random() * 3,
        life: 0.28 + Math.random() * 0.3,
        maxLife: 0.58,
        color: color
      });
    }
  }

  function resizeCanvas() {
    if (!ui || !ui.canvas) return;
    const rect = ui.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, LOW_POWER ? 1.15 : 1.65);
    if (!rect.width || !rect.height) return;
    ui.canvas.width = Math.round(rect.width * dpr);
    ui.canvas.height = Math.round(rect.height * dpr);
    if (ui.ctx) ui.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (game) {
      game.width = rect.width;
      game.height = rect.height;
      game.player.x = clamp(game.player.x || rect.width / 2, 28, rect.width - 28);
      game.player.targetX = clamp(game.player.targetX || rect.width / 2, 28, rect.width - 28);
      if (["rocket", "sorter", "voice", "quantum"].indexOf(game.modeId) >= 0) {
        const startY = game.modeId === "sorter" ? rect.height * .5 : rect.height * .72;
        game.player.targetY = clamp(game.player.targetY || startY, 28, rect.height - 28);
        game.player.y = clamp(game.player.y || game.player.targetY, 28, rect.height - 28);
        if (game.modeId === "sorter") {
          const gateX = rect.width * .77;
          game.player.x = game.player.targetX = gateX;
        }
      } else {
        game.player.y = rect.height - 62;
        game.player.targetY = game.player.y;
      }
      draw();
    }
  }

  function handlePointerDown(event) {
    if (!game || !game.active || game.paused) return;
    if (game.modeId === "circuit") {
      rotateCircuitAt(event);
      return;
    }
    ui.canvas.setPointerCapture(event.pointerId);
    game.pointerDown = true;
    movePlayerTo(event);
  }
  function handlePointerMove(event) {
    if (!game || !game.pointerDown || game.paused) return;
    movePlayerTo(event);
  }
  function handlePointerUp(event) {
    if (!game) return;
    game.pointerDown = false;
    try { ui.canvas.releasePointerCapture(event.pointerId); } catch (error) {}
  }
  function movePlayerTo(event) {
    const rect = ui.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (game.modeId !== "sorter") game.player.targetX = clamp(x, 28, rect.width - 28);
    if (["rocket", "sorter", "voice", "quantum"].indexOf(game.modeId) >= 0) {
      game.player.targetY = clamp(y, 28, rect.height - 28);
    }
  }

  function rotateCircuitAt(event) {
    if (!game || !game.circuit) return;
    const rect = ui.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const center = circuitTileCenter(col, row);
        if (Math.abs(x - center.x) > center.w * .58 || Math.abs(y - center.y) > center.h * .58) continue;
        const tile = game.circuit[row][col];
        if (!tile.active) return;
        tile.turn = (tile.turn + 1) % 4;
        playSound("select");
        particles(center.x, center.y, game.mode.color, 4);
        if (circuitConnected()) triggerArcadeHit(true, "");
        return;
      }
    }
  }

  function handleKeyDown(event) {
    if (!game || !game.active || game.paused || ui.overlay.hidden) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Spacebar"].indexOf(event.key) >= 0) event.preventDefault();
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") game.keys.left = true;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") game.keys.right = true;
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") game.keys.up = true;
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") game.keys.down = true;
    if (event.key === " " || event.key === "Spacebar") { event.preventDefault(); useSkill(); }
    if (event.key.toLowerCase() === "p" || event.key === "Escape") togglePause();
    if (event.key.toLowerCase() === "r" && game.modeId === "voice") playVoice();
  }
  function handleKeyUp(event) {
    if (!game) return;
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") game.keys.left = false;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") game.keys.right = false;
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") game.keys.up = false;
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") game.keys.down = false;
  }

  function handleVisibility() {
    if (!game || !game.active) return;
    if (document.hidden) {
      game.paused = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ui.pause.hidden = false;
      ui.pause.querySelector("b").textContent = "远征已暂停";
      ui.pause.querySelector("span").textContent = "切换回页面后继续任务。";
    } else if (game.paused && ui.overlay && !ui.overlay.hidden) {
      ui.pause.hidden = false;
    }
  }

  function togglePause() {
    if (!game || !game.active) return;
    game.paused = !game.paused;
    ui.pause.hidden = !game.paused;
    if (game.paused) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      ui.pause.querySelector("b").textContent = "远征已暂停";
      ui.pause.querySelector("span").textContent = "休息一下，再继续守护星环。";
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  function handleClick(event) {
    const routeButton = event.target.closest("[data-route]");
    if (routeButton) {
      selectedRoute = routeButton.dataset.route;
      ui.routeButtons.forEach((button) => button.classList.toggle("is-selected", button === routeButton));
      return;
    }
    const upgradeButton = event.target.closest("[data-upgrade]");
    if (upgradeButton) { applyUpgrade(Number(upgradeButton.dataset.upgrade)); return; }
    const action = event.target.closest("[data-action]");
    if (!action) return;
    const kind = action.dataset.action;
    if (kind === "close") close();
    else if (kind === "launch" || kind === "again") startRun();
    else if (kind === "skill") useSkill();
    else if (kind === "phase") useSkill();
    else if (kind === "listen") playVoice();
    else if (kind === "pause") togglePause();
    else if (kind === "resume") togglePause();
  }

  function flash(message) {
    if (!ui || !ui.flash) return;
    ui.flash.textContent = message;
    ui.flash.classList.remove("is-show");
    void ui.flash.offsetWidth;
    ui.flash.classList.add("is-show");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
  }

  function playSound(name) {
    try { if (api().playSound) api().playSound(name); } catch (error) {}
  }

  function close() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (game) { game.active = false; game.paused = false; }
    if (ui) {
      ui.overlay.hidden = true;
      ui.overlay.setAttribute("aria-hidden", "true");
      ui.pause.hidden = true;
    }
    document.body.classList.remove("expedition-open");
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("#startGameBtn");
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openBriefing();
  }, true);

  window.WordLabExpedition = {
    open: openBriefing,
    close: close
  };

  buildUI();
})();

