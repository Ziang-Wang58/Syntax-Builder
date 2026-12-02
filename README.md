<p align="center">
  <a href="https://www.syntaxbuilder.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.webp">
      <img src="docs/assets/banner-light.webp" width="600" alt="Syntax Builder: build, check, visualize">
    </picture>
  </a>
</p>

<p align="center"><b>Draw syntax trees in the browser and see which principle a tree violates, and where.</b></p>

<p align="center">
  <a href="https://www.syntaxbuilder.com"><b>Try it online</b></a> ·
  <a href="#quick-start">Quick start</a> ·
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

<!--
  Demo GIF goes here once recorded:
  <p align="center">
    <img src="docs/assets/demo.gif" width="760"
         alt="Building a tree bottom up, seeing a Subjacency violation, replaying the derivation">
  </p>
-->

## What it is

Syntax Builder is a teaching tool for generative syntax. You build an X-bar
tree bottom up, by Merge and by movement, and the program checks it against
Government and Binding theory: binding, Case, government, Subjacency and
islands, the ECP. It reports which principle a tree violates and at which
node. It does not grade how acceptable a sentence is; that judgment stays
with the reader.

It is not a drawing program with checks added on. Every check is written as a
structural test on the tree and verified against worked examples from course
materials, and where the theory does not settle a question, the program says
so rather than guess.

It runs entirely in the browser. There is nothing to install, no account, and
nothing leaves your computer. A downloaded copy works offline.

## Features

**Build.** Make a node, merge two, project a bar level, with the mouse or from
the keyboard. Movement leaves a trace or a copy, and the chain keeps one label
across all its members. Paste labeled brackets from a handout and get a tree;
the importer builds what the brackets state and does not fill in analysis
that was not written.

**Check.** Violations are starred on the tree, colored by principle, and
explained in a panel that separates the phenomenon (a wh-island, say) from the
principles that account for it (Subjacency, the ECP). Hover a node to see what
it c-commands, or an anaphor to see its governing category.

**Teach.** Presentation mode replays a derivation step by step, with a caption
for each step, the string built so far, and each violation shown at the step
where it arises. Steps follow a Minimalist order, or GB levels: D-structure,
then overt movement to S-structure, then LF. Any menu or check a course has
not covered can be hidden, and the setup shared with a class as one file.

**Share.** Export PNG, SVG or PDF, or labeled brackets for Word and LaTeX, or
a `forest` tree. The interface is in English, Chinese, Spanish and Japanese,
with each language's own established terms
([`docs/TERMINOLOGY.md`](docs/TERMINOLOGY.md)), and comes in twelve skins.

## Quick start

- **Online:** open [syntaxbuilder.com](https://www.syntaxbuilder.com).
- **Offline:** download the latest zip from
  [Releases](https://github.com/Ziang-Wang58/Syntax-Builder/releases), unzip
  it, and double-click `index.html`. Any modern browser will do.
- **Try an example:** File → Open, then pick a tree from
  [`examples/`](examples/). The Help menu covers the rest.

## What it checks

| Module | Checks |
|---|---|
| Binding | Conditions A, B and C, with two definitions of the local domain; NP-traces under Condition A; the PRO Theorem; strong and weak crossover; reconstruction (optional) |
| Case | The Case Filter, judged over the whole movement chain; adjacency as a parameter |
| Movement and locality | Subjacency, counted by bounding nodes or by barriers; the CED; the ECP with Relativized Minimality; islands identified by type (wh-island, complex NP, adjunct, sentential subject, coordinate structure, left branch, freezing); improper movement; the Head Movement Constraint; the doubly filled COMP filter and null operators; Beck effects at LF |
| Analysis | c-command, m-command, and the governing category of an anaphor or pronoun, shown on hover |

Which heads project A-bar specifiers, which nodes are bounding nodes, which
complementizers assign Case: these are theory settings, so a course can set
them to the language and the analysis it teaches.

## How the checks are verified

Each principle is checked against the example sentences of the course
materials the program was built for. As of version 0.9.1:

- **472 regression checks** on the decision engine.
- **287 handout sentences** written as labeled brackets, parsed by the
  program's own importer, judged by its own checker, and required to agree
  with the source's asterisks.
- **73 example trees** loaded as saved documents and judged by the real
  checker.
- **A baseline of 92 hand-drawn trees** whose verdicts may not change without
  being noticed.

Thirteen gates in all, which also check the wiring between menus and checks,
the load order of the real files, and the contrast of every color in every
skin. They run on every push; see [`tests/`](tests/) and
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## What it does not decide

Some questions are not settled by the shape of a tree, and the program
declines to answer them rather than guess. For example:

- It reports what is violated, not how bad the result sounds: acceptability
  is not on the tree.
- Inside a complex NP, a relative clause and a noun complement are drawn
  alike; unless the tree marks a relative pronoun or a null operator, it says
  "complex NP" and does not choose.
- It judges the tree as drawn. Arguments about the order in which operations
  apply are about derivations, and it cannot make them.

The full list, written for instructors, is in
[`docs/LIMITS.md`](docs/LIMITS.md).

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
Much of the code was written with the help of an AI coding assistant, and all
of it is held to the test suite above.
