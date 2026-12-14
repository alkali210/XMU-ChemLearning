/**
 * app.js
 * 30-slide classroom presentation controller synchronized with 讲稿.md:
 * interactive 3D molecular viewers (P01, P03, P04, P08, P11, P15, P16, P21, P23, P26),
 * LFSE spin-crossover lab (P14), coordination kinetics selector (P17),
 * Jin half-sandwich switcher (P21), ECD schematic comparator (P25),
 * interactive 4-question audience quiz (P30), pacing timer, and [1]-[27] refs.
 */

(function () {
  'use strict';

  const REFERENCES = [
    { id: 1, text: 'Frisch, H. L.; Wasserman, E. Chemical Topology. J. Am. Chem. Soc. 1961, 83 (18), 3789–3795. DOI: 10.1021/ja01479a015.' },
    { id: 2, text: 'Dietrich-Buchecker, C. O.; Sauvage, J.-P.; Kintzinger, J.-P. Une nouvelle famille de molécules: les métallo-caténanes. Tetrahedron Lett. 1983, 24 (46), 5095–5098. DOI: 10.1016/S0040-4039(00)94050-4.' },
    { id: 3, text: 'Dietrich-Buchecker, C. O.; Sauvage, J.-P. A Synthetic Molecular Trefoil Knot. Angew. Chem. Int. Ed. Engl. 1989, 28 (2), 189–192. DOI: 10.1002/anie.198901891.' },
    { id: 4, text: 'Dietrich-Buchecker, C.; Rapenne, G.; Sauvage, J.-P. Efficient synthesis of a molecular knot by copper(I)-induced formation of the precursor followed by ruthenium(II)-catalysed ring closing metathesis. Chem. Commun. 1997, 2053–2054. DOI: 10.1039/A704970F.' },
    { id: 5, text: 'Chichak, K. S.; Cantrill, S. J.; Pease, A. R.; Chiu, S.-H.; Cave, G. W. V.; Atwood, J. L.; Stoddart, J. F. Molecular Borromean Rings. Science 2004, 304 (5675), 1308–1312. DOI: 10.1126/science.1096914.' },
    { id: 6, text: 'Forgan, R. S.; Sauvage, J.-P.; Stoddart, J. F. Chemical Topology: Complex Molecular Knots, Links, and Entanglements. Chem. Rev. 2011, 111 (9), 5434–5464. DOI: 10.1021/cr200034u.' },
    { id: 7, text: 'Ayme, J.-F.; Beves, J. E.; Leigh, D. A.; McBurney, R. T.; Rissanen, K.; Schultz, D. A synthetic molecular pentafoil knot. Nat. Chem. 2012, 4 (1), 15–20. DOI: 10.1038/nchem.1193.' },
    { id: 8, text: 'Marcos, V.; Stephens, A. J.; Jaramillo-Garcia, J.; Nussbaumer, A. L.; Woltering, S. L.; Valero, A.; Lemonnier, J.-F.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Allosteric initiation and regulation of catalysis with a molecular knot. Science 2016, 352 (6293), 1555–1559. DOI: 10.1126/science.aaf3673.' },
    { id: 9, text: 'Sauvage, J.-P. From Chemical Topology to Molecular Machines (Nobel Lecture). Angew. Chem. Int. Ed. 2017, 56 (37), 11080–11093. DOI: 10.1002/anie.201702992.' },
    { id: 10, text: 'Danon, J. J.; Krüger, A.; Leigh, D. A.; Lemonnier, J.-F.; Stephens, A. J.; Vitorica-Yrezabal, I. J.; Woltering, S. L. Braiding a molecular knot with eight crossings. Science 2017, 355 (6321), 159–162. DOI: 10.1126/science.aal1619.' },
    { id: 11, text: 'Fielden, S. D. P.; Leigh, D. A.; Woltering, S. L. Molecular Knots. Angew. Chem. Int. Ed. 2017, 56 (37), 11166–11194. DOI: 10.1002/anie.201702531.' },
    { id: 12, text: 'Lu, Y.; Zhang, H.-N.; Jin, G.-X. Molecular Borromean Rings Based on Half-Sandwich Organometallic Rectangles. Acc. Chem. Res. 2018, 51 (9), 2148–2158. DOI: 10.1021/acs.accounts.8b00240.' },
    { id: 13, text: 'Leigh, D. A. et al. In Search of Wasserman\'s Catenane. J. Am. Chem. Soc. 2023, 145 (16), 9268–9275. DOI: 10.1021/jacs.3c01939.' },
    { id: 14, text: 'Ayme, J.-F.; Beves, J. E.; Campbell, C. J.; Leigh, D. A. Probing the Dynamics of Imine-Based Pentafoil Knot and Pentameric Circular Helicate Assembly. J. Am. Chem. Soc. 2019, 141 (8), 3605–3612. DOI: 10.1021/jacs.8b12800.' },
    { id: 15, text: 'Zhong, J.; Sun, Z.; Zhang, L.; Whitehead, G. F. S.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Folding a Molecular Strand into a Trefoil Knot of Single Handedness with Co(II)/Co(III) Chaperones. J. Am. Chem. Soc. 2024, 146, 21762–21768. DOI: 10.1021/jacs.4c05953.' },
    { id: 16, text: 'Peters, A. J.; Chichak, K. S.; Cantrill, S. J.; Stoddart, J. F. Nanoscale Borromean links for real. Chem. Commun. 2005, 3394–3396. DOI: 10.1039/B505730B.' },
    { id: 17, text: 'Rapenne, G.; Dietrich-Buchecker, C.; Sauvage, J.-P. Resolution of a Molecular Trefoil Knot. J. Am. Chem. Soc. 1996, 118 (44), 10932–10933. DOI: 10.1021/ja961770c.' },
    { id: 18, text: 'Alvarez, S. et al. Bailar and Rây–Dutt twist mechanisms in tris-chelate complexes. Inorg. Chem. 2007. DOI: 10.1021/ic062473y.' },
    { id: 19, text: 'Liu, Y. et al.; Yaghi, O. M. Weaving of organic threads into a crystalline covalent organic framework. Science 2016, 351 (6271), 365–369. DOI: 10.1126/science.aad4011.' },
    { id: 20, text: 'August, D. P. et al.; Leigh, D. A. Self-assembly of a layered two-dimensional molecularly woven fabric. Nature 2020, 588, 429–435. DOI: 10.1038/s41586-020-3019-9.' },
    { id: 21, text: 'Taube, H. Rates and Mechanisms of Substitution in Inorganic Complexes in Solution. Chem. Rev. 1952, 50 (1), 69–126. DOI: 10.1021/cr60155a003.' },
    { id: 22, text: 'Schwab, P.; France, M. B.; Ziller, J. W.; Grubbs, R. H. A Series of Well-Defined Metathesis Catalysts—Synthesis of [RuCl2(=CHPh)(PR3)2] and Its Reactions. Angew. Chem. Int. Ed. Engl. 1995, 34 (18), 2039–2041. DOI: 10.1002/anie.199520391.' },
    { id: 23, text: 'Gao, W.-X.; Feng, H.-J.; Guo, B.-B.; Lu, Y.; Jin, G.-X. Coordination-Directed Construction of Molecular Links. Chem. Rev. 2020, 120 (13), 6288–6325. DOI: 10.1021/acs.chemrev.0c00321.' },
    { id: 24, text: 'Cui, Z.; Lu, Y.; Gao, X.; Feng, H.-J.; Jin, G.-X. Stereoselective Synthesis of a Topologically Chiral Solomon Link. J. Am. Chem. Soc. 2020, 142 (32), 13667–13671. DOI: 10.1021/jacs.0c05366.' },
    { id: 25, text: 'Wasserman, E. The Preparation of Interlocking Rings: A Catenane. J. Am. Chem. Soc. 1960, 82 (16), 4433–4434. DOI: 10.1021/ja01501a082.' },
    { id: 26, text: 'Ayme, J.-F.; Gil-Ramírez, G.; Leigh, D. A.; Lemonnier, J.-F.; Markevicius, A.; Muryn, C. A.; Zhang, G. Lanthanide Template Synthesis of a Molecular Trefoil Knot. J. Am. Chem. Soc. 2014, 136 (38), 13142–13145. DOI: 10.1021/ja506886p.' },
    { id: 27, text: 'Zhang, G.; Gil-Ramírez, G.; Markevicius, A.; Browne, C.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Lanthanide Template Synthesis of Trefoil Knots of Single Handedness. J. Am. Chem. Soc. 2015, 137 (32), 10437–10442. DOI: 10.1021/jacs.5b07069.' }
  ];

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  let currentIndex = 0;
  const viewers = {}; // keyed by 1-based slide number

  const progressLine = document.getElementById('progressLine');
  const slideCounter = document.getElementById('slideCounter');
  const barSlideName = document.getElementById('barSlideName');
  const slideDots = document.getElementById('slideDots');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');

  const slideDurations = slides.map((s) => Number(s.dataset.sec || 40));
  const totalDurationSec = slideDurations.reduce((a, b) => a + b, 0);

  function fmtSec(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function buildDotsAndOverview() {
    const overviewGrid = document.getElementById('overviewGrid');
    slides.forEach((slide, idx) => {
      const sec = slideDurations[idx];
      const dot = document.createElement('button');
      dot.className = 'slide-dot' + (idx === 0 ? ' is-active' : '');
      dot.title = `${idx + 1}. ${slide.dataset.title}`;
      dot.setAttribute('aria-label', `跳转到第 ${idx + 1} 页`);
      dot.addEventListener('click', () => goToSlide(idx));
      slideDots.appendChild(dot);

      const card = document.createElement('button');
      card.className = 'overview-card' + (idx === 0 ? ' is-current' : '');
      card.innerHTML = `
        <div class="overview-top">
          <span>${String(idx + 1).padStart(2, '0')} · ${slide.dataset.section}</span>
          <span>约 ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</span>
        </div>
        <div class="overview-title">${slide.dataset.title}</div>
      `;
      card.addEventListener('click', () => {
        goToSlide(idx);
        closeModal('overviewModal');
      });
      overviewGrid.appendChild(card);
    });
  }

  function updateSpeakerCue() {
    const active = slides[currentIndex];
    const cueEl = document.getElementById('speakerCueText');
    const paceEl = document.getElementById('speakerPacingBadge');
    let cum = 0;
    for (let i = 0; i <= currentIndex; i++) cum += slideDurations[i];
    const curSec = slideDurations[currentIndex];
    cueEl.textContent = active.dataset.cue || '';
    paceEl.textContent = `本页建议 ${Math.floor(curSec / 60)}:${String(curSec % 60).padStart(2, '0')} ｜ 累计 ${fmtSec(cum)} / ${fmtSec(totalDurationSec)}`;
  }

  function goToSlide(index, updateHash = true) {
    const clamped = Math.max(0, Math.min(totalSlides - 1, index));
    currentIndex = clamped;

    slides.forEach((s, i) => s.classList.toggle('is-active', i === currentIndex));
    slideDots.querySelectorAll('.slide-dot').forEach((d, i) => d.classList.toggle('is-active', i === currentIndex));
    document.querySelectorAll('.overview-card').forEach((c, i) => c.classList.toggle('is-current', i === currentIndex));

    const activeSlide = slides[currentIndex];
    slideCounter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
    barSlideName.textContent = activeSlide.dataset.title;
    progressLine.style.width = `${((currentIndex + 1) / totalSlides) * 100}%`;

    btnPrev.disabled = currentIndex === 0;
    btnNext.disabled = currentIndex === totalSlides - 1;

    updateSpeakerCue();

    Object.keys(viewers).forEach((slideNum) => {
      const v = viewers[slideNum];
      const isHere = Number(slideNum) === currentIndex + 1;
      v.active = isHere;
      if (isHere) {
        requestAnimationFrame(() => {
          v.resize();
          v.render();
        });
      }
    });

    if (updateHash) {
      history.replaceState(null, '', `#slide-${currentIndex + 1}`);
    }
  }

  function openModal(id) { document.getElementById(id).classList.add('is-open'); }
  function closeModal(id) { document.getElementById(id).classList.remove('is-open'); }

  function buildReferences() {
    const modalList = document.getElementById('refsModalList');
    REFERENCES.forEach((r) => {
      const mItem = document.createElement('div');
      mItem.className = 'ref-modal-item';
      mItem.id = `ref-item-${r.id}`;
      mItem.innerHTML = `<strong style="color:var(--accent-cobalt);">[${r.id}]</strong> ${r.text}`;
      modalList.appendChild(mItem);
    });

    document.querySelectorAll('cite.ref-tag').forEach((el) => {
      el.title = '点击查看对应文献';
      el.addEventListener('click', () => {
        const refId = el.dataset.ref;
        openModal('refsModal');
        modalList.querySelectorAll('.ref-modal-item').forEach((n) => n.classList.remove('is-flash'));
        const target = document.getElementById(`ref-item-${refId}`);
        if (target) {
          target.classList.add('is-flash');
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  }

  // =========================================================================
  // 3D Viewers (P01, P03, P04, P08, P11, P15, P16, P21, P23, P26)
  // =========================================================================
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initViewers() {
    viewers[1] = new TopologyViewer(document.getElementById('canvasHero'), {
      type: 'trefoil',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.0055,
      rx: 0.36,
      ry: 0.22
    });

    viewers[3] = new TopologyViewer(document.getElementById('canvasConcept'), {
      type: 'unknot-vs-trefoil',
      autoRotate: !reduceMotion,
      spinMode: 'orbit',
      rotateSpeed: 0.004,
      rx: 0.38,
      ry: 0.12
    });

    viewers[4] = new TopologyViewer(document.getElementById('canvasZoo'), {
      type: 'unknot',
      autoRotate: !reduceMotion,
      spinMode: 'orbit',
      rotateSpeed: 0.005,
      rx: 0.44,
      ry: 0.25
    });

    viewers[8] = new TopologyViewer(document.getElementById('canvasSauvage'), {
      type: 'sauvage-step',
      step: 1,
      autoRotate: !reduceMotion,
      spinMode: 'orbit',
      rotateSpeed: 0.005,
      rx: 0.28,
      ry: 0.38
    });

    viewers[11] = new TopologyViewer(document.getElementById('canvasBorromean'), {
      type: 'borromean',
      autoRotate: !reduceMotion,
      spinMode: 'orbit',
      rotateSpeed: 0.0045,
      rx: 0.46,
      ry: 0.56,
      cutProgress: 0,
      targetCutProgress: 0
    });

    viewers[15] = new TopologyViewer(document.getElementById('canvasPentafoil'), {
      type: 'pentafoil',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.0045,
      rx: 0.32,
      ry: 0.16,
      metalType: 'fe',
      anionMode: 'cl',
      allosteric: 1,
      targetAllosteric: 1
    });

    viewers[16] = new TopologyViewer(document.getElementById('canvasKnot819'), {
      type: 'knot819',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.0045,
      rx: 0.34,
      ry: 0.16
    });

    viewers[21] = new TopologyViewer(document.getElementById('canvasJinLink'), {
      type: 'solomon',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.0045,
      rx: 0.34,
      ry: 0.18
    });

    viewers[23] = new TopologyViewer(document.getElementById('canvasChiral'), {
      type: 'trefoil',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.004,
      rx: 0.34,
      ry: 0.2,
      handedness: 1,
      showSymmetry: true
    });

    viewers[26] = new TopologyViewer(document.getElementById('canvasCatalysis'), {
      type: 'pentafoil',
      autoRotate: !reduceMotion,
      spinMode: 'face',
      rotateSpeed: 0.0045,
      rx: 0.32,
      ry: 0.15,
      metalType: 'zn',
      anionMode: 'none',
      allosteric: 0,
      targetAllosteric: 0
    });

    function loop() {
      const v = viewers[currentIndex + 1];
      if (v) v.tick();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.addEventListener('resize', () => {
      const v = viewers[currentIndex + 1];
      if (v) {
        v.resize();
        v.render();
      }
    });
  }

  // =========================================================================
  // Slide-Specific Interactive Controls
  // =========================================================================

  // P01 Hero switcher
  function initHeroControls() {
    const metaMap = {
      trefoil: { title: '分子三叶结 Trefoil Knot (3<sub>1</sub>)', meta: '交叉数 <span class="math">c</span> = 3 ｜ 点群 <span class="math">D</span><sub>3</sub>' },
      solomon: { title: '所罗门链环 Solomon Link (4<sup>2</sup><sub>1</sub>)', meta: '交叉数 <span class="math">c</span> = 4 ｜ |<span class="math">Lk</span>| = 2' },
      pentafoil: { title: '分子五叶结 Pentafoil Knot (5<sub>1</sub>)', meta: '交叉数 <span class="math">c</span> = 5 ｜ 5 Fe(II) + Cl<sup>&minus;</sup>' },
      borromean: { title: '分子博罗梅奥环 (6<sup>3</sup><sub>2</sub>)', meta: '两两 <span class="math">Lk</span> = 0 ｜ 溶液 <span class="math">T</span><sub>h</sub> / 晶体 <span class="math">S</span><sub>6</sub>' }
    };
    const tabs = document.querySelectorAll('#heroSpecimenTabs .seg-btn');
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabs.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const type = btn.dataset.heroType;
        document.getElementById('heroSpecimenTitle').innerHTML = metaMap[type].title;
        document.getElementById('heroSpecimenMeta').innerHTML = metaMap[type].meta;
        viewers[1].setOptions({
          type,
          rx: type === 'borromean' ? 0.46 : 0.36,
          ry: type === 'borromean' ? 0.56 : 0.22,
          rz: 0,
          spinMode: type === 'borromean' ? 'orbit' : 'face',
          metalType: 'fe',
          anionMode: 'cl',
          allosteric: 1,
          targetAllosteric: 1,
          cutProgress: 0,
          targetCutProgress: 0
        });
      });
    });
  }

  // P03 Concept comparator
  function initConceptControls() {
    const btns = document.querySelectorAll('#conceptModeBtns .seg-btn');
    const foot = document.getElementById('conceptFoot');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const mode = btn.dataset.cmode;
        viewers[3].setOptions({ type: mode, rx: 0.42, ry: 0.14 });
        foot.innerHTML =
          mode === 'unknot-vs-trefoil'
            ? '左：普通圆环 0<sub>1</sub>（c = 0）；右：三叶结 3<sub>1</sub>（c = 3）'
            : '左：&Lambda;-3<sub>1</sub>（左手）；右：&Delta;-3<sub>1</sub>（右手）—— 互为不可重合镜像';
      });
    });
  }

  // P04 Topology Zoo (7 topologies)
  function initZooControls() {
    const zooInfo = {
      unknot: {
        desc: '<strong>普通圆环 Unknot (0<sub>1</sub>)</strong>：交叉数 c = 0，长链直接关环的常见产物，也是合成结类分子时的主要副产物。',
        opts: { type: 'unknot', rx: 0.46, ry: 0.24, spinMode: 'orbit' }
      },
      catenane: {
        desc: '<strong>[2]索烃 [2]Catenane (2<sup>2</sup><sub>1</sub>)</strong>：两环单重互锁（c = 2，|Lk| = 1），Sauvage (1983) 用单核 Cu(I) 模板以 42% 收率合成。',
        opts: { type: 'catenane', rx: 0.4, ry: 0.32, spinMode: 'orbit', showMetals: true }
      },
      trefoil: {
        desc: '<strong>分子三叶结 Trefoil Knot (3<sub>1</sub>)</strong>：交叉数 c = 3，属 D<sub>3</sub> 点群，具有左手（&Lambda;）与右手（&Delta;）两种拓扑对映体。',
        opts: { type: 'trefoil', rx: 0.36, ry: 0.2, spinMode: 'face', handedness: 1, showSymmetry: false }
      },
      solomon: {
        desc: '<strong>所罗门链环 Solomon Link (4<sup>2</sup><sub>1</sub>)</strong>：两环四次交错（|Lk| = 2），金国新团队利用半夹心 Cp*Ir/Rh 矩形实现了手性诱导合成。',
        opts: { type: 'solomon', rx: 0.34, ry: 0.18, spinMode: 'face', showMetals: true }
      },
      pentafoil: {
        desc: '<strong>分子五叶结 Pentafoil Knot (5<sub>1</sub>)</strong>：交叉数 c = 5，点群 D<sub>5</sub>，由 5 枚低自旋 Fe(II) 与中心 Cl<sup>&minus;</sup> 双模板协同闭合（44%）。',
        opts: { type: 'pentafoil', rx: 0.32, ry: 0.16, spinMode: 'face', metalType: 'fe', anionMode: 'cl', allosteric: 1, targetAllosteric: 1 }
      },
      knot819: {
        desc: '<strong>三股编织八交叉结 (8<sub>19</sub>)</strong>：交叉数 c = 8，4 枚 Fe(II) 引导三条链按 (3,4)-环面编织，单环含 192 原子，晶体属 D<sub>4</sub> 点群。',
        opts: { type: 'knot819', rx: 0.34, ry: 0.16, spinMode: 'face' }
      },
      borromean: {
        desc: '<strong>博罗梅奥环 Borromean Rings (6<sup>3</sup><sub>2</sub>)</strong>：三个正交椭圆，任意两环 Lk = 0，去掉任一组分其余即自由（Brunnian 性质）。',
        opts: { type: 'borromean', rx: 0.46, ry: 0.56, spinMode: 'orbit', cutProgress: 0, targetCutProgress: 0 }
      }
    };

    const chips = document.querySelectorAll('#zooSelector .zoo-chip');
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        const item = zooInfo[chip.dataset.zoo];
        document.getElementById('zooDesc').innerHTML = item.desc;
        viewers[4].setOptions(item.opts);
      });
    });
  }

  // P08 Sauvage 3-Step Controller
  function initSauvageControls() {
    let step = 1;
    const stepMeta = {
      1: { label: '步骤 1：双核双螺旋前体 [Cu₂L₂]²⁺（3 个半扭转）', foot: '绿色端点为待闭合的链末端；点击“下一步”查看闭环与脱铜过程。', rx: 0.28, spinMode: 'orbit' },
      2: { label: '步骤 2：关环复分解形成含铜三叶结（闭环收率 74%）', foot: '两枚 Cu(I) 仍位于交叉节点内，但共价骨架已完成闭合。', rx: 0.36, spinMode: 'face' },
      3: { label: '步骤 3：CN⁻ 竞争配位脱铜 → 纯有机三叶结（3₁）', foot: 'CN⁻ 生成稳定 [Cu(CN)₄]³⁻ 带走铜模板，纯有机三叶结保留拓扑结构。', rx: 0.36, spinMode: 'face' }
    };
    const cards = document.querySelectorAll('#sauvageSteps .step-card');
    function setStep(s) {
      step = Math.max(1, Math.min(3, s));
      cards.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.sstep) === step));
      document.getElementById('sauvageStageLabel').textContent = stepMeta[step].label;
      document.getElementById('sauvageStageFoot').textContent = stepMeta[step].foot;
      document.getElementById('btnSauvagePrev').disabled = step === 1;
      document.getElementById('btnSauvageNext').disabled = step === 3;
      const targetCuAlpha = step === 3 ? 0 : 1;
      const patch = {
        step,
        rx: stepMeta[step].rx,
        spinMode: stepMeta[step].spinMode,
        targetCuAlpha
      };
      if (step < 3) {
        patch.cuAlpha = 1;
      } else if (reduceMotion) {
        patch.cuAlpha = 0;
      }
      viewers[8].setOptions(patch);
    }
    cards.forEach((c) => c.addEventListener('click', () => setStep(Number(c.dataset.sstep))));
    document.getElementById('btnSauvagePrev').addEventListener('click', () => setStep(step - 1));
    document.getElementById('btnSauvageNext').addEventListener('click', () => setStep(step + 1));
    setStep(1);
  }

  // P11 Borromean Cut-Ring Experiment
  function initBorromeanControls() {
    const status = document.getElementById('borromeanStatus');
    document.getElementById('btnCutBorromean').addEventListener('click', () => {
      viewers[11].setOptions({ targetCutProgress: 1 });
      status.className = 'status-banner is-unlocked';
      status.innerHTML = '红环剪断后，其余两环立即分离：验证任意两环之间环绕数为零（Brunnian 性质）。';
    });
    document.getElementById('btnResetBorromean').addEventListener('click', () => {
      viewers[11].setOptions({ targetCutProgress: 0 });
      status.className = 'status-banner is-locked';
      status.innerHTML = '三环互锁状态（[Zn<sub>6</sub>L<sub>3</sub>]<sup>12+</sup>）：任意两环之间环绕数 Lk = 0，但三环整体锁死。';
    });
  }

  // P14 LFSE Spin-Crossover Simulator
  function initLfseLab() {
    const slider = document.getElementById('lfseSlider');
    const ratioVal = document.getElementById('lfseRatioVal');
    const badge = document.getElementById('lfseStateBadge');
    const insight = document.getElementById('lfseInsight');
    const svg = document.getElementById('lfseSvg');

    function drawElectron(x, y, up) {
      const color = up ? '#134E9B' : '#B81D3A';
      if (up) {
        return `<line x1="${x}" y1="${y + 12}" x2="${x}" y2="${y - 12}" stroke="${color}" stroke-width="2.1" stroke-linecap="round"/>
                <polyline points="${x - 3.8},${y - 6.5} ${x},${y - 12} ${x + 3.8},${y - 6.5}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return `<line x1="${x}" y1="${y - 12}" x2="${x}" y2="${y + 12}" stroke="${color}" stroke-width="2.1" stroke-linecap="round"/>
              <polyline points="${x - 3.8},${y + 6.5} ${x},${y + 12} ${x + 3.8},${y + 6.5}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    function render() {
      const r = parseFloat(slider.value);
      const isLS = r >= 1.0;
      const diff = (-2.0 * r + 2.0).toFixed(2);
      ratioVal.textContent = r.toFixed(2);

      badge.textContent = isLS ? '低自旋态 t₂g⁶ eg⁰（刚性定型）' : '高自旋态 t₂g⁴ eg²（动力学活泼）';
      badge.className = 'lfse-badge ' + (isLS ? 'is-ls' : 'is-hs');

      insight.innerHTML = isLS
        ? `当前 <span class="math">&Delta;</span><sub>o</sub> / <span class="math">P</span> = <strong>${r.toFixed(2)}</strong> &gt; 1，净能量差 = <strong>${diff} <span class="math">P</span></strong>（低自旋在能量上有利），反键轨道清空、骨架刚性提高。`
        : `当前 <span class="math">&Delta;</span><sub>o</sub> / <span class="math">P</span> = <strong>${r.toFixed(2)}</strong> &lt; 1，净能量差 = <strong>+${diff} <span class="math">P</span></strong>（高自旋有利），反键 <span class="math">e</span><sub>g</sub> 电子削弱配位键、易于解离。`;

      const midY = 114;
      const splitPx = 30 + (r - 0.55) * 66;
      const egY = midY - splitPx * 0.6;
      const t2gY = midY + splitPx * 0.4;

      let html = `
        <line x1="28" y1="202" x2="28" y2="20" stroke="#64748B" stroke-width="1.3"/>
        <polygon points="28,14 24,23 32,23" fill="#64748B"/>
        <text x="15" y="112" font-size="11.5" fill="#56687D" text-anchor="middle" transform="rotate(-90 15 112)">能量 E</text>
        <line x1="48" y1="${midY}" x2="432" y2="${midY}" stroke="#CBD5E1" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="52" y="${midY - 6}" font-size="11" fill="#64748B">球形场重心 (0)</text>
        <line x1="398" y1="${egY}" x2="398" y2="${t2gY}" stroke="#0D7A6F" stroke-width="1.6"/>
        <line x1="393" y1="${egY}" x2="403" y2="${egY}" stroke="#0D7A6F" stroke-width="1.6"/>
        <line x1="393" y1="${t2gY}" x2="403" y2="${t2gY}" stroke="#0D7A6F" stroke-width="1.6"/>
        <text x="408" y="${(egY + t2gY) / 2 + 4}" font-size="13" font-weight="700" fill="#0D7A6F">Δ<tspan dy="3" font-size="9.5">o</tspan></text>
      `;

      const egXs = [195, 275];
      egXs.forEach((x) => {
        html += `<line x1="${x - 24}" y1="${egY}" x2="${x + 24}" y2="${egY}" stroke="#0B192C" stroke-width="2.4"/>`;
      });
      html += `<text x="150" y="${egY + 4}" font-size="12.5" font-weight="700" fill="#0B192C" text-anchor="end">e<tspan dy="3" font-size="9">g</tspan><tspan dy="-3"> (+0.6Δ</tspan><tspan dy="3" font-size="9">o</tspan><tspan dy="-3">)</tspan></text>`;

      const t2gXs = [155, 235, 315];
      t2gXs.forEach((x) => {
        html += `<line x1="${x - 24}" y1="${t2gY}" x2="${x + 24}" y2="${t2gY}" stroke="#0B192C" stroke-width="2.4"/>`;
      });
      html += `<text x="114" y="${t2gY + 4}" font-size="12.5" font-weight="700" fill="#0B192C" text-anchor="end">t<tspan dy="3" font-size="9">2g</tspan><tspan dy="-3"> (−0.4Δ</tspan><tspan dy="3" font-size="9">o</tspan><tspan dy="-3">)</tspan></text>`;

      if (isLS) {
        t2gXs.forEach((x) => {
          html += drawElectron(x - 7, t2gY, true);
          html += drawElectron(x + 7, t2gY, false);
        });
      } else {
        html += drawElectron(t2gXs[0] - 7, t2gY, true);
        html += drawElectron(t2gXs[0] + 7, t2gY, false);
        html += drawElectron(t2gXs[1], t2gY, true);
        html += drawElectron(t2gXs[2], t2gY, true);
        html += drawElectron(egXs[0], egY, true);
        html += drawElectron(egXs[1], egY, true);
      }

      const lfseStr = isLS ? 'LFSE = −2.4 Δo（抗磁，多 2 对电子配对 2P）' : 'LFSE = −0.4 Δo（顺磁，4 个未成对电子）';
      html += `<text x="235" y="212" font-size="12" font-weight="700" fill="${isLS ? '#0D7A6F' : '#C85A17'}" text-anchor="middle">${lfseStr}</text>`;
      svg.innerHTML = html;
    }

    slider.addEventListener('input', render);
    render();
  }

  // P15 Pentafoil Anion Tester
  function initPentafoilControls() {
    const btns = document.querySelectorAll('#anionTestBtns .seg-btn');
    const box = document.getElementById('anionResultBox');
    const foot = document.getElementById('pentafoilFoot');
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        btns.forEach((x) => x.classList.remove('is-active'));
        b.classList.add('is-active');
        const mode = b.dataset.anion;
        viewers[15].setOptions({ anionMode: mode });
        if (mode === 'cl') {
          box.className = 'status-banner is-pass';
          box.innerHTML = '<strong>成功闭合五叶结</strong>：5 枚低自旋 Fe(II) 固定五边形顶点交叉，中心 Cl<sup>&minus;</sup> 以 10 条 C–H<span class="hbond">···</span>Cl<sup>&minus;</sup> 氢键提供向内牵引力，使链端相遇闭合。';
          foot.innerHTML = '橙球：5 枚低自旋 Fe(II)；绿球：中心 Cl<sup>&minus;</sup> 与 10 条氢键。';
        } else {
          box.className = 'status-banner is-fail';
          box.innerHTML = '<strong>五叶结不生成</strong>：PF<sub>6</sub><sup>&minus;</sup> 半径过大难以进入中心空腔，CF<sub>3</sub>SO<sub>3</sub><sup>&minus;</sup> 负电荷高度分散、氢键能力弱，均无法提供向内牵引力。';
          foot.innerHTML = '红球示意大体积弱配位阴离子（PF<sub>6</sub><sup>&minus;</sup>）：无法进入中心形成 10 条氢键。';
        }
      });
    });
  }

  // P17 Kinetics Interactive Tabs
  function initKineticsLab() {
    const info = {
      zn: {
        title: 'Zn(II)（3d<sup>10</sup>）：CFAE = 0，适合多组分动态纠错',
        body: '全满 d 壳层在取代前后配体场稳定化能均为零（CFAE = 0），水交换速率达 10<sup>7</sup>–10<sup>8</sup> s<sup>&minus;1</sup>。与可逆亚胺键配合时，错配片段可快速解离重排，支持 18 组分一锅组装博罗梅奥环。'
      },
      co2: {
        title: 'Co(II)（高自旋 3d<sup>7</sup>）：CFAE 很小，利于构象搜索与折叠',
        body: '高自旋八面体 Co(II) 在反键 <span class="math">e</span><sub>g</sub> 轨道上有 2 个电子，金属–配体键较长、取代速率快，适合在组装前期引导柔性单链搜索并折叠为手性开环三叶结。'
      },
      fe2: {
        title: 'Fe(II)（低自旋 3d<sup>6</sup>）：正值 CFAE，兼顾定型与有限重排',
        body: '在强场联吡啶/亚胺吡啶作用下进入低自旋 <span class="math">t</span><sub>2g</sub><sup>6</sup> 态，配体解离需克服显著正值 CFAE，八面体骨架刚性高；加热条件下仍可适度重排，是构筑五叶结与八交叉结的主力中心。'
      },
      co3: {
        title: 'Co(III)（低自旋 3d<sup>6</sup>）：高电荷 + 强场，水交换速率低至 10<sup>&minus;6</sup> s<sup>&minus;1</sup>',
        body: '中心电荷升至 +3 且分裂能 <span class="math">&Delta;</span><sub>o</sub> 显著增大，晶体场活化能极高，配体解离比 Co(II) 慢若干数量级。氧化后可冻结既有螺旋构型，保障后续关环复分解的高立体选择性。'
      }
    };

    const btns = document.querySelectorAll('#kineticsTabs .kin-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const item = info[btn.dataset.kin];
        document.getElementById('kinDetailTitle').innerHTML = item.title;
        document.getElementById('kinDetailBody').innerHTML = item.body;
      });
    });
  }

  // P21 Jin Half-Sandwich Topological Switcher
  function initJinControls() {
    const map = {
      catenane: {
        opts: { type: 'catenane', rx: 0.42, ry: 0.34, spinMode: 'orbit', showMetals: false },
        foot: '<strong>[2]索烃 (2<sup>2</sup><sub>1</sub>)</strong>：两只紧凑金属矩形单重互锁（|Lk| = 1），芳环间形成直接 &pi;–&pi; 堆积。'
      },
      solomon: {
        opts: { type: 'solomon', rx: 0.34, ry: 0.18, spinMode: 'face', showMetals: true },
        foot: '<strong>所罗门链环 (4<sup>2</sup><sub>1</sub>)</strong>：两环四次交错（|Lk| = 2），4 枚半夹心 Ir/Rh 节点支撑双重互锁。'
      },
      borromean: {
        opts: { type: 'borromean', rx: 0.46, ry: 0.56, spinMode: 'orbit', cutProgress: 0, targetCutProgress: 0, showMetals: false },
        foot: '<strong>博罗梅奥环 (6<sup>3</sup><sub>2</sub>)</strong>：拉长配体后，三只有机金属矩形在多重 &pi;–&pi; 堆积下正交互锁（两两 Lk = 0）。'
      }
    };
    const btns = document.querySelectorAll('#jinLinkTabs .seg-btn');
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        btns.forEach((x) => x.classList.remove('is-active'));
        b.classList.add('is-active');
        const item = map[b.dataset.jmodel];
        viewers[21].setOptions(item.opts);
        document.getElementById('jinLinkFoot').innerHTML = item.foot;
      });
    });
  }

  // P22 Matrix Filter
  function initMatrixFilter() {
    const btns = document.querySelectorAll('#matrixFilter .seg-btn');
    const rows = document.querySelectorAll('#comparisonMatrix tbody tr');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const f = btn.dataset.mfilter;
        rows.forEach((row) => {
          if (f === 'all') {
            row.style.opacity = '1';
            row.classList.remove('is-highlighted');
          } else {
            const match = row.dataset.tags.includes(f);
            row.style.opacity = match ? '1' : '0.3';
            row.classList.toggle('is-highlighted', match);
          }
        });
      });
    });
  }

  // P23 D3 Symmetry Controls
  function initChiralControls() {
    let showSymmetry = true;
    const handBtns = document.querySelectorAll('#chiralBtns [data-hand]');
    handBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        handBtns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        viewers[23].setOptions({ handedness: Number(btn.dataset.hand) });
      });
    });
    const btnAxes = document.getElementById('btnToggleAxes');
    btnAxes.addEventListener('click', () => {
      showSymmetry = !showSymmetry;
      btnAxes.classList.toggle('is-active', showSymmetry);
      viewers[23].setOptions({ showSymmetry });
    });
  }

  // P25 Mirror ECD Schematic (always displays overlaid mirror pair)
  function initEcdLab() {
    const svg = document.getElementById('ecdSvg');
    const W = 440, H = 245;
    const padL = 44, padR = 16, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const zeroY = padT + plotH / 2;

    const ecdVal = (lam) =>
      38 * Math.exp(-Math.pow((lam - 265) / 14, 2)) -
      42 * Math.exp(-Math.pow((lam - 295) / 15, 2)) +
      18.5 * Math.exp(-Math.pow((lam - 355) / 22, 2)) -
      12 * Math.exp(-Math.pow((lam - 445) / 28, 2));

    let pL = '', pD = '';
    for (let i = 0; i <= 150; i++) {
      const lam = 220 + (i / 150) * 300;
      const x = padL + (i / 150) * plotW;
      const v = ecdVal(lam);
      const yL = zeroY - (v / 52) * (plotH / 2);
      const yD = zeroY + (v / 52) * (plotH / 2);
      pL += (i === 0 ? 'M' : 'L') + `${x.toFixed(1)},${yL.toFixed(1)} `;
      pD += (i === 0 ? 'M' : 'L') + `${x.toFixed(1)},${yD.toFixed(1)} `;
    }

    svg.innerHTML = `
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#94A3B8" stroke-width="1.2"/>
      <line x1="${padL}" y1="${zeroY}" x2="${W - padR}" y2="${zeroY}" stroke="#CBD5E1" stroke-width="1.1" stroke-dasharray="4 3"/>
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#94A3B8" stroke-width="1.2"/>
      <path d="${pL}" fill="none" stroke="#0D7A6F" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${pD}" fill="none" stroke="#B81D3A" stroke-width="2.6" stroke-dasharray="7 4" stroke-linecap="round"/>
      <text x="${W - padR - 6}" y="${padT + 14}" font-size="12" font-weight="700" fill="#0D7A6F" text-anchor="end">— Λ 对映体（左手）</text>
      <text x="${W - padR - 6}" y="${padT + 33}" font-size="12" font-weight="700" fill="#B81D3A" text-anchor="end">-- Δ 对映体（右手）</text>
      <text x="16" y="${zeroY + 4}" font-size="12" fill="#56687D" text-anchor="middle" transform="rotate(-90 16 ${zeroY})">Δε（任意单位）</text>
      <text x="${padL + plotW / 2}" y="${H - 10}" font-size="12" fill="#56687D" text-anchor="middle">波长 λ / nm（220 – 520 nm）</text>
    `;
  }

  // P26 Allosteric Catalysis Switch
  function initCatalysisSwitch() {
    let isOn = false;
    const btn = document.getElementById('btnToggleCatalysis');
    const banner = document.getElementById('catalysisBanner');
    const title = document.getElementById('catalysisStateTitle');
    const sub = document.getElementById('catalysisStateSub');
    const ka = document.getElementById('catalysisKa');
    const foot = document.getElementById('catalysisFoot');
    const r1 = document.getElementById('routeCard1');
    const r2 = document.getElementById('routeCard2');

    btn.addEventListener('click', () => {
      isOn = !isOn;
      if (isOn) {
        btn.textContent = '加螯合剂脱锌（切换 OFF）';
        btn.className = 'btn btn-sm';
        banner.classList.add('is-on');
        title.innerHTML = '激活态 ON · [Zn<sub>5</sub>&middot;5<sub>1</sub>]<sup>10+</sup> 骨架收缩';
        sub.innerHTML = '5 当量 Zn<sup>2+</sup> 配位于外围联吡啶，驱动中心结眼收紧并高效结合 Br<sup>&minus;</sup>。';
        ka.innerHTML = '7.7 &times; 10<sup>8</sup> M<sup>&minus;1</sup>';
        foot.innerHTML = '激活态 ON：5 枚青绿球为 Zn(II)，中心结眼收缩并结合琥珀球 Br<sup>&minus;</sup>。';
        r1.classList.add('is-active');
        r2.classList.add('is-active');
        viewers[26].setOptions({ targetAllosteric: 1, anionMode: 'br' });
      } else {
        btn.textContent = '加入 5 Zn²⁺（切换 ON）';
        btn.className = 'btn btn-sm btn-teal';
        banner.classList.remove('is-on');
        title.textContent = '休眠态 OFF · 自由 RCM 五叶结';
        sub.innerHTML = '加入 5 当量 Zn<sup>2+</sup> 后，外围联吡啶配位驱动骨架收缩。';
        ka.textContent = '关闭';
        foot.innerHTML = '休眠态 OFF：脱金属的自由五叶结空腔松弛，对阴离子结合很弱。';
        r1.classList.remove('is-active');
        r2.classList.remove('is-active');
        viewers[26].setOptions({ targetAllosteric: 0, anionMode: 'none' });
      }
    });
  }

  // P30 Interactive 4-Question Audience Quiz Reveal
  function initQuizControls() {
    const cards = Array.from(document.querySelectorAll('#quizList .quiz-card'));
    const btnAll = document.getElementById('btnToggleAllAnswers');

    function syncAllBtn() {
      const allOpen = cards.every((c) => c.classList.contains('is-revealed'));
      btnAll.textContent = allOpen ? '全部收起答案' : '全部展开答案';
    }

    cards.forEach((card) => {
      const btn = card.querySelector('.quiz-toggle');
      btn.addEventListener('click', () => {
        const open = card.classList.toggle('is-revealed');
        btn.textContent = open ? '收起答案' : '展开答案';
        syncAllBtn();
      });
    });

    btnAll.addEventListener('click', () => {
      const shouldOpen = !cards.every((c) => c.classList.contains('is-revealed'));
      cards.forEach((card) => {
        card.classList.toggle('is-revealed', shouldOpen);
        card.querySelector('.quiz-toggle').textContent = shouldOpen ? '收起答案' : '展开答案';
      });
      syncAllBtn();
    });
  }

  // Speaker Drawer & Live Stopwatch
  function initSpeakerTools() {
    const drawer = document.getElementById('speakerDrawer');
    const btnSpeaker = document.getElementById('btnSpeaker');
    const btnTimer = document.getElementById('btnToggleTimer');
    const clockBadge = document.getElementById('liveClockBadge');
    let elapsed = 0;
    let timerId = null;

    function toggleDrawer() {
      const open = drawer.classList.toggle('is-open');
      btnSpeaker.classList.toggle('is-active', open);
    }

    btnSpeaker.addEventListener('click', toggleDrawer);
    btnTimer.addEventListener('click', () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        btnTimer.textContent = '继续计时';
      } else {
        timerId = setInterval(() => {
          elapsed += 1;
          clockBadge.textContent = `已讲 ${fmtSec(elapsed)}`;
        }, 1000);
        btnTimer.textContent = '暂停计时';
      }
    });

    return { toggleDrawer };
  }

  function bindNavigation(speakerTools) {
    btnPrev.addEventListener('click', () => goToSlide(currentIndex - 1));
    btnNext.addEventListener('click', () => goToSlide(currentIndex + 1));
    document.getElementById('btnStartDeck').addEventListener('click', () => goToSlide(1));
    document.getElementById('btnGoQuiz').addEventListener('click', () => goToSlide(totalSlides - 1));
    document.getElementById('btnRestartDeck').addEventListener('click', () => goToSlide(0));

    document.getElementById('btnOverview').addEventListener('click', () => openModal('overviewModal'));
    document.getElementById('btnHeroOverview').addEventListener('click', () => openModal('overviewModal'));
    document.getElementById('btnCloseOverview').addEventListener('click', () => closeModal('overviewModal'));

    document.getElementById('btnRefs').addEventListener('click', () => openModal('refsModal'));
    document.getElementById('btnHeroRefs').addEventListener('click', () => openModal('refsModal'));
    document.getElementById('btnEndRefs').addEventListener('click', () => openModal('refsModal'));
    document.getElementById('btnCloseRefs').addEventListener('click', () => closeModal('refsModal'));

    ['overviewModal', 'refsModal'].forEach((id) => {
      document.getElementById(id).addEventListener('click', (e) => {
        if (e.target.id === id) closeModal(id);
      });
    });

    document.getElementById('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const ovOpen = document.getElementById('overviewModal').classList.contains('is-open');
      const refOpen = document.getElementById('refsModal').classList.contains('is-open');

      if (e.key === 'Escape') {
        closeModal('overviewModal');
        closeModal('refsModal');
        return;
      }
      if (ovOpen || refOpen) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        goToSlide(currentIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(currentIndex - 1);
      } else if (e.key === 'Home') {
        goToSlide(0);
      } else if (e.key === 'End') {
        goToSlide(totalSlides - 1);
      } else if (e.key === 'g' || e.key === 'G') {
        openModal('overviewModal');
      } else if (e.key === 'n' || e.key === 'N') {
        speakerTools.toggleDrawer();
      } else if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      }
    });

    function syncFromHash() {
      const m = location.hash.match(/^#slide-(\d+)$/);
      if (m) {
        const idx = Number(m[1]) - 1;
        if (idx >= 0 && idx < totalSlides && idx !== currentIndex) {
          goToSlide(idx, false);
        }
      }
    }

    window.addEventListener('hashchange', syncFromHash);
    syncFromHash();
  }

  // Boot
  buildDotsAndOverview();
  buildReferences();
  initViewers();
  initHeroControls();
  initConceptControls();
  initZooControls();
  initSauvageControls();
  initBorromeanControls();
  initLfseLab();
  initPentafoilControls();
  initKineticsLab();
  initJinControls();
  initMatrixFilter();
  initChiralControls();
  initEcdLab();
  initCatalysisSwitch();
  initQuizControls();
  const speakerTools = initSpeakerTools();
  bindNavigation(speakerTools);
  goToSlide(currentIndex, false);
})();
