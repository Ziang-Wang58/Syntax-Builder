[English](README.md) · [简体中文](README.zh-CN.md)

# Syntax Builder

A tool for drawing and analysing syntactic trees. A single file, no dependencies,
entirely client-side: open the HTML in any browser and it runs.

---

## Not a drawing program

The point of this program is **conformity to the theory**. Every change starts
from a theoretical justification rather than from what happens to feel
convenient. What it currently decides:

- Binding Conditions A / B / C
- A full governing-category engine: m-command, governor eligibility, Minimality,
  CP barriers, specifier-subject identification
- Two locality definitions, switchable (minimal clause / governing category),
  driving the visualisation and the verdict together
- NP-traces subject to Condition A; a trace takes its type, and its antecedent,
  from the next member up its chain
- The PRO Theorem (PRO must be ungoverned), switched independently of A/B/C
- Improper movement: a chain that reaches an A-bar position cannot move back
  into an A-position. Which heads project an A-bar specifier is a theory setting
- The doubly filled COMP filter, and the null operator `Op` that answers it
- Directionality on head movement; one label per movement chain
- A labelled-bracket importer: lines from a handout can be pasted in as trees,
  with elided bar levels and lost subscripts offered back as one-click rewrites

The engine is verified example by example against the course materials it was
built for.

## Interface

- **Four languages** — English, 中文, Español, 日本語. The linguistic terms follow
  each tradition rather than being translated from the English by sense:
  mando-c and c統御, subyacencia and 下接の条件, Principio de la Categoría Vacía
  and 空範疇原理. Every rendering, with its published source, is in
  [`docs/TERMINOLOGY.md`](docs/TERMINOLOGY.md) — **corrections welcome**, since
  looking a term up is not the same as knowing it is the form most current in
  the field
- **Twelve skins**, differing in more than colour: corner radius, rule weight,
  shadow, label weight, chrome typeface, canvas ground, how a selected control
  looks and how fast a control answers are all per-skin. A gate requires a skin
  calling itself a style to differ from the default on at least five of nine
  such properties, and holds each one to its own signature — the capsule on
  Y2K, the hard offset shadow on Brutalist, the layered greys on Console
- Every colour in every skin is computed against its own canvas rather than
  chosen by eye, and re-derived by a gate: body text, accent, link and the six
  node colours a reader can apply all clear the reading threshold on all twelve

---

## Layout

```
syntax_builder.html     the program itself (single file, ~1.4 MB)
tests/                  eleven pre-delivery gates (run-all.js runs them all)
examples/               trees for the worked examples (.json, load via File → Open)
```

## Before changing anything

The program is the specification. Read `syntax_builder.html` — every judgement
carries a comment saying which part of the course material it implements and
why it is drawn that way.

Then read [`CHANGELOG.md`](CHANGELOG.md). It holds 233 builds of reasoning:
which alternative was rejected and on what grounds, which bug survived four
builds and what finally caught it, which conclusion turned out to be wrong and
how. **It is not optional** — the project is built across many sessions, and
that log is how the reasoning survives between them. It lived inside the HTML
until v264, where it had grown to a fifth of the file.

Then read `tests/`. The gates are the other half of the specification: they say
what must remain true, and several of them exist because something once shipped
broken in exactly that way.

The maintainer keeps further working notes — the full technical spec, a list of
deferred work, the conventions an assistant works under — which are not part of
this repository.

## Workflow

```bash
cd tests
node run-all.js         # eleven gates: 324 regression + 253 corpus + 355 wiring + 73 example trees
```

`run-all.js` works on Windows, macOS and Linux (`run-all.sh` is macOS/Linux only).
To check a different file: `node run-all.js path/to/file.html`

**If any gate fails, do not deliver that build.** The checks have themselves been
run against deliberately broken files to confirm they catch what they claim to.

- **Syntax** — `check_syntax.js`: does the script block parse
- **Scope** — `check_refs.js`: identifiers called but declared in no scope
- **Order** — `check_order.js`: function declarations inside bare blocks
- **i18n** — `check_i18n.js`: keys passed to `t()` that do not exist; asymmetry
  between the four languages
- **Integrity** — `check_integrity.js`: document structure damaged by an edit script
- **Regression** — `regress.js`: the binding and government engine, against the
  course handout throughout
- **Corpus** — `corpus.js`: worked examples written as full brackets, parsed by
  **the program's own importer** and judged by **its own checker**, asserting
  agreement with the handout's own asterisks

If you add or rename an engine function, update the function lists in all three
harnesses (see §5b).

## Versions

The version number and change log live in `syntax_builder.html`, in
`console.log('[Syntax Builder] build …')`.

Whether to increment the integer or add a letter suffix is settled by one
question (§0): **would this change alter the verdict or the appearance of an
existing tree?**

The filename in the repository is fixed at `syntax_builder.html`, since git
keeps the history and the test runner defaults to that path. **A copy handed to
someone carries the version** (`syntax_builder_v263e.html`, and likewise for an
archive of the repository): browsers save same-named downloads as `(1)`, `(2)`,
`(3)`, and a reader then cannot tell which build is which.

## Environment

- Running it: any modern browser. Nothing to install, no network needed.
- Running the tests: Node.js (the scripts slice functions out of the HTML and
  execute them in Node)
- LaTeX / forest changes must be compiled to an actual figure before delivery

## To do


**Done since**: the whole of locality — Subjacency and bounding nodes, the five
island types, the CED, the ECP over both A-bar and A-movement, the Head Movement
Constraint, and the intervention half of Relativized Minimality.

Still outstanding:

1. A-bar variables under a Condition C-type constraint (strong crossover) —
   cheapest to add, and it completes the typology of nominal expressions
2. Long-distance anaphora, the SE / SELF typology (`ziji` vs `ta-ziji`) — the
   greatest cross-linguistic value
3. Chomsky (1986) on a domain in which the binding conditions *could* be
   satisfied, as a third locality definition
4. Types of control (subject control, object control and so on) — needs a
   lexicon of control verbs
