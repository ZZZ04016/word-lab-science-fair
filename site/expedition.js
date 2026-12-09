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
    reactor: { name: "反应堆小子", skill: "EMP 脉冲", style: "在坠落的信号舱中驾驶、闪避并截获目标。蓄满电量后释放脉冲，清掉陨石并重创首领。", color: "#b8f24a", kind: "signal" },
    rocket: { name: "火箭队长", skill: "助推冲刺", style: "沿着单词轨迹逐个拾取字母。拼完整个目标词才能完成一次货舱回收；冲刺可穿过危险区。", color: "#ff9a7a", kind: "spell" },
    sorter: { name: "分拣大师", skill: "时序减速", style: "没有选项卡。看清传送带上的单词，驾驶分拣机器人驶入短词、中词或长词仓。", color: "#7dd3fc", kind: "sort" },
    circuit: { name: "电路精灵", skill: "电弧连锁", style: "追踪英文节点，把连续截获的信号连成电网。连击越长，电弧清场和首领伤害越强。", color: "#ffd84d", kind: "signal" },
    voice: { name: "声波博士", skill: "声纳扫描", style: "听取语音信标后驾驶飞船捕捉对应信号。可随时重播，声纳还能短暂减缓危险。", color: "#c4b5fd", kind: "voice" },
    quantum: { name: "量子猫", skill: "切换维度", style: "穿梭于中英文两种维度。触屏或按空格切换显示相位，在正确的世界线中截获信号。", color: "#f0abfc", kind: "quantum" }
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
              '<div class="ex-mission-flow"><span>驾驶穿越</span><i>→</i><span>回收信号</span><i>→</i><span>波间构筑</span><i>→</i><span>迎战首领</span></div>',
              '<div class="ex-brief-note"><b>操作</b><span>方向键 / A D 驾驶 · 鼠标或手指拖动 · 空格释放机体技能</span></div>',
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
            '<div class="ex-control-hint"><span>← → / A D 驾驶</span><span>按住画面也可移动</span></div>',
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
      player: { x: 0, targetX: 0, y: 0, speed: 360 },
      keys: { left: false, right: false },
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
    ui.skillLabel.textContent = mode.skill;
    ui.resultWords.innerHTML = "";
    ui.boss.hidden = true;
    showScreen("play");
    document.body.classList.add("expedition-open");
    setQuestion();
    resizeCanvas();
    updateHud(true);
    announce("第一航段已开启");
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
    const cur = game.current;
    const kind = game.mode.kind;
    if (kind === "sort") {
      ui.targetLabel.textContent = "SORTING BAY · 分拣航道";
      ui.target.textContent = cur.word;
      ui.targetHint.textContent = "观察单词长度，驾驶进入对应的分拣仓";
      ui.goalLabel.textContent = "完成分拣";
      ui.stageLabel.textContent = "传送带启动 · 短词 / 中词 / 长词";
      ui.extra.textContent = "短词 ≤ 4 字母　中词 5–6 字母　长词 ≥ 7 字母";
    } else if (kind === "spell") {
      ui.targetLabel.textContent = "SPELLING RUN · 字母回收";
      ui.target.textContent = new Array(cur.word.length + 1).join("＿");
      ui.targetHint.textContent = "根据释义，依序收集组成目标词的字母";
      ui.goalLabel.textContent = "完成拼写";
      ui.stageLabel.textContent = "火箭航道 · 字母碎片正在下落";
      ui.extra.textContent = cur.meaning;
    } else if (kind === "voice") {
      ui.targetLabel.textContent = "AUDIO BEACON · 声音信标";
      ui.target.textContent = "••••••";
      ui.targetHint.textContent = "听取英文信标，驾驶至对应信号";
      ui.goalLabel.textContent = "成功锁定";
      ui.stageLabel.textContent = "声波雷达 · 信号方位变化";
      ui.extra.textContent = cur.meaning;
      ui.listenButton.textContent = game.spoken ? "↻ 重播信标" : "▶ 播放信标";
    } else if (kind === "quantum") {
      setQuantumQuestion();
      ui.goalLabel.textContent = "稳定量子";
      ui.stageLabel.textContent = "量子层 · 按技能切换 EN / 中文";
    } else {
      ui.targetLabel.textContent = game.modeId === "circuit" ? "CIRCUIT TRACE · 电流追踪" : "SIGNAL LOCK · 锁定信号";
      ui.target.textContent = cur.word;
      ui.targetHint.textContent = "驾驶飞船截获与目标词匹配的释义信号舱";
      ui.goalLabel.textContent = game.modeId === "circuit" ? "接通节点" : "回收信号";
      ui.stageLabel.textContent = game.modeId === "circuit" ? "电路板 · 连续截获建立电网" : "环形空间站 · 信号扫描中";
      ui.extra.textContent = cur.phonetic || "保持机动，避开碎石";
    }
    game.rowDelay = Math.min(game.rowDelay, 0.5);
  }

  function setQuantumQuestion() {
    if (!game || !game.current) return;
    const englishPhase = game.phase === 0;
    ui.targetLabel.textContent = englishPhase ? "QUANTUM PHASE · EN → 中文" : "QUANTUM PHASE · 中文 → EN";
    ui.target.textContent = englishPhase ? game.current.word : game.current.meaning;
    ui.targetHint.textContent = englishPhase ? "当前世界线：截获该英文词的中文信号" : "当前世界线：截获该释义对应的英文信号";
    ui.extra.textContent = englishPhase ? "EN 维度" : "中文维度";
    ui.phaseText.textContent = englishPhase ? "EN" : "中文";
  }

  function nextQuestion() {
    game.wordIndex += 1;
    game.current = game.deck[game.wordIndex % game.deck.length];
    game.spellPos = 0;
    game.phase = 0;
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
    if (LOW_POWER && lastFrame && ts - lastFrame < 30) {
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
      if (game.row) {
        game.row.tokens.forEach((token) => { token.value = game.phase === 0 ? token.meaning : token.word; });
      }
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
      clearHazards(true);
      return;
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
    if (!spoken) flash("浏览器未开启语音 · 查看下方释义提示");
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
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#122131";
    roundedRect(ctx, x - w / 2, y - 25, w, 50, 12);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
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
    ctx.fillStyle = "#7d4650";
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
    ctx.fillStyle = color;
    ctx.strokeStyle = "#dceaf4";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(16, 15); ctx.lineTo(0, 9); ctx.lineTo(-16, 15); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f6fbff";
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255, 216, 77, .86)";
    ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(0, 24 + Math.sin(game.time * 24) * 2); ctx.lineTo(5, 16); ctx.fill();
    ctx.restore();
  }

  function drawBoss(ctx, w) {
    const x = w / 2;
    const y = 68;
    ctx.save();
    ctx.fillStyle = "#311e43";
    ctx.strokeStyle = "#e1a4ff";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 58, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
      game.player.y = rect.height - 62;
      draw();
    }
  }

  function handlePointerDown(event) {
    if (!game || !game.active || game.paused) return;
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
    game.player.targetX = clamp(event.clientX - rect.left, 28, rect.width - 28);
  }

  function handleKeyDown(event) {
    if (!game || !game.active || game.paused || ui.overlay.hidden) return;
    if (["ArrowLeft", "ArrowRight", " ", "Spacebar"].indexOf(event.key) >= 0) event.preventDefault();
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") game.keys.left = true;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") game.keys.right = true;
    if (event.key === " " || event.key === "Spacebar") { event.preventDefault(); useSkill(); }
    if (event.key.toLowerCase() === "p" || event.key === "Escape") togglePause();
    if (event.key.toLowerCase() === "r" && game.modeId === "voice") playVoice();
  }
  function handleKeyUp(event) {
    if (!game) return;
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") game.keys.left = false;
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") game.keys.right = false;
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

  function announce(message) {
    ui.stageLabel.textContent = message;
    ui.stageLabel.classList.add("is-notice");
    window.setTimeout(() => ui.stageLabel.classList.remove("is-notice"), 1600);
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

