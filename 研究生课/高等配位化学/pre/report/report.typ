#set page(
  paper: "a4",
  margin: (top: 2.3cm, bottom: 2.3cm, left: 2.2cm, right: 2.2cm),
  header: context {
    if counter(page).get().first() > 1 [
      #set text(size: 8.5pt, fill: rgb("#64748B"), font: ("Noto Sans CJK SC", "Microsoft YaHei"))
      #set par(first-line-indent: 0em)
      #grid(
        columns: (1fr, 1fr),
        align(left)[《高等配位化学》课程前沿文献调研报告],
        align(right)[用金属离子给分子“打死结”——化学拓扑学],
      )
      #v(-4pt)
      #line(length: 100%, stroke: 0.5pt + rgb("#CBD5E1"))
    ]
  },
  footer: context {
    set text(size: 8.5pt, fill: rgb("#64748B"), font: ("Times New Roman", "Noto Sans CJK SC"))
    set par(first-line-indent: 0em)
    align(center)[— #counter(page).display("1 / 1", both: true) —]
  },
)

#set text(
  font: ("Times New Roman", "Noto Serif SC", "SimSun"),
  size: 10.5pt,
  fill: rgb("#1E293B"),
  lang: "zh",
)

#set par(
  justify: true,
  leading: 0.78em,
  first-line-indent: (amount: 2em, all: true),
)

#set figure(gap: 5pt)
#show figure.caption: set text(size: 9.5pt)

#show heading: set text(
  font: ("Noto Sans CJK SC", "Microsoft YaHei"),
  fill: rgb("#0F172A"),
  weight: "bold",
)

#show heading.where(level: 1): it => {
  v(12pt)
  block(below: 11pt)[
    #set text(size: 13pt, fill: rgb("#0F4C81"))
    #it
    #v(-4pt)
    #line(length: 100%, stroke: 0.8pt + rgb("#CBD5E1"))
  ]
}

#show heading.where(level: 2): it => {
  v(10pt)
  block(below: 9pt)[
    #set text(size: 11pt, fill: rgb("#1E3A8A"))
    #it
  ]
}

// ---------------- 标题区 ----------------
#align(center)[
  #set par(first-line-indent: 0em)
  #text(font: ("Noto Sans CJK SC", "Microsoft YaHei"), size: 9pt, fill: rgb("#0284C7"), weight: "bold")[
    《高等配位化学》课程文献调研报告
  ]
  #v(6pt)
  #text(font: ("Noto Sans CJK SC", "Microsoft YaHei"), size: 17.5pt, weight: "bold", fill: rgb("#0F172A"))[
    用金属离子给分子“打死结”：\
    化学拓扑学、分子三叶结与博罗梅奥环
  ]
]

#v(8pt)

// 摘要框
#block(
  width: 100%,
  fill: rgb("#F8FAFC"),
  stroke: 0.7pt + rgb("#CBD5E1"),
  radius: 5pt,
  inset: 12pt,
)[
  #set par(first-line-indent: 0em, leading: 0.72em)
  #text(font: ("Noto Sans CJK SC", "Microsoft YaHei"), weight: "bold", size: 10pt, fill: rgb("#0F172A"))[摘 要：]
  #text(size: 9.5pt)[
    在经典化学中，分子的性质通常取决于化学键怎么连接以及局部的几何构型。但如果把一条分子长链在三维空间中缠绕打结后再首尾封口，就会出现不打断共价键便无法互相转化的新立体异构体——*拓扑异构体*。自然界早已在 DNA 拓扑调控和打结蛋白质中展现出机械缠绕的价值；但在实验室里，单纯依靠分子热运动随机碰撞穿环，会因熵减造成能量上极大不利，收率不足千分之一。围绕“为什么要给分子打结—配位模板如何依次解决五道合成关卡—如何验证成结与手性—打结后的功能应用”这一主线，本报告系统梳理了过渡金属（$"Cu(I)"$、$"Zn(II)"$、低自旋 $"Fe(II)"$、$"Co(II)/Co(III)"$ 与半夹心 $"Cp"^ast "Ir/Rh"$）及稀土 $"Lu(III)"$ 如何分别解决空间交叉、温和闭合（Grubbs 钌卡宾催化）、多组分纠错、动力学调控与无外部模板组装等问题，将目标拓扑收率提升至 $44\% tilde 90\%$；随后结合课程中的配体场理论、反应动力学、群论对称性与波谱/单晶表征分析其结构规律，并介绍人工变构催化与分子编织材料的前沿进展。
  ]
  #v(4pt)
  #text(font: ("Noto Sans CJK SC", "Microsoft YaHei"), weight: "bold", size: 9.3pt, fill: rgb("#0F4C81"))[关键词：]
  #text(size: 9.3pt)[化学拓扑学；配位模板效应；分子三叶结；博罗梅奥环；所罗门链环；Grubbs 烯烃复分解；拓扑手性；变构催化]
]

#v(6pt)

= 1. 为什么要给分子“打结”？从生命启示到随机碰撞的困境

