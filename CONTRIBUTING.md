# Contributing to Syntax Builder

Bug reports, theory questions and corrections are welcome in
[Issues](https://github.com/Ziang-Wang58/Syntax-Builder/issues). A report is most useful with the tree attached
(File → Save gives a `.json` file) and a sentence on what the program said
and what you expected it to say.

This file is for anyone reading or changing the code.

## The program is a set of theoretical commitments

The point of this program is **conformity to the theory**. Every change starts
from a theoretical justification rather than from what happens to feel
convenient, and every check is verified against the example sentences of the
course materials it was built for. Where the theory does not settle a question,
the program says less or declines to answer; see
[`docs/LIMITS.md`](docs/LIMITS.md).

## Layout

```
index.html              the page: its markup, and the list of files it loads
css/app.css             every style
css/fonts/              the interface fonts and their licenses (SIL OFL)
src/                    the program, 59 files loaded in the order index.html gives
src/engine/             the decision engine: binding, government, locality, islands
tests/                  thirteen gates (run-all.js runs them all)
examples/               trees for the worked examples (.json, load via File → Open)
corpus-trees/           92 trees drawn while working through a course, kept as a
                        baseline: not a claim about what is right, a record of
                        what this engine says today
docs/                   the known limits, and the terminology in four languages
```

Plain `<script src>` tags sharing one global scope: no modules, no bundler. ES
modules do not work under `file://`, which would break the promise that matters
most here: unzip it, double-click it, it runs. A concatenating build was
considered and rejected: the product would have to be committed for the deploy,
so every commit would carry a regenerated 1.2 MB file and cancel the readable
diff that is the point of splitting at all. The code is ES5 throughout, on
purpose.

Because every file shares one global scope, a new top-level name must not
collide with a property `window` already has.

## Before changing anything

The program is the specification. Read `src/`: every judgment carries a
comment saying what it implements and why it is drawn that way. Start from the
file list in `index.html`; the names say what each piece is.

Then read `tests/`. The gates are the other half of the specification: they say
what must remain true, and several of them exist because something once shipped
broken in exactly that way.

## Running the tests

```bash
npm install            # jsdom, needed by two gates
cd tests
node run-all.js        # thirteen gates
```

`run-all.js` works on Windows, macOS and Linux. To check a copy elsewhere:
`node run-all.js path/to/index.html`. The same suite runs on every push
through GitHub Actions.

**If any gate fails, the build is not ready.** The checks have themselves been
run against deliberately broken files to confirm they catch what they claim to.

| Gate | Script | What it guards |
|---|---|---|
| Syntax | `check_syntax.js` | Every file parses, each named on its own |
| Scope | `check_refs.js` | Identifiers called but declared in no scope |
| Order | `check_order.js` | Function declarations inside bare blocks |
| i18n | `check_i18n.js` | Keys passed to `t()` that do not exist; asymmetry between the four languages |
| Integrity | `check_integrity.js` | Document structure damaged by an edit script; a file `index.html` names but which is missing, or a file under `src/` that nothing loads |
| Load order | `check_loadorder.js` | Executes the real files in the real order under jsdom. Function declarations hoist within a script and not across script tags, so this is the one gate that can see a call into a file loaded later |
| Regression | `regress.js` | The binding, Case, government and locality engine, against the course materials (472 checks as of 0.9.1) |
| Corpus | `corpus.js` | Worked examples written as brackets, parsed by **the program's own importer** and judged by **its own checker**, asserting agreement with the source's asterisks (287) |
| Wiring | `check_wiring.js` | The call sites: an engine that is right is not yet an engine that is connected |
| Example trees | `check_examples.js` | The trees in `examples/`, loaded the way a saved document is loaded and judged by the real checker (73) |
| Rich text | `check_richtext.js` | Runs the rich-text code against a real DOM. Needs `jsdom`, and says so when skipping rather than passing quietly |
| Color arithmetic | `check_domainshade.js` | Every skin's colors re-derived against its own canvas |
| Baseline | `check_corpus_trees.js` | 92 real trees against a recorded baseline. It cannot say a verdict is right; it says loudly when one has changed |

If you add or rename an engine function, update the function lists in the
three harnesses that slice functions out of the source: `regress.js`,
`corpus.js` and `check_examples.js`.

## Versions

There are two numbers. The **release number** (`0.9.1`) is the one for
readers: GitHub Releases, the citation and the archived DOI carry it, and it
follows semantic versioning (a new check or module raises the minor number, a
fix alone raises the patch number). It is `RELEASE_VERSION` in
`src/07-i18n-runtime.js`. The **build number** (`v297c`) counts deliveries
and moves far more often. `CITATION.cff` carries both as `0.9.1+297c`, and
Help shows both.

The build number lives in `src/01-state.js`, in
`console.log('[Syntax Builder] build …')`, so the browser console always says
which build is running; `BUILD_VERSION` is in `src/07-i18n-runtime.js`, and a
gate keeps the two, and `CITATION.cff`, in step.

Whether to increment the integer or add a letter suffix is settled by one
question: **would this change alter the verdict or the appearance of an
existing tree?** If so, the integer goes up; a fix, a wording change or a
change to the tests alone takes a letter.

The entry point in the repository is fixed at `index.html`. An archive handed
to someone carries the version (`Syntax_Builder_v297c.zip`), since browsers
save same-named downloads as `(1)`, `(2)`, `(3)` and a reader then cannot tell
which build is which.

## Environment

- Running it: any modern browser. Nothing to install, no network needed.
- Running the tests: Node.js. The scripts reassemble the source into one
  document and slice functions out of it, then execute them in Node.
- LaTeX and forest output must be compiled to an actual figure before a change
  to it is delivered.
