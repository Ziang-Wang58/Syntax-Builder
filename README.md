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

---

## Layout

```
syntax_builder.html     the program itself (single file, ~830 KB)
CLAUDE.md               project context for AI assistants
docs/技术规范.md         theory commitments, architecture, pitfalls — read first
tests/                  five pre-delivery checks + two test suites
examples/               trees for the worked examples (.json, load via File → Open)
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
node run-all.js         # five checks + 224 regression + 202 corpus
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
  course handout throughout
- **Corpus** — `corpus.js`: worked examples written as full brackets, parsed by
  **the program's own importer** and judged by **its own checker**, asserting
  agreement with the handout's own asterisks

If you change an engine signature, update the `new Function` parameter lists in
both test suites (see §5b).

## Versions

The version number and change log live in `syntax_builder.html`, in
`console.log('[Syntax Builder] build …')`.

Whether to increment the integer or add a letter suffix is settled by one
question (§0): **would this change alter the verdict or the appearance of an
existing tree?**

The filename in the repository is fixed at `syntax_builder.html`, since git
keeps the history and the test runner defaults to that path. **A copy handed to
someone carries the version** (`syntax_builder_v235.html`, and likewise for an
archive of the repository): browsers save same-named downloads as `(1)`, `(2)`,
`(3)`, and a reader then cannot tell which build is which.

## Environment

- Running it: any modern browser. Nothing to install, no network needed.
- Running the tests: Node.js (the scripts slice functions out of the HTML and
  execute them in Node)
- LaTeX / forest changes must be compiled to an actual figure before delivery

## To do

See `docs/技术规范.md` §6. Still outstanding:

1. A-bar variables under a Condition C-type constraint (strong crossover) —
   cheapest to add, and it completes the typology of nominal expressions
2. Locality: Subjacency and bounding nodes, the islands, the ECP. All
   structural, and the Movement menu is where they go
3. Long-distance anaphora, the SE / SELF typology (`ziji` vs `ta-ziji`) — the
   greatest cross-linguistic value
4. Chomsky (1986) on a domain in which the binding conditions *could* be
   satisfied, as a third locality definition
5. Types of control (subject control, object control and so on) — needs a
   lexicon of control verbs
