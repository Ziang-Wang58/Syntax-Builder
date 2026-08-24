  // Run all binding-condition checks over the current tree. Returns a list of
  // violations: { nodeId, condition: 'A'|'B'|'C', reason: <i18n key>, binderId? }
  function checkBindingConditions() {
    var violations = [];
    var keys = Object.keys(nodes);
    for (var i = 0; i < keys.length; i++) {
      var n = nodes[keys[i]];
      if (!n) continue;
      // Traces are checked BEFORE the nominal-type filter below. A trace is
      // never annotated by the user — it is created by movement — but an
      // NP-trace is [+anaphoric, −pronominal] by virtue of what it is
      // by virtue of what it is, so its status does not depend on annotation.
      if (n.isTrace) {
        if (!bindingCheckEnabled) continue;
        // An NP-trace patterns as an anaphor and must be bound in its
        // governing category: passivisation and
        // raising satisfy this, (31b) super-raising does not, because the
        // trace's governing category is the embedded clause, whose subject is
        // the expletive. A'-traces are variables and are left alone here.
        if (movementKindOf(n.id) !== 'A') continue;
        var gcT = bindingDomainId(n.id);
        if (gcT !== null && !findChainAntecedent(n.id, gcT)) {
          violations.push({ nodeId: n.id, condition: 'A', reason: 'binding.violation.trace' });
        }
        continue;
      }
      // PRO belongs on the same tier as a trace, and for the same reason: it
      // is an empty category, identified by what it IS rather than by an
      // annotation, so it is recognised here rather than filtered out by the
      // nominal-type test below.
      //
      // PRO Theorem: PRO must be ungoverned. The verdict is
      // stated as the theorem itself rather than derived on screen from the
      // conflicting demands of [+anaphoric, +pronominal]; the derivation
      // belongs in the classroom.
      //
      // Under the SIMPLE minimal-clause definition there is no notion of
      // government, and therefore no PRO Theorem to state: that domain is
      // computed from clause boundaries alone and every position has one.
      // Applying Conditions A and B to PRO there would star every PRO in every
      // tree, well-formed control structures included, reporting a limitation
      // of the definition as a fault in the user's analysis. PRO is left
      // unchecked in that mode, and the legend says why.
      if (isProNode(n)) {
        if (proTheoremCheckEnabled && bindingDomainMode === 'gc') {
          var govPro = governorOf(n.id);
          if (govPro !== null) {
            violations.push({ nodeId: n.id, condition: 'PRO',
                              reason: 'binding.violation.pro', governorId: govPro });
          }
        }
        continue;
      }
      if (!bindingCheckEnabled) continue;
      if (!n.nominalType) continue;              // only user-typed nominals
      // A node needs a referential index to have binding relations. An
      // untyped-but-indexed or typed-but-unindexed node: only flag the case
      // that is meaningful. Anaphors/pronouns without an index can't be
      // evaluated (no coindexation to check), so skip silently.
      if (!n.refIndex) continue;

      if (n.nominalType === 'anaphor') {
        // Condition A: must be bound in its governing category. An UNGOVERNED
        // position has no GC → Condition A is vacuously satisfied (this is the
        // logic the PRO Theorem builds on), so we only check when a GC exists.
        var gcA = bindingDomainId(n.id);
        if (gcA !== null) {
          var binderA = findCoindexedCCommander(n.id, gcA);
          if (!binderA) {
            violations.push({ nodeId: n.id, condition: 'A', reason: 'binding.violation.A' });
          }
        }
      } else if (n.nominalType === 'pronoun') {
        // Condition B: must be free in its governing category. No GC → free
        // vacuously, nothing to check.
        var gcB = bindingDomainId(n.id);
        if (gcB !== null) {
          var binderB = findCoindexedCCommander(n.id, gcB);
          if (binderB) {
            violations.push({ nodeId: n.id, condition: 'B', reason: 'binding.violation.B', binderId: binderB });
          }
        }
      } else if (n.nominalType === 'r-expression') {
        // Condition C: must be free everywhere (check whole tree).
        var rootC = getRoot(n.id);
        var domainC = rootC ? rootC.id : null;
        var binderC = findCoindexedCCommander(n.id, domainC);
        if (binderC) {
          violations.push({ nodeId: n.id, condition: 'C', reason: 'binding.violation.C', binderId: binderC });
        }
      }
    }
    return violations;
  }