== 1.1 自然界的拓扑智慧与化学拓扑学的诞生

日常系鞋带或编织毛衣时，绳线的缠绕方式决定了结的牢度与布料的弹性。其实在纳米尺度的生命世界里，大自然早就开始利用“打结”与“解结”：环状双链 DNA 在复制时会不断缠绕甚至形成相互扣连的子代环，细胞必须依靠 *DNA 拓扑异构酶 II* 瞬时切断一条双链、让另一条穿过后再重新缝合；而在蛋白质结构数据库（PDB）中，约有 $1\%$ 的天然蛋白质主链本身就打有真实的拓扑结（如 tRNA 甲基转移酶 YibK 的活性中心便位于深埋的三叶结内），这种机械纠缠显著增强了蛋白的热稳定性与抗降解能力，也塑造出刚性的催化口袋#super[[6,11]]。

在数学与化学的交汇处，1736 年欧拉创立了研究图形连续拉伸弯曲下保持不变属性的*拓扑学*；1893 年维尔纳提出配位理论，指出中心金属元素的“副价”具有固定的空间方向（参见课程第一章）。1961 年，Frisch 与 Wasserman 在 *J. Am. Chem. Soc.* 发表 *Chemical Topology*#super[[1]]，正式把拓扑概念引入分子尺度：一条柔性长链直接首尾相连成平凡圆环（$0_1$，交叉数 $c = 0$），与先打结再闭环形成的*分子三叶结*（$3_1$，$c = 3$）具有完全相同的化学式和共价连接方式，但不断开共价键无法互相转化，二者构成*拓扑异构体*；三叶结自身的左手与右手缠绕（$Lambda"-"3_1$ 与 $Delta"-"3_1$）互为不可重合的镜像，构成*拓扑对映体*。同理，两个独立大环与互相扣连的 $[2]$索烃（$2^2_1$）、两环双重互锁的所罗门链环（$4^2_1$）以及“断一环则三环尽散”的博罗梅奥环（$6^3_2$），都代表着迷人的化学拓扑体系。

== 1.2 随机碰撞的困境：靠热运动为什么几乎打不出结？

1960 年，Wasserman 率先尝试用纯有机“统计穿环法”合成索烃#super[[25]]：将三十四碳双酯置于过量氘代 $"C"_(34)$ 环烷烃中进行钠促进酮醇缩合，希望极少数长链在关环前恰好穿过另一个大环。但热运动下长链自身闭环远比穿过另一大环容易得多，把链强行穿入空腔会放弃大量构象自由度，熵减造成能量上非常不利（$Delta S << 0$），且穿环本身没有相应的成键焓补偿。2023 年 Leigh 团队完整复现了该实验，通过丹磺酰荧光衍生化与 HPLC-MS 精准测得统计穿环收率仅为 $0.07\%$（分离衍生物收率 $0.03\%$）#super[[13]]。

要克服这一热力学障碍，需要引入配位模板：在几何上把参与成环的链段固定在确定的距离与取向上，在能量上用较强的金属配位成键焓补偿构象熵损失。具备明确空间指向性的金属离子，正是实现这一目标的核心工具。

#figure(
  image("figures/fig1_topology_zoo.svg", width: 100%),
  caption: [代表性分子拓扑图谱：从平凡环（$0_1$）到配位导向的高阶分子纽结与链环（$2^2_1, 3_1, 5_1, 8_(19), 6^3_2$）。],
) <fig1>

= 2. 模板合成：金属配位化学如何依次解决五道关

给分子打结并非一蹴而就，而是针对不同合成难题不断发展配位策略的演进过程。下面沿着五道合成关卡，剖析金属配位化学如何逐一解决这些问题。

#figure(
  image("figures/fig2_template_strategies.svg", width: 100%),
  caption: [配位导向分子编织的核心策略：(a) Sauvage 的 $"Cu(I)"$ 分步模板与 RCM 闭环脱铜；(b) Stoddart 18 组分一锅法的热力学纠错漏斗；(c) Leigh 的 $"Fe(II)"$/$"Cl"^-$ 双模板五叶结与金国新 $"Cp"^ast M$ 半夹心拐角。],
) <fig2>

== 2.1 关卡一：如何使两条链形成近 $90 degree$ 交叉？——$"Cu(I)"$ 与首个分子三叶结

想构筑分子结，第一步是让两条链在空间上形成可控交叉。$"Cu"^+$ 为全满壳层 $3d^(10)$ 组态，配体场稳定化能 $"LFSE" = 0$，其配位几何由空间位阻而非电子轨道偏好决定。Sauvage 选用了 *2,9-二芳基-1,10-菲绕啉*双齿配体#super[[2,6]]：2,9-位芳基在配位平面两侧形成显著的空间屏蔽，排斥平面四边形构型，迫使两条配体围绕 $"Cu(I)"$ 采取*畸变四面体（$T_d$ / 拟 $D_(2d)$）*构型，以接近 $90 degree$ 的二面角相互交叉，芳基外端也提供了引入关环官能团的位点。

