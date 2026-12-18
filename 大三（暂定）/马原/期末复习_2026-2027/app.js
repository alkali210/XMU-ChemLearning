/* ==========================================================================
   马克思主义基本原理 2026-2027(1) 期末复习工作台 - 交互引擎
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.MAYUAN_DATA || {};
  const TOPICS = DATA.topics || [];
  const OBJECTIVE = DATA.objective || [];
  const SUBJECTIVE = DATA.subjective || [];
  const PAST_PAPERS = DATA.pastPapers || [];

  const STORAGE_KEY = "mayuan_2026_2027_1_progress_v1";

  // ---------- Persistent Progress ----------
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(defaultProgress(), parsed);
      }
    } catch (_) {}
    return defaultProgress();
  }

  function defaultProgress() {
    return {
      theme: "light",
      masteredCards: {},      // cardId -> true
      weakCards: {},          // cardId -> true
      cardDrafts: {},         // cardId -> string
      objAnswers: {},         // qId -> { chosen: [], correct: bool }
      wrongIds: {},           // qId -> true
      bookmarks: {},          // qId -> true
      autoRemoveWrong: true,
      essayDrafts: {},        // subId -> string
      essayScores: {},        // subId -> { [pointIdx]: true }
      essayDone: {}           // subId -> true
    };
  }

  let progress = loadProgress();

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
    updateSidebarStats();
  }

  // ---------- App Runtime State ----------
  const state = {
    view: "overview",         // overview | cloze | objective | subjective | exams
    topicId: 1,               // active topic 1..13 (for dictation)
    clozeMode: "write",       // write | recite | read
    clozeFilter: "topic",     // topic | weak | all
    clozeChecked: {},         // cardId -> true (answer panel open)

    // Objective state
    objScope: "inScope",      // inScope | bank2026 | all | wrong | bookmark
    objTopic: "all",          // all | 1..13 | 0
    objType: "all",           // all | single | multi
    objMode: "quiz",          // quiz | recite
    objSearch: "",
    objShuffled: false,
    objList: [],
    objIndex: 0,
    objSelected: [],          // temporary selected letters for current question
    objSubmitted: false,
    objShowSheet: false,

    // Subjective state
    subPart: "all",           // all | 哲学 | 政经 | past | undone
    subTopic: "all",          // all | 1..13
    subActiveId: SUBJECTIVE[0] ? SUBJECTIVE[0].id : null,
    subChecked: {},           // subId -> true
    subShowDrawer: false,

    // Past Papers & Mock Exam state
    examTab: "papers",        // papers | mock
    paperExpanded: {},        // `${paperId}-${idx}` -> true
    mock: null                // active mock exam session
  };

  let mockTimerInterval = null;

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normText(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\s，。、“”""‘’'（）()《》【】\[\]：:；;、,.?!？！—\-·]/g, "")
      .replace(/辨证/g, "辩证");
  }

  function isClozeMatch(userVal, expected) {
    const u = normText(userVal);
    const e = normText(expected);
    if (!u) return false;
    if (u === e) return true;
    // Allow minor omission when expected is long (>=6 chars) and user captures >=85% core chars in order or exact substring
    if (e.length >= 6 && (e.includes(u) && u.length >= Math.ceil(e.length * 0.78))) return true;
    // Allow common equivalent shorthand for formulas/terms
    const aliases = {
      "客观实在性": ["客观实在"],
      "关节点或临界点": ["关节点", "临界点"],
      "不变资本c": ["不变资本", "c"],
      "可变资本v": ["可变资本", "v"],
      "剩余价值率mmv": ["剩余价值率", "mv"],
      "有机构成cv": ["有机构成", "资本有机构成", "cv"],
      "实物补偿替换": ["实物补偿", "实物替换"],
      "价值补偿": ["价值补偿"],
      "绝对的": ["绝对"],
      "相对的": ["相对"],
      "有限的": ["有限"],
      "无限的": ["无限"]
    };
    if (aliases[e] && aliases[e].includes(u)) return true;
    return false;
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  function getTopicById(id) {
    return TOPICS.find(t => t.id === Number(id));
  }

  function totalClozeCards() {
    return TOPICS.reduce((acc, t) => acc + t.cards.length, 0);
  }

  function parseClozeSegments(text) {
    const segs = [];
    const re = /\{\{([^}]+)\}\}/g;
    let last = 0;
    let idx = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        segs.push({ type: "text", text: text.slice(last, m.index) });
      }
      segs.push({ type: "blank", answer: m[1], blankIdx: idx++ });
      last = re.lastIndex;
    }
    if (last < text.length) {
      segs.push({ type: "text", text: text.slice(last) });
    }
    return segs;
  }

  // ---------- Theme ----------
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", progress.theme === "dark" ? "dark" : "light");
    const btn = $("#toggleThemeBtn");
    if (btn) btn.textContent = progress.theme === "dark" ? "日间纸感" : "夜间护眼";
  }

  // ---------- Sidebar & Navigation ----------
  function renderSyllabusRail() {
    const phil = $("#railPhil");
    const econ = $("#railEcon");
    phil.innerHTML = "";
    econ.innerHTML = "";

    TOPICS.forEach(t => {
      const doneCards = t.cards.filter(c => progress.masteredCards[c.id]).length;
      const mastered = doneCards === t.cards.length && t.cards.length > 0;
      const btn = document.createElement("button");
      btn.className = "rail-topic" +
        (state.view === "cloze" && state.clozeFilter === "topic" && state.topicId === t.id ? " is-active" : "") +
        (mastered ? " is-mastered" : "");
      btn.innerHTML = `
        <span class="rail-topic-num">${String(t.id).padStart(2, "0")}</span>
        <span class="rail-topic-name" title="${escHtml(t.title)} (${t.pages})">${escHtml(t.title)}</span>
        <span class="rail-topic-done" title="该专题全部默写卡片已熟记"></span>
      `;
      btn.addEventListener("click", () => {
        state.topicId = t.id;
        state.clozeFilter = "topic";
        switchView("cloze");
        closeMobileSidebar();
      });
      (t.part === "哲学" ? phil : econ).appendChild(btn);
    });
  }

  function updateSidebarStats() {
    const totalCards = totalClozeCards();
    const masteredCnt = Object.keys(progress.masteredCards).length;
    const objDone = Object.keys(progress.objAnswers).length;
    const wrongCnt = Object.keys(progress.wrongIds).length;
    const subDone = Object.keys(progress.essayDone).length;

    $("#navBadgeCloze").textContent = `${masteredCnt}/${totalCards}`;
    $("#navBadgeObj").textContent = `${objDone}/${OBJECTIVE.length}`;
    $("#navBadgeSub").textContent = `${subDone}/${SUBJECTIVE.length}`;
    $("#wrongCountSidebar").textContent = String(wrongCnt);
    renderSyllabusRail();
  }

  function switchView(view) {
    state.view = view;
    $$(".nav-item").forEach(el => {
      el.classList.toggle("is-active", el.dataset.view === view);
    });
    const labels = {
      overview: "复习总览 · 2026-2027(1) 复习参考范围",
      cloze: "教材要点默写与背诵",
      objective: "客观题刷题（2026题库 + 官方题库 + 真题）",
      subjective: "主观大题默写与要点自评",
      exams: "往年真题卷库与全真模拟"
    };
    $("#topbarCrumb").textContent = labels[view] || "复习总览";
    if (view === "objective" && state.objList.length === 0) {
      rebuildObjectiveList(false);
    }
    render();
    $("#workspace").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openMobileSidebar() {
    $("#sidebar").classList.add("is-open");
    $("#sidebarBackdrop").classList.add("is-open");
  }
  function closeMobileSidebar() {
    $("#sidebar").classList.remove("is-open");
    $("#sidebarBackdrop").classList.remove("is-open");
  }

  // ---------- Main Render Dispatcher ----------
  function render() {
    renderSyllabusRail();
    const ws = $("#workspace");
    if (state.view === "overview") renderOverview(ws);
    else if (state.view === "cloze") renderClozeView(ws);
    else if (state.view === "objective") renderObjectiveView(ws);
    else if (state.view === "subjective") renderSubjectiveView(ws);
    else if (state.view === "exams") renderExamsView(ws);
  }

  // ==========================================================================
  // VIEW 1: 复习总览 (Overview & 13-Topic Syllabus Hub)
  // ==========================================================================
  function renderOverview(root) {
    const totalCards = totalClozeCards();
    const masteredCards = Object.keys(progress.masteredCards).length;
    const inScopeObj = OBJECTIVE.filter(q => q.inScope);
    const inScopeDone = inScopeObj.filter(q => progress.objAnswers[q.id]);
    const inScopeCorrect = inScopeDone.filter(q => progress.objAnswers[q.id].correct);
    const acc = inScopeDone.length ? Math.round((inScopeCorrect.length / inScopeDone.length) * 100) : 0;
    const wrongCnt = Object.keys(progress.wrongIds).length;
    const subDone = Object.keys(progress.essayDone).length;

    const renderTopicCard = (t) => {
      const cardDone = t.cards.filter(c => progress.masteredCards[c.id]).length;
      const pct = t.cards.length ? Math.round((cardDone / t.cards.length) * 100) : 0;
      const objCnt = OBJECTIVE.filter(q => q.topicId === t.id).length;
      const subCnt = SUBJECTIVE.filter(s => s.topicIds.includes(t.id)).length;
      return `
        <article class="topic-card">
          <div class="topic-card-top">
            <h3 class="topic-card-title">${t.id}. ${escHtml(t.title)}</h3>
            <span class="topic-page-tag">${escHtml(t.pages)}</span>
          </div>
          <p class="topic-card-desc">${escHtml(t.overview)}</p>
          <div class="topic-card-bar" title="默写卡片熟记进度 ${cardDone}/${t.cards.length}">
            <span style="width:${pct}%"></span>
          </div>
          <div class="topic-card-actions">
            <button class="btn btn-sm" data-act="go-cloze" data-tid="${t.id}">默写 (${cardDone}/${t.cards.length})</button>
            <button class="btn btn-sm" data-act="go-obj" data-tid="${t.id}">客观题 (${objCnt})</button>
            <button class="btn btn-sm" data-act="go-sub" data-tid="${t.id}">大题 (${subCnt})</button>
          </div>
        </article>
      `;
    };

    const philTopics = TOPICS.filter(t => t.part === "哲学");
    const econTopics = TOPICS.filter(t => t.part === "政经");

    root.innerHTML = `
      <header class="page-header">
        <h1 class="page-title">马克思主义基本原理 · 2026-2027(1) 期末复习地图</h1>
        <p class="page-desc">严格对照《2026-2027（1）复习参考范围》13个核心专题与《马克思主义基本原理（2023年版）》教材原文编校，整合2026客观题库、马院官方题库与厦门大学近年期末真题。</p>
      </header>

      <section class="exam-blueprint">
        <div class="blueprint-copy">
          <h3>厦门大学期末试卷结构参考（总分 100 分 · 120 分钟）</h3>
          <p>单选题 4×2分（8分） + 多选题 4×3分（12分） + 材料/论述大题 4×20分（80分，哲学与政治经济学各2道）</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="ovStartMock">生成全真模拟卷</button>
          <button class="btn" id="ovGoObj2026">刷2026客观题库</button>
        </div>
      </section>

      <section class="progress-strip" aria-label="复习进度概览">
        <div class="metric-cell">
          <div class="metric-label">教材默写卡片熟记</div>
          <div class="metric-val">${masteredCards}<span style="font-size:14px;color:var(--ink-tertiary)">/${totalCards}</span></div>
          <div class="metric-sub">覆盖全部 13 个复习专题</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">范围内客观题进度</div>
          <div class="metric-val">${inScopeDone.length}<span style="font-size:14px;color:var(--ink-tertiary)">/${inScopeObj.length}</span></div>
          <div class="metric-sub">正确率 ${acc}%（全库共 ${OBJECTIVE.length} 题）</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">主观大题演练</div>
          <div class="metric-val">${subDone}<span style="font-size:14px;color:var(--ink-tertiary)">/${SUBJECTIVE.length}</span></div>
          <div class="metric-sub">含 24-25 / 25-26 / 26.6 真题</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">待清零错题</div>
          <div class="metric-val" style="color:${wrongCnt > 0 ? 'var(--accent-primary)' : 'var(--status-ok)'}">${wrongCnt}</div>
          <div class="metric-sub"><button class="btn-ghost btn-sm" id="ovGoWrong" style="padding:0;text-decoration:underline;">立即攻克错题</button></div>
        </div>
      </section>

      <div class="section-bar">
        <h2>第一部分：马克思主义哲学（专题 1–10 · 占两道 20 分大题）</h2>
        <span class="section-meta">唯物论 / 辩证法 / 认识论 / 唯物史观</span>
      </div>
      <div class="topic-grid">${philTopics.map(renderTopicCard).join("")}</div>

      <div class="section-bar">
        <h2>第二部分：马克思主义政治经济学（专题 11–13 · 占两道 20 分大题）</h2>
        <span class="section-meta">劳动价值论 / 剩余价值论 / 经济危机</span>
      </div>
      <div class="topic-grid">${econTopics.map(renderTopicCard).join("")}</div>

      <div class="section-bar">
        <h2>学习进度管理</h2>
        <span class="section-meta">数据自动保存于本机浏览器</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <button class="btn btn-sm" id="exportProgressBtn">导出复习记录 (JSON)</button>
        <label class="btn btn-sm" style="cursor:pointer;">
          导入复习记录
          <input type="file" id="importProgressInput" accept=".json" style="display:none;" />
        </label>
        <button class="btn btn-sm" id="resetProgressBtn" style="color:var(--status-err);">清空本地进度</button>
      </div>
    `;

    $("#ovStartMock").addEventListener("click", () => {
      state.examTab = "mock";
      if (!state.mock) startNewMockExam();
      switchView("exams");
    });
    $("#ovGoObj2026").addEventListener("click", () => {
      state.objScope = "bank2026";
      state.objTopic = "all";
      state.objType = "all";
      rebuildObjectiveList(true);
      switchView("objective");
    });
    $("#ovGoWrong").addEventListener("click", () => {
      state.objScope = "wrong";
      state.objTopic = "all";
      state.objType = "all";
      rebuildObjectiveList(true);
      switchView("objective");
    });

    $$("[data-act='go-cloze']", root).forEach(btn => {
      btn.addEventListener("click", () => {
        state.topicId = Number(btn.dataset.tid);
        state.clozeFilter = "topic";
        switchView("cloze");
      });
    });
    $$("[data-act='go-obj']", root).forEach(btn => {
      btn.addEventListener("click", () => {
        state.objScope = "inScope";
        state.objTopic = String(btn.dataset.tid);
        state.objType = "all";
        rebuildObjectiveList(true);
        switchView("objective");
      });
    });
    $$("[data-act='go-sub']", root).forEach(btn => {
      btn.addEventListener("click", () => {
        state.subPart = "all";
        state.subTopic = String(btn.dataset.tid);
        const matched = SUBJECTIVE.find(s => s.topicIds.includes(Number(btn.dataset.tid)));
        if (matched) state.subActiveId = matched.id;
        switchView("subjective");
      });
    });

    $("#exportProgressBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `马原期末复习进度_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      showToast("复习进度已导出");
    });

    $("#importProgressInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const obj = JSON.parse(reader.result);
          progress = Object.assign(defaultProgress(), obj);
          applyTheme();
          saveProgress();
          render();
          showToast("复习进度导入成功");
        } catch (_) {
          showToast("文件格式无效，无法导入");
        }
      };
      reader.readAsText(file);
    });

    $("#resetProgressBtn").addEventListener("click", () => {
      if (!confirm("确定清空所有本地刷题、默写与大题草稿记录？此操作不可撤销。")) return;
      progress = defaultProgress();
      applyTheme();
      saveProgress();
      render();
      showToast("本地复习进度已重置");
    });
  }

  // ==========================================================================
  // VIEW 2: 教材要点默写与背诵 (Question + Blank Input + Keyword-Highlighted Answer)
  // ==========================================================================
  function extractCardKeywords(card) {
    const segs = parseClozeSegments(card.cloze);
    const seen = new Set();
    const kws = [];
    segs.forEach(s => {
      if (s.type === "blank") {
        const k = normText(s.answer);
        if (k && !seen.has(k)) {
          seen.add(k);
          kws.push(s.answer);
        }
      }
    });
    return kws;
  }

  function isKeywordHitInDraft(draft, kw) {
    const nd = normText(draft);
    const nk = normText(kw);
    if (!nd || !nk) return false;
    if (nd.includes(nk)) return true;
    // Allow matching core sub-terms separated by / or 、 when both parts appear
    if (/[、/和与]/.test(kw)) {
      const parts = kw.split(/[、/和与]/).map(p => normText(p)).filter(p => p.length >= 2);
      if (parts.length >= 2 && parts.every(p => nd.includes(p))) return true;
    }
    return false;
  }

  function renderHighlightedAnswer(card) {
    return parseClozeSegments(card.cloze).map(s => {
      if (s.type === "text") return escHtml(s.text);
      return `<span class="cloze-highlight">${escHtml(s.answer)}</span>`;
    }).join("");
  }

  function renderClozeView(root) {
    const topic = getTopicById(state.topicId) || TOPICS[0];
    let cardsToShow = [];
    if (state.clozeFilter === "topic") {
      cardsToShow = topic.cards.map(c => ({ card: c, topic }));
    } else if (state.clozeFilter === "weak") {
      TOPICS.forEach(t => {
        t.cards.forEach(c => {
          if (progress.weakCards[c.id]) cardsToShow.push({ card: c, topic: t });
        });
      });
    } else {
      TOPICS.forEach(t => t.cards.forEach(c => cardsToShow.push({ card: c, topic: t })));
    }

    const modeSeg = `
      <div class="segmented" role="tablist" aria-label="默写模式">
        <button class="${state.clozeMode === 'write' ? 'is-active' : ''}" data-cmode="write">空白默写</button>
        <button class="${state.clozeMode === 'recite' ? 'is-active' : ''}" data-cmode="recite">口头背诵</button>
        <button class="${state.clozeMode === 'read' ? 'is-active' : ''}" data-cmode="read">大纲速览</button>
      </div>
    `;

    const topicOptions = TOPICS.map(t =>
      `<option value="${t.id}" ${state.clozeFilter === 'topic' && t.id === topic.id ? 'selected' : ''}>专题${t.id}：${escHtml(t.title)} (${t.pages})</option>`
    ).join("");

    const weakCount = Object.keys(progress.weakCards).length;

    let cardsHtml = "";
    if (cardsToShow.length === 0) {
      cardsHtml = `
        <div class="cloze-card" style="text-align:center;padding:36px;">
          <p style="margin:0 0 12px;color:var(--ink-secondary);">当前「需强化卡片」队列为空。默写时可将不熟悉的卡片标记为「需强化」，集中复盘。</p>
          <button class="btn btn-primary" id="backToTopicCloze">返回专题 ${topic.id}</button>
        </div>
      `;
    } else {
      cardsHtml = cardsToShow.map(({ card, topic: t }) => {
        const isMastered = !!progress.masteredCards[card.id];
        const isWeak = !!progress.weakCards[card.id];
        const showAnswer = state.clozeMode === "read" || !!state.clozeChecked[card.id];
        const draft = (progress.cardDrafts && progress.cardDrafts[card.id]) || "";
        const kws = extractCardKeywords(card);
        const hasDraft = draft.trim().length > 0;
        const hitCount = hasDraft ? kws.filter(kw => isKeywordHitInDraft(draft, kw)).length : 0;

        const kwChipsHtml = kws.map(kw => {
          const hit = hasDraft && isKeywordHitInDraft(draft, kw);
          const cls = hasDraft ? (hit ? "kw-chip is-hit" : "kw-chip is-miss") : "kw-chip";
          return `<span class="${cls}">${escHtml(kw)}${hit ? " ✓" : ""}</span>`;
        }).join("");

        const answerBlock = showAnswer ? `
          <div class="dictation-answer-panel">
            <div class="dictation-answer-head">
              <strong>2023版教材参考答案（核心关键词已高亮）</strong>
              ${state.clozeMode === "write" && hasDraft
                ? `<span style="font-family:var(--font-mono);font-weight:700;color:${hitCount === kws.length ? 'var(--status-ok)' : 'var(--accent-primary)'};">关键词命中 ${hitCount}/${kws.length}</span>`
                : `<span style="font-family:var(--font-mono);">共 ${kws.length} 个核心关键词</span>`
              }
            </div>
            ${card.formula ? `<div class="formula-box">核心公式：${escHtml(card.formula)}</div>` : ''}
            <div class="dictation-answer-text">${renderHighlightedAnswer(card)}</div>
            <div class="kw-list" aria-label="核心关键词">${kwChipsHtml}</div>
            ${card.examTip ? `<div class="exam-tip">考情与易混点：${escHtml(card.examTip)}</div>` : ''}
          </div>
        ` : '';

        return `
          <article class="cloze-card ${isMastered ? 'is-mastered' : ''}" data-card-box="${card.id}">
            <div class="cloze-card-head">
              <h3 class="cloze-card-title">${state.clozeFilter !== 'topic' ? `<span style="color:var(--ink-tertiary);font-weight:400;">[专题${t.id}] </span>` : ''}${escHtml(card.heading)}</h3>
              <div class="tag-row">
                <span class="pill ${card.importance === '核心必背' ? 'pill-core' : ''}">${escHtml(card.importance)}</span>
                <span class="pill" style="font-family:var(--font-mono);">${escHtml(card.page)}</span>
                ${isMastered ? '<span class="pill pill-ok">已熟记</span>' : ''}
                ${isWeak ? '<span class="pill pill-warn">需强化</span>' : ''}
              </div>
            </div>

            <p class="dictation-question">【默写提问】${escHtml(card.question || card.heading)}</p>

            ${state.clozeMode === 'write' ? `
              <textarea class="dictation-textarea" data-cdraft="${card.id}" placeholder="不看教材，凭记忆在此分点默写要点（输入自动保存）...">${escHtml(draft)}</textarea>
            ` : ''}

            ${answerBlock}

            <div class="cloze-card-foot">
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                ${state.clozeMode !== 'read' ? `
                  <button class="btn ${showAnswer ? '' : 'btn-primary'} btn-sm" data-cact="toggle" data-cid="${card.id}">${showAnswer ? '收起答案' : '核对教材答案'}</button>
                ` : ''}
                ${state.clozeMode === 'write' ? `
                  <button class="btn btn-ghost btn-sm" data-cact="clear" data-cid="${card.id}">清空重写</button>
                ` : ''}
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-sm ${isWeak ? 'btn-primary' : ''}" data-cact="weak" data-cid="${card.id}">${isWeak ? '移出强化' : '标记需强化'}</button>
                <button class="btn btn-sm ${isMastered ? 'btn-ok' : ''}" data-cact="master" data-cid="${card.id}">${isMastered ? '已熟记 ✓' : '标为已熟记'}</button>
              </div>
            </div>
          </article>
        `;
      }).join("");
    }

    root.innerHTML = `
      <div class="control-strip">
        ${modeSeg}
        <select id="clozeTopicSelect" aria-label="选择复习专题">
          ${topicOptions}
          <option value="weak" ${state.clozeFilter === 'weak' ? 'selected' : ''}>需强化卡片队列 (${weakCount})</option>
          <option value="all" ${state.clozeFilter === 'all' ? 'selected' : ''}>全部13专题串联 (${totalClozeCards()}卡)</option>
        </select>
        ${state.clozeMode !== 'read' ? `
          <button class="btn btn-sm" id="clozeShowAll">展开本页全部答案</button>
          <button class="btn btn-sm" id="clozeHideAll">全部收起</button>
        ` : ''}
      </div>

      ${state.clozeFilter === "topic" ? `
        <section class="topic-banner">
          <div class="topic-banner-head">
            <h2>专题 ${topic.id}：${escHtml(topic.title)}</h2>
            <div class="tag-row">
              <span class="pill pill-core">${escHtml(topic.part)}</span>
              <span class="pill" style="font-family:var(--font-mono);">2023版教材 ${escHtml(topic.pages)}</span>
            </div>
          </div>
          <p>${escHtml(topic.overview)}</p>
        </section>
      ` : ''}

      ${cardsHtml}

      ${state.clozeFilter === "topic" ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;">
          <button class="btn" id="prevTopicBtn" ${topic.id <= 1 ? 'disabled' : ''}>上一专题</button>
          <div style="display:flex;gap:8px;">
            <button class="btn" id="jumpTopicObj">刷本专题客观题</button>
            <button class="btn" id="jumpTopicSub">练本专题大题</button>
          </div>
          <button class="btn btn-primary" id="nextTopicBtn" ${topic.id >= TOPICS.length ? 'disabled' : ''}>下一专题</button>
        </div>
      ` : ''}
    `;

    // Bind mode & topic filters
    $$("[data-cmode]", root).forEach(b => {
      b.addEventListener("click", () => {
        state.clozeMode = b.dataset.cmode;
        renderClozeView(root);
      });
    });

    $("#clozeTopicSelect").addEventListener("change", (e) => {
      const v = e.target.value;
      if (v === "weak" || v === "all") {
        state.clozeFilter = v;
      } else {
        state.clozeFilter = "topic";
        state.topicId = Number(v);
      }
      renderClozeView(root);
      renderSyllabusRail();
    });

    if ($("#backToTopicCloze")) {
      $("#backToTopicCloze").addEventListener("click", () => {
        state.clozeFilter = "topic";
        renderClozeView(root);
      });
    }

    if ($("#clozeHideAll")) {
      $("#clozeHideAll").addEventListener("click", () => {
        cardsToShow.forEach(({ card }) => { delete state.clozeChecked[card.id]; });
        renderClozeView(root);
      });
    }
    if ($("#clozeShowAll")) {
      $("#clozeShowAll").addEventListener("click", () => {
        cardsToShow.forEach(({ card }) => { state.clozeChecked[card.id] = true; });
        renderClozeView(root);
      });
    }

    // Bind blank dictation textarea auto-save
    $$(".dictation-textarea", root).forEach(ta => {
      ta.addEventListener("input", () => {
        progress.cardDrafts = progress.cardDrafts || {};
        progress.cardDrafts[ta.dataset.cdraft] = ta.value;
        saveProgress();
      });
    });

    // Card actions
    $$("[data-cact]", root).forEach(btn => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.cact;
        const cid = btn.dataset.cid;
        if (act === "toggle") {
          if (state.clozeChecked[cid]) delete state.clozeChecked[cid];
          else state.clozeChecked[cid] = true;
          renderClozeView(root);
        } else if (act === "clear") {
          if (progress.cardDrafts) delete progress.cardDrafts[cid];
          delete state.clozeChecked[cid];
          saveProgress();
          renderClozeView(root);
        } else if (act === "master") {
          if (progress.masteredCards[cid]) delete progress.masteredCards[cid];
          else {
            progress.masteredCards[cid] = true;
            delete progress.weakCards[cid];
          }
          saveProgress();
          renderClozeView(root);
        } else if (act === "weak") {
          if (progress.weakCards[cid]) delete progress.weakCards[cid];
          else {
            progress.weakCards[cid] = true;
            delete progress.masteredCards[cid];
          }
          saveProgress();
          renderClozeView(root);
        }
      });
    });

    if ($("#prevTopicBtn")) {
      $("#prevTopicBtn").addEventListener("click", () => {
        if (state.topicId > 1) { state.topicId--; renderClozeView(root); renderSyllabusRail(); window.scrollTo(0, 0); }
      });
      $("#nextTopicBtn").addEventListener("click", () => {
        if (state.topicId < TOPICS.length) { state.topicId++; renderClozeView(root); renderSyllabusRail(); window.scrollTo(0, 0); }
      });
      $("#jumpTopicObj").addEventListener("click", () => {
        state.objScope = "inScope";
        state.objTopic = String(topic.id);
        state.objType = "all";
        rebuildObjectiveList(true);
        switchView("objective");
      });
      $("#jumpTopicSub").addEventListener("click", () => {
        state.subPart = "all";
        state.subTopic = String(topic.id);
        const m = SUBJECTIVE.find(s => s.topicIds.includes(topic.id));
        if (m) state.subActiveId = m.id;
        switchView("subjective");
      });
    }
  }

  // ==========================================================================
  // VIEW 3: 客观题刷题库 (2026 Bank + Official Bank + Past Exam Objective)
  // ==========================================================================
  function rebuildObjectiveList(resetIndex = true) {
    let list = OBJECTIVE.slice();

    if (state.objScope === "inScope") {
      list = list.filter(q => q.inScope);
    } else if (state.objScope === "bank2026") {
      list = list.filter(q => q.sources.includes("2026题库"));
    } else if (state.objScope === "wrong") {
      list = list.filter(q => progress.wrongIds[q.id]);
    } else if (state.objScope === "bookmark") {
      list = list.filter(q => progress.bookmarks[q.id]);
    }

    if (state.objTopic !== "all") {
      const tid = Number(state.objTopic);
      list = list.filter(q => q.topicId === tid);
    }

    if (state.objType !== "all") {
      list = list.filter(q => q.type === state.objType);
    }

    if (state.objSearch.trim()) {
      const kw = state.objSearch.trim().toLowerCase();
      list = list.filter(q =>
        q.stem.toLowerCase().includes(kw) ||
        q.options.some(o => o.text.toLowerCase().includes(kw))
      );
    }

    if (state.objShuffled) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }

    state.objList = list;
    if (resetIndex) {
      state.objIndex = 0;
    } else if (state.objIndex >= list.length) {
      state.objIndex = Math.max(0, list.length - 1);
    }
    syncCurrentObjSelection();
  }

  function syncCurrentObjSelection() {
    const q = state.objList[state.objIndex];
    if (!q) {
      state.objSelected = [];
      state.objSubmitted = false;
      return;
    }
    const prev = progress.objAnswers[q.id];
    if (state.objMode === "recite") {
      state.objSelected = q.answer.slice();
      state.objSubmitted = true;
    } else if (prev) {
      state.objSelected = prev.chosen.slice();
      state.objSubmitted = true;
    } else {
      state.objSelected = [];
      state.objSubmitted = false;
    }
  }

  function submitCurrentObjective() {
    const q = state.objList[state.objIndex];
    if (!q || state.objSelected.length === 0) return;
    const chosen = state.objSelected.slice().sort();
    const expected = q.answer.slice().sort();
    const isCorrect = chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
    state.objSubmitted = true;
    progress.objAnswers[q.id] = { chosen, correct: isCorrect };
    if (!isCorrect) {
      progress.wrongIds[q.id] = true;
    } else if (progress.autoRemoveWrong && progress.wrongIds[q.id]) {
      delete progress.wrongIds[q.id];
    }
    saveProgress();
    renderObjectiveView($("#workspace"));
  }

  function renderObjectiveView(root) {
    const list = state.objList;
    const q = list[state.objIndex];

    const scopeOptions = [
      ["inScope", `本次13专题范围 (${OBJECTIVE.filter(x => x.inScope).length})`],
      ["bank2026", `2026客观题库 (${OBJECTIVE.filter(x => x.sources.includes('2026题库')).length})`],
      ["all", `全部题库含拓展 (${OBJECTIVE.length})`],
      ["wrong", `错题本 (${Object.keys(progress.wrongIds).length})`],
      ["bookmark", `收藏夹 (${Object.keys(progress.bookmarks).length})`]
    ].map(([v, label]) => `<option value="${v}" ${state.objScope === v ? 'selected' : ''}>${label}</option>`).join("");

    const topicOptions = `<option value="all" ${state.objTopic === 'all' ? 'selected' : ''}>全部专题</option>` +
      TOPICS.map(t => `<option value="${t.id}" ${state.objTopic === String(t.id) ? 'selected' : ''}>专题${t.id}：${escHtml(t.title)}</option>`).join("") +
      `<option value="0" ${state.objTopic === '0' ? 'selected' : ''}>拓展章节（范围外）</option>`;

    let mainBody = "";
    if (!q) {
      mainBody = `
        <div class="quiz-sheet" style="text-align:center;padding:42px 24px;">
          <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:15px;">
            ${state.objScope === 'wrong' ? '错题本目前为空，保持状态！' : '当前筛选条件下暂无匹配题目。'}
          </p>
          <button class="btn btn-primary" id="resetObjFilters">查看本次13专题范围题库</button>
        </div>
      `;
    } else {
      const isRecite = state.objMode === "recite";
      const submitted = state.objSubmitted || isRecite;
      const isBookmarked = !!progress.bookmarks[q.id];
      const isWrong = !!progress.wrongIds[q.id];
      const topicObj = q.topicId > 0 ? getTopicById(q.topicId) : null;
      const chosenSorted = state.objSelected.slice().sort();
      const ansSorted = q.answer.slice().sort();
      const isCorrect = submitted && chosenSorted.length === ansSorted.length && chosenSorted.every((v, i) => v === ansSorted[i]);

      const optsHtml = q.options.map(o => {
        const picked = state.objSelected.includes(o.letter);
        const right = q.answer.includes(o.letter);
        let cls = "option-btn";
        if (submitted) {
          if (right) cls += " is-correct";
          else if (picked && !right) cls += " is-wrong";
        } else if (picked) {
          cls += " is-selected";
        }
        return `
          <button class="${cls}" data-opt="${o.letter}" ${submitted ? 'disabled' : ''}>
            <span class="option-letter">${o.letter}</span>
            <span>${escHtml(o.text)}</span>
          </button>
        `;
      }).join("");

      const sheetHtml = state.objShowSheet ? `
        <div class="sheet-drawer">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--ink-secondary);">
            <span>答题卡（当前筛选共 ${list.length} 题）</span>
            <button class="btn btn-ghost btn-sm" id="clearFilteredAnswers">重做本筛选组</button>
          </div>
          <div class="sheet-grid">
            ${list.map((item, idx) => {
              const rec = progress.objAnswers[item.id];
              const cls = "sheet-cell" +
                (idx === state.objIndex ? " is-current" : "") +
                (rec ? (rec.correct ? " is-ok" : " is-err") : "");
              return `<button class="${cls}" data-jump="${idx}">${idx + 1}</button>`;
            }).join("")}
          </div>
        </div>
      ` : "";

      mainBody = `
        <section class="quiz-sheet">
          <div class="quiz-meta-row">
            <div class="tag-row">
              <span class="pill pill-core">${q.type === 'single' ? '单选题' : '多选题'}</span>
              ${q.sources.map(s => `<span class="pill">${escHtml(s)}</span>`).join("")}
              ${topicObj ? `<span class="pill">专题${topicObj.id} · ${escHtml(topicObj.pages)}</span>` : `<span class="pill">${escHtml(q.chapter)}</span>`}
            </div>
            <div style="font-family:var(--font-mono);font-weight:600;">
              ${state.objIndex + 1} / ${list.length}
            </div>
          </div>

          <h2 class="quiz-stem">${escHtml(q.stem)}</h2>

          <div class="option-list">${optsHtml}</div>

          ${submitted ? `
            <div class="quiz-feedback ${isRecite ? '' : (isCorrect ? 'is-ok' : 'is-err')}">
              <div style="font-weight:700;margin-bottom:4px;">
                ${isRecite ? `参考答案：${q.answer.join("")}` : (isCorrect ? `回答正确（答案：${q.answer.join("")}）` : `回答有误 — 你选了 ${chosenSorted.join("") || "空"}，正确答案：${q.answer.join("")}`)}
              </div>
              ${q.explanation ? `<div style="color:var(--ink-secondary);margin-top:4px;">${escHtml(q.explanation)}</div>` : (topicObj ? `<div style="color:var(--ink-secondary);margin-top:4px;">对应教材范围：专题 ${topicObj.id}《${escHtml(topicObj.title)}》（2023版教材 ${escHtml(topicObj.pages)}）。</div>` : '')}
              ${q.conflictNote ? `<div class="conflict-banner">${escHtml(q.conflictNote)}</div>` : ''}
            </div>
          ` : ''}

          <div class="quiz-actions">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn" id="objPrevBtn" ${state.objIndex <= 0 ? 'disabled' : ''}>上一题</button>
              ${!submitted && q.type === 'multi' ? `<button class="btn btn-primary" id="objSubmitBtn" ${state.objSelected.length === 0 ? 'disabled' : ''}>确认提交</button>` : ''}
              ${submitted && !isRecite ? `<button class="btn" id="objRetryBtn">重做本题</button>` : ''}
              <button class="btn btn-primary" id="objNextBtn" ${state.objIndex >= list.length - 1 ? 'disabled' : ''}>下一题</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-sm ${isWrong ? 'btn-primary' : ''}" id="objWrongToggle">${isWrong ? '移出错题本' : '加入错题本'}</button>
              <button class="btn btn-sm ${isBookmarked ? 'btn-ok' : ''}" id="objBookmarkToggle">${isBookmarked ? '已收藏 ★' : '收藏'}</button>
              <button class="btn btn-sm" id="objToggleSheet">${state.objShowSheet ? '收起答题卡' : '答题卡'}</button>
            </div>
          </div>
          <div class="kbd-hint" style="margin-top:10px;">快捷键：A–D / 1–4 选择选项 · Enter 提交或下一题 · ← / → 切题</div>
        </section>
        ${sheetHtml}
      `;
    }

    root.innerHTML = `
      <div class="control-strip">
        <select id="objScopeSel" aria-label="选择题库范围">${scopeOptions}</select>
        <select id="objTopicSel" aria-label="按专题筛选">${topicOptions}</select>
        <select id="objTypeSel" aria-label="按题型筛选">
          <option value="all" ${state.objType === 'all' ? 'selected' : ''}>单选+多选</option>
          <option value="single" ${state.objType === 'single' ? 'selected' : ''}>仅单选</option>
          <option value="multi" ${state.objType === 'multi' ? 'selected' : ''}>仅多选</option>
        </select>
        <div class="segmented">
          <button class="${state.objMode === 'quiz' ? 'is-active' : ''}" data-omode="quiz">刷题模式</button>
          <button class="${state.objMode === 'recite' ? 'is-active' : ''}" data-omode="recite">背题模式</button>
        </div>
        <button class="btn btn-sm ${state.objShuffled ? 'btn-primary' : ''}" id="objShuffleBtn">${state.objShuffled ? '已乱序' : '随机乱序'}</button>
        <input type="search" id="objSearchInput" value="${escHtml(state.objSearch)}" placeholder="搜索题干或选项关键词..." />
      </div>
      ${mainBody}
    `;

    // Bind filters
    $("#objScopeSel").addEventListener("change", (e) => { state.objScope = e.target.value; rebuildObjectiveList(true); renderObjectiveView(root); });
    $("#objTopicSel").addEventListener("change", (e) => { state.objTopic = e.target.value; rebuildObjectiveList(true); renderObjectiveView(root); });
    $("#objTypeSel").addEventListener("change", (e) => { state.objType = e.target.value; rebuildObjectiveList(true); renderObjectiveView(root); });
    $$("[data-omode]", root).forEach(b => b.addEventListener("click", () => { state.objMode = b.dataset.omode; syncCurrentObjSelection(); renderObjectiveView(root); }));
    $("#objShuffleBtn").addEventListener("click", () => { state.objShuffled = !state.objShuffled; rebuildObjectiveList(true); renderObjectiveView(root); });
    $("#objSearchInput").addEventListener("input", (e) => {
      state.objSearch = e.target.value;
      rebuildObjectiveList(true);
      renderObjectiveView(root);
      const inp = $("#objSearchInput");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    if ($("#resetObjFilters")) {
      $("#resetObjFilters").addEventListener("click", () => {
        state.objScope = "inScope"; state.objTopic = "all"; state.objType = "all"; state.objSearch = "";
        rebuildObjectiveList(true); renderObjectiveView(root);
      });
    }

    if (!q) return;

    $$("[data-opt]", root).forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.objSubmitted || state.objMode === "recite") return;
        const letter = btn.dataset.opt;
        if (q.type === "single") {
          state.objSelected = [letter];
          submitCurrentObjective();
        } else {
          const i = state.objSelected.indexOf(letter);
          if (i >= 0) state.objSelected.splice(i, 1);
          else state.objSelected.push(letter);
          renderObjectiveView(root);
        }
      });
    });

    if ($("#objSubmitBtn")) $("#objSubmitBtn").addEventListener("click", submitCurrentObjective);
    $("#objPrevBtn").addEventListener("click", () => {
      if (state.objIndex > 0) { state.objIndex--; syncCurrentObjSelection(); renderObjectiveView(root); }
    });
    $("#objNextBtn").addEventListener("click", () => {
      if (state.objIndex < list.length - 1) { state.objIndex++; syncCurrentObjSelection(); renderObjectiveView(root); }
    });
    if ($("#objRetryBtn")) {
      $("#objRetryBtn").addEventListener("click", () => {
        delete progress.objAnswers[q.id];
        saveProgress();
        state.objSelected = [];
        state.objSubmitted = false;
        renderObjectiveView(root);
      });
    }
    $("#objWrongToggle").addEventListener("click", () => {
      if (progress.wrongIds[q.id]) delete progress.wrongIds[q.id];
      else progress.wrongIds[q.id] = true;
      saveProgress();
      renderObjectiveView(root);
    });
    $("#objBookmarkToggle").addEventListener("click", () => {
      if (progress.bookmarks[q.id]) delete progress.bookmarks[q.id];
      else progress.bookmarks[q.id] = true;
      saveProgress();
      renderObjectiveView(root);
    });
    $("#objToggleSheet").addEventListener("click", () => {
      state.objShowSheet = !state.objShowSheet;
      renderObjectiveView(root);
    });
    $$("[data-jump]", root).forEach(b => {
      b.addEventListener("click", () => {
        state.objIndex = Number(b.dataset.jump);
        syncCurrentObjSelection();
        renderObjectiveView(root);
      });
    });
    if ($("#clearFilteredAnswers")) {
      $("#clearFilteredAnswers").addEventListener("click", () => {
        if (!confirm(`确定清除当前筛选这 ${list.length} 题的作答记录重新刷题？`)) return;
        list.forEach(item => delete progress.objAnswers[item.id]);
        saveProgress();
        syncCurrentObjSelection();
        renderObjectiveView(root);
        showToast("本组作答记录已清空");
      });
    }
  }

  // ==========================================================================
  // VIEW 4: 主观大题演练与关键词自评 (Subjective Essay Workshop)
  // ==========================================================================
  function renderSubjectiveView(root) {
    let list = SUBJECTIVE.slice();
    if (state.subPart === "哲学" || state.subPart === "政经") {
      list = list.filter(s => s.part === state.subPart);
    } else if (state.subPart === "past") {
      list = list.filter(s => s.source.includes("真题") || s.source.includes("回忆") || s.source.includes("A卷"));
    } else if (state.subPart === "undone") {
      list = list.filter(s => !progress.essayDone[s.id]);
    }
    if (state.subTopic !== "all") {
      const tid = Number(state.subTopic);
      list = list.filter(s => s.topicIds.includes(tid));
    }

    if (list.length > 0 && !list.some(s => s.id === state.subActiveId)) {
      state.subActiveId = list[0].id;
    }
    const active = list.find(s => s.id === state.subActiveId) || list[0];

    const topicOptions = `<option value="all" ${state.subTopic === 'all' ? 'selected' : ''}>全部13专题</option>` +
      TOPICS.map(t => `<option value="${t.id}" ${state.subTopic === String(t.id) ? 'selected' : ''}>专题${t.id}：${escHtml(t.title)}</option>`).join("");

    const subSelectOptions = list.map((s, idx) => {
      const done = progress.essayDone[s.id] ? "✓ " : "";
      return `<option value="${s.id}" ${active && s.id === active.id ? 'selected' : ''}>${done}${idx + 1}. [${s.part}] ${escHtml(s.title)}</option>`;
    }).join("");

    const listPills = state.subShowDrawer ? `
      <div class="sheet-drawer" style="margin:0 0 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--ink-secondary);margin-bottom:8px;">
          <span>大题目录（共 ${list.length} 题 · 绿色为已掌握）</span>
          <button class="btn btn-ghost btn-sm" id="closeSubDrawerBtn">收起目录</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${list.map((s, idx) => {
            const done = !!progress.essayDone[s.id];
            const isAct = active && s.id === active.id;
            return `<button class="btn btn-sm ${isAct ? 'btn-primary' : (done ? 'btn-ok' : '')}" data-subsel="${s.id}" style="text-align:left;">
              ${idx + 1}. [${s.part}] ${escHtml(s.title.slice(0, 22))}${s.title.length > 22 ? '…' : ''}
            </button>`;
          }).join("")}
        </div>
      </div>
    ` : "";

    let bodyHtml = "";
    if (!active) {
      bodyHtml = `<div class="essay-card" style="text-align:center;color:var(--ink-secondary);">当前筛选下暂无主观题。</div>`;
    } else {
      const draft = progress.essayDrafts[active.id] || "";
      const normDraft = normText(draft);
      const checked = !!state.subChecked[active.id];
      const scoreMap = progress.essayScores[active.id] || {};
      const selfScore = active.answerPoints.reduce((acc, p, i) => acc + (scoreMap[i] ? p.points : 0), 0);
      const isDone = !!progress.essayDone[active.id];

      // Keyword detection summary
      let totalKw = 0, hitKw = 0;
      const pointsHtml = active.answerPoints.map((pt, i) => {
        const kwHtml = pt.keywords.map(kw => {
          totalKw++;
          const hit = draft.trim().length > 0 && normDraft.includes(normText(kw));
          if (hit) hitKw++;
          return `<span class="kw-chip ${checked && draft.trim() ? (hit ? 'is-hit' : 'is-miss') : ''}">${escHtml(kw)}${checked && draft.trim() ? (hit ? ' ✓' : '') : ''}</span>`;
        }).join("");
        return `
          <div class="point-box">
            <div class="point-box-head">
              <label class="point-check">
                <input type="checkbox" data-ptcheck="${i}" ${scoreMap[i] ? 'checked' : ''} />
                <span>${escHtml(pt.label)}</span>
              </label>
              <span class="pill" style="font-family:var(--font-mono);">${pt.points} 分</span>
            </div>
            <div style="font-size:14.5px;line-height:1.75;">${escHtml(pt.text)}</div>
            <div class="kw-list">${kwHtml}</div>
          </div>
        `;
      }).join("");

      const activeIdx = list.findIndex(s => s.id === active.id);

      bodyHtml = `
        <article class="essay-card">
          <div class="tag-row" style="margin-bottom:10px;">
            <span class="pill pill-core">${escHtml(active.part)} · ${escHtml(active.type)} · ${active.score}分</span>
            <span class="pill">${escHtml(active.source)}</span>
            <span class="pill" style="font-family:var(--font-mono);">教材 ${escHtml(active.pages)}</span>
            ${active.topicIds.map(tid => `<button class="btn btn-ghost btn-sm" data-gocloze="${tid}" style="padding:1px 6px;font-size:12px;text-decoration:underline;">回看专题${tid}默写</button>`).join("")}
          </div>
          <h2 style="font-family:var(--font-serif);font-size:20px;margin:0 0 8px;">${escHtml(active.title)}</h2>
          ${active.material ? `<div class="essay-material"><strong>【材料】</strong>\n${escHtml(active.material)}</div>` : ''}
          <p class="essay-question">【设问】${escHtml(active.question)}</p>

          <label for="essayDraftBox" style="display:block;font-size:13px;color:var(--ink-secondary);margin-bottom:6px;">
            默写答题区（列出原理要点 + 结合材料分析，输入实时自动保存；点击「核对教材要点」自动检测关键词命中）：
          </label>
          <textarea class="essay-textarea" id="essayDraftBox" placeholder="建议按“原理表述 → 结合材料剖析 → 方法论/现实意义”分点作答...">${escHtml(draft)}</textarea>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="toggleEssayAnswerBtn">${checked ? '收起参考要点' : '核对教材要点与关键词'}</button>
              <button class="btn ${isDone ? 'btn-ok' : ''}" id="markEssayDoneBtn">${isDone ? '已演练掌握 ✓' : '标记已掌握'}</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              ${checked ? `<span style="font-family:var(--font-mono);font-size:13.5px;color:var(--accent-primary);font-weight:700;">关键词命中 ${hitKw}/${totalKw} · 自评 ${selfScore}/${active.score}分</span>` : ''}
            </div>
          </div>

          ${checked ? `
            <div class="essay-points">
              <div style="font-size:13px;color:var(--ink-secondary);margin-top:6px;">
                勾选你答对的要点可自动统计估分（绿色标签 = 草稿中已命中该核心词；琥珀标签 = 建议补充背诵）：
              </div>
              ${pointsHtml}
            </div>
          ` : ''}

          <div class="quiz-actions">
            <button class="btn" id="prevEssayBtn" ${activeIdx <= 0 ? 'disabled' : ''}>上一大题</button>
            <span style="font-family:var(--font-mono);font-size:13px;color:var(--ink-tertiary);">${activeIdx + 1} / ${list.length}</span>
            <button class="btn btn-primary" id="nextEssayBtn" ${activeIdx >= list.length - 1 ? 'disabled' : ''}>下一大题</button>
          </div>
        </article>
      `;
    }

    root.innerHTML = `
      <div class="control-strip">
        <div class="segmented">
          <button class="${state.subPart === 'all' ? 'is-active' : ''}" data-spart="all">全部 (${SUBJECTIVE.length})</button>
          <button class="${state.subPart === '哲学' ? 'is-active' : ''}" data-spart="哲学">哲学 (${SUBJECTIVE.filter(s => s.part === '哲学').length})</button>
          <button class="${state.subPart === '政经' ? 'is-active' : ''}" data-spart="政经">政经 (${SUBJECTIVE.filter(s => s.part === '政经').length})</button>
          <button class="${state.subPart === 'past' ? 'is-active' : ''}" data-spart="past">历年真题</button>
          <button class="${state.subPart === 'undone' ? 'is-active' : ''}" data-spart="undone">未掌握</button>
        </div>
        <select id="subTopicSel" aria-label="按专题筛选大题">${topicOptions}</select>
        <select id="subQuickSel" aria-label="选择当前大题" style="flex:1;min-width:220px;">${subSelectOptions}</select>
        <button class="btn btn-sm" id="toggleSubDrawerBtn">${state.subShowDrawer ? '收起目录' : `全部目录 (${list.length})`}</button>
      </div>

      ${listPills}
      ${bodyHtml}
    `;

    $$("[data-spart]", root).forEach(b => b.addEventListener("click", () => { state.subPart = b.dataset.spart; renderSubjectiveView(root); }));
    $("#subTopicSel").addEventListener("change", (e) => { state.subTopic = e.target.value; renderSubjectiveView(root); });
    if ($("#subQuickSel")) {
      $("#subQuickSel").addEventListener("change", (e) => { state.subActiveId = e.target.value; renderSubjectiveView(root); });
    }
    $("#toggleSubDrawerBtn").addEventListener("click", () => { state.subShowDrawer = !state.subShowDrawer; renderSubjectiveView(root); });
    if ($("#closeSubDrawerBtn")) {
      $("#closeSubDrawerBtn").addEventListener("click", () => { state.subShowDrawer = false; renderSubjectiveView(root); });
    }
    $$("[data-subsel]", root).forEach(b => b.addEventListener("click", () => { state.subActiveId = b.dataset.subsel; state.subShowDrawer = false; renderSubjectiveView(root); }));

    if (!active) return;

    $("#essayDraftBox").addEventListener("input", (e) => {
      progress.essayDrafts[active.id] = e.target.value;
      saveProgress();
    });
    $("#toggleEssayAnswerBtn").addEventListener("click", () => {
      state.subChecked[active.id] = !state.subChecked[active.id];
      renderSubjectiveView(root);
    });
    $("#markEssayDoneBtn").addEventListener("click", () => {
      if (progress.essayDone[active.id]) delete progress.essayDone[active.id];
      else progress.essayDone[active.id] = true;
      saveProgress();
      renderSubjectiveView(root);
    });
    $$("[data-ptcheck]", root).forEach(cb => {
      cb.addEventListener("change", () => {
        const idx = cb.dataset.ptcheck;
        progress.essayScores[active.id] = progress.essayScores[active.id] || {};
        progress.essayScores[active.id][idx] = cb.checked;
        saveProgress();
        renderSubjectiveView(root);
      });
    });
    $$("[data-gocloze]", root).forEach(b => {
      b.addEventListener("click", () => {
        state.topicId = Number(b.dataset.gocloze);
        state.clozeFilter = "topic";
        switchView("cloze");
      });
    });
    const activeIdx = list.findIndex(s => s.id === active.id);
    $("#prevEssayBtn").addEventListener("click", () => {
      if (activeIdx > 0) { state.subActiveId = list[activeIdx - 1].id; renderSubjectiveView(root); window.scrollTo(0, 0); }
    });
    $("#nextEssayBtn").addEventListener("click", () => {
      if (activeIdx < list.length - 1) { state.subActiveId = list[activeIdx + 1].id; renderSubjectiveView(root); window.scrollTo(0, 0); }
    });
  }

  // ==========================================================================
  // VIEW 5: 往年真题卷库 & 厦大全真模拟考场 (Past Papers & Simulator)
  // ==========================================================================
  function startNewMockExam() {
    if (mockTimerInterval) clearInterval(mockTimerInterval);

    const pickRandom = (arr, n) => {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, n);
    };

    const singles = pickRandom(OBJECTIVE.filter(q => q.inScope && q.type === "single"), 4);
    const multis = pickRandom(OBJECTIVE.filter(q => q.inScope && q.type === "multi"), 4);
    const philEssays = pickRandom(SUBJECTIVE.filter(s => s.part === "哲学"), 2);
    const econEssays = pickRandom(SUBJECTIVE.filter(s => s.part === "政经"), 2);

    state.mock = {
      startedAt: Date.now(),
      remainingSec: 120 * 60,
      submitted: false,
      singles,
      multis,
      essays: [...philEssays, ...econEssays],
      objChosen: {},          // qId -> [letters]
      essayDrafts: {},        // subId -> string
      essaySelfScores: {}     // `${subId}-${ptIdx}` -> true
    };

    mockTimerInterval = setInterval(() => {
      if (!state.mock || state.mock.submitted) {
        clearInterval(mockTimerInterval);
        return;
      }
      state.mock.remainingSec = Math.max(0, state.mock.remainingSec - 1);
      const el = $("#mockTimerReadout");
      if (el) el.textContent = formatSec(state.mock.remainingSec);
      if (state.mock.remainingSec === 0) {
        state.mock.submitted = true;
        clearInterval(mockTimerInterval);
        if (state.view === "exams" && state.examTab === "mock") renderExamsView($("#workspace"));
      }
    }, 1000);
  }

  function formatSec(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderExamsView(root) {
    const headerBar = `
      <div class="control-strip" style="justify-content:space-between;">
        <div class="segmented">
          <button class="${state.examTab === 'papers' ? 'is-active' : ''}" data-etab="papers">往年真题卷库 (${PAST_PAPERS.length}份)</button>
          <button class="${state.examTab === 'mock' ? 'is-active' : ''}" data-etab="mock">厦大全真模拟考场 (100分)</button>
        </div>
        ${state.examTab === 'mock' ? `<button class="btn btn-sm" id="regenMockBtn">重新组卷</button>` : ''}
      </div>
    `;

    if (state.examTab === "papers") {
      const papersHtml = PAST_PAPERS.map(p => `
        <article class="paper-card">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;">
            <h2 style="font-family:var(--font-serif);font-size:19px;margin:0;">${escHtml(p.title)}</h2>
            <div class="tag-row">
              <span class="pill pill-core">${escHtml(p.year)}</span>
              <span class="pill">${escHtml(p.reliability)}</span>
            </div>
          </div>
          <p style="margin:6px 0 4px;font-size:13.5px;color:var(--ink-secondary);"><strong>卷面结构：</strong>${escHtml(p.format)}</p>
          <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">${escHtml(p.summary)}</p>

          ${p.items.map((it, idx) => {
            const key = `${p.id}-${idx}`;
            const open = !!state.paperExpanded[key];
            return `
              <div class="paper-item">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                  <div class="tag-row">
                    <strong>${escHtml(it.kind)}</strong>
                    <span class="pill ${it.inScope ? 'pill-ok' : ''}">${it.inScope ? '在26-27(1)范围内' : '拓展参考'}</span>
                    ${(it.topicIds || []).map(tid => `<span class="pill">专题${tid}</span>`).join("")}
                  </div>
                  <div style="display:flex;gap:6px;">
                    ${it.subjectiveRef ? `<button class="btn btn-sm btn-primary" data-gotosub="${it.subjectiveRef}">去默写演练</button>` : ''}
                    <button class="btn btn-sm" data-ptog="${key}">${open ? '收起解析' : '教材要点'}</button>
                  </div>
                </div>
                <div style="font-size:14.5px;line-height:1.7;">${escHtml(it.prompt)}</div>
                ${open ? `<div class="paper-answer">${escHtml(it.answer)}</div>` : ''}
              </div>
            `;
          }).join("")}
        </article>
      `).join("");

      root.innerHTML = headerBar + papersHtml;

      $$("[data-etab]", root).forEach(b => b.addEventListener("click", () => {
        state.examTab = b.dataset.etab;
        if (state.examTab === "mock" && !state.mock) startNewMockExam();
        renderExamsView(root);
      }));
      $$("[data-ptog]", root).forEach(b => b.addEventListener("click", () => {
        const k = b.dataset.ptog;
        state.paperExpanded[k] = !state.paperExpanded[k];
        renderExamsView(root);
      }));
      $$("[data-gotosub]", root).forEach(b => b.addEventListener("click", () => {
        state.subPart = "all";
        state.subTopic = "all";
        state.subActiveId = b.dataset.gotosub;
        switchView("subjective");
      }));
      return;
    }

    // ---- Mock Exam Simulator ----
    if (!state.mock) startNewMockExam();
    const m = state.mock;

    // Calculate scores if submitted
    let singleScore = 0, multiScore = 0, essaySelfTotal = 0;
    if (m.submitted) {
      m.singles.forEach(q => {
        const c = (m.objChosen[q.id] || []).slice().sort().join("");
        if (c === q.answer.slice().sort().join("")) singleScore += 2;
      });
      m.multis.forEach(q => {
        const c = (m.objChosen[q.id] || []).slice().sort().join("");
        if (c === q.answer.slice().sort().join("")) multiScore += 3;
      });
      m.essays.forEach(es => {
        es.answerPoints.forEach((pt, idx) => {
          if (m.essaySelfScores[`${es.id}-${idx}`]) essaySelfTotal += pt.points;
        });
      });
    }

    const renderMockObj = (q, num, pts) => {
      const chosen = m.objChosen[q.id] || [];
      const isRight = m.submitted && chosen.slice().sort().join("") === q.answer.slice().sort().join("");
      return `
        <div class="quiz-sheet" style="margin-bottom:12px;padding:16px 18px;">
          <div style="font-weight:600;margin-bottom:10px;">${num}. ${escHtml(q.stem)} <span style="font-size:12.5px;color:var(--ink-tertiary);font-weight:400;">(${pts}分)</span></div>
          <div class="option-list">
            ${q.options.map(o => {
              const picked = chosen.includes(o.letter);
              const right = q.answer.includes(o.letter);
              let cls = "option-btn";
              if (m.submitted) {
                if (right) cls += " is-correct";
                else if (picked && !right) cls += " is-wrong";
              } else if (picked) {
                cls += " is-selected";
              }
              return `<button class="${cls}" style="padding:8px 12px;font-size:14px;" data-mopt="${q.id}" data-mtype="${q.type}" data-mlet="${o.letter}" ${m.submitted ? 'disabled' : ''}>
                <span class="option-letter">${o.letter}</span><span>${escHtml(o.text)}</span>
              </button>`;
            }).join("")}
          </div>
          ${m.submitted ? `
            <div style="margin-top:8px;font-size:13px;color:${isRight ? 'var(--status-ok)' : 'var(--status-err)'};font-weight:600;">
              ${isRight ? `正确 (+${pts}分)` : `错误 · 正确答案：${q.answer.join("")}（你的选择：${chosen.join("") || "未答"}）`}
            </div>
          ` : ''}
        </div>
      `;
    };

    const renderMockEssay = (es, num) => {
      const draft = m.essayDrafts[es.id] || "";
      const normD = normText(draft);
      return `
        <div class="essay-card" style="padding:18px 20px;">
          <div class="tag-row" style="margin-bottom:6px;">
            <span class="pill pill-core">大题 ${num} · ${es.part} · 20分</span>
            <span class="pill">教材 ${escHtml(es.pages)}</span>
          </div>
          <h3 style="font-family:var(--font-serif);margin:0 0 8px;font-size:17.5px;">${escHtml(es.title)}</h3>
          ${es.material ? `<div class="essay-material">${escHtml(es.material)}</div>` : ''}
          <p class="essay-question">${escHtml(es.question)}</p>
          <textarea class="essay-textarea" style="min-height:120px;" data-mdraft="${es.id}" ${m.submitted ? 'readonly' : ''} placeholder="在此作答（可列要点提纲）...">${escHtml(draft)}</textarea>
          ${m.submitted ? `
            <div class="essay-points">
              ${es.answerPoints.map((pt, i) => {
                const k = `${es.id}-${i}`;
                return `
                  <div class="point-box">
                    <div class="point-box-head">
                      <label class="point-check">
                        <input type="checkbox" data-mself="${k}" ${m.essaySelfScores[k] ? 'checked' : ''} />
                        <span>${escHtml(pt.label)}</span>
                      </label>
                      <span class="pill" style="font-family:var(--font-mono);">${pt.points}分</span>
                    </div>
                    <div style="font-size:14px;">${escHtml(pt.text)}</div>
                    <div class="kw-list">
                      ${pt.keywords.map(kw => `<span class="kw-chip ${draft.trim() ? (normD.includes(normText(kw)) ? 'is-hit' : 'is-miss') : ''}">${escHtml(kw)}</span>`).join("")}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          ` : ''}
        </div>
      `;
    };

    root.innerHTML = `
      ${headerBar}
      <div class="mock-timer-bar">
        <div>
          <strong>2026-2027(1) 厦大马原全真模拟卷</strong>
          <span style="font-size:13px;color:var(--ink-secondary);margin-left:8px;">全部抽取自本次13个复习专题范围</span>
        </div>
        <div style="display:flex;align-items:center;gap:12px;">
          ${m.submitted
            ? `<span class="timer-readout">客观 ${singleScore + multiScore}/20 + 主观自评 ${essaySelfTotal}/80 = ${singleScore + multiScore + essaySelfTotal}/100</span>`
            : `<span class="timer-readout" id="mockTimerReadout">${formatSec(m.remainingSec)}</span>
               <button class="btn btn-primary btn-sm" id="submitMockBtn">交卷核对</button>`
          }
        </div>
      </div>

      <div class="section-bar"><h2>一、单项选择题（共4题，每题2分，共8分）</h2></div>
      ${m.singles.map((q, i) => renderMockObj(q, i + 1, 2)).join("")}

      <div class="section-bar"><h2>二、多项选择题（共4题，每题3分，共12分）</h2></div>
      ${m.multis.map((q, i) => renderMockObj(q, i + 1, 3)).join("")}

      <div class="section-bar"><h2>三、材料案例与论述分析题（共4题，每题20分，共80分 · 哲学2道 + 政经2道）</h2></div>
      ${m.essays.map((es, i) => renderMockEssay(es, i + 1)).join("")}

      ${!m.submitted ? `<div style="text-align:center;margin-top:20px;"><button class="btn btn-primary" id="submitMockBtnBottom" style="padding:10px 28px;font-size:15px;">交卷并显示教材评分要点</button></div>` : ''}
    `;

    $$("[data-etab]", root).forEach(b => b.addEventListener("click", () => {
      state.examTab = b.dataset.etab;
      renderExamsView(root);
    }));
    if ($("#regenMockBtn")) {
      $("#regenMockBtn").addEventListener("click", () => {
        if (!m.submitted && !confirm("确定放弃当前试卷并重新随机抽取一套新模拟卷？")) return;
        startNewMockExam();
        renderExamsView(root);
        showToast("已重新生成全真模拟卷");
      });
    }
    $$("[data-mopt]", root).forEach(btn => {
      btn.addEventListener("click", () => {
        const qid = Number(btn.dataset.mopt);
        const type = btn.dataset.mtype;
        const lettr = btn.dataset.mlet;
        if (type === "single") {
          m.objChosen[qid] = [lettr];
        } else {
          const arr = m.objChosen[qid] || [];
          const idx = arr.indexOf(lettr);
          if (idx >= 0) arr.splice(idx, 1);
          else arr.push(lettr);
          m.objChosen[qid] = arr;
        }
        renderExamsView(root);
      });
    });
    $$("[data-mdraft]", root).forEach(ta => {
      ta.addEventListener("input", () => { m.essayDrafts[ta.dataset.mdraft] = ta.value; });
    });
    $$("[data-mself]", root).forEach(cb => {
      cb.addEventListener("change", () => {
        m.essaySelfScores[cb.dataset.mself] = cb.checked;
        renderExamsView(root);
      });
    });
    const doSubmit = () => {
      m.submitted = true;
      if (mockTimerInterval) clearInterval(mockTimerInterval);
      // Record wrong objective questions to wrong notebook automatically
      [...m.singles, ...m.multis].forEach(q => {
        const c = (m.objChosen[q.id] || []).slice().sort().join("");
        const ok = c === q.answer.slice().sort().join("");
        if (!ok) progress.wrongIds[q.id] = true;
      });
      saveProgress();
      renderExamsView(root);
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("已交卷！错题已自动收录至错题本，请对照大题要点勾选自评");
    };
    if ($("#submitMockBtn")) $("#submitMockBtn").addEventListener("click", doSubmit);
    if ($("#submitMockBtnBottom")) $("#submitMockBtnBottom").addEventListener("click", doSubmit);
  }

  // ---------- Global Keyboard Shortcuts (Objective Quiz) ----------
  document.addEventListener("keydown", (e) => {
    if (state.view !== "objective") return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    const q = state.objList[state.objIndex];
    if (!q) return;

    const map = { "1": "A", "2": "B", "3": "C", "4": "D", "5": "E", a: "A", b: "B", c: "C", d: "D", e: "E" };
    const k = e.key.toLowerCase();

    if (map[k] && !state.objSubmitted && state.objMode === "quiz") {
      const letter = map[k];
      if (!q.options.some(o => o.letter === letter)) return;
      e.preventDefault();
      if (q.type === "single") {
        state.objSelected = [letter];
        submitCurrentObjective();
      } else {
        const i = state.objSelected.indexOf(letter);
        if (i >= 0) state.objSelected.splice(i, 1);
        else state.objSelected.push(letter);
        renderObjectiveView($("#workspace"));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!state.objSubmitted && state.objMode === "quiz" && state.objSelected.length > 0) {
        submitCurrentObjective();
      } else if (state.objIndex < state.objList.length - 1) {
        state.objIndex++;
        syncCurrentObjSelection();
        renderObjectiveView($("#workspace"));
      }
    } else if (e.key === "ArrowRight") {
      if (state.objIndex < state.objList.length - 1) {
        state.objIndex++;
        syncCurrentObjSelection();
        renderObjectiveView($("#workspace"));
      }
    } else if (e.key === "ArrowLeft") {
      if (state.objIndex > 0) {
        state.objIndex--;
        syncCurrentObjSelection();
        renderObjectiveView($("#workspace"));
      }
    }
  });

  // ---------- Bootstrap ----------
  function init() {
    applyTheme();
    updateSidebarStats();

    $$(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => {
        switchView(btn.dataset.view);
        closeMobileSidebar();
      });
    });

    $("#openSidebarBtn").addEventListener("click", openMobileSidebar);
    $("#closeSidebarBtn").addEventListener("click", closeMobileSidebar);
    $("#sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    $("#toggleThemeBtn").addEventListener("click", () => {
      progress.theme = progress.theme === "dark" ? "light" : "dark";
      applyTheme();
      saveProgress();
    });

    $("#openWrongBookBtn").addEventListener("click", () => {
      state.objScope = "wrong";
      state.objTopic = "all";
      state.objType = "all";
      rebuildObjectiveList(true);
      switchView("objective");
      closeMobileSidebar();
    });

    $("#quickMockBtn").addEventListener("click", () => {
      state.examTab = "mock";
      if (!state.mock) startNewMockExam();
      switchView("exams");
    });

    rebuildObjectiveList(true);
    render();
  }

  init();
})();
