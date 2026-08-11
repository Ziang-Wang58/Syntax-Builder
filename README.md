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
syntax_builder.html     the program itself (single file, ~1.2 MB)
tests/                  eleven pre-delivery gates (run-all.js runs them all)
examples/               trees for the worked examples (.json, load via File → Open)
```

## Before changing anything

The program is the specification. Read `syntax_builder.html` — every judgement
carries a comment saying which part of the course material it implements and
why it is drawn that way, and the `console.log` at the top is a change log
going back to the first build.

Then read `tests/`. The gates are the other half of the specification: they say
what must remain true, and several of them exist because something once shipped
broken in exactly that way.

The maintainer keeps further working notes — the full technical spec, a list of
deferred work, the conventions an assistant works under — which are not part of
this repository.

## Workflow

```bash
cd tests
node run-all.js         # eleven gates: 322 regression + 253 corpus + 298 wiring + 73 example trees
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
someone carries the version** (`syntax_builder_v254.html`, and likewise for an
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
