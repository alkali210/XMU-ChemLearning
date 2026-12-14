import os
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.collections import LineCollection
from matplotlib.colors import to_rgba

# 字体与矢量输出配置
plt.rcParams['font.sans-serif'] = ['Microsoft YaHei', 'Noto Sans CJK SC', 'SimHei', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stixsans'
plt.rcParams['svg.fonttype'] = 'path'

OUT_DIR = os.path.join(os.path.dirname(__file__), "figures")
os.makedirs(OUT_DIR, exist_ok=True)


def rot_matrix(elev_deg=24, azim_deg=35):
    """返回三维视角旋转矩阵，将 3D 坐标变换到屏幕 (X, Y, depth Z)"""
    el = np.radians(elev_deg)
    az = np.radians(azim_deg)
    Rz = np.array([
        [np.cos(az), -np.sin(az), 0],
        [np.sin(az),  np.cos(az), 0],
        [0,           0,          1]
    ])
    Rx = np.array([
        [1, 0,           0],
        [0, np.cos(el), -np.sin(el)],
        [0, np.sin(el),  np.cos(el)]
    ])
    return Rx @ Rz


def draw_multi_curves(ax, curves_with_colors, lw=4.2, elev=26, azim=32, gap_bg="#FFFFFF"):
    """
    平滑 3D 管线绘制：
    使用 zorder 分层技巧：白边 zorder = 10 + d_norm * 10 - 0.85，前景色 zorder = 10 + d_norm * 10。
    这样同一连续弧段相邻微元（Δd_norm < 0.085）之间白边不会遮挡自身，丝滑无竹节纹；
    而真正存在上下空间交叉的上下层弧段（Δd_norm > 0.085）会自动产生干净的交叉断口！
    """
    R = rot_matrix(elev, azim)
    all_items = []
    all_depths = []
    for pts, c_light, c_dark, closed in curves_with_colors:
        p = pts @ R.T
        if closed:
            p = np.vstack([p, p[0:1]])
        segs = np.stack([p[:-1, :2], p[1:, :2]], axis=1)
        depths = 0.5 * (p[:-1, 2] + p[1:, 2])
        all_depths.append(depths)
        all_items.append((segs, depths, np.array(to_rgba(c_light)), np.array(to_rgba(c_dark))))

    flat_d = np.concatenate(all_depths)
    z_min, z_max = flat_d.min(), flat_d.max()
    denom = max(z_max - z_min, 1e-6)

    records = []
    for segs, depths, cl, cd in all_items:
        for i in range(len(depths)):
            d_norm = (depths[i] - z_min) / denom
            records.append((depths[i], d_norm, segs[i:i+1], cl, cd))

    records.sort(key=lambda x: x[0])
    for _, d_norm, seg, cl, cd in records:
        c = cd * (1 - d_norm) + cl * d_norm
        z_fg = 10.0 + d_norm * 10.0
        z_bg = z_fg - 0.85
        lc_bg = LineCollection(seg, linewidths=lw + 3.2, colors=gap_bg,
                               capstyle='round', joinstyle='round', zorder=z_bg)
        lc_fg = LineCollection(seg, linewidths=lw, colors=[c],
                               capstyle='round', joinstyle='round', zorder=z_fg)
        ax.add_collection(lc_bg)
        ax.add_collection(lc_fg)
    return R, z_min, z_max


def draw_3d_tube(ax, pts, color_main, color_dark=None, lw=4.2, elev=26, azim=32, closed=True):
    if color_dark is None:
        rgba = np.array(to_rgba(color_main))
        color_dark = tuple(np.clip(rgba[:3] * 0.45, 0, 1)) + (1.0,)
    return draw_multi_curves(ax, [(pts, color_main, color_dark, closed)], lw=lw, elev=elev, azim=azim)


def plot_metal_sphere(ax, xyz, R, z_range=None, color="#F59E0B", size=110):
    p = np.array(xyz) @ R.T
    if z_range is not None:
        z_min, z_max = z_range
        denom = max(z_max - z_min, 1e-6)
        d_norm = np.clip((p[2] - z_min) / denom, -0.2, 1.2)
        z_order = 10.0 + d_norm * 10.0 + 0.05
    else:
        z_order = 25 + p[2] * 2
    ax.scatter([p[0]], [p[1]], s=size, c=color, edgecolors="#1E293B", linewidths=1.1, zorder=z_order)


def build_fig1():
    fig, axes = plt.subplots(2, 3, figsize=(13.5, 8.0), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    t = np.linspace(0, 2 * np.pi, 200, endpoint=False)

    # Panel 1: 0_1 Unknot
    ax = axes[0, 0]
    pts_01 = np.column_stack([2.05 * np.cos(t), 2.05 * np.sin(t), np.zeros_like(t)])
    draw_3d_tube(ax, pts_01, "#64748B", "#334155", lw=5.0, elev=26, azim=20)
    ax.set_title("(a) 平凡环 Unknot ($0_1$)\n交叉数 $c = 0$ | 点群 $D_{\\infty h}$ (非手性)", fontsize=12.4, fontweight='bold', pad=10)

    # Panel 2: [2]Catenane 2^2_1 with Cu(I) template
    ax = axes[0, 1]
    rA = np.column_stack([0.55 + 1.22 * np.cos(t), 1.22 * np.sin(t), np.zeros_like(t)])
    rB = np.column_stack([-0.55 + 1.22 * np.cos(t), np.zeros_like(t), 1.22 * np.sin(t)])
    R, zmin, zmax = draw_multi_curves(ax, [
        (rA, "#38BDF8", "#0369A1", True),
        (rB, "#FB923C", "#C2410C", True),
    ], lw=4.8, elev=22, azim=38)
    plot_metal_sphere(ax, [0, 0, 0], R, z_range=(zmin, zmax), color="#FACC15", size=145)
    ax.set_title("(b) [2]索烃前体 [2]Catenane ($2^2_1$)\n交叉数 $c = 2$ | $\\mathrm{Cu(I)}$ 四面体正交模板", fontsize=12.4, fontweight='bold', pad=10)

    # Panel 3: Trefoil Knot 3_1 (true mirror-symmetric Lambda & Delta pair across x = 0)
    ax = axes[0, 2]
    t_k = np.linspace(0, 2 * np.pi, 240, endpoint=False)
    x_loc = (1.02 + 0.40 * np.cos(3 * t_k)) * np.cos(2 * t_k)
    y_loc = (1.02 + 0.40 * np.cos(3 * t_k)) * np.sin(2 * t_k)
    z_loc = 0.50 * np.sin(3 * t_k)
    pts_l = np.column_stack([x_loc - 1.56, y_loc, z_loc])
    pts_d = np.column_stack([-x_loc + 1.56, y_loc, z_loc])
    draw_multi_curves(ax, [
        (pts_l, "#14B8A6", "#0F766E", True),
        (pts_d, "#F43F5E", "#BE123C", True),
    ], lw=4.2, elev=18, azim=0)
    ax.text(-1.56, -2.08, "$\\Lambda$-$3_1$ (左手)", ha='center', fontsize=10.8, fontweight='bold', color="#0F766E")
    ax.text(1.56, -2.08, "$\\Delta$-$3_1$ (右手)", ha='center', fontsize=10.8, fontweight='bold', color="#BE123C")
    ax.plot([0, 0], [-1.85, 1.85], ls='--', lw=1.1, color="#94A3B8")
    ax.set_title("(c) 三叶结对映体 Trefoil Knot ($3_1$)\n交叉数 $c = 3$ | 点群 $D_3$ (拓扑手性)", fontsize=12.4, fontweight='bold', pad=10)

    # Panel 4: Pentafoil Knot 5_1 with 5 Fe(II) + 1 Cl- (face-on D5 perspective)
    ax = axes[1, 0]
    t5 = np.linspace(0, 2 * np.pi, 280, endpoint=False)
    x5 = (1.72 + 0.56 * np.cos(5 * t5)) * np.cos(2 * t5)
    y5 = (1.72 + 0.56 * np.cos(5 * t5)) * np.sin(2 * t5)
    z5 = 0.66 * np.sin(5 * t5)
    R5, zmin5, zmax5 = draw_3d_tube(ax, np.column_stack([x5, y5, z5]), "#818CF8", "#3730A3", lw=4.0, elev=10, azim=18)
    for k in range(5):
        ang = np.pi / 5 + k * 2 * np.pi / 5
        fx, fy = 1.72 * np.cos(ang), 1.72 * np.sin(ang)
        plot_metal_sphere(ax, [fx, fy, 0], R5, z_range=None, color="#F97316", size=95)
    plot_metal_sphere(ax, [0, 0, 0], R5, z_range=(zmin5, zmax5), color="#22C55E", size=150)
    ax.set_title("(d) 五叶结 Pentafoil Knot ($5_1$)\n交叉数 $c = 5$ | 点群 $D_5$ | $5\\,\\mathrm{Fe(II)}+\\mathrm{Cl}^-$", fontsize=12.4, fontweight='bold', pad=10)

    # Panel 5: 8_19 Knot (3,4 torus knot, face-on D4 perspective with 4 Fe(II) at symmetric D4 crossings)
    ax = axes[1, 1]
    t8 = np.linspace(0, 2 * np.pi, 340, endpoint=False)
    R_maj, R_min = 1.68, 0.56
    x8 = (R_maj + R_min * np.cos(4 * t8)) * np.cos(3 * t8)
    y8 = (R_maj + R_min * np.cos(4 * t8)) * np.sin(3 * t8)
    z8 = 0.68 * np.sin(4 * t8)
    R8, zmin8, zmax8 = draw_3d_tube(ax, np.column_stack([x8, y8, z8]), "#A855F7", "#581C87", lw=3.8, elev=10, azim=22)
    r_inner_cross = R_maj - 0.5 * R_min
    for k in range(4):
        ang = k * np.pi / 2
        plot_metal_sphere(ax, [r_inner_cross * np.cos(ang), r_inner_cross * np.sin(ang), 0], R8, z_range=None, color="#F97316", size=95)
    ax.set_title("(e) 三股编织八交叉结 ($8_{19}$)\n交叉数 $c = 8$ | 含铁晶体 $D_4$ | 192 原子环", fontsize=12.4, fontweight='bold', pad=10)

    # Panel 6: Borromean Rings 6^3_2 with 6 octahedral Zn(II) vertices
    ax = axes[1, 2]
    a, b = 2.20, 1.18
    tb = np.linspace(0, 2 * np.pi, 200, endpoint=False)
    ring1 = np.column_stack([a * np.cos(tb), b * np.sin(tb), np.zeros_like(tb)])
    ring2 = np.column_stack([np.zeros_like(tb), a * np.cos(tb), b * np.sin(tb)])
    ring3 = np.column_stack([b * np.sin(tb), np.zeros_like(tb), a * np.cos(tb)])
    Rb, zminb, zmaxb = draw_multi_curves(ax, [
        (ring1, "#EF4444", "#991B1B", True),
        (ring2, "#3B82F6", "#1E40AF", True),
        (ring3, "#F59E0B", "#92400E", True),
    ], lw=4.5, elev=28, azim=35)
    d = 0.5 * (a + b)
    for pos in ([d, 0, 0], [-d, 0, 0], [0, d, 0], [0, -d, 0], [0, 0, d], [0, 0, -d]):
        plot_metal_sphere(ax, pos, Rb, z_range=(zminb, zmaxb), color="#94A3B8", size=75)
    ax.set_title("(f) 博罗梅奥环 Borromean Rings ($6^3_2$)\n两两不相连 ($\\mathrm{Lk}=0$) | 溶液 $T_h$ / 晶体 $S_6$ (非手性)", fontsize=12.4, fontweight='bold', pad=10)

    for ax in axes.flat:
        ax.set_xlim(-3.1, 3.1)
        ax.set_ylim(-2.5, 2.5)
        ax.set_aspect('equal')
        ax.axis('off')

    # 图题由 Typst 的 figure caption 提供，此处不再重复绘制
    plt.tight_layout()
    for ext in ["svg", "png"]:
        fig.savefig(os.path.join(OUT_DIR, f"fig1_topology_zoo.{ext}"), dpi=300, bbox_inches="tight")
    plt.close(fig)


def build_fig2():
    """图 2：三大配位驱动组装范式。

    按最终印刷尺寸绘制（正文满宽 16.6 cm ≈ 6.54 in），排版后 1:1 印刷，
    因此图中字号即为实际印刷字号（正文 7.7 pt / 标题 9.4 pt）。
    全部为直角矩形、细线框与白底，符合学术期刊插图风格。
    """
    W, H = 6.54, 3.60
    fig = plt.figure(figsize=(W, H), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")

    INK, SUB, BODY = "#0F172A", "#4B5563", "#334155"
    RULE = "#CBD5E1"

    ml = mr = 0.03
    gap = 0.14
    col_w = (W - ml - mr - 2 * gap) / 3.0
    panel_h = H - 0.04
    CROP = 0.26          # 底端留白裁掉的物理高度（数据坐标不变）
    TOPY = panel_h + CROP

    def panel(i):
        x0 = ml + i * (col_w + gap)
        ax = fig.add_axes([x0 / W, 0.02 / H, col_w / W, panel_h / H])
        ax.set_xlim(0, col_w)
        ax.set_ylim(CROP, TOPY)
        ax.set_axis_off()
        return ax

    def header(ax, label, title, sub):
        ax.text(0, TOPY - 0.02, f"{label} {title}", fontsize=9.7, fontweight="bold",
                color=INK, ha="left", va="top")
        ax.text(0, TOPY - 0.215, sub, fontsize=7.8, color=SUB, ha="left", va="top")
        ax.plot([0, col_w], [TOPY - 0.335] * 2, color=RULE, lw=0.6, solid_capstyle="butt")

    # ---------------- (a) Sauvage：分步动力学模板 ----------------
    ax = panel(0)
    header(ax, "(a)", "Sauvage 分步动力学模板", "Cu(I) $d^{10}$ 畸变四面体 + RCM 关环")

    steps = [
        ("1", "#1D4ED8", "四面体模板预组装",
         ["2 个菲绕啉 + $\\mathrm{Cu(I)}$ 正交穿插", "预组织成双螺旋前体"]),
        ("2", "#15803D", "前体改造与闭环",
         ["1989 酚羟基成醚（3%）", "1997 改造末端 + RCM（74%）"]),
        ("3", "#B91C1C", "脱除金属模板",
         ["$\\mathrm{CN}^-$ 竞争配位脱铜", "得纯有机分子三叶结 $3_1$"]),
    ]
    box_h = 0.82
    T = [3.36, 2.29, 1.22]
    for (num, accent, title, lines), top in zip(steps, T):
        bot = top - box_h
        ax.add_patch(patches.Rectangle((0.005, bot), col_w - 0.01, box_h,
                                       facecolor="#FFFFFF", edgecolor=RULE, lw=0.6, zorder=2))
        ax.add_patch(patches.Rectangle((0.005, bot), 0.032, box_h,
                                       facecolor=accent, edgecolor="none", zorder=3))
        ax.add_patch(patches.Rectangle((0.115, top - 0.285), 0.17, 0.17,
                                       facecolor=accent, edgecolor="none", zorder=3))
        ax.text(0.20, top - 0.20, num, fontsize=7.6, fontweight="bold",
                color="#FFFFFF", ha="center", va="center", zorder=4)
        ax.text(0.345, top - 0.20, title, fontsize=8.9, fontweight="bold",
                color=accent, ha="left", va="center", zorder=4)
        for k, line in enumerate(lines):
            ax.text(0.345, top - 0.470 - 0.185 * k, line, fontsize=8.0,
                    color=BODY, ha="left", va="center", zorder=4)

    for y0, y1 in [(2.54, 2.29), (1.47, 1.22)]:
        ax.annotate("", xy=(col_w / 2, y1 + 0.005), xytext=(col_w / 2, y0 - 0.005),
                    arrowprops=dict(arrowstyle="-|>", lw=1.0, color="#64748B",
                                    mutation_scale=8, shrinkA=0, shrinkB=0))

    # ---------------- (b) Stoddart：18 组分热力学自纠错 ----------------
    ax = panel(1)
    header(ax, "(b)", "Stoddart 18 组分自纠错", "6 Zn(II) + 6 DFP + 6 DAB")

    u = np.linspace(0, 1, 500)
    f = (1.0 - np.exp(-((u - 0.5) / 0.28) ** 2)
         + 0.10 * np.exp(-((u - 0.2) / 0.055) ** 2)
         + 0.10 * np.exp(-((u - 0.8) / 0.055) ** 2))
    xs = 0.52 + 1.42 * u
    ys = 1.10 + 1.95 * f / f[0]
    ax.plot(xs, ys, color=INK, lw=1.7, solid_capstyle="round", zorder=3)
    for uu in (0.2, 0.8):
        yy = 1.10 + 1.95 * f[np.argmin(np.abs(u - uu))] / f[0]
        ax.plot([0.52 + 1.42 * uu], [yy], marker="o", ms=3.4,
                mfc="#FFFFFF", mec="#64748B", mew=0.9, zorder=4)
    ax.plot([0.52 + 1.42 * 0.5], [1.10], marker="o", ms=3.4, mfc=INK, mec=INK, zorder=4)

    ax.annotate("", xy=(0.44, 3.30), xytext=(0.44, 0.52),
                arrowprops=dict(arrowstyle="-|>", lw=0.9, color="#64748B",
                                mutation_scale=7, shrinkA=0, shrinkB=0))
    ax.text(0.18, 1.90, "吉布斯自由能 $G$", rotation=90, ha="center", va="center",
            fontsize=7.6, color=SUB)

    ax.plot([0.52, 1.94], [1.10, 1.10], color="#CBD5E1", lw=0.5, ls=(0, (1.5, 2.0)), zorder=1)

    # 两个肩部的含义用引线直接标注，避免文字跨过曲线
    for uu, label in ((0.20, "错配中间体"), (0.80, "可逆交换")):
        xm = 0.52 + 1.42 * uu
        ym = 1.10 + 1.95 * f[np.argmin(np.abs(u - uu))] / f[0]
        ax.plot([xm, xm], [3.10, ym + 0.10], color="#94A3B8", lw=0.5, zorder=2)
        ax.text(xm, 3.20, label, fontsize=7.4, color="#64748B",
                ha="center", va="center")

    ax.text(col_w / 2 + 0.02, 0.42, "可逆亚胺键 + 可逆配位 → 持续纠错",
            fontsize=7.3, color="#B45309", ha="center", va="center", fontweight="bold")

    ax.text(1.23, 0.94, "分子博罗梅奥环", fontsize=8.4, fontweight="bold",
            color="#1E3A8A", ha="center", va="center")
    ax.text(1.23, 0.785, "$[\\mathrm{Zn_6L_3}]^{12+}$", fontsize=8.2,
            color="#1E3A8A", ha="center", va="center")
    ax.text(1.23, 0.635, "NMR 平衡占比约 90%", fontsize=7.4,
            color=SUB, ha="center", va="center")

    # ---------------- (c) 阴离子双模板 & 半夹心拐角 ----------------
    ax = panel(2)
    header(ax, "(c)", "阴离子双模板与半夹心拐角", "Leigh 2012/2017 · 金国新 2018")

    # 上半：Leigh 五金属环 + 中心 Cl- 模板
    ax.text(0, 3.28, "Leigh 五叶结 · Nat. Chem. 2012", fontsize=8.4, fontweight="bold",
            color="#5B21B6", ha="left", va="center")
    cx, cy, R = 0.56, 2.50, 0.41
    ang = np.deg2rad(np.array([90, 162, 234, 306, 18]))
    nx, ny = cx + R * np.cos(ang), cy + R * np.sin(ang)
    ax.plot(np.r_[nx, nx[0]], np.r_[ny, ny[0]], color="#6EE7B7", lw=0.9, zorder=1)
    for x_, y_ in zip(nx, ny):
        ax.plot([cx, x_], [cy, y_], color="#6EE7B7", lw=0.9,
                ls=(0, (1.6, 1.6)), zorder=1)
        ax.plot([x_], [y_], marker="o", ms=7.4, mfc="#F59E0B", mec="#92400E",
                mew=0.6, zorder=3)
    ax.plot([cx], [cy], marker="o", ms=14.5, mfc="#FFFFFF", mec="#0F766E",
            mew=1.1, zorder=4)
    ax.text(cx, cy, "$\\mathrm{Cl}^-$", fontsize=7.1, fontweight="bold",
            color="#0F766E", ha="center", va="center", zorder=5)

    for k, line in enumerate(["5 Fe(II) 八面体", "$\\mathrm{Cl}^-$ + 10 条氢键",
                              "分离收率 44%", "可拓展至 $8_{19}$ 结"]):
        ax.text(1.06, 2.88 - 0.235 * k, "· " + line, fontsize=7.9,
                color=BODY, ha="left", va="center")

    ax.plot([0, col_w], [1.94] * 2, color="#E2E8F0", lw=0.6, solid_capstyle="butt")

    # 下半：金国新 半夹心“三腿钢琴凳”90° 拐角
    ax.text(0, 1.72, "金国新 半夹心矩形（2018）", fontsize=8.4, fontweight="bold",
            color="#0E7490", ha="left", va="center")
    mx, my = 0.60, 0.82
    ax.add_patch(patches.RegularPolygon((mx, my + 0.46), 5, radius=0.22,
                                        orientation=np.pi / 2, facecolor="#E2E8F0",
                                        edgecolor="#334155", lw=0.8, zorder=2))
    ax.text(mx, my + 0.46, "Cp*", fontsize=7.4, fontweight="bold",
            color="#0F172A", ha="center", va="center", zorder=3)
    ax.plot([mx, mx], [my + 0.46 - 0.22 * np.cos(np.deg2rad(36)), my + 0.10],
            color="#334155", lw=1.2, solid_capstyle="butt", zorder=2)
    for a in (210, 270, 330):
        ca, sa = np.cos(np.deg2rad(a)), np.sin(np.deg2rad(a))
        ax.plot([mx + 0.10 * ca, mx + 0.36 * ca], [my + 0.10 * sa, my + 0.36 * sa],
                color="#334155", lw=1.7, solid_capstyle="round", zorder=2)
    ax.plot([mx], [my], marker="o", ms=12.5, mfc="#0891B2", mec="#0F172A",
            mew=0.6, zorder=4)
    ax.text(mx, my, "M", fontsize=7.4, fontweight="bold", color="#FFFFFF",
            ha="center", va="center", zorder=5)

    for k, line in enumerate(["Cp*M 封端 3 点", "余三点成 90° 拐角",
                              "无模板自组装", "得博罗梅奥环"]):
        ax.text(1.06, 1.16 - 0.235 * k, "· " + line, fontsize=7.9,
                color=BODY, ha="left", va="center")

    for ext in ["svg", "png"]:
        fig.savefig(os.path.join(OUT_DIR, f"fig2_template_strategies.{ext}"), dpi=300)
    plt.close(fig)


def build_fig3():
    """图 3：群论手性、ECD 示意与变构催化开关。

    与图 2 相同，按最终印刷宽度 16.6 cm（6.54 in）1:1 绘制，图中字号即印刷字号；
    全部直角矩形、细线框、白底，无圆角、无填充色块。
    """
    W, H = 6.54, 3.15
    fig = plt.figure(figsize=(W, H), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")

    INK, SUB, BODY = "#0F172A", "#4B5563", "#334155"
    RULE = "#CBD5E1"
    ml = mr = 0.03
    gap = 0.14
    col_w = (W - ml - mr - 2 * gap) / 3.0
    panel_h = H - 0.04

    def panel(i):
        x0 = ml + i * (col_w + gap)
        ax = fig.add_axes([x0 / W, 0.02 / H, col_w / W, panel_h / H])
        ax.set_xlim(0, col_w)
        ax.set_ylim(0, panel_h)
        ax.set_axis_off()
        return ax

    def header(ax, label, title, sub):
        ax.text(0, panel_h - 0.02, f"{label} {title}", fontsize=9.7, fontweight="bold",
                color=INK, ha="left", va="top")
        ax.text(0, panel_h - 0.215, sub, fontsize=7.8, color=SUB, ha="left", va="top")
        ax.plot([0, col_w], [panel_h - 0.335] * 2, color=RULE, lw=0.6, solid_capstyle="butt")

    # ---------------- (a) D_3 对称元素与拓扑手性 ----------------
    ax = panel(0)
    header(ax, "(a)", "$D_3$ 拓扑手性的群论判据", "主轴 $C_3$ 垂直纸面 + 3 条副轴 $C_2'$")

    # 标准三叶结参数方程（x, y 投影各向同性；z 仅用于判断上下交叉）
    t = np.linspace(0, 2 * np.pi, 900, endpoint=False)
    sc = 0.185
    cx, cy = 1.033, 1.82
    pk = np.column_stack([
        (np.sin(t) + 2.0 * np.sin(2 * t)) * sc + cx,
        (np.cos(t) - 2.0 * np.cos(2 * t)) * sc + cy,
        -np.sin(3 * t),
    ])
    draw_multi_curves(ax, [(pk, "#14B8A6", "#0F766E", True)], lw=2.4, elev=0, azim=0)

    L = 0.76
    for k in range(3):
        ang = np.pi / 6 + k * np.pi / 3
        ax.plot([cx - L * np.cos(ang), cx + L * np.cos(ang)],
                [cy - L * np.sin(ang), cy + L * np.sin(ang)],
                ls=(0, (3, 2)), lw=0.9, color="#BE123C", zorder=30)
        ax.text(cx + 0.84 * np.cos(ang), cy + 0.84 * np.sin(ang), "$C_2'$",
                fontsize=7.4, fontweight="bold", color="#BE123C",
                ha="center", va="center", zorder=31)

    ax.add_patch(patches.Circle((cx, cy), 0.06, facecolor="none",
                                edgecolor="#1D4ED8", lw=0.8, zorder=32))
    ax.plot([cx], [cy], marker="o", ms=2.6, mfc="#1D4ED8", mec="none", zorder=33)

    ax.text(col_w / 2, 0.95, "理想骨架点群 $D_3 = \\{E, 2C_3, 3C_2'\\}$",
            fontsize=8.1, fontweight="bold", color="#1E3A8A", ha="center", va="center")
    ax.text(col_w / 2, 0.77, "无 $\\sigma, i, S_{2n}$ $\\rightarrow$ 固有拓扑手性",
            fontsize=7.8, color=BODY, ha="center", va="center")
    ax.text(col_w / 2, 0.59, "非解离扭转不能使三叶结消旋",
            fontsize=7.6, color=SUB, ha="center", va="center")

    # ---------------- (b) 拓扑对映体镜像 ECD 示意曲线 ----------------
    ax = panel(1)
    header(ax, "(b)", "拓扑对映体镜像 ECD 曲线", "高斯函数模拟 · 仅示意镜像特征")

    axp = fig.add_axes([(ml + col_w + gap + 0.46) / W, 0.40 / H, 1.48 / W, 2.02 / H])
    lam = np.linspace(220, 520, 400)
    ecd_lambda = (
        +38.0 * np.exp(-((lam - 265) / 14) ** 2)
        - 42.0 * np.exp(-((lam - 295) / 15) ** 2)
        + 18.5 * np.exp(-((lam - 355) / 22) ** 2)
        - 12.0 * np.exp(-((lam - 445) / 28) ** 2)
    )
    axp.axhline(0, color="#94A3B8", lw=0.7, ls=(0, (3, 2)), zorder=1)
    axp.plot(lam, ecd_lambda, color="#0F766E", lw=1.5, label="$\\Lambda$ 对映体", zorder=3)
    axp.plot(lam, -ecd_lambda, color="#BE123C", lw=1.5, ls=(0, (4, 1.8, 1, 1.8)),
             label="$\\Delta$ 对映体", zorder=3)
    axp.set_xlim(220, 520)
    axp.set_ylim(-55, 58)
    axp.set_xticks([250, 300, 350, 400, 450, 500])
    axp.set_yticks([-40, 0, 40])
    axp.tick_params(labelsize=6.9, width=0.6, length=2.4, color="#94A3B8", pad=2)
    for sp in ("top", "right"):
        axp.spines[sp].set_visible(False)
    for sp in ("left", "bottom"):
        axp.spines[sp].set_color("#94A3B8")
        axp.spines[sp].set_linewidth(0.6)
    axp.set_xlabel("波长 $\\lambda$ / nm", fontsize=7.4, labelpad=2)
    axp.set_ylabel("$\\Delta\\varepsilon$（任意单位）", fontsize=7.4, labelpad=2)
    axp.text(222, 48, "$\\Lambda$ 对映体", fontsize=7.2, fontweight="bold",
             color="#0F766E", ha="left", va="center")
    axp.text(300, -49, "$\\Delta$ 对映体", fontsize=7.2, fontweight="bold",
             color="#BE123C", ha="left", va="center")

    # ---------------- (c) 五叶结变构催化开关 ----------------
    ax = panel(2)
    header(ax, "(c)", "五叶结变构催化开关", "Marcos & Leigh, Science 2016")

    def state_box(y0, h, title, tcolor, lines):
        ax.add_patch(patches.Rectangle((0.05, y0), col_w - 0.10, h, facecolor="#FFFFFF",
                                       edgecolor=RULE, lw=0.6, zorder=2))
        ax.text(0.15, y0 + h - 0.165, title, fontsize=8.6, fontweight="bold",
                color=tcolor, ha="left", va="center", zorder=3)
        for k, ln in enumerate(lines):
            ax.text(0.15, y0 + h - 0.355 - 0.155 * k, ln, fontsize=7.3,
                    color=BODY, ha="left", va="center", zorder=3)

    state_box(2.12, 0.52, "休眠态 OFF", "#475569", ["自由 RCM 五叶结 · 空腔松弛"])
    state_box(1.28, 0.64, "激活态 ON  $[\\mathrm{Zn}_5\\cdot 5_1]^{10+}$", "#065F46",
              ["$K_a(\\mathrm{Br}^-)=7.7\\times10^8\\ \\mathrm{M^{-1}}$",
               "（Fe(II) 配合物约 $10^{10}\\ \\mathrm{M^{-1}}$）"])

    ax.annotate("", xy=(0.98, 1.92), xytext=(0.98, 2.08),
                arrowprops=dict(arrowstyle="-|>", lw=1.1, color="#0F766E",
                                mutation_scale=7, shrinkA=0, shrinkB=0))
    ax.text(1.10, 2.00, "$+5\\,\\mathrm{Zn}^{2+}$（可逆）", fontsize=7.2,
            fontweight="bold", color="#0F766E", ha="left", va="center")

    ax.plot([0, col_w], [1.16] * 2, color="#E2E8F0", lw=0.6, solid_capstyle="butt")

    ax.text(0, 1.04, "结眼攫取 $\\mathrm{Br}^-$ 的两条催化路线", fontsize=7.6,
            fontweight="bold", color="#9A3412", ha="left", va="center")
    ax.text(0, 0.86, "① $\\mathrm{Ph_2CHBr}$ → 水解加速", fontsize=7.3,
            color=BODY, ha="left", va="center")
    ax.text(0, 0.70, "② $\\mathrm{Ph_3CBr}$ → $\\mathrm{Ph_3C^+}$", fontsize=7.3,
            color=BODY, ha="left", va="center")
    ax.text(0.20, 0.54, "→ Michael / Diels–Alder", fontsize=7.3,
            color=BODY, ha="left", va="center")
    ax.text(0, 0.32, "对照：非打结、单环配合物活性低", fontsize=6.9,
            color=SUB, ha="left", va="center")
    ax.text(0, 0.18, "脱锌（螯合剂）即可逆复位", fontsize=6.9,
            color=SUB, ha="left", va="center")

    for ext in ["svg", "png"]:
        fig.savefig(os.path.join(OUT_DIR, f"fig3_chirality_and_function.{ext}"), dpi=300)
    plt.close(fig)


if __name__ == "__main__":
    build_fig1()
    build_fig2()
    build_fig3()
    print("Generated all figures cleanly in:", OUT_DIR)
