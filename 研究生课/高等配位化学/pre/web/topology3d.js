/**
 * topology3d.js
 * High-DPI interactive 3D molecular topology renderer (Canvas 2D).
 * Auto-fits bounding radius so models never clip, renders velvety cylindrical
 * tubes with clean over/under crossing gaps, metal coordination nodes,
 * symmetry axes, Borromean cut-ring physics, and allosteric contraction.
 */

(function (global) {
  'use strict';

  function parseHex(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function lerpColor(c1, c2, t) {
    const u = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * u);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * u);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * u);
    return `rgb(${r},${g},${b})`;
  }

  function rotatePoint(p, rx, ry, rz) {
    // Optional Z roll first (keeps planar rings face-on while spinning gracefully)
    let x0 = p[0], y0 = p[1], z0 = p[2];
    if (rz) {
      const cz = Math.cos(rz), sz = Math.sin(rz);
      x0 = p[0] * cz - p[1] * sz;
      y0 = p[0] * sz + p[1] * cz;
    }
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = x0 * cy + z0 * sy;
    const z1 = -x0 * sy + z0 * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y2 = y0 * cx - z1 * sx;
    const z2 = y0 * sx + z1 * cx;
    return [x1, y2, z2];
  }

  function makeCurvePoints(n, fn) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      pts.push(fn(t));
    }
    return pts;
  }

  /**
   * Parse lightweight _{sub} and ^{sup} markup for crisp Canvas 2D labels
   * without relying on inconsistent Unicode superscript/subscript font glyphs.
   */
  function parseCanvasRichTokens(text) {
    const tokens = [];
    const re = /(_\{[^}]+\}|\^\{[^}]+\})/g;
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        tokens.push({ kind: 'text', val: text.slice(last, m.index) });
      }
      const raw = m[0];
      tokens.push({
        kind: raw[0] === '_' ? 'sub' : 'sup',
        val: raw.slice(2, -1)
      });
      last = re.lastIndex;
    }
    if (last < text.length) {
      tokens.push({ kind: 'text', val: text.slice(last) });
    }
    return tokens;
  }

  function drawRichCanvasText(ctx, text, x, y, baseSize, weight, fontFamily, align, strokeHalo) {
    const tokens = parseCanvasRichTokens(text);
    const subSupSize = Math.max(8, Math.round(baseSize * 0.72));
    const baseFont = `${weight} ${baseSize}px ${fontFamily}`;
    const smallFont = `${weight} ${subSupSize}px ${fontFamily}`;

    let totalW = 0;
    const measured = tokens.map((tok) => {
      ctx.font = tok.kind === 'text' ? baseFont : smallFont;
      const w = ctx.measureText(tok.val).width;
      totalW += w;
      return { tok, w };
    });

    let curX = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < measured.length; i++) {
      const { tok, w } = measured[i];
      ctx.font = tok.kind === 'text' ? baseFont : smallFont;
      const dy = tok.kind === 'sup' ? -baseSize * 0.34 : tok.kind === 'sub' ? baseSize * 0.28 : 0;
      if (strokeHalo) {
        ctx.save();
        ctx.strokeStyle = strokeHalo;
        ctx.lineWidth = 3.6;
        ctx.lineJoin = 'round';
        ctx.strokeText(tok.val, curX, y + dy);
        ctx.restore();
      }
      ctx.fillText(tok.val, curX, y + dy);
      curX += w;
    }
  }

  function buildSpecimen(type, opts) {
    const curves = [];
    const spheres = [];
    const dashes = [];
    const axes = [];
    const handedness = opts.handedness || 1;
    let boundRadius = 2.55;

    if (type === 'unknot') {
      boundRadius = 2.45;
      const pts = makeCurvePoints(140, (t) => [
        1.95 * Math.cos(t),
        1.95 * Math.sin(t),
        0.0
      ]);
      curves.push({ pts, light: '#64748B', dark: '#1E293B', hi: '#CBD5E1', width: 9.2, closed: true });
    } else if (type === 'catenane') {
      boundRadius = 2.35;
      const rA = makeCurvePoints(140, (t) => [
        0.54 + 1.25 * Math.cos(t),
        1.25 * Math.sin(t),
        0
      ]);
      const rB = makeCurvePoints(140, (t) => [
        -0.54 + 1.25 * Math.cos(t),
        0,
        1.25 * Math.sin(t)
      ]);
      curves.push({ pts: rA, light: '#2563EB', dark: '#0F2E6B', hi: '#93C5FD', width: 9.0, closed: true });
      curves.push({ pts: rB, light: '#EA580C', dark: '#7C2D12', hi: '#FDBA74', width: 9.0, closed: true });
      if (opts.showMetals !== false) {
        spheres.push({ pos: [0, 0, 0], r: 14, color: '#D97706', rim: '#78350F', label: 'Cu(I)' });
      }
    } else if (type === 'solomon') {
      // Solomon link (4^2_1): two doubly-interlocked (2,4) torus link components with 4 alternating crossings (|Lk| = 2)
      boundRadius = 2.45;
      const comp1 = makeCurvePoints(200, (t) => [
        (1.42 + 0.54 * Math.cos(2 * t)) * Math.cos(t),
        (1.42 + 0.54 * Math.cos(2 * t)) * Math.sin(t),
        0.58 * Math.sin(2 * t)
      ]);
      const comp2 = makeCurvePoints(200, (t) => [
        (1.42 - 0.54 * Math.cos(2 * t)) * Math.cos(t),
        (1.42 - 0.54 * Math.cos(2 * t)) * Math.sin(t),
        -0.58 * Math.sin(2 * t)
      ]);
      curves.push({ pts: comp1, light: '#0D9488', dark: '#084742', hi: '#5EEAD4', width: 9.2, closed: true });
      curves.push({ pts: comp2, light: '#C85A17', dark: '#6E2A06', hi: '#FDBA74', width: 9.2, closed: true });
      if (opts.showMetals !== false) {
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          spheres.push({
            pos: [1.42 * Math.cos(ang), 1.42 * Math.sin(ang), 0],
            r: 10.5,
            color: '#134E9B',
            rim: '#0B192C',
            label: k === 0 ? 'Ir' : ''
          });
        }
      }
    } else if (type === 'trefoil') {
      boundRadius = 2.55;
      const pts = makeCurvePoints(220, (t) => {
        const x = (1.32 + 0.56 * Math.cos(3 * t)) * Math.cos(2 * t);
        const y = (1.32 + 0.56 * Math.cos(3 * t)) * Math.sin(2 * t);
        const z = handedness * 0.68 * Math.sin(3 * t);
        return [x, y, z];
      });
      const isLambda = handedness >= 0;
      curves.push({
        pts,
        light: isLambda ? '#0D9488' : '#E11D48',
        dark: isLambda ? '#084742' : '#7F122A',
        hi: isLambda ? '#5EEAD4' : '#FDA4AF',
        width: 9.6,
        closed: true
      });
      if (opts.showSymmetry) {
        boundRadius = 2.85;
        axes.push({
          a: [0, 0, -1.95],
          b: [0, 0, 2.05],
          color: '#134E9B',
          label: 'C_{3}'
        });
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI) / 3;
          const L = 2.18;
          axes.push({
            a: [-L * Math.cos(ang), -L * Math.sin(ang), 0],
            b: [L * Math.cos(ang), L * Math.sin(ang), 0],
            color: '#B81D3A',
            label: k === 0 ? "C_{2}'" : ''
          });
        }
      }
    } else if (type === 'unknot-vs-trefoil') {
      boundRadius = 3.15;
      const uPts = makeCurvePoints(140, (t) => [
        1.15 * Math.cos(t) - 1.5,
        1.15 * Math.sin(t),
        0
      ]);
      const kPts = makeCurvePoints(180, (t) => [
        (0.92 + 0.38 * Math.cos(3 * t)) * Math.cos(2 * t) + 1.48,
        (0.92 + 0.38 * Math.cos(3 * t)) * Math.sin(2 * t),
        0.5 * Math.sin(3 * t)
      ]);
      curves.push({ pts: uPts, light: '#64748B', dark: '#1E293B', hi: '#CBD5E1', width: 8.6, closed: true });
      curves.push({ pts: kPts, light: '#0D9488', dark: '#084742', hi: '#5EEAD4', width: 8.6, closed: true });
      axes.push({ a: [0, -1.75, 0], b: [0, 1.85, 0], color: '#94A3B8', label: '不可连续互变' });
    } else if (type === 'trefoil-pair') {
      boundRadius = 3.1;
      // True mirror reflection across the x = 0 (σ) plane: (x_local, y, z) -> (-x_local, y, z)
      const makeHalf = (xOffset, xSign) =>
        makeCurvePoints(180, (t) => [
          xOffset + xSign * (0.92 + 0.38 * Math.cos(3 * t)) * Math.cos(2 * t),
          (0.92 + 0.38 * Math.cos(3 * t)) * Math.sin(2 * t),
          0.48 * Math.sin(3 * t)
        ]);
      curves.push({
        pts: makeHalf(-1.42, 1),
        light: '#0D9488',
        dark: '#084742',
        hi: '#5EEAD4',
        width: 8.2,
        closed: true
      });
      curves.push({
        pts: makeHalf(1.42, -1),
        light: '#E11D48',
        dark: '#7F122A',
        hi: '#FDA4AF',
        width: 8.2,
        closed: true
      });
      axes.push({ a: [0, -1.65, 0], b: [0, 1.65, 0], color: '#64748B', label: 'σ 镜面' });
    } else if (type === 'sauvage-step') {
      const step = opts.step || 1;
      const cuAlpha = typeof opts.cuAlpha === 'number' ? opts.cuAlpha : (step === 3 ? 0 : 1);
      boundRadius = 2.45;
      if (step === 1) {
        const s1 = [];
        const s2 = [];
        const N = 120;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const x = (u - 0.5) * 3.5;
          const theta = u * Math.PI * 3.0;
          const r = 0.62 + 0.14 * Math.sin(u * Math.PI);
          s1.push([x, r * Math.cos(theta), r * Math.sin(theta)]);
          s2.push([x, -r * Math.cos(theta), -r * Math.sin(theta)]);
        }
        curves.push({ pts: s1, light: '#2563EB', dark: '#102A63', hi: '#93C5FD', width: 9.2, closed: false });
        curves.push({ pts: s2, light: '#EA580C', dark: '#7C2D12', hi: '#FDBA74', width: 9.2, closed: false });
        spheres.push({ pos: [-0.92, 0, 0], r: 14.5, color: '#D97706', rim: '#78350F', label: 'Cu(I)' });
        spheres.push({ pos: [0.92, 0, 0], r: 14.5, color: '#D97706', rim: '#78350F', label: 'Cu(I)' });
        spheres.push({ pos: s1[0], r: 6.5, color: '#10B981', rim: '#064E3B' });
        spheres.push({ pos: s1[N], r: 6.5, color: '#10B981', rim: '#064E3B' });
        spheres.push({ pos: s2[0], r: 6.5, color: '#10B981', rim: '#064E3B' });
        spheres.push({ pos: s2[N], r: 6.5, color: '#10B981', rim: '#064E3B' });
      } else {
        const pts = makeCurvePoints(220, (t) => [
          (1.36 + 0.56 * Math.cos(3 * t)) * Math.cos(2 * t),
          (1.36 + 0.56 * Math.cos(3 * t)) * Math.sin(2 * t),
          0.7 * Math.sin(3 * t)
        ]);
        curves.push({
          pts,
          light: step === 2 ? '#2563EB' : '#0D9488',
          dark: step === 2 ? '#102A63' : '#084742',
          hi: step === 2 ? '#93C5FD' : '#5EEAD4',
          width: 9.4,
          closed: true
        });
        // Place the 2 Cu(I) templates inside two real trefoil crossing pockets
        // (exact XY crossing radius r = 1.36 at angles ±π/3, sandwiched at z = 0)
        // On Step 3, cuAlpha animates 1 -> 0 so both Cu(I) spheres visibly drift outward and vanish
        if (cuAlpha > 0.02) {
          const drift = (1 - cuAlpha) * 1.15;
          const rCross = 1.24 + drift;
          const cx0 = rCross * Math.cos(Math.PI / 3);
          const cy0 = rCross * Math.sin(Math.PI / 3);
          spheres.push({ pos: [cx0, cy0, 0], r: 14.5, color: '#D97706', rim: '#78350F', label: 'Cu(I)', alpha: cuAlpha });
          spheres.push({ pos: [cx0, -cy0, 0], r: 14.5, color: '#D97706', rim: '#78350F', label: 'Cu(I)', alpha: cuAlpha });
        }
      }
    } else if (type === 'pentafoil') {
      boundRadius = 2.75;
      const state = typeof opts.allosteric === 'number' ? opts.allosteric : 1;
      const showMetals = opts.showMetals !== false;
      const anionMode = opts.anionMode || 'cl';

      if (anionMode === 'pf6') {
        // Oversized weakly-coordinating PF6- prevents cyclic pentameric closure:
        // render 5 open, unclosed helicate fragments pushed outward around PF6-
        const R = 1.88;
        const amp = 0.56;
        const zAmp = 0.54;
        const segN = 40;
        for (let k = 0; k < 5; k++) {
          const tStart = (k * 2 * Math.PI) / 5 + 0.14;
          const tEnd = ((k + 1) * 2 * Math.PI) / 5 - 0.18;
          const segPts = [];
          for (let i = 0; i <= segN; i++) {
            const t = tStart + (i / segN) * (tEnd - tStart);
            segPts.push([
              (R + amp * Math.cos(5 * t)) * Math.cos(2 * t),
              (R + amp * Math.cos(5 * t)) * Math.sin(2 * t),
              zAmp * Math.sin(5 * t)
            ]);
          }
          curves.push({
            pts: segPts,
            light: '#94A3B8',
            dark: '#475569',
            hi: '#E2E8F0',
            width: 7.6,
            closed: false,
            alpha: 0.72
          });
          // Unreacted aldehyde/amine open ends
          spheres.push({ pos: segPts[0], r: 4.8, color: '#DC2626', rim: '#7F1D1D', alpha: 0.85 });
          spheres.push({ pos: segPts[segN], r: 4.8, color: '#DC2626', rim: '#7F1D1D', alpha: 0.85 });
        }
        if (showMetals) {
          for (let k = 0; k < 5; k++) {
            const ang = Math.PI / 5 + (k * 2 * Math.PI) / 5;
            const mx = (R + 0.18) * Math.cos(ang);
            const my = (R + 0.18) * Math.sin(ang);
            spheres.push({
              pos: [mx, my, 0],
              r: 10.2,
              color: '#EA580C',
              rim: '#7C2D12',
              label: k === 0 ? 'Fe' : '',
              alpha: 0.72
            });
          }
        }
        spheres.push({ pos: [0, 0, 0], r: 22, color: '#DC2626', rim: '#7F1D1D', label: 'PF_{6}^{−}' });
      } else {
        const R = 1.78 - 0.24 * state;
        const amp = 0.62 - 0.1 * state;
        const zAmp = 0.66 - 0.12 * state;
        const pts = makeCurvePoints(260, (t) => [
          (R + amp * Math.cos(5 * t)) * Math.cos(2 * t),
          (R + amp * Math.cos(5 * t)) * Math.sin(2 * t),
          zAmp * Math.sin(5 * t)
        ]);
        curves.push({
          pts,
          light: state > 0.5 ? '#4F46E5' : '#64748B',
          dark: state > 0.5 ? '#261F73' : '#334155',
          hi: state > 0.5 ? '#A5B4FC' : '#CBD5E1',
          width: 8.6,
          closed: true
        });
        if (showMetals && state > 0.25) {
          const mColor = opts.metalType === 'zn' ? '#0D9488' : '#EA580C';
          const mRim = opts.metalType === 'zn' ? '#064E3B' : '#7C2D12';
          const mLabel = opts.metalType === 'zn' ? 'Zn' : 'Fe';
          for (let k = 0; k < 5; k++) {
            const ang = Math.PI / 5 + (k * 2 * Math.PI) / 5;
            const mx = (R + 0.08) * Math.cos(ang);
            const my = (R + 0.08) * Math.sin(ang);
            spheres.push({
              pos: [mx, my, 0],
              r: 11.0 * Math.min(1, state * 1.3),
              color: mColor,
              rim: mRim,
              label: k === 0 ? mLabel : ''
            });
            // Draw 10 C-H...X- hydrogen bonds (2 symmetric donors per lobe)
            if (anionMode === 'cl' || anionMode === 'br') {
              const dColor = anionMode === 'br' ? '#C85A17' : '#0D9488';
              const rInner = R - amp * 0.72;
              const a1 = ang - 0.16;
              const a2 = ang + 0.16;
              dashes.push({
                a: [0, 0, 0],
                b: [rInner * Math.cos(a1), rInner * Math.sin(a1), 0.18],
                color: dColor
              });
              dashes.push({
                a: [0, 0, 0],
                b: [rInner * Math.cos(a2), rInner * Math.sin(a2), -0.18],
                color: dColor
              });
            }
          }
        }
        if (anionMode === 'cl') {
          spheres.push({ pos: [0, 0, 0], r: 15, color: '#059669', rim: '#064E3B', label: 'Cl^{−}' });
        } else if (anionMode === 'br' && state > 0.5) {
          spheres.push({ pos: [0, 0, 0], r: 15, color: '#D97706', rim: '#78350F', label: 'Br^{−}' });
        }
      }
    } else if (type === 'knot819') {
      boundRadius = 2.68;
      const pts = makeCurvePoints(320, (t) => [
        (1.62 + 0.56 * Math.cos(4 * t)) * Math.cos(3 * t),
        (1.62 + 0.56 * Math.cos(4 * t)) * Math.sin(3 * t),
        0.68 * Math.sin(4 * t)
      ]);
      curves.push({ pts, light: '#7C3AED', dark: '#3B0764', hi: '#DDD6FE', width: 8.2, closed: true });
      if (opts.showMetals !== false) {
        for (let k = 0; k < 4; k++) {
          const ang = Math.PI / 4 + (k * Math.PI) / 2;
          spheres.push({
            pos: [1.62 * Math.cos(ang), 1.62 * Math.sin(ang), 0],
            r: 11,
            color: '#EA580C',
            rim: '#7C2D12',
            label: k === 0 ? 'Fe' : ''
          });
        }
      }
    } else if (type === 'borromean') {
      const a = 1.96;
      const b = 1.12;
      const cutProgress = opts.cutProgress || 0;
      const sep = cutProgress * 0.95;
      boundRadius = 2.55 + cutProgress * 0.65;

      if (cutProgress < 0.96) {
        const N1 = 150;
        const gap = Math.floor(cutProgress * 28);
        const r1 = [];
        for (let i = gap; i <= N1 - gap; i++) {
          const t = (i / N1) * Math.PI * 2;
          r1.push([a * Math.cos(t), b * Math.sin(t) - sep * 0.35, 0]);
        }
        curves.push({
          pts: r1,
          light: '#E11D48',
          dark: '#881337',
          hi: '#FDA4AF',
          width: 9.0 * (1 - cutProgress * 0.35),
          closed: cutProgress < 0.02,
          alpha: Math.max(0.16, 1 - cutProgress * 0.85)
        });
      }

      const r2 = makeCurvePoints(150, (t) => [
        sep,
        a * Math.cos(t),
        b * Math.sin(t)
      ]);
      curves.push({ pts: r2, light: '#2563EB', dark: '#102A63', hi: '#93C5FD', width: 9.0, closed: true });

      const r3 = makeCurvePoints(150, (t) => [
        b * Math.sin(t) - sep * 0.9,
        sep * 0.45,
        a * Math.cos(t)
      ]);
      curves.push({ pts: r3, light: '#D97706', dark: '#78350F', hi: '#FDE68A', width: 9.0, closed: true });

      // Six Zn(II) ions at symmetric octahedral vertices (±d,0,0), (0,±d,0), (0,0,±d),
      // each bridging the long tip (N3) of one ring and the short waist (N2) of a perpendicular ring
      const znAlpha = Math.max(0, 1 - cutProgress * 2.2);
      if (opts.showMetals !== false && znAlpha > 0.02) {
        const d = (a + b) * 0.5;
        const mPositions = [
          [d, 0, 0],
          [-d, 0, 0],
          [0, d, 0],
          [0, -d, 0],
          [0, 0, d],
          [0, 0, -d]
        ];
        mPositions.forEach((pos, idx) => {
          spheres.push({
            pos,
            r: 9.0,
            color: '#64748B',
            rim: '#1E293B',
            label: idx === 0 ? 'Zn' : '',
            alpha: znAlpha
          });
        });
      }
    }

    return { curves, spheres, dashes, axes, boundRadius };
  }

  class TopologyViewer {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.config = Object.assign(
        {
          type: 'trefoil',
          autoRotate: true,
          spinMode: 'orbit', // 'orbit' (rotates Y) | 'face' (rotates Z gently so planar knots stay face-on!)
          rotateSpeed: 0.005,
          rx: 0.36,
          ry: 0.24,
          rz: 0,
          handedness: 1,
          showSymmetry: false,
          showMetals: true,
          step: 1,
          allosteric: 1,
          anionMode: 'cl',
          metalType: 'fe',
          cutProgress: 0,
          targetCutProgress: 0,
          targetAllosteric: 1,
          cuAlpha: 1,
          targetCuAlpha: 1
        },
        config || {}
      );

      this.dragging = false;
      this.lastX = 0;
      this.lastY = 0;
      this.active = true;

      this._bindEvents();
      this.resize();
      this.render();
    }

    _bindEvents() {
      const onDown = (e) => {
        this.dragging = true;
        const pt = e.touches ? e.touches[0] : e;
        this.lastX = pt.clientX;
        this.lastY = pt.clientY;
      };
      const onMove = (e) => {
        if (!this.dragging) return;
        const pt = e.touches ? e.touches[0] : e;
        const dx = pt.clientX - this.lastX;
        const dy = pt.clientY - this.lastY;
        this.lastX = pt.clientX;
        this.lastY = pt.clientY;
        this.config.ry += dx * 0.011;
        this.config.rx = Math.max(-1.45, Math.min(1.45, this.config.rx + dy * 0.011));
        this.render();
      };
      const onUp = () => {
        this.dragging = false;
      };

      this.canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);

      this.canvas.addEventListener('touchstart', onDown, { passive: true });
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onUp);
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(180, Math.floor(rect.width));
      const h = Math.max(180, Math.floor(rect.height));
      if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
      }
      this.w = w;
      this.h = h;
      this.dpr = dpr;
    }

    setOptions(patch) {
      Object.assign(this.config, patch);
      this.render();
    }

    tick() {
      if (!this.active) return;
      let dirty = false;
      if (this.config.autoRotate && !this.dragging) {
        if (this.config.spinMode === 'face') {
          this.config.rz += this.config.rotateSpeed;
        } else {
          this.config.ry += this.config.rotateSpeed;
        }
        dirty = true;
      }
      if (Math.abs(this.config.cutProgress - this.config.targetCutProgress) > 0.004) {
        this.config.cutProgress += (this.config.targetCutProgress - this.config.cutProgress) * 0.1;
        dirty = true;
      } else if (this.config.cutProgress !== this.config.targetCutProgress) {
        this.config.cutProgress = this.config.targetCutProgress;
        dirty = true;
      }
      if (Math.abs(this.config.allosteric - this.config.targetAllosteric) > 0.004) {
        this.config.allosteric += (this.config.targetAllosteric - this.config.allosteric) * 0.12;
        dirty = true;
      } else if (this.config.allosteric !== this.config.targetAllosteric) {
        this.config.allosteric = this.config.targetAllosteric;
        dirty = true;
      }
      if (Math.abs(this.config.cuAlpha - this.config.targetCuAlpha) > 0.004) {
        this.config.cuAlpha += (this.config.targetCuAlpha - this.config.cuAlpha) * 0.12;
        dirty = true;
      } else if (this.config.cuAlpha !== this.config.targetCuAlpha) {
        this.config.cuAlpha = this.config.targetCuAlpha;
        dirty = true;
      }
      if (dirty) {
        this.render();
      }
    }

    render() {
      if (!this.w || !this.h) this.resize();
      const ctx = this.ctx;
      const dpr = this.dpr;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);

      const spec = buildSpecimen(this.config.type, this.config);
      const cx = this.w * 0.5;
      const cy = this.h * 0.5;
      // Auto-fit so full 3D bounding sphere fits cleanly with ~16% breathing room
      const usableHalf = Math.min(this.w, this.h) * 0.43;
      const scale = usableHalf / spec.boundRadius;
      const fov = 8.8;

      const project = (p) => {
        const r = rotatePoint(p, this.config.rx, this.config.ry, this.config.rz);
        const persp = fov / (fov - r[2] * 0.45);
        return [cx + r[0] * scale * persp, cy - r[1] * scale * persp, r[2], persp];
      };

      // Draw dashed H-bonds behind primary curves
      spec.dashes.forEach((d) => {
        const pa = project(d.a);
        const pb = project(d.b);
        ctx.save();
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
        ctx.restore();
      });

      const items = [];
      let zMin = Infinity;
      let zMax = -Infinity;

      spec.curves.forEach((curve) => {
        const cLight = parseHex(curve.light);
        const cDark = parseHex(curve.dark);
        const cHi = parseHex(curve.hi || '#FFFFFF');
        const projected = curve.pts.map(project);
        const count = curve.closed ? projected.length : projected.length - 1;
        for (let i = 0; i < count; i++) {
          const a = projected[i];
          const b = projected[(i + 1) % projected.length];
          const z = 0.5 * (a[2] + b[2]);
          if (z < zMin) zMin = z;
          if (z > zMax) zMax = z;
          items.push({
            kind: 'seg',
            z,
            a,
            b,
            cLight,
            cDark,
            cHi,
            width: curve.width * 0.5 * (a[3] + b[3]),
            alpha: curve.alpha !== undefined ? curve.alpha : 1
          });
        }
      });

      spec.spheres.forEach((s) => {
        const p = project(s.pos);
        if (p[2] < zMin) zMin = p[2];
        if (p[2] > zMax) zMax = p[2];
        items.push({
          kind: 'sphere',
          z: p[2] + 0.04,
          p,
          r: s.r * p[3],
          color: s.color,
          rim: s.rim,
          label: s.label || '',
          alpha: s.alpha !== undefined ? s.alpha : 1
        });
      });

      const zSpan = Math.max(zMax - zMin, 0.001);
      const haloOffset = zSpan * 0.11;

      // Insert a separate depth-offset halo item for every segment so adjacent
      // segments along the same strand never notch each other, while true 3D
      // over/under crossings automatically open clean gaps!
      const renderQueue = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === 'seg') {
          renderQueue.push({
            kind: 'halo',
            z: it.z - haloOffset,
            a: it.a,
            b: it.b,
            width: it.width + 4.4,
            alpha: it.alpha
          });
        }
        renderQueue.push(it);
      }

      renderQueue.sort((a, b) => a.z - b.z);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < renderQueue.length; i++) {
        const it = renderQueue[i];
        if (it.kind === 'halo') {
          ctx.globalAlpha = it.alpha;
          ctx.strokeStyle = 'rgba(244, 247, 251, 0.96)';
          ctx.lineWidth = it.width;
          ctx.beginPath();
          ctx.moveTo(it.a[0], it.a[1]);
          ctx.lineTo(it.b[0], it.b[1]);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (it.kind === 'seg') {
          const dNorm = (it.z - zMin) / zSpan;
          const stroke = lerpColor(it.cDark, it.cLight, 0.14 + 0.86 * dNorm);

          ctx.globalAlpha = it.alpha;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = it.width;
          ctx.beginPath();
          ctx.moveTo(it.a[0], it.a[1]);
          ctx.lineTo(it.b[0], it.b[1]);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (it.kind === 'sphere') {
          const [x, y] = it.p;
          const r = it.r;
          ctx.globalAlpha = it.alpha;
          const grad = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.08, x, y, r);
          grad.addColorStop(0, 'rgba(255,255,255,0.68)');
          grad.addColorStop(0.32, it.color);
          grad.addColorStop(1, it.rim);

          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = it.rim;
          ctx.stroke();

          if (it.label) {
            const plainLen = it.label.replace(/[_^]\{[^}]+\}/g, 'x').length;
            const fontScale = plainLen >= 4 ? 0.54 : plainLen === 3 ? 0.64 : 0.72;
            const fontSize = Math.max(9.5, Math.round(r * fontScale));
            ctx.save();
            ctx.shadowColor = 'rgba(11, 25, 44, 0.55)';
            ctx.shadowBlur = 2.5;
            ctx.fillStyle = '#FFFFFF';
            drawRichCanvasText(
              ctx,
              it.label,
              x,
              y + 0.5,
              fontSize,
              '700',
              '"Noto Sans SC", "Microsoft YaHei", sans-serif',
              'center'
            );
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Draw symmetry axes cleanly on top
      spec.axes.forEach((ax) => {
        const pa = project(ax.a);
        const pb = project(ax.b);
        ctx.save();
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (ax.label) {
          ctx.fillStyle = ax.color;
          drawRichCanvasText(
            ctx,
            ax.label,
            pb[0] + 6,
            pb[1],
            12.5,
            '700',
            '"Noto Sans SC", "Microsoft YaHei", serif',
            'left',
            'rgba(247, 248, 250, 0.92)'
          );
        }
        ctx.restore();
      });

      ctx.restore();
    }
  }

  global.TopologyViewer = TopologyViewer;
})(window);
