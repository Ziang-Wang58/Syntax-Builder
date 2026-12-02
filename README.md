<p align="center">
  <a href="https://www.syntaxbuilder.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.webp">
      <img src="docs/assets/banner-light.webp" width="600" alt="Syntax Builder: build, check, visualize">
    </picture>
  </a>
</p>

<p align="center"><b>Draw syntax trees in the browser, check whether they violate the principles of a syntactic theory, and get an explanation.</b></p>

<p align="center">
  <a href="https://www.syntaxbuilder.com"><b>Try it online</b></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/TUTORIALS.md">Tutorials</a> ·
  <a href="examples/">Example trees</a> ·
  <a href="docs/LIMITS.md">Known limits</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/Ziang-Wang58/Syntax-Builder/actions/workflows/tests.yml"><img alt="Tests" src="https://github.com/Ziang-Wang58/Syntax-Builder/actions/workflows/tests.yml/badge.svg"></a>
  <a href="https://github.com/Ziang-Wang58/Syntax-Builder/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Ziang-Wang58/Syntax-Builder"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <a href="https://doi.org/10.5281/zenodo.24735629"><img alt="DOI" src="https://zenodo.org/badge/DOI/10.5281/zenodo.24735629.svg"></a>
  <img alt="Interface in English, Chinese, Spanish and Japanese" src="https://img.shields.io/badge/interface-EN%20%C2%B7%20%E4%B8%AD%E6%96%87%20%C2%B7%20ES%20%C2%B7%20%E6%97%A5%E6%9C%AC%E8%AA%9E-informational">
</p>

Syntax Builder is a tool for drawing syntax trees easily in a web page and
checking them against Government and Binding Theory. You build a syntax tree
from the bottom up with Merge and movement, and the program checks binding,
Case, government and islands, the Empty Category Principle, and more. When a
tree violates a principle of syntax, the program stars the node at fault and
names the principle in the panel.

Each check is a test on the structure of the tree (see [Testing](#testing)).

The program runs entirely in the browser, with nothing to install. To use it
offline, download the zip from Releases.

## Features

**Build.** Make a node, merge two, project a bar level, with the mouse or from
the keyboard. Movement leaves a trace or a copy, and the chain keeps one label
across all its members. You can also paste labeled brackets from a handout or
a paper to generate a tree quickly.

**Check.** Violations are starred on the tree, colored by principle, and
explained in a panel. The panel lists the phenomenon (a wh-island, say)
separately from the principles that account for it (Subjacency, the ECP).

**Teach.** Presentation mode replays a derivation step by step, with a caption
for each step and the current state of the string. Each violation is marked at
the step where it arises. Steps can follow the order of the Minimalist
Program, or the levels of Government and Binding Theory: D-structure, then
overt movement to S-structure, then LF. Menus and checks a course has not
covered yet can be hidden, and the whole setup exported as one file for
distribution.

**Share.** Export PNG, SVG or PDF, or labeled brackets for Word and LaTeX, or
a `forest` tree. The interface is in English, Chinese, Spanish and Japanese,
with each language's own established terms
([`docs/TERMINOLOGY.md`](docs/TERMINOLOGY.md)), and comes in twelve interface
skins.

<p align="center">
  <a href="docs/assets/demo-light.png">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/demo-dark.png">
      <img src="docs/assets/demo-light.png" width="720" alt="A tree for *Who did you ask why will read this novel?, with two bounding nodes marked in red, the intervening why in purple, and a panel listing Subjacency, the ECP and the wh-island">
    </picture>
  </a>
</p>

## Quick start

- **Online:** open [syntaxbuilder.com](https://www.syntaxbuilder.com).
- **Offline:** download the latest zip from
  [Releases](https://github.com/Ziang-Wang58/Syntax-Builder/releases), unzip
  it, and double-click `index.html`. Any modern browser can open it.
- **Try an example:** File → Open, then pick a tree from
  [`examples/`](examples/). See the Help menu for everything else.

## Tutorials

Two video tutorials in English, one on building trees and one on the
checks, are on the [Tutorials](docs/TUTORIALS.md) page.

## Checks

| Module | Checks |
|---|---|
| Binding | Conditions A, B and C, with two definitions of the local domain; NP-traces under Condition A; the PRO Theorem; strong and weak crossover; reconstruction (optional) |
| Case | The Case Filter, judged over the whole movement chain; adjacency as a parameter |
| Movement and locality | Subjacency, counted by bounding nodes or by barriers; the CED; the ECP with Relativized Minimality; islands identified by type (wh-island, complex NP, adjunct, sentential subject, coordinate structure, left branch, freezing); improper movement; the Head Movement Constraint; the doubly filled COMP filter and null operators; Beck effects at LF |
| Analysis | c-command, m-command, and the governing category of an anaphor or pronoun, shown on hover |

Some details are left as settings under File → Theory settings, which a
course or a speaker can adjust on the spot to match the language and analysis
being taught, for example which heads project A-bar specifiers, which nodes
count as bounding nodes, and which complementizers assign Case.

## Testing

Each principle is tested against a large number of example sentences. The
numbers below are as of version 0.9.1.

- **472 regression checks** on the decision engine.
- **287 example sentences**, written as labeled brackets. The program's own
  importer parses them, its own checker judges them, and the verdict has to
  match the asterisks in the source.
- **73 example trees**, loaded the way a saved file is loaded and judged by
  the same checker the app uses.
- **92 hand-drawn trees** kept as a baseline, so any change in their verdicts
  gets flagged.

The other test gates, thirteen in all, also check that the menus are wired to
the right checks and that the source files load in order. They run on every
push; see [`tests/`](tests/) and [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Limitations

The program reports which principles a tree violates. It does not rate how
acceptable the sentence is.

The full list is in [`docs/LIMITS.md`](docs/LIMITS.md).

## Cite

If you use Syntax Builder in teaching or research, please cite it. Every
release is archived on Zenodo under the DOI
[10.5281/zenodo.24735629](https://doi.org/10.5281/zenodo.24735629), which
always resolves to the newest one. The **Cite this repository** button in the
sidebar gives APA and BibTeX, from [`CITATION.cff`](CITATION.cff).

## License

[MIT](LICENSE). The bundled fonts (Inter, Fraunces, JetBrains Mono) are under
the SIL Open Font License; see [`css/fonts/`](css/fonts/).

## Author

Ziang Wang. Questions, bug reports and corrections to the terminology are
welcome in [Issues](https://github.com/Ziang-Wang58/Syntax-Builder/issues).

The linguistic analysis, the rules and the test criteria are the author's.
Most of the program's code was written with the help of an AI agent, and all
of it is held to the test suite above.
