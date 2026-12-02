<p align="center">
  <a href="https://www.syntaxbuilder.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.webp">
      <img src="docs/assets/banner-light.webp" width="600" alt="Syntax Builder：搭建、检查、可视化">
    </picture>
  </a>
</p>

<p align="center"><b>在浏览器里绘制句法树，检查它是否违反某一句法理论的原则，并做出解释说明。</b></p>

<p align="center">
  <a href="https://www.syntaxbuilder.com"><b>在线使用</b></a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="docs/TUTORIALS.md">教程（英文）</a> ·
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

Syntax Builder 是一个在浏览器页面方便绘制句法树、并按管辖与约束理论（Government and Binding Theory）检查它的工具。用合并和移位自底向上搭一棵句法树，程序会检查约束、格、管辖与孤岛，以及空范畴原则等等。一棵树违反了哪条句法学原则，程序会在出问题的节点上打星，并在面板里写明是哪一条。

每条检查都是对树结构的判定（见[测试](#测试)）。

程序完全在浏览器里运行。无需安装。如需离线使用，请从 Releases 下载压缩包。

## 功能

**搭建**：新建节点、合并两个节点、投射杠层，鼠标与键盘均可操作。移位留下语迹或拷贝，一条移位链的所有成员共用一个标签。从讲义或文献里粘贴带标签括号也可快捷生成树。

**检查**：违反之处在树上打星、按原则着色，并在面板中说明。面板会把现象（例如 wh-孤岛）与解释它的原则（Subjacency、空范畴原则）分开列出。

**教学**：演示模式可以逐步回放推导，每一步都会配一句讲解和当前词串状态。违反会在它出现的那一步标出。步骤可按最简方案（Minimalist Program）的顺序，也可按管辖与约束理论（GB Theory）的层次：D-结构，经显性移位到 S-结构，再到 LF。课程尚未讲到的菜单与检查可以隐藏，整套设置可导出为一个文件统一分发。

**分享**：导出 PNG、SVG、PDF，或供 Word 与 LaTeX 使用的带标签括号，或 `forest` 树。界面有英文、中文、西班牙文、日文四种语言，术语采用各语言学界的定译（[`docs/TERMINOLOGY.md`](docs/TERMINOLOGY.md)），另有十二套界面皮肤。

<p align="center">
  <a href="docs/assets/demo-light.png">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/demo-dark.png">
      <img src="docs/assets/demo-light.png" width="720" alt="*Who did you ask why will read this novel? 的句法树：两个界限节点标红，起干预作用的 why 标紫，面板列出 Subjacency、ECP 与 wh-孤岛">
    </picture>
  </a>
</p>

## 快速上手

- **在线**：打开 [syntaxbuilder.com](https://www.syntaxbuilder.com)。
- **离线**：从 [Releases](https://github.com/Ziang-Wang58/Syntax-Builder/releases) 下载最新的压缩包，解压后双击 `index.html`。任何现代浏览器均可访问。
- **看示例**：文件 → 打开，从 [`examples/`](examples/) 中选一棵树。其余操作请见帮助菜单。

## 教程

视频教程（英文讲解）见[教程页](docs/TUTORIALS.md)，目前有两个：一个讲如何搭建句法树，一个讲如何使用检查功能。

## 支持的检查

| 模块 | 检查内容 |
|---|---|
| 约束 | 条件 A、B、C，局部域有两种定义可选；NP-语迹受条件 A 约束；PRO 定理；强／弱跨越效应；重建（可选） |
| 格 | 格过滤器，按整条移位链判定；邻接条件作为参数 |
| 移位与局部性 | Subjacency，可按界限节点或按屏障计数；抽取域条件（CED）；空范畴原则（ECP）与相对最简性；按类型识别孤岛（wh-孤岛、复杂名词短语、附加语、句子性主语、并列结构、左分支、冻结）；不当移位；中心语移位限制（HMC）；双重填充 COMP 过滤器与空算子；LF 上的 Beck 效应 |
| 分析 | c-统制、m-统制，以及照应语或代词的管辖范畴，悬停显示 |

有些细节做成了设定，放在「文件 → 理论设定」里，课程或演讲者可以按自己讲的语言和分析来实时调整，比如哪些中心语投射 A′ 标志语位，哪些节点算界限节点，哪些标句词能指派格。

## 测试

每条原则都使用大量例句测试。下面的数字截至 0.9.1 版。

- **472 条回归检查**，针对判定引擎。
- **287 个例句**，写成带标签括号，由程序自己的导入器解析、自己的检查器判定，结果必须与原文的星号一致。
- **73 棵示例树**，按打开存档文件的方式载入，用程序里同一个检查器判定。
- **92 棵手绘树**作为基线，判定一有变化就会被点出来。

测试一共十三道关卡，其余几道还会检查菜单有没有接到对应的检查、源文件能否按顺序加载。每次推送都会自动运行，见 [`tests/`](tests/) 与 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

## 局限

程序只报告树违反了哪些原则，不评定句子的可接受度。

完整清单见 [`docs/LIMITS.md`](docs/LIMITS.md)。

## 引用

如在教学或研究中使用 Syntax Builder，请引用。每个正式版本都存档于 Zenodo，永久编号（DOI）为 [10.5281/zenodo.24735629](https://doi.org/10.5281/zenodo.24735629)，始终指向最新版本。仓库侧栏的 **Cite this repository** 按钮可生成 APA 与 BibTeX 格式，信息来自 [`CITATION.cff`](CITATION.cff)。

## 许可证

[MIT](LICENSE)。随附的字体（Inter、Fraunces、JetBrains Mono）采用 SIL 开源字体许可，见 [`css/fonts/`](css/fonts/)。

## 作者

Ziang Wang。问题、错误报告与术语指正，欢迎在 [Issues](https://github.com/Ziang-Wang58/Syntax-Builder/issues) 中提出。

语言学分析、判定规则与测试标准由作者制定；程序的大部分代码在 AI Agent 的协助下编写，全部受上述测试约束。
