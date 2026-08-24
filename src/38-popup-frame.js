  // ============================================================
  // POPUPS
  // ============================================================
  function closeActivePopup() {
    if (activePopup) {
      var onClose = activePopup._onClose;
      var onCloseFinalize = activePopup._onCloseFinalize;
      activePopup.remove();
      activePopup = null;
      richEditFocusedEl = null;
      setFormatBarEnabled(false);
      if (onClose) onClose();
      if (onCloseFinalize) onCloseFinalize();
    }
  }

  // Position a popup near (clientX, clientY) but never let it overflow either
  // the canvas region or the viewport. If the popup is taller than the
  // available height, cap it with a scrollable max-height.
  //
  // Caller may pass an expected width to use as the placement budget; the
  // actual width is read from getBoundingClientRect after the popup is in the
  // DOM, so it's still accurate even if the popup turned out larger/smaller
  // than expected.
  // A CONFIRMATION ANCHORED TO THE THING IT IS ABOUT, rather than a system
  // dialog. confirm() stops the world, appears in the middle of the screen far
  // from the node in question, and cannot say WHICH node it means — the reader
  // has to remember what they just clicked. A bubble beside the node says it by
  // pointing.
  //
  // The cost is that this is asynchronous where confirm() was not, so any
  // caller has to be split into an asker and a doer. That split is worth making
  // explicit rather than hiding behind a promise, because the doer is the part
  // that must remain callable on its own.
  //
  // Anchors on the node's own hit rectangle, so it follows zoom, scroll and the
  // holding area without knowing anything about them. If the node cannot be
  // found on screen the bubble is centred on the canvas instead of not
  // appearing — a destructive action must never proceed unasked.
  // THE BUBBLE SHELL. Placement, the tail and its flipping are the same problem
  // whichever bubble is being shown, so they live here once. anchorEl may be
  // any element on screen; when it is missing the bubble is centred and the
  // tail is suppressed, because a tail pointing at nothing is worse than none.
  function openBubble(anchorEl, innerHTML) {
    closeActivePopup();
    var wrapRect = canvasWrap.getBoundingClientRect();
    var clientX, clientY;
    if (anchorEl) {
      var r = anchorEl.getBoundingClientRect();
      clientX = r.left + r.width / 2;
      clientY = r.bottom + 6;
    } else {
      clientX = wrapRect.left + wrapRect.width / 2;
      clientY = wrapRect.top + wrapRect.height / 3;
    }

    var popup = document.createElement('div');
    popup.className = 'popup bubble';
    popup.innerHTML = '<div class="confirm-tail"></div>' + innerHTML;
    canvasWrap.appendChild(popup);
    activePopup = popup;
    positionPopup(popup, clientX, clientY, 240);

    // THE TAIL HAS TO BE PLACED AFTER POSITIONING, not with it. positionPopup
    // centres the bubble on the anchor and then clamps it to the canvas edges,
    // and it flips the bubble above the anchor when there is no room below. So
    // neither which end the tail belongs on nor how far along it sits can be
    // known until the bubble has been placed.
    var tail = popup.querySelector('.confirm-tail');
    if (!anchorEl) {
      popup.classList.add('tail-none');
    } else {
      var localAnchorX = clientX - wrapRect.left;
      var localAnchorY = clientY - wrapRect.top;
      var leftPx = parseFloat(popup.style.left) || 0;
      var topPx = parseFloat(popup.style.top) || 0;
      var pw = popup.offsetWidth;
      popup.classList.add(topPx >= localAnchorY - 2 ? 'tail-up' : 'tail-down');
      var tx = localAnchorX - leftPx;
      if (tx < 14) tx = 14;
      if (tx > pw - 14) tx = pw - 14;
      tail.style.left = tx + 'px';
    }
    return popup;
  }

  // Escape always cancels and Enter always takes the affirmative choice. Wired
  // once here so the two bubbles cannot drift apart on it.
  function wireBubbleKeys(popup, onEnter) {
    var onKey = function(e) {
      if (e.key === 'Escape') { closeActivePopup(); }
      else if (e.key === 'Enter') { closeActivePopup(); onEnter(); }
    };
    document.addEventListener('keydown', onKey);
    popup._onClose = function() { document.removeEventListener('keydown', onKey); };
  }

  function confirmAtNode(nodeId, message, confirmLabel, onConfirm) {
    var el = canvasWrap.querySelector('.node-hit[data-id="' + nodeId + '"]');
    var popup = openBubble(el,
      '<div class="confirm-msg"></div>' +
      '<div class="confirm-actions">' +
        '<button type="button" class="btn-quiet" data-role="cancel">' + t('confirm.cancel') + '</button>' +
        '<button type="button" class="danger-solid" data-role="ok">' + confirmLabel + '</button>' +
      '</div>');
    // Assigned rather than interpolated: the message carries a count and a
    // translated string, and neither should be able to reach innerHTML.
    popup.querySelector('.confirm-msg').textContent = message;

    popup.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-role="cancel"]')) { closeActivePopup(); return; }
      if (ev.target.closest('[data-role="ok"]')) {
        closeActivePopup();
        onConfirm();
      }
    });
    wireBubbleKeys(popup, onConfirm);
    var okBtn = popup.querySelector('[data-role="ok"]');
    if (okBtn) okBtn.focus();
  }

  // The filename bubble, which replaces the last native dialog in the program.
  // It anchors on the document name in the toolbar, because that is the thing
  // being named — the bubble reads as an edit of what is already shown there.
  //
  // This path is not an edge case. The File System Access API that avoids it is
  // Chromium-only, so on Firefox, Safari and every mobile browser this IS how
  // saving asks for a name.
  function promptForFilename(defaultName, onOk) {
    var anchor = document.querySelector('.doc-name');
    var popup = openBubble(anchor,
      '<div class="confirm-msg"></div>' +
      '<input type="text" class="bubble-input" data-role="name">' +
      '<div class="confirm-actions">' +
        '<button type="button" class="btn-quiet" data-role="cancel">' + t('confirm.cancel') + '</button>' +
        '<button type="button" data-role="ok">' + t('prompt.save') + '</button>' +
      '</div>');
    popup.querySelector('.confirm-msg').textContent = t('alert.saveAs');
    var input = popup.querySelector('[data-role="name"]');
    input.value = defaultName;

    function commit() {
      var v = input.value.trim();
      closeActivePopup();
      onOk(v || defaultName);
    }
    popup.addEventListener('click', function(ev) {
      if (ev.target.closest('[data-role="cancel"]')) { closeActivePopup(); return; }
      if (ev.target.closest('[data-role="ok"]')) commit();
    });
    wireBubbleKeys(popup, commit);
    input.focus();
    // Select the stem and leave the extension alone — the extension is the part
    // a reader almost never wants to retype.
    var dot = input.value.lastIndexOf('.');
    input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
  }

  function positionPopup(popup, clientX, clientY, expectedW) {
    var rect = canvasWrap.getBoundingClientRect();
    // We want the popup to be inside the canvasWrap region. Tentatively set
    // a starting position so the browser computes its actual size.
    popup.style.left = '0px';
    popup.style.top = '0px';
    popup.style.maxHeight = '';  // reset any previous cap
    // Force layout
    var pw = popup.getBoundingClientRect().width || expectedW || 280;
    var ph = popup.getBoundingClientRect().height || 200;

    var available = rect.height - 20;  // leave 10px breathing room top & bottom
    if (ph > available) {
      popup.style.maxHeight = available + 'px';
      ph = available;
    }

    // Convert client coords to canvasWrap-local coords
    var localX = clientX - rect.left;
    var localY = clientY - rect.top;

    // Center the popup horizontally on the click point — feels more "anchored"
    // to whatever was clicked instead of always extending to the right.
    var leftPx = localX - pw / 2;
    var topPx = localY;

    // Horizontal: don't overflow either edge
    if (leftPx + pw > rect.width - 10) leftPx = rect.width - pw - 10;
    if (leftPx < 10) leftPx = 10;

    // Vertical: prefer placing below the click, but flip above if not enough
    // room below; finally clamp to the canvas region.
    if (topPx + ph > rect.height - 10) {
      // Try placing above the click
      var abovePx = localY - ph - 10;
      if (abovePx >= 10) {
        topPx = abovePx;
      } else {
        // Neither below nor above fits cleanly — pin to the top of the canvas
        topPx = 10;
      }
    }
    if (topPx < 10) topPx = 10;

    popup.style.left = leftPx + 'px';
    popup.style.top = topPx + 'px';
  }

  function attachPopupCloseGuards(popup) {
    popup.addEventListener('mousedown', function(e) { e.stopPropagation(); });
    popup.addEventListener('click', function(e) { e.stopPropagation(); });
  }

