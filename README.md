[English](README.md) · [简体中文](README.zh-CN.md)

# Syntax Builder

A tool for drawing and analysing syntactic trees. No dependencies, no build step,
entirely client-side: open `index.html` in any browser and it runs.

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
- The Case Filter: an overt nominal must be governed by a Case assigner (V, P,
  and the complementizers a theory setting names), or stand as the subject of
  a finite clause; a moved nominal is judged as a chain, so a wh-phrase has
  the Case of its base position. In a Case menu of its own. Adjacency is a parameter with a switch
  of its own. Theta roles are
  not judged; the node menu shows the argument position a phrase stands in
- Improper movement: a chain that reaches an A-bar position cannot move back
  into an A-position. Which heads project an A-bar specifier is a theory setting
- The doubly filled COMP filter, and the null operator `Op` that answers it
- Directionality on head movement; one label per movement chain
- A labelled-bracket importer: lines from a handout can be pasted in as trees,
  with elided bar levels and lost subscripts offered back as one-click rewrites

The engine is verified example by example against the course materials it was
built for.

## What it does not decide

Known limits, kept here for instructors rather than in the program: a student
who meets one of these in class is better served by a teacher who has read
this list than by a panel in the help. Each is a decision or an open question,
not a bug to be patched.

- **CP drawn without a C′ level.** Written `[CP that [TP …]]`, with the bar
  level left out, the complementizer is read as filling the specifier. A
  movement into that CP is then reported as having no landing site, when what
  is missing is an intermediate trace. The verdict is right; the wording is
  not. Draw the C′.
- **An empty T counts as finite.** A T with no word is treated as finite
  unless its word is in the non-finite T list in the theory settings. To show
  a non-finite clause, give T a word from that list, such as *to*.
- **Relative clause or noun complement.** Inside a complex NP the two are
  drawn alike; the difference is a fact about meaning, not shape. Unless a
  relative pronoun or a null operator stands in the specifier, the program
  reports a complex NP and does not say which kind.
- **Subjacency over-reports two extractions.** Extraction of an ECM subject
  crosses two TPs with no CP to stop in, and extraction from an object NP
  crosses NP and TP. The bounding-node count flags both, though both are
  grammatical in English. To judge such sentences by domains rather than by
  count, turn Subjacency off and keep the CED on.
- **Topicalization drawn as adjunction to IP.** A phrase adjoined to IP, as
  `[IP DP [IP …]]`, is read as an A-position: its trace is judged as an
  NP-trace and the A-bar checks pass it by. Which notation the program should
  read this as is not settled.
- **Reconstruction only rescues.** With reconstruction on, an anaphor or
  NP-trace satisfies Condition A at any position of its chain. The program
  does not go looking for Condition B or C violations at reconstruction
  sites, and it does not model the theta criterion, so a sentence ruled out
  on those grounds may pass.
- **Representations, not derivations.** The checks judge the tree as drawn.
  An argument of the form "if X moves first, Y has nowhere to go" is about
  the order of operations, and the program cannot make it.
- **What is violated, not how bad.** The program reports which constraints a
  tree breaks and where. It does not grade acceptability, because that
  judgement is not on the tree.
- **M-command of a maximal projection is not shown.** Heads and bar levels
  can be probed. For XP the definition is stated differently in different
  places, so the program declines rather than picks one.
- **A raising verb with a bare TP reads as ECM.** Whether a verb assigns Case
  is a fact about the verb, not about the shape; `seems [TP John to have
  arrived]` looks to the tree exactly like `expect [TP John to come]` and
  passes the Case Filter. Draw the raising chain and the trace is exempt.
- **Small-clause subjects.** By the Minimality the course states, the head of
  `[AP John intelligent]` governs its subject and the matrix verb does not,
  so the program finds the subject without Case where the course accepts the
  sentence. Which Minimality to use here is an open question, not a bug.
- **The starred adjacency strings have no tree.** `*makes frequently
  mistakes` is verb, adverb, object; in a binary X-bar tree the object is
  the sister of the verb and nothing fits between them, which is the point
  of the example. The adjacency check reads the string and speaks on trees
  that can be drawn: a verb raised to T is no longer beside its object, and
  an adverb can adjoin to the TP an ECM verb takes.
- **Possessors are not judged.** A nominal inside a nominal is left alone:
  the NP under D shares the Case of its DP, and a possessor in Spec-DP is a
  genitive the course analyses two ways.
- **Bracket export is lossy.** Triangles, collapsed constituents and head
  marks have no place in bracket notation and do not survive a round trip
  through it. Save as JSON to keep them.

## Interface

- **Step through a folder**: Ctrl+← and Ctrl+→ (⌘ on a Mac) open the previous
  and the next tree file in a folder you point at once, in natural order.
  Needs the directory picker, so Chrome or Edge.
- **Whole-tree rewrites** in the Edit menu, for a handout or an exercise: rename
  I to T (or back) across the tree, switch bar marks and zero marks between
  the notations, clear the annotations you tick, renumber indices in reading
  order. Each is one undo step and changes no verdict.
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
index.html              the page: its markup, and the list of files it loads
css/app.css             every style
src/                    the program, 55 files loaded in the order index.html gives
src/engine/             the decision engine: binding, government, locality, islands
tests/                  thirteen pre-delivery gates (run-all.js runs them all)
examples/               trees for the worked examples (.json, load via File → Open)
corpus-trees/           92 trees drawn while working through a course, kept as a
                        baseline: not a claim about what is right, a record of
                        what this engine says today