1983 年，Sauvage 等人用单个 $"Cu(I)"$ 模板以 $42\%$ 收率合成了首个金属模板 $[2]$索烃#super[[2,9]]。在此基础上串联两个 $"Cu(I)"$ 中心，便预组织出含 3 个螺旋半扭转的双核双螺旋前体 $["Cu"_2 "L"_2]^(2+)$。1989 年，他们在极稀溶液中用 $"Cs"_2"CO"_3$ 促进威廉姆森成醚关环，再加入光谱化学序列顶端的强场配体 $"CN"^-$（生成极稳定的 $["Cu(CN)"_4]^(3-)$）抽走铜离子，人类历史上首次得到了纯有机分子三叶结（$3_1$）#super[[3]]。

== 2.2 关卡二：如何在不拆卸模板的前提下完成闭合？——Grubbs 钌卡宾催化

1989 年的首次合成虽然证明了路线可行，但强碱高温的成醚闭环条件过于剧烈，总收率只有约 $3\%$。1997 年，Sauvage 团队改写了前体设计（把刚性酚羟基换成带柔性链的末端烯烃），并引入*Grubbs 第一代钌卡宾催化剂（$["RuCl"_2("=" "CHPh")("PCy"_3)_2]$）*进行关环复分解（RCM），将改造后前体生成含铜三叶结的*闭环收率从 $3\%$ 提升至 $74\%$*#super[[4,22]]。

对照课程第十章金属有机催化原理，Grubbs 钌卡宾遵循 *Chauvin $[2+2]$ 环加成催化循环*#super[[22]]：钌卡宾与一端烯烃经 $[2+2]$ 环加成生成四元*金属环丁烷*中间体，环消除把钌转移到链端；再与另一端烯烃分子内成环消除，释放出*气态乙烯*不断逸出体系，通过熵增推动平衡向闭环产物移动。相比早期易被 Lewis 碱失活且对空气、水敏感的钼、钨卡宾，第一代钌卡宾对吡啶/菲绕啉类氮配体及 $"Cu(I)"$、$"Fe(II)"$ 模板耐受良好，能够在不拆卸金属模板的前提下完成共价闭合，因此后来成为五叶结与八交叉结闭合的通用手段#super[[8,10]]。

== 2.3 关卡三：18 个零件一起拼，拼错了怎么办？——$"Zn(II)"$ 动态纠错与博罗梅奥环

如果要组装的结构包含三个环、18 个零件，像三叶结那样一步步手工拼装就会变得极其困难。最典型的代表是*分子博罗梅奥环（$6^3_2$）*：任意取出两个环，它们的环绕数 $"Lk" = 0$（彼此并未扣连），但三个环合在一起却整体死锁，“断一环则三环尽散”。数学证明它必须由三个互相正交的拉伸椭圆构成。

2004 年，Chichak 与 Stoddart 等人换了一种全然不同的思路——*“边拼边纠错”的动态自组装*#super[[5]]。他们将 *6 当量*间位联吡啶二胺（DAB）、*6 当量* 2,6-二甲酰基吡啶（DFP）和 *6 当量*锌盐置于催化量三氟乙酸中一锅加热回流，同步形成 12 条可逆亚胺键（$-"C=N"-$）和多重 $"Zn-N"$ 配位键。虽然 $"Zn(II)"$ 与 $"Cu(I)"$ 同为 $3d^(10)$，但在这一体系中 $"Zn(II)"$ 的配位键与亚胺键都能快速可逆拆装：凡是长歪了的错配寡聚体都会自动拆解重排，最终滚入能量最低的热力学谷底——十二价超分子阳离子 *Borromeate $["Zn"_6 "L"_3]^(12+)$*。核磁监测表明它在溶液平衡混合物中的占比高达约 *$90\%$*#super[[5]]。

单晶 XRD（外径约 $2.5" nm"$，内部 12 个氧原子围出约 $250" Å"^3$ 空腔）证实：三个 66 元大环互相正交；每枚 $"Zn(II)"$ 采取*畸变六配位 $N_5O$ 八面体构型*——由两条不同大环分别提供联吡啶（$N_2$）和吡啶二甲亚胺（$N_3$），*第六个配位点由三氟乙酸根（$"CF"_3"COO"^-$）的氧原子补齐*#super[[5]]。质谱也检出了伴随反离子缔合的 $3+$、$4+$、$5+$ 离子簇。次年（2005 年），Peters 与 Stoddart 用 $"NaBH"_4$ 将可逆亚胺键还原为不可逆仲胺并脱去全部 $"Zn"^(2+)$，分离出不含金属的中性纯有机博罗梅奥环 *Borromeand*#super[[16]]。

== 2.4 关卡四：想编更复杂的五叶结与八交叉结，怎么兼顾“稳固”与“灵活”？

当交叉数攀升到 5 个甚至 8 个，我们需要更结实的金属支架，同时还要化解配位动力学上的深层矛盾。

