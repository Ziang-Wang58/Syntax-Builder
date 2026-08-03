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
- NP-traces subject to Condition A; A- and A-bar movement told apart by landing site
- The PRO Theorem (PRO must be ungoverned), switched independently of A/B/C
- Directionality on head movement; one label per movement chain
- A labelled-bracket importer: lines from a handout can be pasted in as trees

The engine is verified example by example against Victor Pan, *Syntax – Principles
& Parameters / Government & Binding Theory*, Lecture 6.

---

## Layout

```
syntax_builder.html     the program itself (single file, ~830 KB)
CLAUDE.md               project context for AI assistants
docs/技术规范.md         theory commitments, architecture, pitfalls — read first
tests/                  five pre-delivery checks + two test suites
examples/               trees for the lecture examples (.json, load via File → Open)
```

## Before changing anything

**AI assistants (Claude Code and the like) read `CLAUDE.md`** — the condensed
version, kept to what causes mistakes if skipped. Read it at the start of every
session.

**Anyone taking the project over reads `docs/技术规范.md`** (in Chinese), in
particular:

| Section | Contents |
|---|---|
| §0 | Working conventions, version numbering |
| §0b | Standards of judgement — internalise these |
| §2 | Theory commitments — hold to these when changing features |
| §5 / §5b | Pitfalls already hit; configurable systems and test assets |
| §6 | Current state and what comes next |
| §7 | The checks that must pass before delivery |

## Workflow

```bash
cd tests
node run-all.js         # five checks + 148 regression + 202 corpus
```

`run-all.js` works on Windows, macOS and Linux (`run-all.sh` is macOS/Linux only).
To check a different file: `node run-all.js path/to/file.html`

**If any gate fails, do not deliver that build.** The checks have themselves been
run against deliberately broken files to confirm they catch what they claim to.

- **Syntax** — `check_syntax.js`: does the script block parse
- **Scope** — `check_refs.js`: identifiers called but declared in no scope
- **Order** — `check_order.js`: function declarations inside bare blocks
- **i18n** — `check_i18n.js`: keys passed to `t()` that do not exist; asymmetry
  between the two languages
- **Integrity** — `check_integrity.js`: document structure damaged by an edit script
- **Regression** — `regress.js`: the binding and government engine, against the
  lecture text throughout
- **Corpus** — `corpus.js`: lecture examples written as full brackets, parsed by
  **the program's own importer** and judged by **its own checker**, asserting
  agreement with the lecture's own asterisks

If you change an engine signature, update the `new Function` parameter lists in
both test suites (see §5b).

## Versions

The version number and change log live in `syntax_builder.html`, in
`console.log('[Merge] build …')`.

Whether to increment the integer or add a letter suffix is settled by one
question (§0): **would this change alter the verdict or the appearance of an
existing tree?**

Before the repository existed, the version number was in the filename
(`syntax_builder_210a.html`). Git now keeps the history, so the filename is fixed
at `syntax_builder.html`; the change log in `console.log` is unaffected.

## Environment

- Running it: any modern browser. Nothing to install, no network needed.
- Running the tests: Node.js (the scripts slice functions out of the HTML and
  execute them in Node)
- LaTeX / forest changes must be compiled to an actual figure before delivery

## To do

See `docs/技术规范.md` §6. Still outstanding from Lecture 6:

1. §4 A-bar variables under a Condition C-type constraint (strong crossover) —
   cheapest to add, and it completes the lecture's typology table
1b. Lecture 7 (A-bar movement), scoped: improper movement [A…A'…A], the doubly
   filled COMP filter, null operator `Op`. All structural, none needing a lexicon
2. §2.4 Long-distance anaphora, the SE / SELF typology (`ziji` vs `ta-ziji`) —
   the greatest cross-linguistic value
3. §2.2 Chomsky (1986) on a domain in which the binding conditions *could* be
   satisfied, as a third locality definition
4. §3.2 Types of control (subject control, object control and so on) — needs a
   lexicon of control verbs