```

Plain `<script src>` tags sharing one global scope — no modules, no bundler. ES
modules do not work under `file://`, which would break the promise that matters
most here: unzip it, double-click it, it runs. A concatenating build was
considered and rejected: the product would have to be committed for the deploy,
so every commit would carry a regenerated 1.2 MB file and cancel the readable
diff that is the point of splitting at all.

## Before changing anything

The program is the specification. Read `src/` — every judgement carries a
comment saying which part of the course material it implements and why it is
drawn that way. Start from the file list in `index.html`; the names say what
each piece is.

Then read [`CHANGELOG.md`](CHANGELOG.md). It holds 290 builds of reasoning:
which alternative was rejected and on what grounds, which bug survived four
builds and what finally caught it, which conclusion turned out to be wrong and
how. **It is not optional** — the project is built across many sessions, and
that log is how the reasoning survives between them. It lived inside the program
until v264, where it had grown to a fifth of it.

Then read `tests/`. The gates are the other half of the specification: they say
what must remain true, and several of them exist because something once shipped
broken in exactly that way.

The maintainer keeps further working notes — the full technical spec, a list of
deferred work, the conventions an assistant works under — which are not part of
this repository.

## Workflow

```bash
cd tests
node run-all.js         # thirteen gates: 411 regression + 260 corpus + 413 wiring
                        # + 73 example trees + 92 baseline trees
```

`run-all.js` works on Windows, macOS and Linux (`run-all.sh` is macOS/Linux only).
To check a copy elsewhere: `node run-all.js path/to/index.html`

**If any gate fails, do not deliver that build.** The checks have themselves been
run against deliberately broken files to confirm they catch what they claim to.

- **Syntax** — `check_syntax.js`: does every file parse, each named on its own
- **Scope** — `check_refs.js`: identifiers called but declared in no scope
- **Order** — `check_order.js`: function declarations inside bare blocks
- **i18n** — `check_i18n.js`: keys passed to `t()` that do not exist; asymmetry
  between the four languages
- **Integrity** — `check_integrity.js`: document structure damaged by an edit
  script; a file `index.html` names but which is missing, or a file under `src/`
  that nothing loads
- **Load order** — `check_loadorder.js`: executes the real files in the real
  order under jsdom. Function declarations hoist within a script block and not
  across script tags, so a call to something declared in a later file works in
  every gate that reads the reassembled source and throws in the browser. This
  is the one gate that can see it
- **Regression** — `regress.js`: the binding and government engine, against the
  course handout throughout
- **Corpus** — `corpus.js`: worked examples written as full brackets, parsed by
  **the program's own importer** and judged by **its own checker**, asserting
  agreement with the handout's own asterisks
- **Wiring** — `check_wiring.js`: the call sites. An engine that is right is not
  yet an engine that is connected
- **Example trees** — `check_examples.js`: the trees in `examples/`, loaded the
  way a saved document is loaded and judged by the real checker
- **Rich text** — `check_richtext.js`: the one gate that RUNS the code, against a
  real DOM. Needs `jsdom`, and says so when skipping rather than passing quietly
- **Colour arithmetic** — `check_domainshade.js`: every skin's colours re-derived
  against its own canvas
- **Baseline** — `check_corpus_trees.js`: 92 real trees against a recorded
  baseline. It cannot say a verdict is right; it says loudly when one has changed

If you add or rename an engine function, update the function lists in all three
harnesses (see §5b).

## Versions

The version number and change log live in `src/01-state.js`, in
`console.log('[Syntax Builder] build …')`; `BUILD_VERSION` is in
`src/07-i18n-runtime.js`, and a gate keeps the two in step.

Whether to increment the integer or add a letter suffix is settled by one
question (§0): **would this change alter the verdict or the appearance of an
existing tree?**

The entry point in the repository is fixed at `index.html`, since git keeps the
history and the test runner defaults to that path. **An archive handed to
someone carries the version** (`Syntax_Builder_v276.zip`): browsers save
same-named downloads as `(1)`, `(2)`, `(3)`, and a reader then cannot tell which
build is which.

## Environment

- Running it: any modern browser. Nothing to install, no network needed.
- Running the tests: Node.js. The scripts reassemble the source into one document
  and slice functions out of it, then execute them in Node. Two gates need
  `jsdom` — `npm i`
- LaTeX / forest changes must be compiled to an actual figure before delivery

## To do


**Done since**: the whole of locality — Subjacency and bounding nodes, the five
island types, the CED, the ECP over both A-bar and A-movement, the Head Movement
Constraint, and the intervention half of Relativized Minimality; and strong
crossover, which puts A-bar variables under a Condition C-type constraint.

Still outstanding:

1. Long-distance anaphora, the SE / SELF typology (`ziji` vs `ta-ziji`) — the
   greatest cross-linguistic value
2. Chomsky (1986) on a domain in which the binding conditions *could* be
   satisfied, as a third locality definition
3. Types of control (subject control, object control and so on) — needs a
   lexicon of control verbs