*（1）低自旋 $"Fe(II)"$ 强场定型与阴离子双模板（五叶结 $5_1$ 与八交叉结 $8_(19)$）*：第一过渡系 $"Fe"^(2+)$（$3d^6$）在弱场中呈高自旋态（$t_(2g)^4 e_g^2$，配体场项 $-0.4 Delta_o$），反键 $e_g$ 轨道电子使配位键伸长、容易松脱；引入强场联吡啶或亚胺吡啶使分裂能 $Delta_o$ 超过成对能 $P$ 后，电子全部压入低能轨道，跃迁为*低自旋态（$t_(2g)^6 e_g^0$，配体场项 $-2.4 Delta_o$）*#super[[7,10]]。计及低自旋态多出的两对电子配对能 $2P$，两态能量差为：
$ E_"LS" - E_"HS" = (-2.4 Delta_o) - (-0.4 Delta_o) + 2 P = -2.0 Delta_o + 2 P $
这笔净稳定化能量使配位键更短更稳，能牢牢抓紧多条螺旋链。2012 年，Ayme 与 Leigh 用 5 枚低自旋 $"Fe(II)"$ 撑起五聚螺旋，并在正中央放进 *1 枚氯离子 $"Cl"^-$*，借 10 条 $"C-H" dots.c "Cl"^-$ 氢键（$2.6 tilde 2.9" Å"$）把五边形向内拉拢闭合，以 *$44\%$ 分离收率*得到 160 主链原子的分子五叶结 $["Fe"_5 "L"_5 "Cl"]("PF"_6)_9$#super[[7]]；换用体积更大、氢键弱的 $"PF"_6^-$ 或 $"CF"_3"SO"_3^-$ 则完全无法成结。2019 年的动力学追踪进一步表明，闭环后的亚胺五叶结组分交换半衰期超过 60 天，远比开放螺旋稳定#super[[14]]。2017 年，Danon 与 Leigh 又以 4 枚 $"Fe(II)"$ 组织三条三联吡啶链编成环状三股麻花，经 RCM 一次性缝合，制得含 8 个非交替交叉点、192 个主链原子（展开长约 $20" nm"$、$"BCR"=24$）的 $8_(19)$ 结，其含铁晶体呈现高度规整的 *$D_4$ 对称性*#super[[10]]。

*（2）氧化还原动力学切换：$"Co(II)"$/$"Co(III)"$ 体系（2024）*：对照课程第八章反应动力学（Taube 活泼与惰性分类#super[[21]]），分子打结面临一对核心矛盾：组装阶段需要活泼金属（如 $d^(10)$ 的 $"Zn(II)"$ 或高自旋 $d^7$ 的 $"Co(II)"$，晶体场活化能 CFAE 极低）以便解离纠错，但闭合阶段构型容易松动；闭合阶段需要惰性金属（如低自旋 $d^6$ 的 $"Co(III)"$，CFAE 很高）以保持构型，但前期错配易落入动力学陷阱。2024 年 Zhong 与 Leigh 将两个阶段分配到同一元素的两个氧化态上#super[[15]]：先用活泼的 $"Co(II)"$ 引导单链折叠为手性开环三叶结，再氧化为低自旋 $"Co(III)"$ 冻结螺旋构型，随后经 RCM 闭环并脱除钴，以高立体选择性得到单一手性（$Delta$）三叶结。

*（3）提高单核配位数：单枚 9 配位稀土 $"Lu(III)"$ 折叠单链（2014 / 2015）*：过渡金属配位数多为 4 或 6，构筑三叶结通常需串联两枚金属；而 $f$ 区稀土离子（如 $"Lu(III)"$、$"Eu(III)"$）半径大、属硬酸，偏好 *9 配位三冠三棱柱*构型#super[[26,27]]。Ayme、Zhang 与 Leigh 将三个三齿 2,6-吡啶二甲酰胺（$O,N,O$）串联在一条单链上，仅用 *1 枚 $"Lu(III)"$* 便使 $90\%$ 的单链折叠为三叶结前体，经 RCM 闭环（$58\%$）与氟化四乙基铵定量脱金属即可得纯有机三叶结；引入点手性中心后可直接获得单一手性产物#super[[27]]。

== 2.5 关卡五：无外部模板的半夹心有机金属矩形

对照课程第九章金属有机化学，复旦大学金国新课题组发展了无需外部离子模板的组装策略#super[[12,23]]：半夹心单元 $["Cp"^ast M]$（$M = "Ir"^("III"), "Rh"^("III")$）中，$eta^5"-Cp"^ast$ 占据八面体的三个面式配位点，余下三个互相垂直的配位位点形成刚性 $90 degree$ 拐角。两个此类单元经双齿桥联配体连成双核分子夹，再以吡啶长桥组装出四核有机金属矩形，矩形间通过多重芳环 $pi"-"pi$ 堆积与 $"C-H" dots.c pi$ 作用自发穿插。

