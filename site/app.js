(() => {
  "use strict";

  /* =========================================================
     基础数据
     ========================================================= */

  const STATUS = {
    active: { label: "已激活", hint: "能量回路稳定，随时可以出战。" },
    charging: { label: "拦截中", hint: "能量舱正在下落，接住正确的那一个。" },
    idle: { label: "待机中", hint: "低功耗待机，点击实体形象可以唤醒它。" }
  };

  const STAT_LABELS = { energy: "能量", speed: "速度", accuracy: "精准", wit: "智慧" };
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LOW_POWER = Boolean(
    (navigator.connection && navigator.connection.saveData)
    || (navigator.deviceMemory && navigator.deviceMemory <= 4)
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  );
  if (LOW_POWER || REDUCED) document.body.classList.add("performance-lite");

  function spark(x, y, size, color) {
    return `<path d="M${x} ${y - size} L${x + size * 0.34} ${y - size * 0.34} L${x + size} ${y} L${x + size * 0.34} ${y + size * 0.34} L${x} ${y + size} L${x - size * 0.34} ${y + size * 0.34} L${x - size} ${y} L${x - size * 0.34} ${y - size * 0.34} Z" fill="${color}" stroke="#1b2438" stroke-width="2" stroke-linejoin="round"/>`;
  }

  /* =========================================================
     实体形象：全部使用内联 SVG，避免外部资源依赖
     ========================================================= */

  function artReactor() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="177" rx="58" ry="11" fill="#1b2438" opacity=".12"/>
      <g class="art-bob">
        <path d="M100 45V27" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>
        <circle cx="100" cy="20" r="8" fill="#ffd84d" stroke="#1b2438" stroke-width="3"/>
        <rect x="44" y="44" width="112" height="112" rx="46" fill="#b8f24a" stroke="#1b2438" stroke-width="4"/>
        <circle cx="100" cy="100" r="40" fill="#f7fff0" stroke="#1b2438" stroke-width="3"/>
        <circle cx="86" cy="94" r="7" fill="#1b2438"/>
        <circle cx="114" cy="94" r="7" fill="#1b2438"/>
        <circle cx="88" cy="91" r="2.3" fill="#ffffff"/>
        <circle cx="116" cy="91" r="2.3" fill="#ffffff"/>
        <path d="M88 112 Q100 122 112 112" stroke="#1b2438" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="72" cy="111" r="6" fill="#ff9a7a" opacity=".8"/>
        <circle cx="128" cy="111" r="6" fill="#ff9a7a" opacity=".8"/>
        <path d="M46 98 L30 104" stroke="#1b2438" stroke-width="5" stroke-linecap="round"/>
        <path d="M154 98 L170 104" stroke="#1b2438" stroke-width="5" stroke-linecap="round"/>
        <circle cx="28" cy="105" r="6" fill="#5ee6b5" stroke="#1b2438" stroke-width="3"/>
        <circle cx="172" cy="105" r="6" fill="#5ee6b5" stroke="#1b2438" stroke-width="3"/>
        <rect x="70" y="154" width="24" height="18" rx="9" fill="#5ee6b5" stroke="#1b2438" stroke-width="3"/>
        <rect x="106" y="154" width="24" height="18" rx="9" fill="#5ee6b5" stroke="#1b2438" stroke-width="3"/>
        <path d="M64 58h8M68 54v8" stroke="#1b2438" stroke-width="2.5" stroke-linecap="round"/>
      </g>
      ${spark(162, 48, 7, "#ffd84d")}
      ${spark(42, 142, 5, "#7dd3fc")}
    </svg>`;
  }

  function artRocket() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="177" rx="52" ry="10" fill="#1b2438" opacity=".12"/>
      <g class="art-bob" transform="rotate(-8 100 100)">
        <path d="M84 128 Q100 174 116 128 Q100 146 84 128Z" fill="#ffd84d" stroke="#1b2438" stroke-width="3"/>
        <path d="M72 110 L48 146 L74 138Z" fill="#c4b5fd" stroke="#1b2438" stroke-width="3" stroke-linejoin="round"/>
        <path d="M128 110 L152 146 L126 138Z" fill="#c4b5fd" stroke="#1b2438" stroke-width="3" stroke-linejoin="round"/>
        <path d="M100 24 C126 48 136 84 128 126 H72 C64 84 74 48 100 24Z" fill="#fff8f2" stroke="#1b2438" stroke-width="4"/>
        <path d="M100 24 C114 36 123 52 128 70 H72 C77 52 86 36 100 24Z" fill="#ff9a7a" stroke="#1b2438" stroke-width="3"/>
        <circle cx="100" cy="96" r="25" fill="#7dd3fc" stroke="#1b2438" stroke-width="3"/>
        <circle cx="91" cy="94" r="4.5" fill="#1b2438"/>
        <circle cx="109" cy="94" r="4.5" fill="#1b2438"/>
        <path d="M92 106 Q100 113 108 106" stroke="#1b2438" stroke-width="3" stroke-linecap="round"/>
        <path d="M84 72H116" stroke="#1b2438" stroke-width="3" stroke-linecap="round" opacity=".32"/>
      </g>
      ${spark(46, 54, 6, "#ffd84d")}
      ${spark(158, 92, 5, "#7dd3fc")}
      ${spark(148, 38, 4, "#ff9a7a")}
    </svg>`;
  }

  function artSorter() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="178" rx="58" ry="10" fill="#1b2438" opacity=".12"/>
      <g class="art-bob">
        <path d="M100 52V34" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>
        <circle cx="100" cy="27" r="7" fill="#ffd84d" stroke="#1b2438" stroke-width="3"/>
        <rect x="48" y="42" width="104" height="70" rx="24" fill="#7dd3fc" stroke="#1b2438" stroke-width="4"/>
        <rect x="62" y="58" width="76" height="30" rx="15" fill="#1b2438"/>
        <circle cx="84" cy="73" r="5" fill="#b8f24a"/>
        <circle cx="116" cy="73" r="5" fill="#b8f24a"/>
        <rect x="58" y="108" width="84" height="62" rx="22" fill="#fff8f2" stroke="#1b2438" stroke-width="4"/>
        <circle cx="100" cy="136" r="14" fill="#ffd84d" stroke="#1b2438" stroke-width="3"/>
        <path d="M93 136h14M100 129v14" stroke="#1b2438" stroke-width="3" stroke-linecap="round"/>
        <path d="M58 124 L38 136 L42 154" stroke="#1b2438" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M142 124 L162 136 L158 154" stroke="#1b2438" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="24" y="108" width="34" height="30" rx="6" fill="#ff9a7a" stroke="#1b2438" stroke-width="3" transform="rotate(-12 41 123)"/>
        <rect x="142" y="108" width="34" height="30" rx="6" fill="#b8f24a" stroke="#1b2438" stroke-width="3" transform="rotate(12 159 123)"/>
        <circle cx="78" cy="172" r="12" fill="#1b2438"/>
        <circle cx="122" cy="172" r="12" fill="#1b2438"/>
        <circle cx="78" cy="172" r="4" fill="#7dd3fc"/>
        <circle cx="122" cy="172" r="4" fill="#7dd3fc"/>
      </g>
      ${spark(160, 58, 5, "#b8f24a")}
    </svg>`;
  }

  function artCircuit() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="177" rx="48" ry="10" fill="#1b2438" opacity=".12"/>
      <g class="art-bob">
        <path d="M100 32V20" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>
        <circle cx="100" cy="16" r="6" fill="#ffd84d" stroke="#1b2438" stroke-width="3"/>
        <circle cx="100" cy="92" r="46" fill="#ffd84d" stroke="#1b2438" stroke-width="4"/>
        <path d="M78 72 Q100 56 122 72" stroke="#1b2438" stroke-width="3" stroke-linecap="round" opacity=".28"/>
        <circle cx="84" cy="88" r="6" fill="#1b2438"/>
        <circle cx="116" cy="88" r="6" fill="#1b2438"/>
        <path d="M89 104 Q100 114 111 104" stroke="#1b2438" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="78" y="132" width="44" height="26" rx="8" fill="#d9dee8" stroke="#1b2438" stroke-width="3"/>
        <path d="M84 140h32M84 148h32" stroke="#1b2438" stroke-width="2" stroke-linecap="round" opacity=".42"/>
        <path d="M54 72H38V54" stroke="#1b2438" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="38" cy="54" r="5" fill="#5ee6b5" stroke="#1b2438" stroke-width="2"/>
        <path d="M146 112H162V130" stroke="#1b2438" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="162" cy="130" r="5" fill="#ff9a7a" stroke="#1b2438" stroke-width="2"/>
        <path d="M100 158V168M84 168H116" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>
      </g>
      ${spark(154, 54, 6, "#ff9a7a")}
      ${spark(48, 128, 4, "#7dd3fc")}
    </svg>`;
  }

  function artVoice() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="177" rx="48" ry="10" fill="#1b2438" opacity=".12"/>
      <g class="art-bob">
        <path d="M62 88 Q38 88 38 60" stroke="#8b5cf6" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M54 100 Q22 100 22 60" stroke="#8b5cf6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".42"/>
        <path d="M138 88 Q162 88 162 60" stroke="#8b5cf6" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M146 100 Q178 100 178 60" stroke="#8b5cf6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".42"/>
        <rect x="68" y="30" width="64" height="104" rx="32" fill="#c4b5fd" stroke="#1b2438" stroke-width="4"/>
        <rect x="80" y="48" width="40" height="34" rx="16" fill="#f7fff0" stroke="#1b2438" stroke-width="3"/>
        <circle cx="91" cy="64" r="4.5" fill="#1b2438"/>
        <circle cx="109" cy="64" r="4.5" fill="#1b2438"/>
        <path d="M92 74 Q100 80 108 74" stroke="#1b2438" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M86 100h28M86 110h28" stroke="#1b2438" stroke-width="2.5" stroke-linecap="round" opacity=".3"/>
        <path d="M100 134V154" stroke="#1b2438" stroke-width="4" stroke-linecap="round"/>
        <rect x="74" y="154" width="52" height="14" rx="7" fill="#7dd3fc" stroke="#1b2438" stroke-width="3"/>
        <circle cx="100" cy="142" r="6" fill="#ffd84d" stroke="#1b2438" stroke-width="2.5"/>
      </g>
      ${spark(42, 40, 5, "#ffd84d")}
      ${spark(160, 136, 6, "#7dd3fc")}
    </svg>`;
  }

  function artQuantum() {
    return `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="178" rx="50" ry="9" fill="#1b2438" opacity=".12"/>
      <g class="art-bob">
        <path d="M142 126 Q174 132 160 162" stroke="#1b2438" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="100" cy="136" rx="42" ry="32" fill="#2e2a5a" stroke="#1b2438" stroke-width="4"/>
        <path d="M72 60 L64 28 L92 46Z" fill="#f0abfc" stroke="#1b2438" stroke-width="3" stroke-linejoin="round"/>
        <path d="M128 60 L136 28 L108 46Z" fill="#f0abfc" stroke="#1b2438" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="100" cy="88" r="39" fill="#f0abfc" stroke="#1b2438" stroke-width="4"/>
        <circle cx="86" cy="86" r="6" fill="#1b2438"/>
        <circle cx="114" cy="86" r="6" fill="#1b2438"/>
        <circle cx="88" cy="84" r="2" fill="#ffffff"/>
        <circle cx="116" cy="84" r="2" fill="#ffffff"/>
        <path d="M92 102 Q100 109 108 102" stroke="#1b2438" stroke-width="3" stroke-linecap="round"/>
        <path d="M100 126V148" stroke="#1b2438" stroke-width="3" stroke-linecap="round" opacity=".55"/>
        <circle cx="90" cy="138" r="3" fill="#b8f24a"/>
        <circle cx="110" cy="146" r="2.5" fill="#ffd84d"/>
        <circle cx="102" cy="132" r="2" fill="#ffffff"/>
      </g>
      ${spark(44, 92, 6, "#b8f24a")}
      ${spark(156, 68, 5, "#ffd84d")}
      ${spark(150, 154, 4, "#7dd3fc")}
    </svg>`;
  }

  /* =========================================================
     实体数据
     ========================================================= */

  const ENTITIES = [
    {
      id: "reactor",
      name: "反应堆小子",
      en: "REACTOR KID",
      rarity: "UR",
      role: "能量核心",
      level: 12,
      status: "active",
      accent: "#b8f24a",
      accentSoft: "#eeffd0",
      quote: "单词就是我的燃料！",
      desc: "由单词能量驱动的实验体，情绪越兴奋，反应堆越亮。它最喜欢在连击时表演过载发光。",
      stats: { energy: 92, speed: 68, accuracy: 88, wit: 76 },
      skill: { name: "EMP 脉冲", desc: "截获信号为脉冲炮充能；能量足够时清除陨石并电击首领。" },
      art: artReactor,
      taps: 0
    },
    {
      id: "rocket",
      name: "星际火箭",
      en: "ASTRO ROCKET",
      rarity: "SR",
      role: "太空运输",
      level: 9,
      status: "charging",
      accent: "#ff9a7a",
      accentSoft: "#ffe6de",
      quote: "坐稳了，我们要进入记忆轨道！",
      desc: "负责把新单词送上记忆轨道的运输实体，起飞前会大声朗读三遍。拼写越准，飞得越远。",
      stats: { energy: 78, speed: 94, accuracy: 72, wit: 70 },
      skill: { name: "助推冲刺", desc: "按空格或点技能键，短暂加速并穿过危险航道。" },
      art: artRocket,
      taps: 0
    },
    {
      id: "sorter",
      name: "分拣机器人",
      en: "SORTER BOT",
      rarity: "SR",
      role: "物资分拣",
      level: 10,
      status: "idle",
      accent: "#7dd3fc",
      accentSoft: "#e2f5ff",
      quote: "请把单词放进正确的仓里。",
      desc: "实验室里最守规矩的机器人，能把混乱的单词卡瞬间归类。它讨厌放错仓的字母。",
      stats: { energy: 70, speed: 76, accuracy: 96, wit: 84 },
      skill: { name: "时序减速", desc: "充能后减慢传送带和陨石，争取时间驶入正确分拣仓。" },
      art: artSorter,
      taps: 0
    },
    {
      id: "circuit",
      name: "电路精灵",
      en: "CIRCUIT SPRITE",
      rarity: "R",
      role: "电路修复",
      level: 8,
      status: "active",
      accent: "#ffd84d",
      accentSoft: "#fff6cc",
      quote: "咔哒，电路通了！",
      desc: "由电路板上的小灯泡变成的精灵，喜欢把字母连成通路。它说每一条正确连线都会发光。",
      stats: { energy: 64, speed: 82, accuracy: 86, wit: 91 },
      skill: { name: "电弧连锁", desc: "每三次连续截获建立一次电网，清理危险并强化对首领的攻击。" },
      art: artCircuit,
      taps: 0
    },
    {
      id: "voice",
      name: "声波指挥官",
      en: "VOICE COMMANDER",
      rarity: "UR",
      role: "语音指令",
      level: 11,
      status: "charging",
      accent: "#c4b5fd",
      accentSoft: "#f0ebff",
      quote: "大声一点，我听不见！",
      desc: "戴着声波耳机的指挥官，只有清晰的发音才能启动它。它会把每个音节都听成一道指令。",
      stats: { energy: 86, speed: 74, accuracy: 80, wit: 95 },
      skill: { name: "声纳扫描", desc: "重播英文信标；充能后放慢危险，留出听音和导航时间。" },
      art: artVoice,
      taps: 0
    },
    {
      id: "quantum",
      name: "量子猫",
      en: "QUANTUM CAT",
      rarity: "???",
      role: "彩蛋实体",
      level: "??",
      status: "active",
      accent: "#f0abfc",
      accentSoft: "#fce7ff",
      quote: "你看见我，也没看见我。",
      desc: "藏在实验室量子缝隙里的神秘实体，据说它能同时记住两个单词。只有连点徽章的人才能发现它。",
      stats: { energy: 99, speed: 99, accuracy: 99, wit: 99 },
      skill: { name: "切换维度", desc: "随时切换中英文相位；按空格或点技能键改变当前世界线。" },
      art: artQuantum,
      taps: 0,
      hidden: true
    }
  ];

  /* =========================================================
     单词反应堆 · 关卡词库（初中科技主题 L1）
     ========================================================= */

  const GAME_WORDS = [
    { word: "robot", phonetic: "/ˈrəʊbɒt/", meaning: "机器人", theme: "AI & ROBOT" },
    { word: "machine", phonetic: "/məˈʃiːn/", meaning: "机器", theme: "ENGINEERING" },
    { word: "energy", phonetic: "/ˈenədʒi/", meaning: "能量", theme: "ENERGY" },
    { word: "light", phonetic: "/laɪt/", meaning: "光；灯", theme: "PHYSICS" },
    { word: "sound", phonetic: "/saʊnd/", meaning: "声音", theme: "PHYSICS" },
    { word: "move", phonetic: "/muːv/", meaning: "移动", theme: "MOTION" },
    { word: "fast", phonetic: "/fɑːst/", meaning: "快的", theme: "MOTION" },
    { word: "smart", phonetic: "/smɑːt/", meaning: "聪明的", theme: "AI & ROBOT" },
    { word: "power", phonetic: "/ˈpaʊə(r)/", meaning: "电力；功率", theme: "ENERGY" },
    { word: "future", phonetic: "/ˈfjuːtʃə(r)/", meaning: "未来", theme: "FUTURE" }
  ];

  const TOTAL_QUESTIONS = GAME_WORDS.length;
  const FALL_SPEED = 55;
  const OVERDRIVE_TIME = 6;

  /* 作战模式：外层菜单选择，进入关卡后仍可用 M 键或 HUD 切换。
     只改变下落速度、收益与护盾，不改变答题判定。 */
  const RUN_MODES = {
    cruise: { name: "救援", en: "RESCUE", fallMul: 1, scoreMul: 1.25, shield: 3, desc: "标准危险 · 奖励 ×1.25" },
    overclock: { name: "裂隙", en: "RIFT", fallMul: 1.28, scoreMul: 1.8, shield: 2, desc: "高危航线 · 奖励 ×1.8" },
    aegis: { name: "护航", en: "ESCORT", fallMul: 0.88, scoreMul: 0.9, shield: 4, desc: "缓速危险 · 护盾 4" }
  };
  const MODE_ORDER = ["cruise", "overclock", "aegis"];

  /* 每个机体的专属玩法元信息：菜单文案与分流依据 */
  const PLAY_META = {
    reactor: {
      tag: "脉冲飞行",
      sigil: "⚛",
      cta: "出击",
      sub: "START RUN",
      brief: "驾驶飞船回收匹配的能量信号，闪避陨石并蓄能释放 EMP 脉冲。"
    },
    rocket: {
      tag: "字母航线",
      sigil: "▲",
      cta: "点火",
      sub: "LAUNCH",
      brief: "驾驶火箭沿航道逐个回收目标字母，拼完整词后装满货舱；助推技能可以冲过危险区。",
      rules: {
        goal: "根据中文释义，把字母能量舱按顺序装进火箭，完成 10 次推进。",
        controls: "拖动字母到发光舱位，或点按字母直接发射；也支持键盘输入。",
        mistake: "装错扣 1 格燃料并触发脉冲辅助；拖到空白处、重复字母或舱外字母不扣燃料。",
        fail: "3 格燃料耗尽即结束；热身、加速、冲刺三段会逐步加入干扰字母。",
        scoring: "每次推进基础 100 分，连续成功提高倍率，最高 ×2；1450 / 850 分解锁三星 / 二星。"
      }
    },
    sorter: {
      tag: "分拣驾驶",
      sigil: "▤",
      cta: "开工",
      sub: "START SHIFT",
      brief: "驾驶分拣机器人判断单词长度，及时驶进短词、中词或长词仓。",
      rules: {
        goal: "按字母数投递移动卡片：≤4 短词、5–6 中词、≥7 长词，共处理 10 张。",
        controls: "按住卡片拖进料斗后松手，或点料斗快投；键盘 1 / 2 / 3 同样可用。",
        mistake: "错投或漏接会卡料，下一张自动减速；空白处松手只弹回，不会受到惩罚。",
        fail: "4 次卡料后停机；三段传送节奏逐步加快，连续正确可退出辅助减速。",
        scoring: "每张基础 100 分，连续入仓提高倍率，最高 ×2；1450 / 850 分解锁三星 / 二星。"
      }
    },
    circuit: {
      tag: "电弧追踪",
      sigil: "⌁",
      cta: "通电",
      sub: "POWER ON",
      brief: "驾驶飞船追踪英文节点，连续回收信号会建立电网并触发电弧连锁。",
      rules: {
        goal: "接通两块电路板共 10 条线路，让电流覆盖全部节点。",
        controls: "从左侧或右侧任意节点拖线到另一端，也可以依次点选两端。",
        mistake: "错连会弹回并短暂标出辅助接口；空白处松手、换边或取消选择不扣保险丝。",
        fail: "3 根保险丝耗尽即断电；已通电节点锁定，不能重复计分。",
        scoring: "每条线路基础 100 分，连续通电提高倍率，最高 ×2；1450 / 850 分解锁三星 / 二星。"
      }
    },
    voice: {
      tag: "听声导航",
      sigil: "◉",
      cta: "收听",
      sub: "TUNE IN",
      brief: "跟随语音信标在雷达中定位目标，边听边驾驶，也能使用声纳减缓危险。",
      rules: {
        goal: "听发音捕捉目标拼写，完成 10 段漂浮信号。",
        controls: "点声波重播，点漂浮信号捕捉；也可按对应的数字键。",
        mistake: "捕捉错误扣 1 格信号并显示目标；重播不扣分，五连捕捉可修复 1 格信号。",
        fail: "3 格信号耗尽即中断；后续阶段增加信号数量和相似拼写，无语音时自动切换音标雷达。",
        scoring: "每次捕捉基础 100 分，连续成功提高倍率，最高 ×2；1450 / 850 分解锁三星 / 二星。"
      }
    },
    quantum: {
      tag: "维度切换",
      sigil: "◇",
      cta: "观测",
      sub: "OBSERVE",
      brief: "在英文和中文维度间切换，利用不同相位识别信号并完成量子截获。",
      rules: {
        goal: "根据中文释义，稳定正确的英文叠加卡，共完成 10 次观测。",
        controls: "按住卡片直到光圈充满会自动观测，提前松手无惩罚；键盘 1 / 2 可快速观测。",
        mistake: "错误坍缩扣 1 层相干层并清空充能，同时记录正确单词与释义。",
        fail: "3 层相干层耗尽即退相干；后续卡片漂移增强并加入相似拼写。",
        scoring: "基础分与连击倍率同其他机体，三连后双倍可叠加；2600 / 1500 分解锁三星 / 二星。"
      }
    }
  };
  const EVO_KEY = "wordlab-evolution-v1";
  const EVO_PATH_KEY = "wordlab-evo-path-v1";
  const EVO_PER_STAGE = 100;
  const EVO_MAX_STAGE = 5;
  const FORM_THRESHOLDS = [0, 25, 50, 75, 100];

  const EVO_STAGE_NAMES = ["原型机", "原型机", "侦察型", "突击型", "重装型", "圣裁型"];

  const PART_SEQUENCE = [
    "头部传感器", "胸部装甲", "左臂抓取器", "右臂稳定器", "腿部推进器",
    "背包能量罐", "头部传感器 MK-II", "胸部装甲 MK-II", "腿部推进器 MK-II", "浮游炮挂架"
  ];

  /* 机甲部件层：注入到实体 SVG 的 .art-bob 内部，随实体一起浮动。
     back 层绘制在实体之后（背包、羽翼），front 层绘制在实体之前（装甲、武器）。
     显隐由 syncMechParts() 根据形态阶段与装配数量控制。 */
  const MECH_RIG_BACK = `
    <g class="mech-rig mech-rig-back" aria-hidden="true">
      <g class="mech-part" data-stage="2">
        <rect x="34" y="52" width="22" height="36" rx="11" class="mp-metal"/>
        <rect x="39" y="60" width="12" height="9" rx="4.5" class="mp-plate"/>
        <path d="M45 88v6" class="mp-line"/>
        <rect x="144" y="52" width="22" height="36" rx="11" class="mp-metal"/>
        <rect x="149" y="60" width="12" height="9" rx="4.5" class="mp-plate"/>
        <path d="M155 88v6" class="mp-line"/>
      </g>
      <g class="mech-part" data-stage="5">
        <path d="M72 78 L24 64 L32 102 L70 106 Z" class="mp-metal"/>
        <path d="M68 86 L40 80 L44 102 L68 102 Z" class="mp-glow" opacity=".5"/>
        <path d="M128 78 L176 64 L168 102 L130 106 Z" class="mp-metal"/>
        <path d="M132 86 L160 80 L156 102 L132 102 Z" class="mp-glow" opacity=".5"/>
      </g>
    </g>
  `;

  const MECH_RIG_FRONT = `
    <g class="mech-rig mech-rig-front" aria-hidden="true">
      <g class="mech-part" data-part="1">
        <path d="M60 66 L44 54 L38 66 L56 76 Z" class="mp-metal"/>
        <circle cx="45" cy="61" r="3.2" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="2">
        <path d="M80 124 H120 L116 140 H84 Z" class="mp-metal"/>
        <path d="M90 130 H110" class="mp-line"/>
        <circle cx="100" cy="134" r="2.6" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="3">
        <circle cx="36" cy="126" r="11" class="mp-metal"/>
        <path d="M30 117 L23 108 M42 117 L49 108" class="mp-strut"/>
        <circle cx="36" cy="126" r="3.6" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="4">
        <rect x="152" y="112" width="18" height="30" rx="8" class="mp-metal"/>
        <path d="M158 120 V134" class="mp-line"/>
        <circle cx="161" cy="137" r="2.8" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="5">
        <rect x="65" y="160" width="24" height="13" rx="6" class="mp-dark"/>
        <path d="M72 175 L76 184 M82 175 L78 184" class="mp-line"/>
        <rect x="111" y="160" width="24" height="13" rx="6" class="mp-dark"/>
        <path d="M118 175 L122 184 M128 175 L124 184" class="mp-line"/>
      </g>
      <g class="mech-part" data-part="6">
        <rect x="140" y="56" width="16" height="34" rx="8" class="mp-plate"/>
        <path d="M148 62 V84" class="mp-line"/>
        <circle cx="148" cy="88" r="3" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="7">
        <path d="M140 66 L156 54 L162 66 L144 76 Z" class="mp-metal"/>
        <circle cx="155" cy="61" r="3.2" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="8">
        <path d="M78 118 L64 107" class="mp-strut"/>
        <path d="M122 118 L136 107" class="mp-strut"/>
        <circle cx="64" cy="107" r="4" class="mp-glow"/>
        <circle cx="136" cy="107" r="4" class="mp-glow"/>
      </g>
      <g class="mech-part" data-part="9">
        <path d="M64 148 H92 L90 160 H66 Z" class="mp-metal"/>
        <path d="M110 148 H138 L136 160 H112 Z" class="mp-metal"/>
        <path d="M70 154 H86 M116 154 H132" class="mp-line"/>
      </g>
      <g class="mech-part" data-part="10">
        <rect x="18" y="86" width="14" height="26" rx="6" class="mp-dark"/>
        <circle cx="25" cy="94" r="3" class="mp-glow"/>
        <path d="M32 99 H42" class="mp-line"/>
        <rect x="168" y="86" width="14" height="26" rx="6" class="mp-dark"/>
        <circle cx="175" cy="94" r="3" class="mp-glow"/>
        <path d="M158 99 H168" class="mp-line"/>
      </g>
      <g class="mech-part" data-stage="2">
        <path d="M60 72 L30 82 L26 104 L54 108 L68 90 Z" class="mp-metal"/>
        <path d="M56 80 L36 88 L34 100 L52 102 Z" class="mp-plate" opacity=".85"/>
        <path d="M140 72 L170 82 L174 104 L146 108 L132 90 Z" class="mp-metal"/>
        <path d="M144 80 L164 88 L166 100 L148 102 Z" class="mp-plate" opacity=".85"/>
      </g>
      <g class="mech-part" data-stage="3">
        <rect x="18" y="112" width="26" height="40" rx="12" class="mp-metal"/>
        <rect x="8" y="126" width="14" height="11" rx="4" class="mp-dark"/>
        <circle cx="18" cy="131.5" r="3" class="mp-glow"/>
        <rect x="156" y="112" width="26" height="40" rx="12" class="mp-metal"/>
        <rect x="178" y="126" width="14" height="11" rx="4" class="mp-dark"/>
        <circle cx="182" cy="131.5" r="3" class="mp-glow"/>
      </g>
      <g class="mech-part" data-stage="4">
        <path d="M62 146 H92 V186 H62 Z" class="mp-metal"/>
        <path d="M68 154 V178 M74 154 V178 M80 154 V178 M86 154 V178" class="mp-line"/>
        <path d="M108 146 H138 V186 H108 Z" class="mp-metal"/>
        <path d="M114 154 V178 M120 154 V178 M126 154 V178 M132 154 V178" class="mp-line"/>
      </g>
      <g class="mech-part" data-stage="5">
        <path d="M78 32 L84 14 L94 24 L100 8 L106 24 L116 14 L122 32 Z" fill="#ffd84d" stroke="#1b2438" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="100" cy="21" r="3" fill="#fff8dd" stroke="#1b2438" stroke-width="2"/>
        <path d="M76 128 H124 L120 144 H80 Z" fill="#ffd84d" stroke="#1b2438" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M86 134 H114" class="mp-line"/>
      </g>
      <g class="mech-part" data-stage="2" data-path-variant="speed">
        <path d="M46 86 L52 86 L47 94 L53 94 L40 104 L44 95 L38 95 Z" fill="#7dd3fc" stroke="#1b2438" stroke-width="2.4" stroke-linejoin="round"/>
      </g>
      <g class="mech-part" data-stage="2" data-path-variant="precision">
        <path d="M44 86 V104 M35 95 H53" stroke="#b8f24a" stroke-width="4" stroke-linecap="round" fill="none"/>
        <circle cx="44" cy="95" r="3.4" fill="#f7fff0" stroke="#1b2438" stroke-width="2"/>
      </g>
      <g class="mech-part" data-stage="2" data-path-variant="wisdom">
        <path d="M44 85 L53 95 L44 105 L35 95 Z" fill="#c4b5fd" stroke="#1b2438" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="44" cy="95" r="3.2" fill="#f3ecff" stroke="#1b2438" stroke-width="2"/>
      </g>
    </g>
  `;

  /* 战术模组：每 2 题三选一，装入 4 个槽位，形成本局构筑。
     效果只作用于收益、时间、漂移、连击与干扰提示，不改变答题判定。 */
  const MODULE_SLOTS = 4;
  const DRAFT_AT = [2, 4, 6, 8];
  const MODULE_TAG_LABELS = { speed: "疾风", precision: "圣裁", wisdom: "神谕", general: "通用" };
  const MODULE_TAG_COLORS = { speed: "#7dd3fc", precision: "#b8f24a", wisdom: "#c4b5fd", general: "#ffd84d" };
  const MODULE_RARITY_LABELS = { white: "标准", blue: "强化", gold: "核心" };
  const BUILD_NAMES = {
    speed: "疾风过载流",
    precision: "圣裁排除流",
    wisdom: "神谕增幅流",
    general: "均衡实验流"
  };

  const MODULES = [
    { id: "buffer", name: "时间缓冲", icon: "◷", tag: "speed", rarity: "white", desc: "能量舱下落速度 -15%", effect: { timeAdd: 3 } },
    { id: "nozzle", name: "矢量喷口", icon: "⌁", tag: "speed", rarity: "blue", desc: "能量舱漂移速度 -22%", effect: { driftMul: 0.78 } },
    { id: "afterburner", name: "加力燃烧", icon: "⟐", tag: "speed", rarity: "gold", desc: "收益 +15%，横移 +15%", effect: { gainMul: 1.15, driftMul: 1.15 } },
    { id: "calibration", name: "精准校准", icon: "⌖", tag: "precision", rarity: "white", desc: "每次答对额外 +4 能量", effect: { flatGain: 4 } },
    { id: "jammer", name: "干扰排除", icon: "◈", tag: "precision", rarity: "blue", desc: "每题压暗 1 个错误能量舱", effect: { scan: 1 } },
    { id: "gyro", name: "陀螺稳定", icon: "◎", tag: "precision", rarity: "blue", desc: "首次断连不扣连击", effect: { comboShield: 1 } },
    { id: "amplifier", name: "能量增幅", icon: "▲", tag: "wisdom", rarity: "blue", desc: "能量与积分 +20%", effect: { gainMul: 1.2 } },
    { id: "capacitor", name: "过载电容", icon: "◆", tag: "wisdom", rarity: "gold", desc: "连击 ≥2 时收益再 +25%", effect: { comboMul: 1.25, comboAt: 2 } },
    { id: "prediction", name: "预读模块", icon: "✦", tag: "wisdom", rarity: "gold", desc: "下落 -10%，压暗 1 个错误舱", effect: { timeAdd: 2, scan: 1 } },
    { id: "parallel", name: "双核并联", icon: "⧉", tag: "general", rarity: "white", desc: "收益 +10%，横移 +10%", effect: { gainMul: 1.1, driftMul: 1.1 } },
    { id: "overclock", name: "超频芯片", icon: "⌬", tag: "general", rarity: "gold", desc: "收益 +30%，下落 +14%", effect: { gainMul: 1.3, timeAdd: -2 } },
    { id: "precharge", name: "应急电容", icon: "◐", tag: "general", rarity: "white", desc: "装配时立即 +8 能量", effect: { instantEnergy: 8 } }
  ];

  const EVO_PATHS = {
    speed: { name: "疾风形态", en: "ZEPHYR", color: "#7dd3fc", attr: "速度" },
    precision: { name: "圣裁形态", en: "EDICT", color: "#b8f24a", attr: "精准" },
    wisdom: { name: "神谕形态", en: "ORACLE", color: "#c4b5fd", attr: "智慧" }
  };

  const ATTR_KEYS = ["speed", "precision", "wisdom"];
  const ATTR_LABELS = { speed: "速度", precision: "精准", wisdom: "智慧" };

  /* =========================================================
     DOM 与状态
     ========================================================= */

  const $ = (id) => document.getElementById(id);

  const el = {
    brand: $("brand"),
    dexCount: $("dexCount"),
    soundToggle: $("soundToggle"),
    soundLabel: $("soundLabel"),
    hero: $("hero"),
    stage: $("stage"),
    heroRarity: $("heroRarity"),
    heroQuote: $("heroQuote"),
    heroAvatar: $("heroAvatar"),
    menuModeText: $("menuModeText"),
    stageMode: $("stageMode"),
    gameSelect: $("gameSelect"),
    gameSelectTrack: $("gameSelectTrack"),
    playBrief: $("playBrief"),
    footerTip: $("footerTip"),
    modePicker: $("modePicker"),
    runBrief: $("runBrief"),
    briefText: $("briefText"),
    briefShield: $("briefShield"),
    heroInfo: $("heroInfo"),
    heroStatus: $("heroStatus"),
    heroStatusText: $("heroStatusText"),
    heroLevel: $("heroLevel"),
    heroRole: $("heroRole"),
    heroName: $("heroName"),
    heroEn: $("heroEn"),
    heroDesc: $("heroDesc"),
    heroStats: $("heroStats"),
    heroSkillName: $("heroSkillName"),
    heroSkillDesc: $("heroSkillDesc"),
    statusHint: $("statusHint"),
    grid: $("entityGrid"),
    toast: $("toast"),
    hangarBtn: $("hangarBtn"),
    hangarPanel: $("hangarPanel"),
    hangarClose: $("hangarClose"),
    codexBtn: $("codexBtn"),
    codexPanel: $("codexPanel"),
    codexList: $("codexList"),
    codexClose: $("codexClose"),

    startGameBtn: $("startGameBtn"),
    gameOverlay: $("gameOverlay"),
    gameShell: $("gameShell"),
    gameTitle: $("gameTitle"),
    gameProgress: $("gameProgress"),
    gameScore: $("gameScore"),
    gameCombo: $("gameCombo"),
    gameComboChip: $("gameComboChip"),
    gameShield: $("gameShield"),
    gameShieldChip: $("gameShieldChip"),
    gameModeBtn: $("gameModeBtn"),
    gameModeText: $("gameModeText"),
    overdriveBanner: $("overdriveBanner"),
    gameClose: $("gameClose"),
    gameEnergyFill: $("gameEnergyFill"),
    gameEnergyBar: $("gameEnergyBar"),
    gameEnergyPct: $("gameEnergyPct"),
    gameEnergyHint: $("gameEnergyHint"),
    gameBody: $("gameBody"),
    reactorPanel: $("reactorPanel"),
    reactorTarget: $("reactorTarget"),
    gameAvatar: $("gameAvatar"),
    gameEntityName: $("gameEntityName"),
    gameStatusBadge: $("gameStatusBadge"),
    gameStatusText: $("gameStatusText"),
    gameSpeech: $("gameSpeech"),
    targetLabel: $("targetLabel"),
    questionTheme: $("questionTheme"),
    questionIndex: $("questionIndex"),
    gameWord: $("gameWord"),
    gamePhonetic: $("gamePhonetic"),
    speakWord: $("speakWord"),
    questionAsk: $("questionAsk"),
    energyField: $("energyField"),
    podLayer: $("podLayer"),
    fieldHint: $("fieldHint"),
    fieldClock: $("fieldClock"),
    waveTimerFill: $("waveTimerFill"),
    evoMeter: $("evoMeter"),
    evoStageText: $("evoStageText"),
    evoFormName: $("evoFormName"),
    partCountText: $("partCountText"),
    evoFill: $("evoFill"),
    moduleBar: $("moduleBar"),
    moduleCountText: $("moduleCountText"),
    moduleSlots: $("moduleSlots"),
    moduleDraft: $("moduleDraft"),
    draftCards: $("draftCards"),
    draftSkip: $("draftSkip"),
    attrSpeed: $("attrSpeed"),
    attrPrecision: $("attrPrecision"),
    attrWisdom: $("attrWisdom"),
    attrSpeedFill: $("attrSpeedFill"),
    attrPrecisionFill: $("attrPrecisionFill"),
    attrWisdomFill: $("attrWisdomFill"),
    evoPath: $("evoPath"),
    dragLayer: $("dragLayer"),
    resultAttrs: $("resultAttrs"),
    gameFeedback: $("gameFeedback"),
    questionStamp: $("questionStamp"),
    questionStampText: $("questionStampText"),
    gameResult: $("gameResult"),
    resultKicker: $("resultKicker"),
    resultTitle: $("resultTitle"),
    resultStars: $("resultStars"),
    resultDesc: $("resultDesc"),
    resultCorrect: $("resultCorrect"),
    resultCombo: $("resultCombo"),
    resultScore: $("resultScore"),
    resultWrong: $("resultWrong"),
    playAgainBtn: $("playAgainBtn"),
    backToDexBtn: $("backToDexBtn")
  };

  const state = {
    selectedId: "reactor",
    runMode: "cruise",
    unlocked: false,
    soundOn: true,
    logoTimes: [],
    renderToken: 0,
    evolution: loadEvolution(),
    evolutionPaths: loadEvolutionPaths()
  };

  const game = {
    active: false,
    locked: false,
    deck: [],
    modes: [],
    mode: "en2cn",
    index: 0,
    score: 0,
    energy: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    wrong: [],
    timer: 0,
    raf: 0,
    lastTs: 0,
    pods: [],
    fieldBounds: null,
    drag: null,
    evoStage: 1,
    evoPath: "precision",
    partCount: 0,
    parts: [],
    modules: [],
    draftChoices: [],
    draftOpen: false,
    comboShield: 0,
    shield: 3,
    shieldMax: 3,
    overdrive: 0,
    overdriveMax: OVERDRIVE_TIME,
    finalWave: false,
    maxShield: 3,
    attrs: { speed: 0, precision: 0, wisdom: 0 },
    qStart: 0,
    speakUsed: false,
    badDrops: 0,
    coreReleased: false
  };

  /* =========================================================
     音效：Web Audio 合成，不依赖音频文件
     ========================================================= */

  let audioCtx = null;
  let masterGain = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.68;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, duration = 0.1, type = "triangle", volume = 0.05, delay = 0, slideTo = null) {
    if (!audioCtx || !masterGain) return;
    const start = audioCtx.currentTime + delay;
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(1, freq), start);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function playSound(name) {
    if (!state.soundOn) return;
    if (!ensureAudio()) return;

    switch (name) {
      case "select":
        tone(520, 0.07, "triangle", 0.05);
        tone(780, 0.09, "triangle", 0.04, 0.06);
        break;
      case "toggle":
        tone(360, 0.08, "square", 0.035);
        tone(540, 0.1, "square", 0.03, 0.07);
        break;
      case "charge":
        tone(260, 0.22, "sawtooth", 0.028, 0, 900);
        tone(520, 0.16, "sine", 0.022, 0.04, 1200);
        break;
      case "tick":
        tone(700, 0.045, "square", 0.018, 0, 900);
        break;
      case "error":
        tone(200, 0.11, "square", 0.04, 0, 150);
        tone(160, 0.12, "square", 0.03, 0.1, 120);
        break;
      case "summon":
        tone(440, 0.08, "triangle", 0.03);
        tone(660, 0.08, "triangle", 0.03, 0.06);
        tone(880, 0.12, "triangle", 0.03, 0.12);
        break;
      case "unlock":
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          tone(freq, 0.14, "triangle", 0.05, index * 0.09);
        });
        break;
      case "easter":
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          tone(freq, 0.11, "sine", 0.04, index * 0.07);
        });
        break;
      case "correct":
        tone(660, 0.08, "triangle", 0.045);
        tone(880, 0.09, "triangle", 0.04, 0.07);
        tone(1174.66, 0.13, "sine", 0.032, 0.15);
        break;
      case "wrong":
        tone(300, 0.12, "square", 0.035, 0, 190);
        tone(190, 0.16, "square", 0.028, 0.11, 140);
        tone(96, 0.24, "sawtooth", 0.03, 0.02, 62);
        break;
      case "cellTap":
        tone(640, 0.035, "square", 0.018, 0, 940);
        tone(980, 0.05, "sine", 0.015, 0.026);
        break;
      case "cellGrab":
        tone(310, 0.08, "triangle", 0.03, 0, 640);
        tone(780, 0.09, "sine", 0.022, 0.055, 1040);
        break;
      case "correctCombo":
        [660, 880, 1174.66, 1567.98].forEach((freq, index) => {
          tone(freq, 0.1, "triangle", 0.042, index * 0.055);
        });
        tone(1567.98, 0.16, "sine", 0.028, 0.24);
        break;
      case "energyFull":
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, index) => {
          tone(freq, 0.18, "sine", 0.038, index * 0.06);
        });
        break;
      case "evolve":
        [392, 523.25, 659.25, 880].forEach((freq, index) => {
          tone(freq, 0.15, "triangle", 0.045, index * 0.07);
        });
        tone(1046.5, 0.3, "sine", 0.03, 0.3, 1568);
        break;
      case "levelStart":
        [392, 523.25, 659.25].forEach((freq, index) => {
          tone(freq, 0.12, "triangle", 0.045, index * 0.08);
        });
        break;
      case "levelWin":
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, index) => {
          tone(freq, 0.16, "triangle", 0.045, index * 0.09);
        });
        break;
      case "levelLose":
        tone(392, 0.18, "sawtooth", 0.03, 0, 300);
        tone(261.63, 0.26, "sawtooth", 0.026, 0.16, 170);
        break;
      default:
        break;
    }
  }

  /* =========================================================
     渲染
     ========================================================= */

  function buildCards() {
    el.grid.innerHTML = ENTITIES.map((entity) => {
      const locked = Boolean(entity.hidden);
      const stage = entityEvo(entity.id);
      return `<button class="entity-card${locked ? " is-locked" : ""}" type="button" data-id="${entity.id}" data-evo="${stage}" style="--accent:${entity.accent};--accent-soft:${entity.accentSoft}" aria-pressed="false" aria-label="${locked ? "未解锁实体，点击查看线索" : entity.name}">
        <span class="card-top">
          <span class="card-rarity">${entity.rarity}</span>
          <span class="card-status" data-status="${entity.status}">
            <span class="status-dot"></span>
            <span class="status-text">${STATUS[entity.status].label}</span>
          </span>
        </span>
        <span class="card-art" data-evo="${stage}">${entity.art()}<span class="evo-rings" aria-hidden="true"><i></i><i></i><i></i></span></span>
        <span class="card-name">${entity.name}</span>
        <span class="card-en">${entity.en}</span>
        <span class="card-meta">
          <span>Lv.${entity.level}</span>
          <span>能量 ${entity.stats.energy}</span>
          <span class="card-evo">EVO ${stage}</span>
        </span>
        <span class="card-cta">查看档案 <span aria-hidden="true">→</span></span>
        ${locked ? `<span class="lock-cover"><span class="lock-glyph">?</span><strong>量子态锁定</strong><span>连点左上角徽章 5 次</span></span>` : ""}
      </button>`;
    }).join("");
  }

  function renderHero(entity, animate = true) {
    const token = ++state.renderToken;

    const apply = () => {
      if (token !== state.renderToken) return;

      const stage = entityEvo(entity.id);
      const path = state.evolutionPaths[entity.id] || "precision";
      el.hero.style.setProperty("--accent", entity.accent);
      el.hero.style.setProperty("--accent-soft", entity.accentSoft);
      el.hero.dataset.status = entity.status;
      el.hero.dataset.path = path;
      el.heroRarity.textContent = stage > 0 ? `${entity.rarity} · EVO ${stage}` : entity.rarity;
      el.heroQuote.textContent = `“${entity.quote}”`;
      el.heroAvatar.innerHTML = entity.art();
      setEvoForm(el.heroAvatar, stage, path);
      el.heroAvatar.style.setProperty("--path", EVO_PATHS[path].color);
      ensureEvoRings(el.heroAvatar);
      el.heroAvatar.setAttribute("aria-label", `点击打开机库查看${entity.name}`);
      el.heroName.textContent = entity.name;
      el.heroEn.textContent = entity.en;
      el.heroDesc.textContent = entity.desc;
      el.heroLevel.textContent = `Lv.${entity.level}`;
      el.heroRole.textContent = entity.role;
      el.heroStatus.dataset.status = entity.status;
      el.heroStatusText.textContent = STATUS[entity.status].label;
      el.statusHint.textContent = STATUS[entity.status].hint;
      el.heroSkillName.textContent = entity.skill.name;
      el.heroSkillDesc.textContent = entity.skill.desc;

      el.heroStats.innerHTML = Object.keys(entity.stats).map((key) => `
        <div class="stat-row">
          <div class="stat-label"><span>${STAT_LABELS[key]}</span><strong>${entity.stats[key]}</strong></div>
          <div class="stat-track"><span class="stat-fill" data-value="${entity.stats[key]}"></span></div>
        </div>
      `).join("");

      requestAnimationFrame(() => {
        el.heroStats.querySelectorAll(".stat-fill").forEach((fill) => {
          fill.style.width = `${fill.dataset.value}%`;
        });
      });
    };

    if (animate && !REDUCED) {
      el.heroAvatar.classList.add("is-swapping");
      el.heroInfo.classList.add("is-swapping");
      window.setTimeout(() => {
        if (token !== state.renderToken) return;
        apply();
        requestAnimationFrame(() => {
          el.heroAvatar.classList.remove("is-swapping");
          el.heroInfo.classList.remove("is-swapping");
        });
      }, 145);
    } else {
      apply();
    }
  }

  function renderGameSelect() {
    if (!el.gameSelectTrack) return;
    el.gameSelectTrack.innerHTML = ENTITIES.map((entity) => {
      const meta = PLAY_META[entity.id] || PLAY_META.reactor;
      const locked = entity.hidden && !state.unlocked;
      return `<button class="game-chip${locked ? " is-locked" : ""}" type="button" data-id="${entity.id}"
        style="--accent:${entity.accent}" aria-pressed="${state.selectedId === entity.id}"
        ${locked ? 'aria-disabled="true"' : ""}>
        <span class="chip-sigil" aria-hidden="true">${meta.sigil}</span>
        <span class="chip-copy"><b>${entity.name}</b><em>${meta.tag}</em></span>
      </button>`;
    }).join("");
  }

  function syncPlayMeta(entity) {
    const meta = PLAY_META[entity.id] || PLAY_META.reactor;
    const isReactor = entity.id === "reactor";

    if (el.modePicker) el.modePicker.hidden = !isReactor;
    if (el.runBrief) el.runBrief.hidden = !isReactor;
    if (el.stageMode) el.stageMode.hidden = !isReactor;
    if (el.playBrief) {
      el.playBrief.hidden = isReactor;
      el.playBrief.textContent = isReactor ? "" : meta.brief;
    }
    if (el.footerTip) el.footerTip.textContent = `作战提示：${meta.brief}`;
    if (el.startGameBtn) {
      el.startGameBtn.innerHTML = `<span class="btn-icon" aria-hidden="true">▶</span>${meta.cta}<small>${meta.sub}</small>`;
    }
  }

  function selectEntity(id, options = {}) {
    const entity = ENTITIES.find((item) => item.id === id);
    if (!entity) return false;
    if (entity.hidden && !state.unlocked) return false;

    state.selectedId = id;
    el.grid.querySelectorAll(".entity-card").forEach((card) => {
      card.setAttribute("aria-pressed", String(card.dataset.id === id));
    });
    renderGameSelect();
    syncPlayMeta(entity);

    renderHero(entity, options.animate !== false);

    if (options.scroll) {
      const rect = el.hero.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.35) {
        el.hero.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
      }
    }

    return true;
  }

  function updateCardStatus(entity) {
    const card = el.grid.querySelector(`[data-id="${entity.id}"]`);
    if (!card) return;
    const badge = card.querySelector(".card-status");
    const text = card.querySelector(".status-text");
    if (badge) badge.dataset.status = entity.status;
    if (text) text.textContent = STATUS[entity.status].label;
  }

  function currentEntity() {
    return ENTITIES.find((entity) => entity.id === state.selectedId) || ENTITIES[0];
  }

  /* =========================================================
     视觉反馈
     ========================================================= */

  let toastTimer = 0;

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, 2300);
  }

  function spawnRipple(card, event) {
    const rect = card.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.2;
    const x = event && event.detail ? event.clientX - rect.left : rect.width / 2;
    const y = event && event.detail ? event.clientY - rect.top : rect.height / 2;

    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    card.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  }

  function burstParticles(container, count, color) {
    if (REDUCED) return;
    const colors = [color, "#ffd84d", "#ffffff"];

    for (let index = 0; index < count; index += 1) {
      const particle = document.createElement("span");
      particle.className = "burst-particle";
      particle.style.left = "50%";
      particle.style.top = "50%";
      particle.style.background = colors[index % colors.length];
      container.appendChild(particle);

      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.4;
      const distance = 54 + Math.random() * 78;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;

      if (typeof particle.animate !== "function") {
        particle.remove();
        continue;
      }

      const animation = particle.animate(
        [
          { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
          { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0)`, opacity: 0 }
        ],
        { duration: 540 + Math.random() * 380, easing: "cubic-bezier(.2,.8,.3,1)" }
      );
      animation.onfinish = () => particle.remove();
    }
  }

  function floatText(container, text, variant) {
    if (REDUCED) return;
    const label = document.createElement("span");
    label.className = variant ? `float-text is-${variant}` : "float-text";
    label.textContent = text;
    container.appendChild(label);

    if (typeof label.animate !== "function") {
      label.remove();
      return;
    }

    const animation = label.animate(
      [
        { transform: "translate(-50%, -50%) translateY(0) scale(.9)", opacity: 1 },
        { transform: "translate(-50%, -50%) translateY(-72px) scale(1)", opacity: 0 }
      ],
      { duration: 900, easing: "cubic-bezier(.16,.8,.3,1)" }
    );
    animation.onfinish = () => label.remove();
    animation.oncancel = () => label.remove();
  }

  function launchConfetti(count = 30) {
    if (REDUCED) return;

    document.querySelectorAll(".confetti-layer").forEach((layer) => layer.remove());
    const layer = document.createElement("div");
    layer.className = "confetti-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    const colors = ["#b8f24a", "#ff9a7a", "#7dd3fc", "#ffd84d", "#c4b5fd", "#f0abfc"];

    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${-24 - Math.random() * 30}px`;
      piece.style.width = `${6 + Math.random() * 8}px`;
      piece.style.height = `${8 + Math.random() * 10}px`;
      piece.style.background = colors[index % colors.length];
      layer.appendChild(piece);

      if (typeof piece.animate !== "function") {
        piece.remove();
        continue;
      }

      const horizontal = (Math.random() - 0.5) * 180;
      const rotate = (Math.random() - 0.5) * 900;
      const animation = piece.animate(
        [
          { transform: "translate3d(0, 0, 0) rotate(0deg)", opacity: 1 },
          { transform: `translate3d(${horizontal}px, ${window.innerHeight + 60}px, 0) rotate(${rotate}deg)`, opacity: 0.9 }
        ],
        { duration: 1200 + Math.random() * 900, easing: "cubic-bezier(.18,.8,.3,1)" }
      );
      animation.onfinish = () => piece.remove();
    }

    window.setTimeout(() => layer.remove(), 2400);
  }

  /* =========================================================
     交互
     ========================================================= */

  function applyRunMode(key, options = {}) {
    const mode = RUN_MODES[key];
    if (!mode) return;
    state.runMode = key;

    if (el.modePicker) {
      el.modePicker.querySelectorAll(".mode-option").forEach((btn) => {
        const on = btn.dataset.mode === key;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    }
    if (el.menuModeText) el.menuModeText.textContent = mode.name;
    if (el.briefText) el.briefText.textContent = mode.desc;
    if (el.briefShield) el.briefShield.textContent = String(mode.shield);
    if (el.gameModeText) el.gameModeText.textContent = mode.name;
    if (el.gameModeBtn) el.gameModeBtn.dataset.mode = key;

    if (options.silent !== true) playSound("toggle");
  }

  function cycleRunMode() {
    const next = MODE_ORDER[(MODE_ORDER.indexOf(state.runMode) + 1) % MODE_ORDER.length];
    applyRunMode(next);
    showToast(`作战模式 · ${RUN_MODES[next].name} · ${RUN_MODES[next].desc}`);
    if (game.active) {
      el.gameSpeech.textContent = `“切换至${RUN_MODES[next].name}模式。”`;
      retriggerClass(el.gameModeBtn, "is-bump", 520);
    }
  }

  function openPanel(panel) {
    if (!panel) return;
    panel.hidden = false;
    syncPanelScrollLock();
    playSound("toggle");
    const focusTarget = panel.querySelector(".panel-close");
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function closePanel(panel) {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    syncPanelScrollLock();
    playSound("toggle");
    el.startGameBtn.focus({ preventScroll: true });
  }

  function syncPanelScrollLock() {
    const anyOpen = !!document.querySelector(".hangar-panel:not([hidden]), .codex-panel:not([hidden])");
    document.body.classList.toggle("is-panel-open", anyOpen);
  }

  function renderCodex() {
    if (!el.codexList) return;
    el.codexList.innerHTML = ENTITIES.filter((entity) => !entity.hidden || state.unlocked).map((entity) => `
      <article class="codex-row" style="--accent:${entity.accent}">
        <span class="codex-badge">${entity.rarity}</span>
        <div class="codex-copy">
          <h3>${entity.name}<em>${entity.en}</em></h3>
          <p>${entity.desc}</p>
          <span class="codex-meta">${entity.role} · Lv.${entity.level} · 能量 ${entity.stats.energy}</span>
        </div>
      </article>
    `).join("");
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    el.soundToggle.setAttribute("aria-pressed", String(state.soundOn));
    el.soundToggle.classList.toggle("is-muted", !state.soundOn);
    el.soundLabel.textContent = state.soundOn ? "音效 开" : "音效 关";

    if (state.soundOn) {
      playSound("toggle");
      showToast("音效已开启");
    } else {
      showToast("音效已关闭");
    }
  }

  function unlockQuantum() {
    if (state.unlocked) {
      showToast("量子猫：我一直在图鉴里。");
      return;
    }

    state.unlocked = true;
    el.dexCount.textContent = "06";

    const card = el.grid.querySelector('[data-id="quantum"]');
    if (!card) return;

    card.classList.remove("is-locked");
    card.classList.add("is-unlocking");
    card.setAttribute("aria-label", "量子猫");
    const cover = card.querySelector(".lock-cover");
    if (cover) cover.setAttribute("aria-hidden", "true");

    playSound("unlock");
    launchConfetti(38);
    showToast("彩蛋解锁：量子猫加入图鉴！");

    window.setTimeout(() => {
      selectEntity("quantum", { animate: true, scroll: true });
      card.classList.remove("is-unlocking");
    }, REDUCED ? 0 : 620);
  }

  function handleBrandClick() {
    const now = Date.now();
    state.logoTimes = state.logoTimes.filter((time) => now - time < 2600);
    state.logoTimes.push(now);

    el.brand.classList.remove("is-wiggling");
    void el.brand.offsetWidth;
    el.brand.classList.add("is-wiggling");
    playSound("tick");

    if (state.logoTimes.length >= 5) {
      state.logoTimes = [];
      unlockQuantum();
    }
  }

  function bindParallax() {
    if (REDUCED || !window.matchMedia("(hover: hover)").matches) return;

    let frame = 0;
    let lastEvent = null;

    el.stage.addEventListener("pointermove", (event) => {
      lastEvent = event;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (!lastEvent) return;
        const rect = el.stage.getBoundingClientRect();
        const x = (lastEvent.clientX - rect.left) / rect.width - 0.5;
        const y = (lastEvent.clientY - rect.top) / rect.height - 0.5;
        el.stage.style.setProperty("--px", `${(x * 20).toFixed(2)}px`);
        el.stage.style.setProperty("--py", `${(y * 16).toFixed(2)}px`);
        el.stage.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
        el.stage.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
      });
    }, { passive: true });

    el.stage.addEventListener("pointerleave", () => {
      lastEvent = null;
      el.stage.style.setProperty("--px", "0px");
      el.stage.style.setProperty("--py", "0px");
      el.stage.style.setProperty("--rx", "0deg");
      el.stage.style.setProperty("--ry", "0deg");
    });
  }

  /* =========================================================
     单词反应堆 · 关卡逻辑
     ========================================================= */

  function shuffle(list) {
    const copy = list.slice();
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  }

  function comboMultiplier(streak) {
    if (streak >= 8) return 2;
    if (streak >= 5) return 1.5;
    if (streak >= 3) return 1.2;
    return 1;
  }

  const CELL_COLORS = ["#b8f24a", "#7dd3fc", "#ffd84d", "#c4b5fd"];

  const CELL_ICONS = [
    '<path d="M13 2 5 14h6l-1 8 9-13h-6l1-7Z"></path>',
    '<path d="M12 2 21 7v10l-9 5-9-5V7l9-5Z"></path><path d="M12 8v8"></path>',
    '<path d="M3 12h4l3-7 4 14 3-7h4"></path>',
    '<circle cx="12" cy="12" r="3"></circle><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"></ellipse>'
  ];

  function cellIcon(index) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${CELL_ICONS[index]}</svg>`;
  }

  function showQuestionStamp(text, state) {
    el.questionStampText.textContent = text;
    el.questionStamp.classList.remove("is-show", "is-correct", "is-wrong");
    void el.questionStamp.offsetWidth;
    el.questionStamp.classList.add("is-show", `is-${state}`);
  }

  function pulseReactor(className) {
    el.reactorPanel.classList.remove("is-surge", "is-alert");
    void el.reactorPanel.offsetWidth;
    el.reactorPanel.classList.add(className);
    window.setTimeout(() => el.reactorPanel.classList.remove(className), 700);
  }

  function retriggerClass(node, className, duration = 600) {
    if (!node) return;
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    window.setTimeout(() => node.classList.remove(className), duration);
  }

  /* =========================================================
     实体进化
     ========================================================= */

  function loadEvolution() {
    try {
      const raw = window.localStorage.getItem(EVO_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (error) {
      return {};
    }
  }

  function saveEvolution() {
    try {
      window.localStorage.setItem(EVO_KEY, JSON.stringify(state.evolution));
    } catch (error) {
      /* 存储不可用时只保留本次会话内的进化 */
    }
  }

  function loadEvolutionPaths() {
    try {
      const raw = window.localStorage.getItem(EVO_PATH_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (error) {
      return {};
    }
  }

  function saveEvolutionPath(id, path) {
    state.evolutionPaths[id] = path;
    try {
      window.localStorage.setItem(EVO_PATH_KEY, JSON.stringify(state.evolutionPaths));
    } catch (error) {
      /* 存储不可用时只保留本次会话内的进化方向 */
    }
  }

  function dominantPath(attrs) {
    if (!attrs) return "precision";
    const ranked = [...ATTR_KEYS].sort((a, b) => (attrs[b] || 0) - (attrs[a] || 0));
    if ((attrs[ranked[0]] || 0) === 0) return "precision";
    return ranked[0];
  }

  function entityEvo(id) {
    const xp = Number(state.evolution[id] || 0);
    return Math.max(0, Math.min(EVO_MAX_STAGE, Math.floor(xp / EVO_PER_STAGE)));
  }

  function addEvolutionXp(id, amount) {
    state.evolution[id] = Math.max(0, Number(state.evolution[id] || 0) + amount);
    saveEvolution();
  }

  function evoStageFromEnergy(energy) {
    let stage = 1;
    for (let i = 1; i < FORM_THRESHOLDS.length; i += 1) {
      if (energy >= FORM_THRESHOLDS[i]) stage = i + 1;
    }
    return Math.min(EVO_MAX_STAGE, stage);
  }

  function evoLabel(stage) {
    return ["0", "I", "II", "III", "IV", "V"][Math.max(0, Math.min(EVO_MAX_STAGE, stage))];
  }

  function renderPartMeter() {
    if (el.partCountText) el.partCountText.textContent = String(game.partCount);
  }

  function installNextPart() {
    if (game.partCount >= PART_SEQUENCE.length) return "";
    const name = PART_SEQUENCE[game.partCount];
    game.partCount += 1;
    game.parts.push(name);
    renderPartMeter();
    syncMechParts();
    flashMechPart(game.partCount);
    retriggerClass(el.evoMeter, "is-install", 480);
    return name;
  }

  function injectMechRig(art) {
    if (!art || art.includes("mech-rig")) return art;
    const open = art.match(/<g class="art-bob"[^>]*>/);
    if (!open) return art;
    const contentStart = open.index + open[0].length;
    const tagRe = /<g\b|<\/g>/g;
    tagRe.lastIndex = contentStart;
    let depth = 1;
    let match = tagRe.exec(art);
    while (match) {
      depth += match[0] === "</g>" ? -1 : 1;
      if (depth === 0) {
        return `${art.slice(0, contentStart)}${MECH_RIG_BACK}${art.slice(contentStart, match.index)}${MECH_RIG_FRONT}${art.slice(match.index)}`;
      }
      match = tagRe.exec(art);
    }
    return art;
  }

  function syncMechParts() {
    if (!el.gameAvatar) return;
    el.gameAvatar.querySelectorAll(".mech-rig [data-stage]").forEach((node) => {
      node.classList.toggle("is-on", game.evoStage >= Number(node.dataset.stage || 0));
    });
    el.gameAvatar.querySelectorAll(".mech-rig [data-part]").forEach((node) => {
      node.classList.toggle("is-on", game.partCount >= Number(node.dataset.part || 0));
    });
  }

  function flashMechPart(index) {
    const node = el.gameAvatar && el.gameAvatar.querySelector(`.mech-rig [data-part="${index}"]`);
    if (!node) return;
    node.classList.remove("is-new");
    void node.getBoundingClientRect();
    node.classList.add("is-new");
    window.setTimeout(() => node.classList.remove("is-new"), 640);
  }

  /* ---------------------------------------------------------
     战术模组：抽取、装配与效果聚合
     --------------------------------------------------------- */

  function getRunModifiers() {
    const mods = {
      gainMul: 1,
      comboMul: 1,
      comboAt: 99,
      timeAdd: 0,
      driftMul: 1,
      comboShield: 0,
      scan: 0,
      flatGain: 0
    };
    game.modules.forEach((mod) => {
      const effect = mod.effect || {};
      if (effect.gainMul) mods.gainMul *= effect.gainMul;
      if (effect.comboMul) {
        mods.comboMul *= effect.comboMul;
        mods.comboAt = Math.min(mods.comboAt, effect.comboAt || 2);
      }
      if (effect.timeAdd) mods.timeAdd += effect.timeAdd;
      if (effect.driftMul) mods.driftMul *= effect.driftMul;
      if (effect.comboShield) mods.comboShield = Math.max(mods.comboShield, effect.comboShield);
      if (effect.scan) mods.scan = Math.max(mods.scan, effect.scan);
      if (effect.flatGain) mods.flatGain += effect.flatGain;
    });
    // 时间类模组在拦截玩法里转化为下落速度：+3 秒 ≈ 下落 -15%
    mods.fallMul = Math.pow(0.9, mods.timeAdd / 3);
    return mods;
  }

  function rarityTier(ownedCount) {
    if (ownedCount <= 0) return ["white"];
    if (ownedCount === 1) return ["white", "blue"];
    if (ownedCount === 2) return ["blue"];
    return ["blue", "gold"];
  }

  function drawModuleChoices(count = 3) {
    const rarities = rarityTier(game.modules.length);
    const owned = new Set(game.modules.map((mod) => mod.id));
    let pool = MODULES.filter((mod) => rarities.includes(mod.rarity) && !owned.has(mod.id));
    if (pool.length < count) pool = MODULES.filter((mod) => !owned.has(mod.id));

    const picked = [];
    const preferred = pool.filter((mod) => mod.tag === game.evoPath);
    if (preferred.length) picked.push(preferred[Math.floor(Math.random() * preferred.length)]);

    const rest = shuffle(pool.filter((mod) => !picked.includes(mod)));
    while (picked.length < count && rest.length) picked.push(rest.pop());
    return shuffle(picked);
  }

  function renderModuleBar() {
    if (!el.moduleSlots) return;
    if (el.moduleCountText) el.moduleCountText.textContent = String(game.modules.length);
    const slots = [];
    for (let i = 0; i < MODULE_SLOTS; i += 1) {
      const mod = game.modules[i];
      if (mod) {
        slots.push(`<span class="module-slot is-filled" data-tag="${mod.tag}" data-rarity="${mod.rarity}" style="--tag-color:${MODULE_TAG_COLORS[mod.tag]}" title="${mod.name} · ${mod.desc}" aria-label="${mod.name}：${mod.desc}"><b aria-hidden="true">${mod.icon}</b><em>${mod.name}</em></span>`);
      } else {
        slots.push(`<span class="module-slot is-empty" aria-hidden="true"><b>+</b></span>`);
      }
    }
    el.moduleSlots.innerHTML = slots.join("");
  }

  function openModuleDraft() {
    if (!game.active || game.draftOpen) return;
    const choices = drawModuleChoices(3);
    if (!choices.length) {
      nextQuestion();
      return;
    }
    game.draftChoices = choices;
    game.draftOpen = true;
    el.draftCards.innerHTML = choices.map((mod, index) => `
      <button class="draft-card" type="button" data-index="${index}" data-tag="${mod.tag}" data-rarity="${mod.rarity}" style="--tag-color:${MODULE_TAG_COLORS[mod.tag]}">
        <span class="draft-rare">${MODULE_RARITY_LABELS[mod.rarity]}</span>
        <span class="draft-icon" aria-hidden="true">${mod.icon}</span>
        <span class="draft-name">${mod.name}</span>
        <span class="draft-tag">${MODULE_TAG_LABELS[mod.tag]}</span>
        <span class="draft-desc">${mod.desc}</span>
        <span class="draft-key" aria-hidden="true">${index + 1}</span>
      </button>
    `).join("");
    el.moduleDraft.hidden = false;
    el.moduleDraft.classList.add("is-open");
    el.gameSpeech.textContent = "“战术模组接口已打开，选择一件强化。”";
    playSound("unlock");
    window.requestAnimationFrame(() => {
      const first = el.draftCards.querySelector(".draft-card");
      if (first) first.focus({ preventScroll: true });
    });
  }

  function closeDraft() {
    game.draftOpen = false;
    game.draftChoices = [];
    if (el.moduleDraft) {
      el.moduleDraft.hidden = true;
      el.moduleDraft.classList.remove("is-open");
    }
    el.gameShell.focus({ preventScroll: true });
  }

  function applyModule(mod) {
    game.modules.push(mod);
    if (mod.effect && mod.effect.instantEnergy) {
      game.energy = Math.min(100, game.energy + mod.effect.instantEnergy);
      updateGameEvolution(evoStageFromEnergy(game.energy));
    }
    const mods = getRunModifiers();
    game.comboShield = Math.max(game.comboShield, mods.comboShield);
    renderModuleBar();
    updateGameHud();
  }

  function chooseDraft(index) {
    if (!game.draftOpen) return;
    const mod = game.draftChoices[index];
    if (!mod) return;
    closeDraft();
    applyModule(mod);
    el.gameFeedback.dataset.state = "correct";
    el.gameFeedback.textContent = `战术模组接入 · ${mod.name} · ${mod.desc}`;
    el.gameSpeech.textContent = `“${mod.name} 已接入，机体获得新的战术能力。”`;
    floatText(el.reactorPanel, `模组 · ${mod.name}`);
    burstParticles(el.reactorPanel, 14, MODULE_TAG_COLORS[mod.tag]);
    playSound("evolve");
    game.timer = window.setTimeout(nextQuestion, 520);
  }

  function skipDraft() {
    if (!game.draftOpen) return;
    closeDraft();
    game.energy = Math.min(100, game.energy + 10);
    updateGameEvolution(evoStageFromEnergy(game.energy));
    updateGameHud();
    el.gameFeedback.dataset.state = "correct";
    el.gameFeedback.textContent = "跳过模组 · 反应堆补偿 +10 能量";
    floatText(el.reactorPanel, "+10 能量");
    playSound("correct");
    game.timer = window.setTimeout(nextQuestion, 520);
  }

  function applyScanMods() {
    const mods = getRunModifiers();
    if (!mods.scan) return;
    const wrongPods = Array.from(el.podLayer.querySelectorAll('.energy-pod[data-correct="false"]'));
    shuffle(wrongPods).slice(0, mods.scan).forEach((node) => node.classList.add("is-scanned"));
  }

  function buildSummary() {
    if (!game.modules.length) return { name: "原型直测流", list: [] };
    const counts = {};
    game.modules.forEach((mod) => {
      counts[mod.tag] = (counts[mod.tag] || 0) + 1;
    });
    const main = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    return {
      name: BUILD_NAMES[main] || "均衡实验流",
      list: game.modules.map((mod) => mod.name)
    };
  }

  function ensureEvoRings(container) {
    if (!container || container.querySelector(".evo-rings")) return;
    const rings = document.createElement("span");
    rings.className = "evo-rings";
    rings.setAttribute("aria-hidden", "true");
    rings.innerHTML = "<i></i><i></i><i></i>";
    container.appendChild(rings);
  }

  function ensureEvoForm(container) {
    if (!container || container.querySelector(".evo-form")) return;
    const form = document.createElement("span");
    form.className = "evo-form";
    form.setAttribute("aria-hidden", "true");
    form.innerHTML = `
      <span class="evo-pillar"></span>
      <span class="evo-halo"></span>
      <span class="evo-wing is-left"><i></i><i></i><i></i></span>
      <span class="evo-wing is-right"><i></i><i></i><i></i></span>
      <span class="evo-blade is-left"></span>
      <span class="evo-blade is-right"></span>
      <span class="evo-crown"><i></i><i></i><i></i></span>
      <span class="evo-orbit"><i></i><i></i></span>
    `;
    container.appendChild(form);
  }

  function setEvoForm(container, stage, path) {
    if (!container) return;
    ensureEvoForm(container);
    container.dataset.evo = String(stage);
    container.dataset.path = path || "precision";
  }

  function applyEntityEvolution(entity) {
    const stage = entityEvo(entity.id);
    const path = state.evolutionPaths[entity.id] || "precision";

    const card = el.grid.querySelector(`[data-id="${entity.id}"]`);
    if (card) {
      card.dataset.evo = String(stage);
      const badge = card.querySelector(".card-evo");
      if (badge) badge.textContent = `EVO ${stage}`;
      const art = card.querySelector(".card-art");
      if (art) {
        art.dataset.evo = String(stage);
        art.dataset.path = path;
        ensureEvoRings(art);
      }
    }

    if (state.selectedId === entity.id) {
      setEvoForm(el.heroAvatar, stage, path);
    }
  }

  function updateAttrPanel() {
    const attrs = game.attrs;
    const cap = 30;
    el.attrSpeed.textContent = String(attrs.speed);
    el.attrPrecision.textContent = String(attrs.precision);
    el.attrWisdom.textContent = String(attrs.wisdom);
    el.attrSpeedFill.style.width = `${Math.min(100, (attrs.speed / cap) * 100)}%`;
    el.attrPrecisionFill.style.width = `${Math.min(100, (attrs.precision / cap) * 100)}%`;
    el.attrWisdomFill.style.width = `${Math.min(100, (attrs.wisdom / cap) * 100)}%`;
    const path = EVO_PATHS[game.evoPath] || EVO_PATHS.precision;
    el.evoPath.textContent = `进化方向 · ${path.name} · ${path.attr}主导`;
    el.evoPath.dataset.path = game.evoPath;
  }

  function refreshEvolutionPath() {
    game.evoPath = dominantPath(game.attrs);
    setEvoForm(el.gameAvatar, game.evoStage, game.evoPath);
    el.gameAvatar.style.setProperty("--path", EVO_PATHS[game.evoPath].color);
    updateAttrPanel();
  }

  function updateGameEvolution(stage) {
    const prev = game.evoStage;
    game.evoStage = stage;
    game.evoPath = dominantPath(game.attrs);

    setEvoForm(el.gameAvatar, stage, game.evoPath);
    el.gameAvatar.style.setProperty("--path", EVO_PATHS[game.evoPath].color);
    el.evoStageText.textContent = evoLabel(stage);
    if (el.evoFormName) el.evoFormName.textContent = EVO_STAGE_NAMES[stage] || EVO_STAGE_NAMES[1];

    el.evoFill.style.width = `${Math.min(100, game.energy)}%`;
    el.gameAvatar.style.setProperty("--evo-power", Math.min(1, game.energy / 100).toFixed(2));
    updateAttrPanel();
    syncMechParts();

    if (stage > prev) {
      const path = EVO_PATHS[game.evoPath];
      retriggerClass(el.gameAvatar, "is-evolving", 900);
      retriggerClass(el.evoMeter, "is-evolved", 900);
      retriggerClass(el.reactorPanel, "is-ascend", 1100);
      burstParticles(el.gameAvatar, 22, path.color);
      floatText(el.reactorPanel, `机体进化 · ${EVO_STAGE_NAMES[stage]}`);
      playSound("evolve");
      el.gameSpeech.textContent = `“${EVO_STAGE_NAMES[stage]}形态上线，机体结构已重构！”`;
    }
  }

  function syncGameEntity() {
    const entity = currentEntity();
    el.gameShell.style.setProperty("--accent", entity.accent);
    el.gameShell.style.setProperty("--accent-soft", entity.accentSoft);
    el.gameAvatar.classList.add("is-mech");
    el.gameAvatar.innerHTML = injectMechRig(entity.art());
    setEvoForm(el.gameAvatar, game.evoStage, game.evoPath);
    el.gameAvatar.style.setProperty("--path", EVO_PATHS[game.evoPath].color);
    el.gameEntityName.textContent = entity.name;
    el.gameStatusBadge.dataset.status = entity.status;
    el.gameStatusText.textContent = STATUS[entity.status].label;
    syncMechParts();
  }

  function openGame() {
    const entity = currentEntity();

    stopFieldLoop();
    window.clearTimeout(game.timer);
    game.active = true;
    game.locked = false;
    game.deck = shuffle(GAME_WORDS);
    const half = Math.floor(TOTAL_QUESTIONS / 2);
    game.modes = shuffle([...Array(half).fill("en2cn"), ...Array(TOTAL_QUESTIONS - half).fill("cn2en")]);
    game.index = 0;
    game.score = 0;
    game.energy = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.correctCount = 0;
    game.wrong = [];
    game.pods = [];
    game.drag = null;
    game.evoStage = 1;
    game.evoPath = "precision";
    game.partCount = 0;
    game.parts = [];
    game.modules = [];
    game.draftChoices = [];
    game.draftOpen = false;
    game.comboShield = 0;
    const runMode = RUN_MODES[state.runMode] || RUN_MODES.cruise;
    game.shield = runMode.shield;
    game.shieldMax = runMode.shield;
    game.overdrive = 0;
    game.finalWave = false;
    game.attrs = { speed: 0, precision: 0, wisdom: 0 };
    game.qStart = 0;
    game.speakUsed = false;
    game.badDrops = 0;
    game.coreReleased = false;
    el.dragLayer.innerHTML = "";
    if (el.overdriveBanner) el.overdriveBanner.hidden = true;
    el.energyField.classList.remove("is-overdrive");
    applyRunMode(state.runMode, { silent: true });

    el.gameOverlay.hidden = false;
    el.gameOverlay.setAttribute("aria-hidden", "false");
    el.gameResult.hidden = true;
    el.gameBody.hidden = false;
    if (el.moduleDraft) {
      el.moduleDraft.hidden = true;
      el.moduleDraft.classList.remove("is-open");
    }
    el.draftCards.innerHTML = "";
    el.gameFeedback.textContent = "反应堆待机 · 能量舱即将下落";
    el.gameFeedback.dataset.state = "";
    el.gameSpeech.textContent = "“能量舱开始下落，抓住匹配的那一个！”";
    el.gameShell.scrollTop = 0;
    el.gameOverlay.scrollTop = 0;
    document.body.classList.add("game-open");

    entity.status = "charging";
    updateCardStatus(entity);
    syncGameEntity();
    el.evoStageText.textContent = evoLabel(1);
    if (el.evoFormName) el.evoFormName.textContent = EVO_STAGE_NAMES[1];
    el.evoFill.style.width = "0%";
    el.gameAvatar.style.setProperty("--evo-power", "0");
    setEvoForm(el.gameAvatar, 1, game.evoPath);
    renderPartMeter();
    renderModuleBar();
    el.gameAvatar.style.setProperty("--path", EVO_PATHS[game.evoPath].color);
    updateAttrPanel();

    renderGameQuestion();
    updateGameHud();
    playSound("levelStart");
    el.gameShell.focus({ preventScroll: true });
  }

  function renderGameQuestion() {
    const item = game.deck[game.index];
    if (!item) return;

    stopFieldLoop();
    game.locked = false;
    game.drag = null;
    game.pods = [];
    game.speakUsed = false;
    game.badDrops = 0;
    game.coreReleased = false;
    el.dragLayer.innerHTML = "";

    const mode = game.modes[game.index] || "en2cn";
    game.mode = mode;
    const askEn = mode === "en2cn";

    el.gameTitle.textContent = "第 1 关 · 科技能量启动";
    el.gameProgress.textContent = `${game.index + 1}/${TOTAL_QUESTIONS}`;
    el.questionIndex.textContent = `SEQUENCE ${String(game.index + 1).padStart(2, "0")} / ${TOTAL_QUESTIONS}`;
    el.questionTheme.textContent = item.theme;

    el.targetLabel.textContent = askEn ? "TARGET WORD · 目标词" : "TARGET MEANING · 目标释义";
    el.gameWord.textContent = askEn ? item.word : item.meaning;
    el.gamePhonetic.textContent = askEn ? item.phonetic : "";
    el.gamePhonetic.hidden = !askEn;
    el.speakWord.hidden = !askEn;
    el.questionAsk.textContent = "在能量舱越过防线前，抓住正确的那一个拖进反应堆";
    el.gameSpeech.textContent = game.index === 0
      ? "“能量舱开始下落，抓住匹配的那一个！”"
      : askEn
        ? `“下一个能量目标：${item.word}，拖出它的释义能量舱。”`
        : `“下一个能量目标：${item.meaning}，拖出对应的英文能量舱。”`;
    el.gameFeedback.textContent = "反应堆待机 · 能量舱正在下落";
    el.gameFeedback.dataset.state = "";
    el.fieldHint.textContent = "抓住正确能量舱 → 拖进反应堆";
    el.questionStamp.classList.remove("is-show", "is-correct", "is-wrong");
    el.reactorPanel.classList.remove("is-surge", "is-alert");

    game.finalWave = game.index === TOTAL_QUESTIONS - 1;
    if (game.finalWave) {
      el.fieldHint.textContent = "终局波 · 下落加速 · 收益 ×2";
      el.questionAsk.textContent = "终局波：能量舱加速下落，拦截得分翻倍";
    }
    el.energyField.classList.toggle("is-final", game.finalWave);

    const distractors = shuffle(GAME_WORDS.filter((word) => word.word !== item.word)).slice(0, 3);
    const options = shuffle([
      { value: askEn ? item.meaning : item.word, correct: true },
      ...distractors.map((word) => ({ value: askEn ? word.meaning : word.word, correct: false }))
    ]);

    el.podLayer.innerHTML = options.map((option, index) => `
      <div class="energy-pod" data-value="${option.value}" data-correct="${option.correct}" style="--pod:${CELL_COLORS[index]};">
        <span class="pod-rail" aria-hidden="true"></span>
        <span class="pod-chamber" aria-hidden="true">
          <span class="pod-plasma"></span>
          <span class="pod-grid"></span>
          <span class="pod-scanline"></span>
        </span>
        <span class="pod-core" role="button" tabindex="0" aria-label="拖出能量核并释放到反应堆：${option.value}">
          <span class="pod-core-icon" aria-hidden="true">${cellIcon(index)}</span>
          <span class="pod-label${askEn ? "" : " is-en"}">${option.value}</span>
          <span class="pod-core-grip" aria-hidden="true"><i></i><i></i></span>
        </span>
        <span class="pod-foot" aria-hidden="true">
          <span class="pod-id">CORE-0${index + 1}</span>
          <span class="pod-vents"><i></i><i></i><i></i></span>
          <span class="pod-led"></span>
        </span>
        <span class="pod-shock" aria-hidden="true"></span>
      </div>
    `).join("");

    game.qStart = 0;
    updateGameHud();
    const token = game.index;
    window.requestAnimationFrame(() => {
      if (!game.active || game.locked || game.index !== token) return;
      setupPods();
      applyScanMods();
      startFieldLoop();
      game.qStart = performance.now();
    });
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function setupPods() {
    const pods = Array.from(el.podLayer.querySelectorAll(".energy-pod"));
    if (!pods.length) return;

    const rect = el.energyField.getBoundingClientRect();
    const pad = 14;
    const narrow = rect.width < 620;
    const cols = narrow ? 2 : pods.length;
    const laneW = (rect.width - pad * 2) / cols;

    game.fieldBounds = {
      width: rect.width,
      height: rect.height,
      pad
    };

    game.pods = pods.map((node, index) => {
      const w = node.offsetWidth;
      const h = node.offsetHeight;
      const laneX = pad + laneW * (index % cols) + Math.max(0, (laneW - w) / 2);
      const row = Math.floor(index / cols);
      const pod = {
        el: node,
        baseX: laneX,
        x: laneX,
        y: -(h * 0.6 + row * (h + 12)),
        w,
        h,
        phase: Math.random() * Math.PI * 2,
        sway: Math.max(0, Math.min(24, (laneW - w) / 2 - 4)),
        speedJitter: 0.9 + Math.random() * 0.2,
        dragging: false,
        escaped: false,
        rot: 0
      };
      applyPodTransform(pod);
      return pod;
    });
  }

  function applyPodTransform(pod) {
    if (!pod || !pod.el) return;
    const scale = pod.dragging ? 1.06 : 1;
    pod.el.style.transform = `translate3d(${pod.x.toFixed(2)}px, ${pod.y.toFixed(2)}px, 0) rotate(${pod.rot.toFixed(2)}deg) scale(${scale})`;
  }

  function startFieldLoop() {
    stopFieldLoop();
    game.lastTs = 0;

    const step = (ts) => {
      if (!game.active || game.locked || el.gameOverlay.hidden || document.hidden) {
        game.raf = 0;
        return;
      }
      if (!game.lastTs) game.lastTs = ts;
      const dt = Math.min(0.05, (ts - game.lastTs) / 1000);
      game.lastTs = ts;

      tickPods(dt);

      game.raf = window.requestAnimationFrame(step);
    };

    game.raf = window.requestAnimationFrame(step);
  }

  function stopFieldLoop() {
    if (game.raf) window.cancelAnimationFrame(game.raf);
    game.raf = 0;
    game.lastTs = 0;
  }

  function tickPods(dt) {
    const bounds = game.fieldBounds;
    if (!bounds) return;

    if (game.overdrive > 0) {
      game.overdrive = Math.max(0, game.overdrive - dt);
      game.energy = (game.overdrive / game.overdriveMax) * 100;
      syncEnergyBar();
      if (game.overdrive <= 0) endOverdrive();
    }

    const mode = RUN_MODES[state.runMode] || RUN_MODES.cruise;
    const mods = getRunModifiers();
    const slowMul = game.overdrive > 0 ? 0.4 : 1;
    const fall = FALL_SPEED * (bounds.height / 340) * mode.fallMul * mods.fallMul * slowMul * (game.finalWave ? 1.25 : 1);
    const floorY = bounds.height - 52;

    for (const pod of game.pods) {
      if (!game.active || game.locked) return;
      if (!pod.el || pod.dragging || pod.absorbed || pod.escaped) continue;

      pod.y += fall * pod.speedJitter * dt;
      pod.x = pod.baseX + Math.sin(pod.phase + pod.y * 0.016) * pod.sway * mods.driftMul;
      pod.rot = Math.sin(pod.phase + pod.y * 0.012) * 3.2 * mods.driftMul;
      applyPodTransform(pod);

      if (pod.y + pod.h >= floorY) {
        podBreach(pod);
      }
    }
  }

  function podBreach(pod) {
    if (!pod || pod.absorbed || pod.escaped) return;
    pod.escaped = true;

    if (pod.el.dataset.correct === "true") {
      if (damageShield(1)) return;
      failWave("能量舱越过防线");
      return;
    }

    explodePod(pod);
    el.gameFeedback.dataset.state = "";
    el.gameFeedback.textContent = "干扰能量舱已消散 · 继续锁定正确目标";
  }

  function explodePod(pod) {
    if (!pod || !pod.el) return;
    pod.el.classList.add("is-breached");
    burstParticles(pod.el, 10, "#ff7a59");
    window.setTimeout(() => pod.el.classList.add("is-gone"), 260);
  }

  function damageShield(amount) {
    if (!game.active) return false;
    game.shield = Math.max(0, game.shield - amount);

    const shielded = game.comboShield > 0;
    if (shielded) game.comboShield -= 1;
    else game.combo = 0;

    retriggerClass(el.reactorPanel, "is-alert", 620);
    retriggerClass(el.gameShell, "is-shaking", 420);
    el.energyField.classList.add("is-hit");
    window.setTimeout(() => el.energyField.classList.remove("is-hit"), 380);
    burstParticles(el.reactorPanel, 10, "#ff7a59");
    playSound("wrong");
    updateGameHud();

    if (game.shield <= 0) {
      finishGame();
      return true;
    }
    return false;
  }

  function startOverdrive() {
    game.overdrive = OVERDRIVE_TIME;
    game.overdriveMax = OVERDRIVE_TIME;
    game.energy = 100;
    el.energyField.classList.add("is-overdrive");
    if (el.overdriveBanner) {
      el.overdriveBanner.hidden = false;
      retriggerClass(el.overdriveBanner, "is-in", 900);
    }
    floatText(el.energyField, "OVERDRIVE · 时缓启动");
    el.gameSpeech.textContent = "“能量充满，时缓力场展开！”";
    playSound("energyFull");
  }

  function endOverdrive() {
    game.overdrive = 0;
    game.energy = 0;
    el.energyField.classList.remove("is-overdrive");
    if (el.overdriveBanner) el.overdriveBanner.hidden = true;
    updateGameHud();
  }

  function isOverDrop(clientX, clientY) {
    const rect = el.reactorTarget.getBoundingClientRect();
    const pad = 12;
    return clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad;
  }

  function resumePod(pod) {
    if (!pod || pod.absorbed || pod.escaped) return;
    pod.dragging = false;
    pod.phase = Math.random() * Math.PI * 2;
  }

  function spawnCoreTrail(x, y, color) {
    if (REDUCED) return;
    const dot = document.createElement("span");
    dot.className = "core-trail";
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.background = color;
    el.dragLayer.appendChild(dot);
    window.setTimeout(() => dot.remove(), 460);
  }

  function flyGhostToReactor(ghost, color, wrong) {
    const from = ghost.getBoundingClientRect();
    const well = el.reactorTarget.querySelector(".drop-well") || el.reactorTarget;
    const target = well.getBoundingClientRect();
    const dx = (target.left + target.width / 2) - (from.left + from.width / 2);
    const dy = (target.top + target.height / 2) - (from.top + from.height / 2);
    const base = ghost.style.transform || "none";

    const animation = ghost.animate([
      { transform: base, opacity: 1 },
      { transform: `${base} translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.16)`, opacity: 0.08 }
    ], {
      duration: 380,
      easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
      fill: "forwards"
    });

    animation.onfinish = () => ghost.remove();
    el.reactorTarget.classList.toggle("is-wrong", !!wrong);
    retriggerClass(el.reactorTarget, "is-release", 640);
    window.setTimeout(() => el.reactorTarget.classList.remove("is-wrong"), 680);
    burstParticles(well, 12, wrong ? "#ff7a59" : color);
  }

  function returnGhostToCore(drag, done) {
    const ghost = drag.ghost;
    const coreRect = drag.coreEl.getBoundingClientRect();
    const from = ghost.getBoundingClientRect();
    const dx = (coreRect.left + coreRect.width / 2) - (from.left + from.width / 2);
    const dy = (coreRect.top + coreRect.height / 2) - (from.top + from.height / 2);
    const base = ghost.style.transform || "none";

    const animation = ghost.animate([
      { transform: base, opacity: 1 },
      { transform: `${base} translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.92)`, opacity: 0.4 }
    ], {
      duration: 260,
      easing: "cubic-bezier(0.4, 0, 0.4, 1)",
      fill: "forwards"
    });

    animation.onfinish = () => {
      ghost.remove();
      drag.podEl.classList.remove("is-extracting");
      drag.pod.dragging = false;
      drag.pod.returning = false;
      resumePod(drag.pod);
      if (done) done();
    };
  }

  function handlePodPointerDown(event) {
    if (!game.active || game.locked) return;
    const coreEl = event.target.closest(".pod-core");
    if (!coreEl) return;

    const podEl = coreEl.closest(".energy-pod");
    const pod = game.pods.find((item) => item.el === podEl);
    if (!pod || pod.returning) return;

    event.preventDefault();
    const rect = coreEl.getBoundingClientRect();
    const podColor = getComputedStyle(podEl).getPropertyValue("--pod").trim() || "#b8f24a";
    const ghost = coreEl.cloneNode(true);
    ghost.classList.add("is-ghost");
    ghost.removeAttribute("tabindex");
    ghost.removeAttribute("role");
    ghost.style.setProperty("--pod", podColor);
    ghost.style.position = "fixed";
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.margin = "0";
    el.dragLayer.appendChild(ghost);

    game.drag = {
      pod,
      podEl,
      coreEl,
      ghost,
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTrail: 0,
      moved: false,
      over: false
    };

    pod.dragging = true;
    pod.vx = 0;
    pod.vy = 0;
    podEl.classList.add("is-extracting");
    el.energyField.classList.add("is-grabbing");
    el.reactorTarget.classList.add("is-armed");

    try {
      coreEl.setPointerCapture(event.pointerId);
    } catch (error) {
      /* 指针捕获不可用时仍可依靠事件冒泡 */
    }

    playSound("cellGrab");
  }

  function handlePodPointerMove(event) {
    const drag = game.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const tilt = clamp(dx * 0.05, -10, 10);
    drag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${tilt}deg) scale(1.06)`;

    drag.moved = drag.moved || Math.hypot(dx, dy) > 5;
    drag.over = isOverDrop(event.clientX, event.clientY);
    el.reactorTarget.classList.toggle("is-over", drag.over);
    drag.ghost.classList.toggle("is-charged", drag.over);

    const now = performance.now();
    if (drag.moved && now - drag.lastTrail > 56) {
      drag.lastTrail = now;
      spawnCoreTrail(event.clientX, event.clientY, getComputedStyle(drag.podEl).getPropertyValue("--pod") || "#b8f24a");
    }
  }

  function handlePodPointerUp(event) {
    const drag = game.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    game.drag = null;
    const over = drag.over || isOverDrop(event.clientX, event.clientY);
    el.energyField.classList.remove("is-grabbing");
    el.reactorTarget.classList.remove("is-over", "is-armed");

    try {
      drag.coreEl.releasePointerCapture(event.pointerId);
    } catch (error) {
      /* 指针捕获已释放时忽略 */
    }

    if (over) {
      drag.pod.dragging = false;
      drag.podEl.classList.remove("is-extracting");
      flyGhostToReactor(drag.ghost, getComputedStyle(drag.podEl).getPropertyValue("--pod") || "#b8f24a", drag.podEl.dataset.correct !== "true");
      playSound("charge");
      game.coreReleased = true;
      answerQuestion(drag.podEl);
      return;
    }

    drag.pod.returning = true;
    drag.podEl.classList.add("is-returning");
    returnGhostToCore(drag, () => {
      drag.podEl.classList.remove("is-returning");
    });

    if (!drag.moved) {
      playSound("cellTap");
      retriggerClass(drag.podEl, "is-nudge", 440);
      return;
    }

    game.badDrops += 1;
    playSound("error");
    retriggerClass(el.reactorTarget, "is-reject", 520);
  }

  function handlePodPointerCancel(event) {
    const drag = game.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    game.drag = null;
    drag.ghost.remove();
    drag.pod.dragging = false;
    drag.podEl.classList.remove("is-extracting", "is-returning");
    resumePod(drag.pod);
    el.energyField.classList.remove("is-grabbing");
    el.reactorTarget.classList.remove("is-over", "is-armed");
  }

  function handlePodKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const coreEl = event.target.closest(".pod-core");
    if (!coreEl || !game.active || game.locked) return;
    // 键盘无障碍兜底：没有指针设备时也能完成释放
    event.preventDefault();
    const podEl = coreEl.closest(".energy-pod");
    const pod = game.pods.find((item) => item.el === podEl);
    if (pod) {
      pod.dragging = false;
      pod.vx = 0;
      pod.vy = 0;
    }
    playSound("charge");
    retriggerClass(el.reactorTarget, "is-release", 640);
    burstParticles(el.reactorTarget.querySelector(".drop-well") || el.reactorTarget, 12, currentEntity().accent);
    answerQuestion(podEl);
  }

  function syncEnergyBar() {
    const energy = Math.max(0, Math.min(100, game.energy));
    const active = game.overdrive > 0;
    if (el.gameEnergyFill) {
      el.gameEnergyFill.style.width = `${energy}%`;
      el.gameEnergyFill.classList.toggle("is-full", energy >= 100);
    }
    if (el.gameEnergyBar) {
      el.gameEnergyBar.classList.toggle("is-high", energy >= 60 && !active);
      el.gameEnergyBar.classList.toggle("is-overdrive", active);
      el.gameEnergyBar.setAttribute("aria-valuenow", String(Math.round(energy)));
    }
    if (el.gameEnergyPct) el.gameEnergyPct.textContent = `${Math.round(energy)}%`;
    if (el.gameEnergyHint) {
      el.gameEnergyHint.textContent = active
        ? `时缓 ${game.overdrive.toFixed(1)}s`
        : `还需 ${Math.max(0, 100 - Math.round(energy))}`;
    }
  }

  function updateGameHud() {
    el.gameProgress.textContent = `${Math.min(game.index + 1, TOTAL_QUESTIONS)}/${TOTAL_QUESTIONS}`;
    el.gameScore.textContent = String(game.score);
    el.gameCombo.textContent = String(game.combo);
    el.gameComboChip.dataset.active = String(game.combo >= 3);
    syncEnergyBar();
    if (el.gameShield) el.gameShield.textContent = String(game.shield);
    if (el.gameShieldChip) el.gameShieldChip.dataset.low = String(game.shield <= 1);
    if (el.gameModeText) el.gameModeText.textContent = (RUN_MODES[state.runMode] || RUN_MODES.cruise).name;
    if (el.fieldClock) el.fieldClock.textContent = String(game.shield);
    if (el.waveTimerFill) {
      const ratio = game.shieldMax ? game.shield / game.shieldMax : 0;
      el.waveTimerFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
      el.waveTimerFill.parentElement.classList.toggle("is-low", game.shield <= 1);
    }
  }

  function awardAttributes({ correct, elapsed, spoke, timedOut }) {
    const gains = { speed: 0, precision: 0, wisdom: 0 };

    if (correct) {
      gains.speed = 1;
      gains.precision = 1;
      gains.wisdom = 1;

      let primary;
      if (game.badDrops > 0) primary = "precision";
      else if (spoke || elapsed >= 12) primary = "wisdom";
      else if (elapsed <= 6.5) primary = "speed";
      else primary = "precision";

      gains[primary] += 2;
      if (game.combo >= 3) gains.precision += 1;
    } else if (timedOut) {
      gains.wisdom = 2;
    } else {
      gains.wisdom = 2;
      gains.precision = 1;
    }

    ATTR_KEYS.forEach((key) => {
      game.attrs[key] += gains[key];
    });
    return gains;
  }

  function showAttrGains(gains) {
    ATTR_KEYS.forEach((key, index) => {
      if (!gains[key]) return;
      window.setTimeout(() => {
        floatText(el.reactorPanel, `${ATTR_LABELS[key]} +${gains[key]}`, key);
      }, index * 110);
    });
  }

  function failWave(reason) {
    if (!game.active || game.locked) return;
    const item = game.deck[game.index];
    if (!item) return;

    game.locked = true;
    stopFieldLoop();
    game.drag = null;
    game.wrong.push(item);

    const gains = awardAttributes({ correct: false, elapsed: 0, spoke: game.speakUsed, timedOut: true });
    showAttrGains(gains);
    refreshEvolutionPath();

    const correctPod = el.podLayer.querySelector('[data-correct="true"]');
    el.podLayer.querySelectorAll(".energy-pod").forEach((node) => {
      node.style.pointerEvents = "none";
      if (node === correctPod) node.classList.add("is-reveal");
      else node.classList.add("is-dim");
    });

    const expected = game.mode === "en2cn" ? item.meaning : item.word;
    showQuestionStamp("BREACH", "wrong");
    pulseReactor("is-alert");
    burstParticles(el.reactorPanel, 8, "#ff7a59");

    el.gameFeedback.dataset.state = "wrong";
    el.gameFeedback.textContent = `${reason} · 护盾 -1 · 正确载入：${expected}`;
    el.gameSpeech.textContent = `“防线失守！${item.word} = ${item.meaning}。”`;
    updateGameHud();
    game.timer = window.setTimeout(nextQuestion, 1500);
  }

  function answerQuestion(pod) {
    if (!game.active || game.locked || !pod) return;

    const item = game.deck[game.index];
    if (!item) return;

    const correct = pod.dataset.correct === "true";
    const elapsed = game.qStart ? (performance.now() - game.qStart) / 1000 : 0;
    game.coreReleased = false;
    const pods = Array.from(el.podLayer.querySelectorAll(".energy-pod"));
    const correctPod = el.podLayer.querySelector('[data-correct="true"]');
    const expected = game.mode === "en2cn" ? item.meaning : item.word;

    game.locked = true;
    game.drag = null;
    stopFieldLoop();
    pods.forEach((node) => {
      node.style.pointerEvents = "none";
      node.setAttribute("aria-disabled", "true");
    });
    el.reactorTarget.classList.remove("is-over", "is-armed");
    el.energyField.classList.remove("is-grabbing");

    if (correct) {
      game.combo += 1;
      game.maxCombo = Math.max(game.maxCombo, game.combo);
      game.correctCount += 1;

      const gains = awardAttributes({ correct: true, elapsed, spoke: game.speakUsed, timedOut: false });
      showAttrGains(gains);

      const mode = RUN_MODES[state.runMode] || RUN_MODES.cruise;
      const multiplier = comboMultiplier(game.combo);
      const runMods = getRunModifiers();
      const comboMod = game.combo >= runMods.comboAt ? runMods.comboMul : 1;
      const podRef = game.pods.find((entry) => entry.el === pod);
      const heightRatio = podRef && game.fieldBounds
        ? clamp(1 - (podRef.y + podRef.h) / game.fieldBounds.height, 0, 1)
        : 0.4;
      const heightBonus = Math.round(heightRatio * 8);
      const overdriveMul = game.overdrive > 0 ? 2 : 1;
      const finalMul = game.finalWave ? 2 : 1;
      const gain = Math.max(1, Math.round(
        ((10 + heightBonus) * multiplier + runMods.flatGain) *
        runMods.gainMul * comboMod * mode.scoreMul * overdriveMul * finalMul
      ));
      game.score += gain;
      if (game.overdrive <= 0) {
        game.energy = Math.min(100, game.energy + gain);
        if (game.energy >= 100) {
          retriggerClass(el.gameEnergyFill, "is-overflow", 1100);
          startOverdrive();
        }
      }
      game.pods.forEach((entry) => {
        if (entry.el !== pod) {
          entry.escaped = true;
          entry.el.classList.add("is-dim");
        }
      });

      pod.classList.add("is-correct");
      absorbPod(pod);
      showQuestionStamp(`CHARGE +${gain}`, "correct");
      pulseReactor("is-surge");

      const notes = [];
      if (multiplier > 1) notes.push(`连击 ×${multiplier}`);
      if (overdriveMul > 1) notes.push("时缓 ×2");
      if (finalMul > 1) notes.push("终局 ×2");
      if (heightBonus >= 4) notes.push(`高位拦截 +${heightBonus}`);

      el.gameFeedback.dataset.state = "correct";
      el.gameFeedback.textContent = `拦截成功 · 反应堆输出 +${gain}${notes.length ? ` · ${notes.join(" · ")}` : ""}`;
      el.gameSpeech.textContent = `“${item.word} = ${item.meaning}，能量注入！”`;
      burstParticles(el.reactorPanel, 12, currentEntity().accent);
      floatText(el.gameAvatar, `+${gain}`);
      playSound(multiplier > 1 ? "correctCombo" : "correct");
      retriggerClass(el.gameScore, "is-bump", 520);
      retriggerClass(el.gameEnergyFill, "is-gain", 760);
      if (multiplier > 1) retriggerClass(el.gameComboChip, "is-hot", 640);

      const entity = currentEntity();
      addEvolutionXp(entity.id, gain);
      applyEntityEvolution(entity);
      const installedPart = installNextPart();
      if (installedPart) {
        el.gameFeedback.textContent += ` · ${installedPart} 已装配`;
      }
      updateGameEvolution(evoStageFromEnergy(game.energy));
      saveEvolutionPath(entity.id, game.evoPath);

      const draftDue = DRAFT_AT.includes(game.partCount)
        && game.modules.length < MODULE_SLOTS
        && game.index < TOTAL_QUESTIONS - 1;
      game.timer = window.setTimeout(draftDue ? openModuleDraft : nextQuestion, draftDue ? 1000 : 1050);
    } else {
      game.wrong.push(item);

      const gains = awardAttributes({ correct: false, elapsed, spoke: game.speakUsed, timedOut: false });
      showAttrGains(gains);
      refreshEvolutionPath();

      pod.classList.add("is-wrong");
      if (correctPod) correctPod.classList.add("is-reveal");
      pods.forEach((node) => {
        if (node !== pod && node !== correctPod) node.classList.add("is-dim");
      });

      const dead = damageShield(1);
      if (dead) return;

      showQuestionStamp("MISMATCH", "wrong");
      pulseReactor("is-alert");
      el.gameFeedback.dataset.state = "wrong";
      el.gameFeedback.textContent = `错误能量舱已接入 · 护盾 -1 · 正确载入：${expected}`;
      el.gameSpeech.textContent = `“故障！${item.word} 的匹配舱是${item.meaning}。”`;
      game.timer = window.setTimeout(nextQuestion, 1500);
    }

    updateGameHud();
  }

  function absorbPod(pod) {
    const from = pod.getBoundingClientRect();
    const target = el.reactorTarget.getBoundingClientRect();
    const dx = (target.left + target.width / 2) - (from.left + from.width / 2);
    const dy = (target.top + target.height / 2) - (from.top + from.height / 2);
    const base = pod.style.transform || "";

    const animation = pod.animate([
      { transform: `${base} translate(0, 0) scale(1)`, opacity: 1 },
      { transform: `${base} translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.18)`, opacity: 0.12 }
    ], {
      duration: 420,
      easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
      fill: "forwards"
    });

    animation.onfinish = () => {
      pod.style.visibility = "hidden";
    };
  }

  function nextQuestion() {
    game.index += 1;
    if (game.index >= TOTAL_QUESTIONS) {
      finishGame();
      return;
    }
    renderGameQuestion();
  }

  function finishGame() {
    game.active = false;
    game.locked = true;
    window.clearTimeout(game.timer);
    stopFieldLoop();
    game.drag = null;
    el.dragLayer.innerHTML = "";
    el.energyField.classList.remove("is-grabbing");
    el.reactorTarget.classList.remove("is-over", "is-armed");

    const correct = game.correctCount;
    const shieldDown = game.shield <= 0;
    const stars = shieldDown ? 0 : correct === TOTAL_QUESTIONS ? 3 : correct >= 8 ? 2 : correct >= 6 ? 1 : 0;
    const passed = stars > 0;

    el.gameBody.hidden = true;
    el.gameResult.hidden = false;
    if (el.moduleDraft) {
      el.moduleDraft.hidden = true;
      el.moduleDraft.classList.remove("is-open");
    }
    game.draftOpen = false;
    el.gameShell.scrollTop = 0;
    el.gameOverlay.scrollTop = 0;

    el.resultKicker.textContent = shieldDown ? "SHIELD DOWN" : passed ? "LEVEL CLEAR" : "REACTOR OFFLINE";
    el.resultStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    el.resultStars.dataset.stars = String(stars);
    el.resultCorrect.textContent = `${correct}/${TOTAL_QUESTIONS}`;
    el.resultCombo.textContent = String(game.maxCombo);
    el.resultScore.textContent = String(game.score);

    const path = EVO_PATHS[game.evoPath] || EVO_PATHS.precision;
    const build = buildSummary();
    el.resultAttrs.innerHTML = `
      <span class="result-attr-title">能量属性 · 进化方向 ${path.name}</span>
      ${ATTR_KEYS.map((key) => `
        <div class="result-attr-row" data-attr="${key}">
          <span class="result-attr-name">${ATTR_LABELS[key]}</span>
          <span class="result-attr-track"><i style="width:${Math.min(100, (game.attrs[key] / 30) * 100)}%"></i></span>
          <strong class="result-attr-value">${game.attrs[key]}</strong>
        </div>
      `).join("")}
      <p class="result-form">机体形态 · ${EVO_STAGE_NAMES[game.evoStage]}（MK-${evoLabel(game.evoStage)}） · 部件 ${game.partCount}/${PART_SEQUENCE.length}</p>
      <p class="result-build"><span>作战模式 · ${(RUN_MODES[state.runMode] || RUN_MODES.cruise).name}</span><em>剩余护盾 ${game.shield}/${game.shieldMax}</em></p>
      <p class="result-build"><span>本局构筑 · ${build.name}</span><em>${build.list.length ? build.list.join(" / ") : "未装配模组"}</em></p>
      <p class="result-rule">快速释放 → 速度 · 一次命中 → 精准 · 试听与复盘 → 智慧</p>
    `;

    if (shieldDown) {
      el.resultTitle.textContent = "防线被突破";
      el.resultDesc.textContent = `护盾在波次 ${game.index + 1} 归零。优先在高处拦截，或改用稳态模式多带一格护盾再战。`;
    } else if (stars === 3) {
      el.resultTitle.textContent = "反应堆全功率运转！";
      el.resultDesc.textContent = "10 个单词全部命中，实体能量已经溢出。这一关可以带着满分去挑战下一轮了。";
    } else if (stars === 2) {
      el.resultTitle.textContent = "能量回路稳定！";
      el.resultDesc.textContent = "大部分单词都成功进入反应堆，再复习一下错词就能拿到三星。";
    } else if (stars === 1) {
      el.resultTitle.textContent = "反应堆勉强点亮";
      el.resultDesc.textContent = "能量刚好够启动，先把错词读两遍，再来一次会更稳。";
    } else {
      el.resultTitle.textContent = "反应堆熄火了";
      el.resultDesc.textContent = "别灰心，先看图鉴里的实体缓一缓，再回来重新出击。";
    }

    if (game.wrong.length) {
      el.resultWrong.hidden = false;
      el.resultWrong.innerHTML = `<span class="wrong-label">错词复盘</span>${game.wrong.map((item) => (
        `<span class="wrong-chip"><strong>${item.word}</strong>${item.meaning}</span>`
      )).join("")}`;
    } else {
      el.resultWrong.hidden = true;
      el.resultWrong.innerHTML = "";
    }

    const entity = currentEntity();
    applyEntityEvolution(entity);
    saveEvolutionPath(entity.id, game.evoPath);

    if (passed) {
      entity.status = "active";
      updateCardStatus(entity);
      el.hero.dataset.status = "active";
      el.heroStatus.dataset.status = "active";
      el.heroStatusText.textContent = STATUS.active.label;
      el.statusHint.textContent = STATUS.active.hint;
      syncGameEntity();
      launchConfetti(46);
      playSound("levelWin");
    } else {
      playSound("levelLose");
    }
  }

  function closeGame() {
    if (el.gameOverlay.hidden) return;

    game.active = false;
    game.locked = false;
    window.clearTimeout(game.timer);
    stopFieldLoop();
    game.drag = null;
    game.pods = [];
    el.dragLayer.innerHTML = "";
    el.podLayer.innerHTML = "";
    document.querySelectorAll(".float-text").forEach((node) => node.remove());
    el.gameShell.classList.remove("is-shaking");
    el.energyField.classList.remove("is-grabbing", "is-overdrive", "is-hit", "is-final");
    if (el.overdriveBanner) el.overdriveBanner.hidden = true;
    el.reactorTarget.classList.remove("is-over", "is-armed");

    el.gameOverlay.hidden = true;
    el.gameOverlay.setAttribute("aria-hidden", "true");
    game.draftOpen = false;
    if (el.moduleDraft) {
      el.moduleDraft.hidden = true;
      el.moduleDraft.classList.remove("is-open");
    }
    document.body.classList.remove("game-open");
    playSound("toggle");
    el.startGameBtn.focus({ preventScroll: true });
  }

  function speakWord() {
    const item = game.deck[game.index];
    if (!game.active || !item) return;

    game.speakUsed = true;

    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持单词朗读。");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.word);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
    playSound("tick");
  }

  function bindEvents() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopFieldLoop();
      } else if (game.active && !game.locked && !el.gameOverlay.hidden) {
        startFieldLoop();
      }
    });
    el.grid.addEventListener("click", (event) => {
      const card = event.target.closest(".entity-card");
      if (!card) return;

      spawnRipple(card, event);

      if (card.classList.contains("is-locked")) {
        card.classList.remove("is-denied");
        void card.offsetWidth;
        card.classList.add("is-denied");
        window.setTimeout(() => card.classList.remove("is-denied"), 420);
        playSound("error");
        showToast("它还在量子态：连点左上角徽章 5 次试试。");
        return;
      }

      selectEntity(card.dataset.id, { animate: true, scroll: false });
      closePanel(el.hangarPanel);
      playSound("select");
    });

    el.heroAvatar.addEventListener("click", () => openPanel(el.hangarPanel));
    el.heroAvatar.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPanel(el.hangarPanel);
      }
    });

    if (el.gameSelectTrack) {
      el.gameSelectTrack.addEventListener("click", (event) => {
        const chip = event.target.closest(".game-chip");
        if (!chip) return;
        if (chip.classList.contains("is-locked")) {
          playSound("error");
          showToast("量子猫还在量子态：连点左上角徽章 5 次解锁。");
          return;
        }
        selectEntity(chip.dataset.id, { animate: true, scroll: false });
        playSound("select");
      });
    }

    el.hangarBtn.addEventListener("click", () => openPanel(el.hangarPanel));
    el.hangarClose.addEventListener("click", () => closePanel(el.hangarPanel));
    el.codexBtn.addEventListener("click", () => {
      renderCodex();
      openPanel(el.codexPanel);
    });
    el.codexClose.addEventListener("click", () => closePanel(el.codexPanel));
    el.hangarPanel.addEventListener("click", (event) => {
      if (event.target === el.hangarPanel) closePanel(el.hangarPanel);
    });
    el.codexPanel.addEventListener("click", (event) => {
      if (event.target === el.codexPanel) closePanel(el.codexPanel);
    });

    el.modePicker.addEventListener("click", (event) => {
      const option = event.target.closest(".mode-option");
      if (!option) return;
      applyRunMode(option.dataset.mode);
      showToast(`作战模式 · ${RUN_MODES[option.dataset.mode].name} · ${RUN_MODES[option.dataset.mode].desc}`);
    });
    el.gameModeBtn.addEventListener("click", cycleRunMode);

    el.soundToggle.addEventListener("click", toggleSound);
    el.brand.addEventListener("click", handleBrandClick);
    el.brand.addEventListener("animationend", () => el.brand.classList.remove("is-wiggling"));

    el.startGameBtn.addEventListener("click", () => {
      if (state.selectedId === "reactor" || !window.MiniGames) {
        openGame();
        return;
      }
      window.MiniGames.launch(state.selectedId);
    });
    el.gameClose.addEventListener("click", closeGame);
    el.playAgainBtn.addEventListener("click", openGame);
    el.backToDexBtn.addEventListener("click", closeGame);
    el.speakWord.addEventListener("click", speakWord);

    el.podLayer.addEventListener("pointerdown", handlePodPointerDown);
    el.podLayer.addEventListener("pointermove", handlePodPointerMove);
    el.podLayer.addEventListener("pointerup", handlePodPointerUp);
    el.podLayer.addEventListener("pointercancel", handlePodPointerCancel);
    el.podLayer.addEventListener("keydown", handlePodKeydown);

    el.draftCards.addEventListener("click", (event) => {
      const card = event.target.closest(".draft-card");
      if (!card) return;
      chooseDraft(Number(card.dataset.index));
    });
    el.draftSkip.addEventListener("click", skipDraft);

    document.addEventListener("keydown", (event) => {
      if (!game.draftOpen) return;
      if (event.key === "1" || event.key === "2" || event.key === "3") {
        event.preventDefault();
        chooseDraft(Number(event.key) - 1);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!el.hangarPanel.hidden && event.key === "Escape") {
        closePanel(el.hangarPanel);
        return;
      }
      if (!el.codexPanel.hidden && event.key === "Escape") {
        closePanel(el.codexPanel);
        return;
      }
      if (event.key === "Escape" && !el.gameOverlay.hidden) closeGame();
      if (event.key.toLowerCase() === "m" && !el.gameOverlay.hidden) {
        cycleRunMode();
      }
    });
  }

  /* =========================================================
     对外桥接：供 games.js 的专属玩法模块调用
     ========================================================= */

  window.WordLab = {
    ENTITIES,
    GAME_WORDS,
    PLAY_META,
    playSound,
    showToast,
    launchConfetti,
    get soundOn() {
      return state.soundOn;
    },
    speak(text, rate) {
      if (!("speechSynthesis" in window)) return false;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = rate || 0.85;
      window.speechSynthesis.speak(utterance);
      return true;
    }
  };

  function init() {
    buildCards();
    selectEntity("reactor", { animate: false });
    applyRunMode(state.runMode, { silent: true });
    bindEvents();
    bindParallax();
  }

  init();
})();

