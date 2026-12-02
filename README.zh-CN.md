<!--
  横幅图在 docs/assets/ 建好后放在这里：
  <p align="center">
    <a href="https://www.syntaxbuilder.com">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
        <img src="docs/assets/banner-light.png" width="720" alt="一棵带 wh-移位链的句法树">
      </picture>
    </a>
  </p>
-->

<h1 align="center">Syntax Builder</h1>

<p align="center"><b>在浏览器里画句法树，看它违反了哪条原则、违反在哪里。</b></p>

<p align="center">
  <a href="https://www.syntaxbuilder.com"><b>在线使用</b></a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="examples/">示例树</a> ·
  <a href="docs/LIMITS.md">已知边界（英文）</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/Ziang-Wang58/Syntax-Builder/actions/workflows/tests.yml"><img alt="Tests" src="https://github.com/Ziang-Wang58/Syntax-Builder/actions/workflows/tests.yml/badge.svg"></a>
  <a href="https://github.com/Ziang-Wang58/Syntax-Builder/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Ziang-Wang58/Syntax-Builder"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <a href="https://doi.org/10.5281/zenodo.24735629"><img alt="DOI" src="https://zenodo.org/badge/DOI/10.5281/zenodo.24735629.svg"></a>
  <img alt="界面语言：英文、中文、西班牙文、日文" src="https://img.shields.io/badge/interface-EN%20%C2%B7%20%E4%B8%AD%E6%96%87%20%C2%B7%20ES%20%C2%B7%20%E6%97%A5%E6%9C%AC%E8%AA%9E-informational">
</p>

<!--
  演示动图录好后放在这里：
  <p align="center">
    <img src="docs/assets/demo.gif" width="760" alt="自底向上建树、看到 Subjacency 违反、逐步回放推导">
  </p>
-->

## 这是什么

Syntax Builder 是生成句法的教学工具。用户以合并与移位自底向上搭建 X-bar 树，
程序依管辖与约束理论检查它：约束、格、管辖、Subjacency 与孤岛、空范畴原则，
并指出这棵树违反了哪条原则、违反在哪个节点。它不评定句子的可接受程度，
那是读者自己的判断。

它不是加了检查功能的画图软件。每条检查都写成对树结构的判定，并对照课程教案的
例句逐条验证；理论本身没有定论的地方，程序会明说，而不去猜。

它完全在浏览器里运行：无需安装，无需账号，数据不离开本机。下载的副本可以离线使用。

## 功能

**搭建。** 新建节点、合并两个节点、投射杠层，鼠标与键盘均可操作。移位留下语迹或拷贝，
一条移位链的所有成员共用一个标签。从讲义里粘贴带标签括号即可生成树；
导入器只建括号写明的结构，不替用户补没写出来的分析。

**检查。** 违反之处在树上打星、按原则着色，并在面板中说明。面板把现象（例如 wh-孤岛）
与解释它的原则（Subjacency、空范畴原则）分开列出。悬停节点可显示它 c-统制的范围，
悬停照应语可显示它的管辖范畴。

**教学。** 演示模式逐步回放推导：每一步配一句讲解、当前词串，违反在它出现的那一步标出。
步骤可按最简方案的顺序，也可按 GB 的层次：D-结构，经显性移位到 S-结构，再到 LF。
课程尚未讲到的菜单与检查可以隐藏，整套设置可导出为一个文件分发给全班。

**分享。** 导出 PNG、SVG、PDF，或供 Word 与 LaTeX 使用的带标签括号，或 `forest` 树。
界面有英文、中文、西班牙文、日文四种语言，术语采用各语言学界的定译
（[`docs/TERMINOLOGY.md`](docs/TERMINOLOGY.md)），另有十二套皮肤。

## 快速上手

- **在线：**打开 [syntaxbuilder.com](https://www.syntaxbuilder.com)。
- **离线：**从 [Releases](https://github.com/Ziang-Wang58/Syntax-Builder/releases)
  下载最新的压缩包，解压后双击 `index.html`。任何现代浏览器均可。
- **看示例：**文件 → 打开，从 [`examples/`](examples/) 中选一棵树。其余操作见帮助菜单。

## 检查什么

| 模块 | 检查内容 |
|---|---|
| 约束 | 条件 A、B、C，局部域有两种定义可选；NP-语迹受条件 A 约束；PRO 定理；强／弱跨越效应；重建（可选） |
| 格 | 格过滤器，按整条移位链判定；邻接条件作为参数 |
| 移位与局部性 | Subjacency，可按界限节点或按屏障计数；抽取域条件（CED）；空范畴原则（ECP）与相对最简性；按类型识别孤岛（wh-孤岛、复杂名词短语、附加语、句子性主语、并列结构、左分支、冻结）；不当移位；中心语移位限制（HMC）；双重填充 COMP 过滤器与空算子；LF 上的 Beck 效应 |
| 分析 | c-统制、m-统制，以及照应语或代词的管辖范畴，悬停显示 |

哪些中心语投射 A′ 标志语位、哪些节点是界限节点、哪些标句词指派格，都是理论设定，
课程可以按所讲的语言与分析来设。

## 判定如何验证

每条原则都对照本程序所依据的课程教案例句验证。截至 0.9.0 版：

- **472 条回归检查**，针对判定引擎。
- **287 个教案例句**写成带标签括号，经程序自己的导入器解析、自己的检查器判定，
  要求与原文的星号一致。
- **73 棵示例树**按存档格式载入，由真实的检查器判定。
- **92 棵手绘树的基线**，判定一旦改变就会被点名。

共十三道关卡，另外还检查菜单与检查之间的接线、真实文件的加载顺序，以及每套皮肤每种颜色的对比度。
每次推送都会自动运行，见 [`tests/`](tests/) 与 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

## 它不判定什么

有些问题不由树的形状决定，程序宁可不答，也不去猜。例如：

- 它报告违反了什么，不评定句子听起来有多糟：可接受程度不在树上。
- 复杂名词短语内部，关系从句与名词补语从句画法相同；除非树上标出关系代词或空算子，
  它只说「复杂名词短语」，不选边。
- 它判定画出来的这棵树。关于操作先后顺序的论证属于推导，它做不了。

完整清单（英文，写给授课教师）见 [`docs/LIMITS.md`](docs/LIMITS.md)。

## 引用

如在教学或研究中使用 Syntax Builder，请引用。每个正式版本都存档于 Zenodo，
永久编号（DOI）为 [10.5281/zenodo.24735629](https://doi.org/10.5281/zenodo.24735629)，
始终指向最新版本。仓库侧栏的 **Cite this repository**
按钮可生成 APA 与 BibTeX 格式，信息来自 [`CITATION.cff`](CITATION.cff)。

## 许可证

[MIT](LICENSE)。

## 作者

Ziang Wang。问题、错误报告与术语指正，欢迎在
[Issues](https://github.com/Ziang-Wang58/Syntax-Builder/issues) 中提出。

语言学分析、判定规则与测试标准由作者制定；大部分代码在 AI 编程助手协助下编写，
全部受上述测试约束。
