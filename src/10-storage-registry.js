  function storageKeysOfKind(kind) {
    var out = [];
    for (var si = 0; si < STORAGE_KEY_REGISTRY.length; si++) {
      if (STORAGE_KEY_REGISTRY[si].kind === kind) out.push(STORAGE_KEY_REGISTRY[si].key);
    }
    return out;
  }

  // TWO RESET GROUPS, because they answer different questions. Appearance is
  // what Preferences itself sets and can never change a judgement. Menu is
  // everything the top menus write, which DOES include the judgement switches —
  // that is the point of having it separate rather than widening the first one.
  // A key with reset null is never reset from here: the tree, and the lexicon
  // that belongs to Theory settings.
  function storageKeysForReset(group) {
    var out = [];
    for (var si = 0; si < STORAGE_KEY_REGISTRY.length; si++) {
      if (STORAGE_KEY_REGISTRY[si].reset === group) out.push(STORAGE_KEY_REGISTRY[si].key);
    }
    return out;
  }

  // RESTORES DEFAULTS BY REMOVING THE KEYS AND RELOADING, rather than by
  // calling each setter with its default value. Writing those defaults out a
  // second time would create a second source of truth for them, and the one in
  // the reset function is the one nobody would remember to update — the same
  // failure as a test harness carrying its own copy of a settings table.
  // Removing the keys makes the real loaders produce the defaults, so this
  // stays correct however the defaults change.
  //
  // The tree survives: it is written to its own key synchronously first, and
  // that key is not in the display set. The reload is skipped if the write
  // fails, because losing a tree to a preferences reset would be indefensible.
  function resetStoredPreferences(resetGroup) {
    var saved = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState()));
      saved = true;
    } catch (e) {}
    if (!saved && Object.keys(nodes).length > 0) {
      showNotice(t('prefs.reset.unsafe'));
      return;
    }
    suppressUnloadPrompt = true;
    var keys = storageKeysForReset(resetGroup);
    for (var ki = 0; ki < keys.length; ki++) {
      try { localStorage.removeItem(keys[ki]); } catch (e) {}
    }
    location.reload();
  }

  // ============================================================
  // CONSTANTS
  // ============================================================
  var LABEL_FONT_SIZE = 16;
  var WORD_FONT_SIZE = 16;
  var LABEL_LINE_HEIGHT = 20;
  var WORD_LINE_HEIGHT = 22;
  var LEAF_LABEL_TO_WORD = 6;
  var TRIANGLE_HEIGHT = 16;       // height of the triangle from apex to base
  var TRIANGLE_TOP_GAP = 4;       // gap between bottom of label and triangle apex
  var TRIANGLE_BOT_GAP = 8;       // gap between triangle base and top of word
  var TRIANGLE_PAD = 8;           // extra width on each side of word, beyond word width
  var TRIANGLE_NEIGHBOR_MARGIN = 18;  // extra reserved space on each side of a
                                      // triangle so neighbors don't crowd its sloped edges
  // Layout spacing — modifiable via View menu (Tree spacing). The default
  // values mirror the original constants so existing trees look identical
  // out of the box. User-tweaked values let the same tree feel taller +
  // narrower or shorter + wider without restructuring it.
  var SIBLING_GAP_DEFAULT = 28;
  var LEVEL_GAP_DEFAULT = 60;
  var SIBLING_GAP_MIN = 12, SIBLING_GAP_MAX = 96;
  var LEVEL_GAP_MIN   = 32, LEVEL_GAP_MAX   = 140;
  var SIBLING_GAP = SIBLING_GAP_DEFAULT;
  var LEVEL_GAP = LEVEL_GAP_DEFAULT;
  // Fixed branch geometry. The horizontal offset from a parent to each of
  // its children's labels is kept at a constant target (BRANCH_DX) so that
  // ALL branches share the same angle, regardless of how wide the subtree
  // below a child is. Children are only pushed farther apart than this
  // when their subtrees would otherwise overlap. This fixes two problems
  // with classic midpoint-centering on wide trees:
  //   (a) upper-level nodes were forced into very shallow, "bloated"
  //       branch angles, and
  //   (b) sibling levels with similar shape (e.g. successive D + big-XP)
  //       got visibly different angles because each depended on its own
  //       subtree width.
  // 0 (or large) tweaks the look; the slider in View > Tree spacing
  // exposes it.
  var BRANCH_DX_DEFAULT = 36;
  var BRANCH_DX_MIN = 16, BRANCH_DX_MAX = 120;
  var BRANCH_DX = BRANCH_DX_DEFAULT;
  // Extra breathing room inserted between two ADJACENT NON-LEAF subtrees
  // (i.e. where both siblings are themselves branching subtrees, not bare
  // leaves). This pulls apart big left/right subtrees — e.g. a clausal
  // subject CP next to a T' — so movement lines drawn between them have a
  // clear vertical corridor instead of cutting through packed nodes. Leaf
  // siblings are unaffected, so simple local branching stays compact.
  // 0 = off (pure contour packing).
  var SUBTREE_BREATHING_DEFAULT = 40;
  var SUBTREE_BREATHING_MIN = 0, SUBTREE_BREATHING_MAX = 200;
  var SUBTREE_BREATHING = SUBTREE_BREATHING_DEFAULT;
  var LINE_GAP_BELOW = 8;         // gap between bottom of parent label and start of branch line
  var LINE_GAP_ABOVE = 6;         // gap between end of branch line and top of child label
  var TREE_PADDING_X = 80;
  var TREE_PADDING_Y = 60;
  var STASH_X = 40;
  var STASH_Y_START = 60;
  var STASH_GAP = 18;        // gap between two stash boxes
  var STASH_BOX_PAD_X = 14;  // horizontal padding inside each stash box
  var STASH_BOX_PAD_Y = 12;  // vertical padding inside each stash box
  var STASH_BOX_RADIUS = 6;  // corner radius of stash box

