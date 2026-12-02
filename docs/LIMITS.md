# What Syntax Builder does not decide

Known limits, kept here for instructors rather than in the program: a student
who meets one of these in class is better served by a teacher who has read
this list than by a panel in the help. Each is a decision or an open question,
not a bug to be patched.

Where a question is not settled by the shape of a tree, the program either
says less, choosing a statement that is true either way, or declines to
answer. It does not guess.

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
  judgment is not on the tree.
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
  genitive the course analyzes two ways.
- **Bracket export is lossy.** Triangles, collapsed constituents and head
  marks have no place in bracket notation and do not survive a round trip
  through it. Save as JSON to keep them.