只要微调双核夹金属间距、桥联配体长宽比以及溶液浓度，这套半夹心积木便可在 $[2]$索烃（$2^2_1$）、两环四次交错的*所罗门链环（$4^2_1$，环绕数 $|"Lk"|=2$）*与博罗梅奥环（$6^3_2$）之间精准切换；2020 年该课题组进一步通过手性诱导实现了*拓扑手性所罗门链环*的高立体选择性合成#super[[24]]。

#figure(
  {
    set text(size: 8.0pt)
    set par(first-line-indent: 0em, leading: 0.64em)
    table(
      columns: (1.05fr, 1.3fr, 1.35fr, 1.4fr, 1.8fr),
      inset: (x: 4.8pt, y: 3.6pt),
      align: (left, left, left, left, left),
      stroke: (x: none, y: 0.4pt + rgb("#CBD5E1")),
      table.header(
        [*代表体系*], [*配位几何*], [*核心解题思路*], [*闭环方式与效率*], [*主要实验验证*],
      ),
      [$"Cu(I)"$ 三叶结 ($3_1$)\ Sauvage (1989/97)#super[[3,4]]],
      [菲绕啉 ($N_2+N_2$)\ 拟 $D_(2d)$ 畸变四面体],
      [2,9-芳基位阻强制正交；双核串联预弯 3 个半扭转],
      [1989 成醚 ($3\%$ 总收率)\ 1997 改造 + RCM ($74\%$ 含铜关环)],
      [单晶结构证实双核螺旋；$"KCN"$ 脱铜后保留 AB 裂分与镜像 CD#super[[17]]],
      [$"Zn(II)"$ 博罗梅奥环\ Stoddart (2004/05)#super[[5,16]]],
      [联吡啶 + 吡啶二亚胺 + $"CF"_3"COO"^-$ *畸变 $N_5O$*],
      [可逆配位 + 可逆亚胺交换边拼边纠错，滚入势阱],
      [一锅动态缩合（*约 $90\%$* NMR 溶液占比）；2005 $"NaBH"_4$ 脱锌#super[[16]]],
      [SC-XRD 拍出正交三椭圆与 $N_5O$；ESI-MS 示 $3+,4+,5+$ 峰包],
      [$"Fe(II)"$ 五叶结 ($5_1$)\ Leigh (2012)#super[[7]]],
      [低自旋 $d^6$ 八面体 + 中心 $"Cl"^-$],
      [$5 thin "Fe(II)"$ 强场定型 + 中心 $"Cl"^-$ 10 条氢键拉拢闭合],
      [动态亚胺一锅闭环（*$44\%$ 分离收率*，$["Fe"_5"L"_5"Cl"]("PF"_6)_9$）],
      [换 $"PF"_6^-$ 不生成；SC-XRD 测得氢键 $2.6 tilde 2.9" Å"$],
      [$"Lu(III)"$ 三叶结 ($3_1$)\ Leigh (2014/15)#super[[26,27]]],
      [单核 $f$ 区 9 配位三冠三棱柱 ($O,N,O$)],
      [单核稀土以三冠三棱柱一次折叠单链],
      [折叠 $90\%$ + RCM 闭环 $58\%$ + $"Et"_4"NF"$ 定量脱金属],
      [点手性诱导得单一手性三叶结，脱金属后现镜像 CD],
      [$"Fe(II)"$ 八交叉 ($8_(19)$)\ Leigh (2017)#super[[10]]],
      [4 核低自旋 $d^6$ 八面体三股螺旋],
      [配体长度与低自旋 $"Fe(II)"$ 引导三股链按 $(3,4)$-环面交织],
      [Grubbs RCM 缝合三股链端（192 原子，$"BCR"=24$）],
      [含铁单晶确证 *$D_4$* 对称；脱铁后纯有机结仍示镜像 CD],
      [$"Cp"^ast M$ 链环 ($4^2_1 / 6^3_2$)\ 金国新 (2018/20)#super[[12,23,24]]],
      [半夹心 $eta^5"-Cp"^ast "Ir/Rh"$ 刚性 $90 degree$ 拐角],
      [双核夹间距、配体长宽比与多重 $pi"-"pi$ 堆积调控链环],
      [无外部模板配位驱动自组装（可定向切换 $2^2_1/4^2_1/6^3_2$）],
      [SC-XRD 证实交错矩形；手性所罗门链环呈镜像 CD#super[[24]]],
    )
  },
  caption: [六大金属配位导向拓扑体系全景对照。],
) <tab1>

= 3. 结构验证与手性判据：如何确认分子成结？

== 3.1 点群判据与拓扑手性：为何分子结不能发生分子内消旋？

课程第二、三章学过的经典配合物 $["Co(en)"_3]^(3+)$ 由三个双齿乙二胺配体螯合而成，理想点群为手性的 $D_3 = \{E, 2C_3, 3C_2'\}$。它在溶液中除了配体解离之外，还能通过不断开配位键的分子内 *Bailar 扭转*（绕真实 $C_3$ 轴经 $D_(3h)$ 三角棱柱过渡态）或 *Rây–Dutt 扭转*发生 $Lambda arrow.l.r Delta$ 外消旋#super[[18]]。

脱除金属后的三叶结 $3_1$ 理想骨架同样属于 *$D_3$ 点群*（图 3a），五叶结 $5_1$ 属于 *$D_5$ 点群*，含铁 $8_(19)$ 晶体属于 *$D_4$ 点群*——它们仅含纯旋转轴，不含非正常旋转轴 $S_n$（镜面 $sigma = S_1$、对称中心 $i = S_2$）。但与 $["Co(en)"_3]^(3+)$ 不同，点群只判定是否手性，形变类才判定能否外消旋：分子结的螺旋链已共价闭合为单一环，任何把 $Lambda"-"3_1$ 转化为 $Delta"-"3_1$ 的连续形变都要求链穿过链，这在三维空间中属于拓扑禁阻，因此不断开共价键无法外消旋#super[[3,6]]。

与之形成对照的是 Stoddart 的博罗梅奥环：在溶液中时间平均呈现 *$T_h$ 对称性*，单晶中呈现 *$S_6$ 点群*#super[[5]]。两者均含非正常旋转轴 $S_n$，因此博罗梅奥环整体为非手性。

== 3.2 四类实验手段的互相印证

实验判定依赖于四类表征手段在同一样品上的相互一致：
+ *质谱（HR-ESI-MS / CID）——组成与骨架完整度*：由相邻多电荷峰包的 $m/z$ 间隔（约 $1/z$）读出电荷态与分子量（如 Borromeate 伴随反离子缔合的 $3+, 4+, 5+$ 峰包#super[[5]]）；碰撞诱导解离（CID）条件下弱键优先碎裂，主链不断裂时不产生单环碎片。
+ *核磁共振（#super[1]H NMR）——穿环局部微环境*：穿环质子落入大环芳环屏蔽锥内，向高场移动 $1 tilde 3" ppm"$；手性三叶结中的亚甲基 $-"CH"_2-$ 处于非对映异位环境，裂分为 AB 四重峰；博罗梅奥环的简并峰对应溶液时间平均的 $T_h$ 对称性。
+ *圆二色光谱（ECD）——整体手性*：经手性色谱拆分后的对映体（如 Rapenne 1996 三叶结#super[[17]]与 Danon 2017 脱铁 $8_(19)$ 结#super[[10]]）实测展现出镜像对称的 Cotton 效应（图 3b 以高斯模拟曲线示意）；脱除金属后曲线形状保持不变，证实手性来源于共价骨架。
+ *单晶 X 射线衍射（SC-XRD）——三维原子连接*：直接给出原子坐标，可判定每处交叉的上下关系、金属配位球（如 $N_5O$）、中心 $"Cl"^-$ 的十条 $"C-H" dots.c "Cl"^-$ 氢键（$2.6 tilde 2.9" Å"$）以及手性晶体的绝对构型#super[[5,7]]。

#figure(
  image("figures/fig3_chirality_and_function.svg", width: 100%),
  caption: [拓扑手性与仿生催化功能：(a) 三叶结理想 $D_3$ 骨架对称元素；(b) 高斯模拟镜像 ECD 示意曲线；(c) RCM 五叶结的两条变构催化路线（Marcos & Leigh, *Science* 2016）。],
) <fig3>

= 4. 功能化应用：打结结构带来的新性质

== 4.1 人工变构催化开关（Marcos & Leigh, *Science* 2016）

呼应开篇提到的打结蛋白质 YibK，2016 年 Marcos 与 Leigh 在 *Science* 报道了以人工分子结实现的变构催化调控#super[[8]]（图 3c）。由于 2012 年的亚胺五叶结在脱金属后容易水解解体，他们改用经 *Grubbs RCM 不可逆碳碳键闭环*的稳定五叶结作为开关骨架：

脱金属后的自由五叶结空腔松弛，处于休眠态（OFF）。加入 5 当量 $"Zn"^(2+)$ 后，金属离子配位于外围联吡啶单元，通过五处交叉构成的联动骨架将构象变化传递至中央空腔，使中心结眼收紧并形成强效溴离子结合位点（ON）。在乙腈中，$["Zn"_5 dot 5_1]^(10+)$ 对 $"Br"^-$ 的结合常数高达 *$K_a ("Br"^-) = (7.7 plus.minus 2.0) times 10^8 thin "M"^(-1)$*（相应铁配合物约 $10^(10) thin "M"^(-1)$）#super[[8]]，由此开启两条催化路线：
+ *路线一（加速水解）*：结眼从 $"Ph"_2"CHBr"$ 夺取 $"Br"^-$，提高碳正离子生成速率，从而加速水解反应；
+ *路线二（原位 Lewis 酸催化）*：从 $"Ph"_3"CBr"$ 夺取 $"Br"^-$ 原位生成三苯甲基正离子 $"Ph"_3"C"^+$，作为 Lewis 酸催化 *Mukaiyama–Michael 加成*与 *Diels–Alder 反应*。

对照实验表明：自由五叶结、未打结的单环或开链类似物以及单独的 $"Zn(OTf)"_2$ 在相同条件下活性均很低，说明催化活性需要拓扑打结与配位收缩同时成立；加入螯合剂脱除 $"Zn"^(2+)$ 后，开关可逆关闭。

== 4.2 宏观延伸：人工分子肌肉与三维/二维编织材料

将分子尺度的拓扑约束进一步放大为宏观自由度，形成了三类代表性延伸：借助 $"Cu(I)" arrow.l.r "Cu(II)"$ 在四配位与五配位间的氧化还原切换，索烃与轮烷中组分的相对位置可发生可逆位移，实现人工分子肌肉#super[[9]]；2016 年 Yaghi 团队用 $"Cu(I)"$ 螺旋节点编织出*三维共价有机框架 COF-505*，脱除铜离子后节点处的链可相对滑移而不崩塌，材料弹性提高约*十倍*#super[[19]]；2020 年 Leigh 团队自组装出经纬两向交织并共价缝合的*二维分子织物*，片层厚度约 $4" nm"$#super[[20]]，其力学行为显著区别于未编织薄膜。

= 5. 总结与展望

回看全文，分子结的构筑依赖于三项配位条件的匹配：*配位几何*提供的交叉角度、*配体场*提供的骨架刚性，以及*配位动力学*提供的组装与闭合时序。围绕这三项条件，金属有机催化提供温和闭合手段，群论与谱学提供结构与手性判据，材料化学则将单分子约束拓展至宏观尺度。当前已报道的成功体系仍高度依赖少数配体骨架，绝对手性控制尚属个例，人工变构催化效率距天然酶仍有差距；从经验试错走向可计算的设计规则，将是化学拓扑学走向实用平台的关键一步。

#v(8pt)
= 参考文献

#set par(first-line-indent: 0em, hanging-indent: 1.6em, leading: 0.66em)
#set text(size: 8.9pt)

[1] Frisch, H. L.; Wasserman, E. Chemical Topology. _J. Am. Chem. Soc._ *1961*, _83_ (18), 3789–3795. DOI: `10.1021/ja01479a015`. \
[2] Dietrich-Buchecker, C. O.; Sauvage, J.-P.; Kintzinger, J.-P. Une nouvelle famille de molécules: les métallo-caténanes. _Tetrahedron Lett._ *1983*, _24_ (46), 5095–5098. DOI: `10.1016/S0040-4039(00)94050-4`. \
[3] Dietrich-Buchecker, C. O.; Sauvage, J.-P. A Synthetic Molecular Trefoil Knot. _Angew. Chem. Int. Ed. Engl._ *1989*, _28_ (2), 189–192. DOI: `10.1002/anie.198901891`. \
[4] Dietrich-Buchecker, C.; Rapenne, G.; Sauvage, J.-P. Efficient synthesis of a molecular knot by copper(I)-induced formation of the precursor followed by ruthenium(II)-catalysed ring closing metathesis. _Chem. Commun._ *1997*, 2053–2054. DOI: `10.1039/A704970F`. \
[5] Chichak, K. S.; Cantrill, S. J.; Pease, A. R.; Chiu, S.-H.; Cave, G. W. V.; Atwood, J. L.; Stoddart, J. F. Molecular Borromean Rings. _Science_ *2004*, _304_ (5675), 1308–1312. DOI: `10.1126/science.1096914`. \
[6] Forgan, R. S.; Sauvage, J.-P.; Stoddart, J. F. Chemical Topology: Complex Molecular Knots, Links, and Entanglements. _Chem. Rev._ *2011*, _111_ (9), 5434–5464. DOI: `10.1021/cr200034u`. \
[7] Ayme, J.-F.; Beves, J. E.; Leigh, D. A.; McBurney, R. T.; Rissanen, K.; Schultz, D. A synthetic molecular pentafoil knot. _Nat. Chem._ *2012*, _4_ (1), 15–20. DOI: `10.1038/nchem.1193`. \
[8] Marcos, V.; Stephens, A. J.; Jaramillo-Garcia, J.; Nussbaumer, A. L.; Woltering, S. L.; Valero, A.; Lemonnier, J.-F.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Allosteric initiation and regulation of catalysis with a molecular knot. _Science_ *2016*, _352_ (6293), 1555–1559. DOI: `10.1126/science.aaf3673`. \
[9] Sauvage, J.-P. From Chemical Topology to Molecular Machines (Nobel Lecture). _Angew. Chem. Int. Ed._ *2017*, _56_ (37), 11080–11093. DOI: `10.1002/anie.201702992`. \
[10] Danon, J. J.; Krüger, A.; Leigh, D. A.; Lemonnier, J.-F.; Stephens, A. J.; Vitorica-Yrezabal, I. J.; Woltering, S. L. Braiding a molecular knot with eight crossings. _Science_ *2017*, _355_ (6321), 159–162. DOI: `10.1126/science.aal1619`. \
[11] Fielden, S. D. P.; Leigh, D. A.; Woltering, S. L. Molecular Knots. _Angew. Chem. Int. Ed._ *2017*, _56_ (37), 11166–11194. DOI: `10.1002/anie.201702531`. \
[12] Lu, Y.; Zhang, H.-N.; Jin, G.-X. Molecular Borromean Rings Based on Half-Sandwich Organometallic Rectangles. _Acc. Chem. Res._ *2018*, _51_ (9), 2148–2158. DOI: `10.1021/acs.accounts.8b00240`. \
[13] Leigh, D. A. _et al._ In Search of Wasserman's Catenane. _J. Am. Chem. Soc._ *2023*, _145_ (16), 9268–9275. DOI: `10.1021/jacs.3c01939`. \
[14] Ayme, J.-F.; Beves, J. E.; Campbell, C. J.; Leigh, D. A. Probing the Dynamics of Imine-Based Pentafoil Knot and Pentameric Circular Helicate Assembly. _J. Am. Chem. Soc._ *2019*, _141_ (8), 3605–3612. DOI: `10.1021/jacs.8b12800`. \
[15] Zhong, J.; Sun, Z.; Zhang, L.; Whitehead, G. F. S.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Folding a Molecular Strand into a Trefoil Knot of Single Handedness with Co(II)/Co(III) Chaperones. _J. Am. Chem. Soc._ *2024*, _146_, 21762–21768. DOI: `10.1021/jacs.4c05953`. \
[16] Peters, A. J.; Chichak, K. S.; Cantrill, S. J.; Stoddart, J. F. Nanoscale Borromean links for real. _Chem. Commun._ *2005*, 3394–3396. DOI: `10.1039/B505730B`. \
[17] Rapenne, G.; Dietrich-Buchecker, C.; Sauvage, J.-P. Resolution of a Molecular Trefoil Knot. _J. Am. Chem. Soc._ *1996*, _118_ (44), 10932–10933. DOI: `10.1021/ja961770c`. \
[18] Alvarez, S. _et al._ Bailar and Rây–Dutt twist mechanisms in tris-chelate complexes. _Inorg. Chem._ *2007*, DOI: `10.1021/ic062473y`. \
[19] Liu, Y. _et al._; Yaghi, O. M. Weaving of organic threads into a crystalline covalent organic framework. _Science_ *2016*, _351_ (6271), 365–369. DOI: `10.1126/science.aad4011`. \
[20] August, D. P. _et al._; Leigh, D. A. Self-assembly of a layered two-dimensional molecularly woven fabric. _Nature_ *2020*, _588_, 429–435. DOI: `10.1038/s41586-020-3019-9`. \
[21] Taube, H. Rates and Mechanisms of Substitution in Inorganic Complexes in Solution. _Chem. Rev._ *1952*, _50_ (1), 69–126. DOI: `10.1021/cr60155a003`. \
[22] Schwab, P.; France, M. B.; Ziller, J. W.; Grubbs, R. H. A Series of Well-Defined Metathesis Catalysts—Synthesis of $["RuCl"_2("=" "CHPh")("PR"_3)_2]$ and Its Reactions. _Angew. Chem. Int. Ed. Engl._ *1995*, _34_ (18), 2039–2041. DOI: `10.1002/anie.199520391`. \
[23] Gao, W.-X.; Feng, H.-J.; Guo, B.-B.; Lu, Y.; Jin, G.-X. Coordination-Directed Construction of Molecular Links. _Chem. Rev._ *2020*, _120_ (13), 6288–6325. DOI: `10.1021/acs.chemrev.0c00321`. \
[24] Cui, Z.; Lu, Y.; Gao, X.; Feng, H.-J.; Jin, G.-X. Stereoselective Synthesis of a Topologically Chiral Solomon Link. _J. Am. Chem. Soc._ *2020*, _142_ (32), 13667–13671. DOI: `10.1021/jacs.0c05366`. \
[25] Wasserman, E. The Preparation of Interlocking Rings: A Catenane. _J. Am. Chem. Soc._ *1960*, _82_ (16), 4433–4434. DOI: `10.1021/ja01501a082`. \
[26] Ayme, J.-F.; Gil-Ramírez, G.; Leigh, D. A.; Lemonnier, J.-F.; Markevicius, A.; Muryn, C. A.; Zhang, G. Lanthanide Template Synthesis of a Molecular Trefoil Knot. _J. Am. Chem. Soc._ *2014*, _136_ (38), 13142–13145. DOI: `10.1021/ja506886p`. \
[27] Zhang, G.; Gil-Ramírez, G.; Markevicius, A.; Browne, C.; Vitorica-Yrezabal, I. J.; Leigh, D. A. Lanthanide Template Synthesis of Trefoil Knots of Single Handedness. _J. Am. Chem. Soc._ *2015*, _137_ (32), 10437–10442. DOI: `10.1021/jacs.5b07069`.
