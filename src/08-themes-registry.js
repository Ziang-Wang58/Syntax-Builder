  var THEMES = [
    {
      key: 'paper', name: 'theme.paper',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.75',
        '--ease-control': '0.12s ease',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '20px 20px',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': 'none',
        '--brand-style': 'normal', '--brand-weight': '600',
        '--brand-track': '0', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '17px',
        '--bd-hair': '0.5px', '--bd-line': '1px', '--bd-bold': '2px',
        '--shadow-panel': '0 2px 8px var(--shadow)', '--shadow-float': '0 4px 16px var(--shadow)',
        '--shadow-modal': '0 12px 48px var(--shadow-strong)',
        '--fw-label': '500', '--fw-strong': '600',
        '--ui-sans': "'Inter', system-ui, sans-serif",
        '--r-control': '2px', '--r-surface': '4px', '--label-track': '0.06em',
        '--bg': '#FAF8F4', '--bg-canvas': '#fefdfb', '--bg-toolbar': '#FAF8F4',
        '--bg-soft': '#F5F2EB', '--surface': '#ffffff', '--surface-strong': '#1B1A17',
        '--stash-bg': '#F4F0E5',
        '--ink': '#1B1A17', '--ink-soft': '#5C5A53', '--ink-faint': '#9B9890',
        '--ink-inverse': '#ffffff',
        '--line': '#E5E1D7', '--line-strong': '#C9C4B6', '--canvas-dot': '#E5E1D7', '--trace-grey': '#888888', '--domain-tint': '#2540A8',
        '--tree-line': '#2C2A26', '--tree-ink-strong': '#1B1A17',
        '--accent': '#B5471F', '--accent-strong': '#9c3d1a', '--accent-wash': '#FBEFE8',
        '--accent-tint': 'rgba(181, 71, 31, 0.07)',
        '--accent-tint-soft': 'rgba(181, 71, 31, 0.04)',
        '--accent-tint-strong': 'rgba(181, 71, 31, 0.35)',
        '--glass': 'rgba(252, 251, 249, 0.88)', '--glass-strong': 'rgba(252, 251, 249, 0.94)',
        '--glass-soft': 'rgba(255, 255, 255, 0.40)',
        '--hover-tint': 'rgba(0, 0, 0, 0.02)', '--backdrop': 'rgba(20, 18, 15, 0.34)',
        '--shadow': 'rgba(44, 42, 38, 0.10)', '--shadow-strong': 'rgba(0, 0, 0, 0.28)',
        '--scroll-thumb': 'rgba(120, 110, 95, 0.30)',
        '--scroll-thumb-hover': 'rgba(80, 70, 55, 0.55)',
        '--scroll-thumb-active': 'rgba(60, 50, 40, 0.75)',
        '--badge': '#d33',
        '--danger-bg': '#fee', '--danger-ink': '#900', '--danger-line': '#faa',
        '--warn-bg': 'rgba(255, 250, 245, 0.97)', '--warn-line': 'rgba(176, 106, 90, 0.45)',
        '--warn-ink': '#8A4B26',
        '--err-bg': 'rgba(255, 244, 242, 0.95)', '--err-line': 'rgba(192, 57, 43, 0.40)',
        '--err-ink': '#922B21', '--ok-ink': '#2F6F4E'
      }
    },
    {
      // Neutral: white ground, greys with no hue in them, and a graphite accent
      // rather than a coloured one, so the only colours on screen are the ones
      // that mean something. For a reader who finds the warm ground distracting
      // or wants a screenshot that sits quietly in a document.
      key: 'plain', name: 'theme.plain',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.75',
        '--ease-control': '0.12s ease',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '20px 20px',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': 'none',
        '--brand-style': 'normal', '--brand-weight': '600',
        '--brand-track': '0', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '17px',
        '--bd-hair': '0.5px', '--bd-line': '0.5px', '--bd-bold': '2px',
        '--shadow-panel': '0 1px 3px var(--shadow)', '--shadow-float': '0 4px 16px var(--shadow)',
        '--shadow-modal': '0 12px 48px var(--shadow-strong)',
        '--fw-label': '500', '--fw-strong': '600',
        '--ui-sans': "'Inter', system-ui, sans-serif",
        '--r-control': '6px', '--r-surface': '8px', '--label-track': '0.04em',
        '--bg': '#F7F7F7', '--bg-canvas': '#FFFFFF', '--bg-toolbar': '#F7F7F7',
        '--bg-soft': '#F2F2F2', '--surface': '#ffffff', '--surface-strong': '#1A1A1A',
        '--stash-bg': '#F0F0F0',
        '--ink': '#1A1A1A', '--ink-soft': '#5C5C5C', '--ink-faint': '#9A9A9A',
        '--ink-inverse': '#ffffff',
        '--line': '#E6E6E6', '--line-strong': '#C7C7C7', '--canvas-dot': 'transparent', '--trace-grey': '#8A8A8A', '--domain-tint': '#2540A8',
        '--tree-line': '#222222', '--tree-ink-strong': '#1A1A1A',
        '--accent': '#4F46E5', '--accent-strong': '#3F37C9', '--accent-wash': '#EEEDFC',
        '--accent-tint': 'rgba(79, 70, 229, 0.08)',
        '--accent-tint-soft': 'rgba(79, 70, 229, 0.04)',
        '--accent-tint-strong': 'rgba(79, 70, 229, 0.30)',
        '--glass': 'rgba(255, 255, 255, 0.90)', '--glass-strong': 'rgba(255, 255, 255, 0.95)',
        '--glass-soft': 'rgba(255, 255, 255, 0.45)',
        '--hover-tint': 'rgba(0, 0, 0, 0.03)', '--backdrop': 'rgba(20, 20, 20, 0.34)',
        '--shadow': 'rgba(0, 0, 0, 0.10)', '--shadow-strong': 'rgba(0, 0, 0, 0.26)',
        '--scroll-thumb': 'rgba(0, 0, 0, 0.22)',
        '--scroll-thumb-hover': 'rgba(0, 0, 0, 0.42)',
        '--scroll-thumb-active': 'rgba(0, 0, 0, 0.60)',
        '--badge': '#4F46E5',
        '--danger-bg': '#FDECEC', '--danger-ink': '#8E1F1F', '--danger-line': '#F3B5B5',
        '--warn-bg': 'rgba(253, 248, 240, 0.97)', '--warn-line': 'rgba(180, 140, 80, 0.45)',
        '--warn-ink': '#7A5320',
        '--err-bg': 'rgba(253, 240, 240, 0.95)', '--err-line': 'rgba(192, 57, 43, 0.40)',
        '--err-ink': '#8E1F1F', '--ok-ink': '#26654A'
      }
    },
    {
      // Dark throughout, canvas included. The analytic colours sit in the
      // middle of the lightness range because they were derived to stand off
      // the ink rather than the ground, so they survive the inversion: the
      // weakest of them measures 3.02 against this canvas, against 3.00 under
      // the paper skin. The ground is what makes that true, so it must stay
      // this dark — at #242019 the weakest falls to 2.76, below paper.
      key: 'dark', name: 'theme.dark',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.85',
        '--ease-control': '0.12s ease',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '28px 28px',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': 'none',
        '--brand-style': 'normal', '--brand-weight': '600',
        '--brand-track': '0', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '17px',
        '--bd-hair': '0.5px', '--bd-line': '0.5px', '--bd-bold': '2px',
        '--shadow-panel': '0 4px 20px var(--shadow)', '--shadow-float': '0 4px 16px var(--shadow)',
        '--shadow-modal': '0 12px 48px var(--shadow-strong)',
        '--fw-label': '500', '--fw-strong': '600',
        '--ui-sans': "'Inter', system-ui, sans-serif",
        '--r-control': '6px', '--r-surface': '10px', '--label-track': '0.08em',
        '--bg': '#141210', '--bg-canvas': '#1A1815', '--bg-toolbar': '#141210',
        '--bg-soft': '#211E19', '--surface': '#232019', '--surface-strong': '#EDE8DE',
        '--stash-bg': '#1E1B16',
        '--ink': '#EDE8DE', '--ink-soft': '#A8A196', '--ink-faint': '#6E6960',
        '--ink-inverse': '#14120F',
        '--line': '#332F28', '--line-strong': '#4A453C', '--canvas-dot': '#2A2621', '--trace-grey': '#7A736A', '--domain-tint': '#8FA8FF',
        '--tree-line': '#EDE8DE', '--tree-ink-strong': '#FFFFFF',
        '--accent': '#E0703F', '--accent-strong': '#F08A5C', '--accent-wash': '#2E1F16',
        '--accent-tint': 'rgba(224, 112, 63, 0.12)',
        '--accent-tint-soft': 'rgba(224, 112, 63, 0.07)',
        '--accent-tint-strong': 'rgba(224, 112, 63, 0.40)',
        '--glass': 'rgba(26, 24, 21, 0.90)', '--glass-strong': 'rgba(26, 24, 21, 0.95)',
        '--glass-soft': 'rgba(40, 36, 30, 0.50)',
        '--hover-tint': 'rgba(255, 255, 255, 0.05)', '--backdrop': 'rgba(0, 0, 0, 0.55)',
        '--shadow': 'rgba(0, 0, 0, 0.45)', '--shadow-strong': 'rgba(0, 0, 0, 0.65)',
        '--scroll-thumb': 'rgba(200, 190, 170, 0.22)',
        '--scroll-thumb-hover': 'rgba(210, 200, 180, 0.42)',
        '--scroll-thumb-active': 'rgba(220, 210, 190, 0.60)',
        '--badge': '#E5544B',
        '--danger-bg': '#3A1E1C', '--danger-ink': '#F5A9A0', '--danger-line': '#6B2E2A',
        '--warn-bg': 'rgba(46, 33, 24, 0.97)', '--warn-line': 'rgba(200, 130, 90, 0.40)',
        '--warn-ink': '#E0A472',
        '--err-bg': 'rgba(48, 26, 24, 0.95)', '--err-line': 'rgba(200, 80, 70, 0.45)',
        '--err-ink': '#F0928A', '--ok-ink': '#6BBF8F'
      }
    },
    {
      // For a projector, where a washed-out image costs more than a plain one.
      // The tree goes to 21:1. THE ANALYTIC COLOURS DO NOT MOVE, so the
      // weakest of them stays at 3.05 and this skin cannot fix that; the
      // alternative would be a second set of them, and two sets of colours
      // for one legend is worse on a projector than a dim one.
      key: 'contrast', name: 'theme.contrast',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '15px', '--doc-leading': '1.8',
        '--ease-control': '0.12s ease',
        '--canvas-pattern': 'none',
        '--canvas-pattern-size': 'auto',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': 'none',
        '--brand-style': 'normal', '--brand-weight': '700',
        '--brand-track': '0', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '15px',
        '--bd-hair': '1px', '--bd-line': '2px', '--bd-bold': '3px',
        '--shadow-panel': 'none', '--shadow-float': '0 4px 16px var(--shadow)',
        '--shadow-modal': '0 12px 48px var(--shadow-strong)',
        '--fw-label': '700', '--fw-strong': '800',
        '--ui-sans': "'Inter', system-ui, sans-serif",
        '--r-control': '2px', '--r-surface': '4px', '--label-track': '0.06em',
        '--bg': '#FFFFFF', '--bg-canvas': '#FFFFFF', '--bg-toolbar': '#FFFFFF',
        '--bg-soft': '#F2F2F2', '--surface': '#FFFFFF', '--surface-strong': '#000000',
        '--stash-bg': '#F2F2F2',
        '--ink': '#000000', '--ink-soft': '#333333', '--ink-faint': '#595959',
        '--ink-inverse': '#FFFFFF',
        '--line': '#8C8C8C', '--line-strong': '#000000', '--canvas-dot': '#DEDEDE', '--trace-grey': '#767676', '--domain-tint': '#2540A8',
        '--tree-line': '#000000', '--tree-ink-strong': '#000000',
        '--accent': '#9A3412', '--accent-strong': '#7A2A0E', '--accent-wash': '#F7E9E2',
        '--accent-tint': 'rgba(154, 52, 18, 0.10)',
        '--accent-tint-soft': 'rgba(154, 52, 18, 0.06)',
        '--accent-tint-strong': 'rgba(154, 52, 18, 0.45)',
        '--glass': 'rgba(255, 255, 255, 0.96)', '--glass-strong': 'rgba(255, 255, 255, 1)',
        '--glass-soft': 'rgba(255, 255, 255, 0.60)',
        '--hover-tint': 'rgba(0, 0, 0, 0.06)', '--backdrop': 'rgba(0, 0, 0, 0.45)',
        '--shadow': 'rgba(0, 0, 0, 0.22)', '--shadow-strong': 'rgba(0, 0, 0, 0.40)',
        '--scroll-thumb': 'rgba(0, 0, 0, 0.35)',
        '--scroll-thumb-hover': 'rgba(0, 0, 0, 0.55)',
        '--scroll-thumb-active': 'rgba(0, 0, 0, 0.75)',
        '--badge': '#B00020',
        '--danger-bg': '#FBE3E3', '--danger-ink': '#8E0000', '--danger-line': '#D98A8A',
        '--warn-bg': 'rgba(252, 246, 232, 0.98)', '--warn-line': 'rgba(120, 80, 20, 0.55)',
        '--warn-ink': '#6B4A10',
        '--err-bg': 'rgba(251, 233, 233, 0.98)', '--err-line': 'rgba(140, 20, 20, 0.55)',
        '--err-ink': '#8E0000', '--ok-ink': '#155D3C'
      }
    },
    // SWISS. The grid is the idea: square corners everywhere, tight tracking, a
    // near-neutral field and exactly one accent that is only ever used to point
    // at something. A syntax tree is itself a strict grid — levels aligned,
    // branches evenly spaced, labels centred — so the discipline of this style
    // and the discipline of the diagram are the same discipline.
    {
      key: 'swiss', name: 'theme.swiss',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13px', '--doc-leading': '1.7',
        '--ease-control': '0.1s linear',
        '--canvas-pattern': 'repeating-linear-gradient(0deg, var(--canvas-dot) 0px, var(--canvas-dot) 0.5px, transparent 0.5px, transparent 24px), repeating-linear-gradient(90deg, var(--canvas-dot) 0px, var(--canvas-dot) 0.5px, transparent 0.5px, transparent 24px)',
        '--canvas-pattern-size': '24px 24px',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'transparent', '--active-ink': 'var(--accent)',
        '--active-shadow': 'inset 0 -2px 0 var(--accent)',
        '--brand-style': 'normal', '--brand-weight': '600',
        '--brand-track': '-0.01em', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '15px',
        '--bd-hair': '0.5px', '--bd-line': '0.5px', '--bd-bold': '1px',
        '--shadow-panel': 'none', '--shadow-float': 'none',
        '--shadow-modal': '0 8px 32px var(--shadow)',
        '--fw-label': '400', '--fw-strong': '700',
        '--ui-sans': "'Helvetica Neue', Helvetica, Arial, sans-serif",
        '--bg': '#F2F2F0', '--bg-canvas': '#FFFFFF', '--bg-toolbar': '#F2F2F0',
        '--bg-soft': '#E9E9E6', '--surface': '#FFFFFF', '--surface-strong': '#111111',
        '--stash-bg': '#E9E9E6', '--ink': '#111111', '--ink-soft': '#5A5A58',
        '--ink-faint': '#767673', '--ink-inverse': '#FFFFFF', '--line': '#D8D8D4',
        '--line-strong': '#B4B4AF', '--canvas-dot': '#EDEDEB', '--trace-grey': '#84847F',
        '--domain-tint': '#2540A8', '--tree-line': '#111111', '--tree-ink-strong': '#111111',
        '--accent': '#D0021B', '--accent-strong': '#A00115', '--accent-wash': '#FBE9EB',
        '--accent-tint': 'rgba(208, 2, 27, 0.07)', '--accent-tint-soft': 'rgba(208, 2, 27, 0.04)', '--accent-tint-strong': 'rgba(208, 2, 27, 0.30)',
        '--glass': 'rgba(255, 255, 255, 0.90)', '--glass-strong': 'rgba(255, 255, 255, 0.95)', '--glass-soft': 'rgba(255, 255, 255, 0.45)',
        '--hover-tint': 'rgba(0, 0, 0, 0.04)', '--backdrop': 'rgba(20, 20, 20, 0.34)', '--shadow': 'rgba(0, 0, 0, 0.10)',
        '--shadow-strong': 'rgba(0, 0, 0, 0.26)', '--scroll-thumb': 'rgba(0, 0, 0, 0.22)', '--scroll-thumb-hover': 'rgba(0, 0, 0, 0.42)',
        '--scroll-thumb-active': 'rgba(0, 0, 0, 0.60)', '--badge': '#D0021B', '--danger-bg': '#FDECEC',
        '--danger-ink': '#8E1F1F', '--danger-line': '#F3B5B5', '--warn-bg': 'rgba(253, 248, 240, 0.97)',
        '--warn-line': 'rgba(180, 140, 80, 0.45)', '--warn-ink': '#7A5320', '--err-bg': 'rgba(253, 240, 240, 0.95)',
        '--err-line': 'rgba(192, 57, 43, 0.40)', '--err-ink': '#8E1F1F', '--ok-ink': '#26654A',
        '--r-control': '0px', '--r-surface': '0px', '--label-track': '0.02em',
      }
    },
    // BRUTALIST. Every line is black and full weight, shadows are hard and
    // opaque rather than a blur, and the accent is loud. It is the most
    // assertive of the skins and the one most likely to compete with the tree,
    // which is why it is offered rather than made the default.
    {
      key: 'brutal', name: 'theme.brutal',
      vars: {
        '--doc-face': "'Helvetica Neue', Helvetica, Arial, sans-serif",
        '--doc-size': '14px', '--doc-leading': '1.6',
        '--ease-control': '0s',
        '--canvas-pattern': 'repeating-linear-gradient(0deg, var(--canvas-dot) 0px, var(--canvas-dot) 1px, transparent 1px, transparent 32px), repeating-linear-gradient(90deg, var(--canvas-dot) 0px, var(--canvas-dot) 1px, transparent 1px, transparent 32px)',
        '--canvas-pattern-size': '32px 32px',
        '--press-transform': 'translate(2px, 2px)', '--press-shadow': '0 0 0 var(--ink)',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': '0 0 0 2px var(--ink)',
        '--brand-style': 'normal', '--brand-weight': '800',
        '--brand-track': '0.02em', '--brand-case': 'uppercase',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '15px',
        '--bd-hair': '1.5px', '--bd-line': '2px', '--bd-bold': '3px',
        '--shadow-panel': '2px 2px 0 var(--ink)', '--shadow-float': '4px 4px 0 var(--ink)',
        '--shadow-modal': '8px 8px 0 var(--ink)',
        '--fw-label': '700', '--fw-strong': '800',
        '--ui-sans': "'Arial Black', 'Helvetica Neue', Impact, sans-serif",
        '--bg': '#FFFFFF', '--bg-canvas': '#FFFFFF', '--bg-toolbar': '#FFFFFF',
        '--bg-soft': '#F0F0F0', '--surface': '#FFFFFF', '--surface-strong': '#000000',
        '--stash-bg': '#F0F0F0', '--ink': '#000000', '--ink-soft': '#333333',
        '--ink-faint': '#666666', '--ink-inverse': '#FFFFFF', '--line': '#000000',
        '--line-strong': '#000000', '--canvas-dot': '#EDEDED', '--trace-grey': '#666666',
        '--domain-tint': '#2540A8', '--tree-line': '#000000', '--tree-ink-strong': '#000000',
        '--accent': '#E72300', '--accent-strong': '#B81C00', '--accent-wash': '#FFE8E3',
        '--accent-tint': 'rgba(231, 35, 0, 0.10)', '--accent-tint-soft': 'rgba(231, 35, 0, 0.05)', '--accent-tint-strong': 'rgba(231, 35, 0, 0.35)',
        '--glass': 'rgba(255, 255, 255, 0.90)', '--glass-strong': 'rgba(255, 255, 255, 0.95)', '--glass-soft': 'rgba(255, 255, 255, 0.45)',
        '--hover-tint': 'rgba(0, 0, 0, 0.06)', '--backdrop': 'rgba(20, 20, 20, 0.34)', '--shadow': 'rgba(0, 0, 0, 0.90)',
        '--shadow-strong': 'rgba(0, 0, 0, 1)', '--scroll-thumb': 'rgba(0, 0, 0, 0.22)', '--scroll-thumb-hover': 'rgba(0, 0, 0, 0.42)',
        '--scroll-thumb-active': 'rgba(0, 0, 0, 0.60)', '--badge': '#E72300', '--danger-bg': '#FDECEC',
        '--danger-ink': '#8E1F1F', '--danger-line': '#F3B5B5', '--warn-bg': 'rgba(253, 248, 240, 0.97)',
        '--warn-line': 'rgba(180, 140, 80, 0.45)', '--warn-ink': '#7A5320', '--err-bg': 'rgba(253, 240, 240, 0.95)',
        '--err-line': 'rgba(192, 57, 43, 0.40)', '--err-ink': '#8E1F1F', '--ok-ink': '#26654A',
        '--r-control': '0px', '--r-surface': '0px', '--label-track': '0.04em',
      }
    },
    // TERMINAL. Monospace throughout the chrome, square corners, rules instead
    // of shadows, and a green on near-black borrowed from a phosphor screen.
    //
    // The monospace is the one part of this that is not merely a costume here:
    // labelled bracket notation, which this program imports and exports, IS a
    // monospaced form, and so are the shortcuts and the numeric readouts. What
    // the skin does is extend that to the rest of the chrome.
    //
    // The TREE stays in its serif, as under every skin. A phosphor-green tree
    // in a monospaced face would be a different diagram, not a different theme,
    // and the figure is what the reader is working on.
    {
      key: 'terminal', name: 'theme.terminal',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '12.5px', '--doc-leading': '1.55',
        '--ease-control': '0s',
        '--canvas-pattern': 'repeating-linear-gradient(180deg, var(--canvas-dot) 0px, var(--canvas-dot) 1px, transparent 1px, transparent 4px)',
        '--canvas-pattern-size': '100% 4px',
        '--press-transform': 'none', '--press-shadow': 'inset 0 0 0 1px var(--accent)',
        '--active-bg': 'var(--accent)', '--active-ink': 'var(--bg-canvas)',
        '--active-shadow': 'none',
        '--brand-style': 'normal', '--brand-weight': '700',
        '--brand-track': '0', '--brand-case': 'lowercase',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '15px',
        '--bd-hair': '1px', '--bd-line': '1px', '--bd-bold': '1px',
        '--shadow-panel': 'none', '--shadow-float': 'none', '--shadow-modal': 'none',
        '--fw-label': '400', '--fw-strong': '600', '--r-control': '0px',
        '--r-surface': '0px', '--label-track': '0.08em', '--bg': '#080B08',
        '--bg-canvas': '#0B0F0B', '--bg-toolbar': '#080B08', '--bg-soft': '#111811',
        '--surface': '#0B0F0B', '--surface-strong': '#33FF33', '--stash-bg': '#0E140E',
        '--ink': '#C8FFC8', '--ink-soft': '#7FAF7F', '--ink-faint': '#6E9E6E',
        '--ink-inverse': '#080B08', '--line': '#1E2E1E', '--line-strong': '#33552F',
        '--canvas-dot': '#162116', '--trace-grey': '#5A8A5A', '--domain-tint': '#8FA8FF',
        '--tree-line': '#B8FFB8', '--tree-ink-strong': '#D6FFD6', '--accent': '#33FF33',
        '--accent-strong': '#5CFF5C', '--accent-wash': '#0F1A0F', '--accent-tint': 'rgba(51, 255, 51, 0.10)',
        '--accent-tint-soft': 'rgba(51, 255, 51, 0.05)', '--accent-tint-strong': 'rgba(51, 255, 51, 0.35)', '--glass': 'rgba(26, 24, 21, 0.90)',
        '--glass-strong': 'rgba(26, 24, 21, 0.95)', '--glass-soft': 'rgba(40, 36, 30, 0.50)', '--hover-tint': 'rgba(51, 255, 51, 0.08)',
        '--backdrop': 'rgba(0, 0, 0, 0.55)', '--shadow': 'rgba(51, 255, 51, 0.18)', '--shadow-strong': 'rgba(51, 255, 51, 0.30)',
        '--scroll-thumb': 'rgba(200, 190, 170, 0.22)', '--scroll-thumb-hover': 'rgba(210, 200, 180, 0.42)', '--scroll-thumb-active': 'rgba(220, 210, 190, 0.60)',
        '--badge': '#33FF33', '--danger-bg': '#3A1E1C', '--danger-ink': '#F5A9A0',
        '--danger-line': '#6B2E2A', '--warn-bg': 'rgba(46, 33, 24, 0.97)', '--warn-line': 'rgba(200, 130, 90, 0.40)',
        '--warn-ink': '#E0A472', '--err-bg': 'rgba(48, 26, 24, 0.95)', '--err-line': 'rgba(200, 80, 70, 0.45)',
        '--err-ink': '#F0928A', '--ok-ink': '#6BBF8F', '--ui-sans': "'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace",
      }
    },
    // EDITORIAL. Two families set against each other — a serif for the three
    // pieces of display text, the body face for everything else — a warm stock,
    // hairline rules, no shadows at all, and the wide letterspacing a magazine
    // gives its rubrics.
    //
    // ITS LIMITS ARE HONEST. The style is built for long-form pages: columns,
    // drop caps, a masthead with an issue number. None of that exists here,
    // because the canvas holds a tree rather than an article. What CAN be taken
    // is the typographic contrast, and this skin exists to try that rather than
    // to reproduce a magazine.
    //
    // The display face is the one lever no other skin uses. Until this build the
    // wordmark, the dialog titles and the empty-state heading each named their
    // own size and family; routing them through --ui-display and --fs-display is
    // what lets a skin set two families in relation at all.
    {
      key: 'editorial', name: 'theme.editorial',
      vars: {
        '--doc-face': "Georgia, 'Iowan Old Style', 'Times New Roman', serif",
        '--doc-size': '14.5px', '--doc-leading': '1.9',
        '--ease-control': '0.16s ease',
        '--canvas-pattern': 'none',
        '--canvas-pattern-size': 'auto',
        '--press-transform': 'none', '--press-shadow': 'inset 0 -2px 0 var(--accent)',
        '--active-bg': 'transparent', '--active-ink': 'var(--accent)',
        '--active-shadow': 'inset 0 -1px 0 var(--accent)',
        '--brand-style': 'italic', '--brand-weight': '600',
        '--brand-track': '0.16em', '--brand-case': 'uppercase',
        '--bd-hair': '0.5px', '--bd-line': '0.5px', '--bd-bold': '1px',
        '--shadow-panel': 'none', '--shadow-float': 'none', '--shadow-modal': '0 10px 40px var(--shadow)',
        '--fw-label': '400', '--fw-strong': '600', '--r-control': '0px',
        '--r-surface': '0px', '--label-track': '0.14em', '--bg': '#EFEBE2',
        '--bg-canvas': '#F4F1EA', '--bg-toolbar': '#EFEBE2', '--bg-soft': '#E6E1D6',
        '--surface': '#FBF9F4', '--surface-strong': '#1C1A15', '--stash-bg': '#E9E4D9',
        '--ink': '#1C1A15', '--ink-soft': '#57534A', '--ink-faint': '#6C675B',
        '--ink-inverse': '#FBF9F4', '--line': '#D5CFC1', '--line-strong': '#A8A192',
        '--canvas-dot': '#DDD7C9', '--trace-grey': '#8A8577', '--domain-tint': '#2A4A6B',
        '--tree-line': '#1C1A15', '--tree-ink-strong': '#0F0E0A', '--accent': '#8C2F1E',
        '--accent-strong': '#6E2416', '--accent-wash': '#F5E7E2', '--accent-tint': 'rgba(140, 47, 30, 0.08)',
        '--accent-tint-soft': 'rgba(140, 47, 30, 0.04)', '--accent-tint-strong': 'rgba(140, 47, 30, 0.30)', '--glass': 'rgba(252, 251, 249, 0.88)',
        '--glass-strong': 'rgba(252, 251, 249, 0.94)', '--glass-soft': 'rgba(255, 255, 255, 0.40)', '--hover-tint': 'rgba(28, 26, 21, 0.04)',
        '--backdrop': 'rgba(20, 18, 15, 0.34)', '--shadow': 'rgba(44, 42, 38, 0.10)', '--shadow-strong': 'rgba(0, 0, 0, 0.28)',
        '--scroll-thumb': 'rgba(120, 110, 95, 0.30)', '--scroll-thumb-hover': 'rgba(80, 70, 55, 0.55)', '--scroll-thumb-active': 'rgba(60, 50, 40, 0.75)',
        '--badge': '#8C2F1E', '--danger-bg': '#fee', '--danger-ink': '#900',
        '--danger-line': '#faa', '--warn-bg': 'rgba(255, 250, 245, 0.97)', '--warn-line': 'rgba(176, 106, 90, 0.45)',
        '--warn-ink': '#8A4B26', '--err-bg': 'rgba(255, 244, 242, 0.95)', '--err-line': 'rgba(192, 57, 43, 0.40)',
        '--err-ink': '#922B21', '--ok-ink': '#2F6F4E', '--ui-sans': "'Inter', system-ui, sans-serif",
        '--ui-display': "'Fraunces', 'Iowan Old Style', Georgia, serif", '--fs-display': '19px',
      }
    },
    // Y2K. Capsule controls, candy colours, a plastic sheen along the top edge of
    // every panel, chrome gradients on the surfaces.
    //
    // THE CANVAS IS DELIBERATELY A FLAT COLOUR while the chrome carries the
    // gradients, and one of the two reasons is a trap worth recording: the
    // contrast gate reads --bg-canvas as a hex value, so a gradient there would
    // fail to parse and the skin would be SKIPPED rather than reported — a green
    // gate examining nothing. The other reason is that the tree needs an even
    // field behind it more than the panels need a sheen.
    //
    // The gloss rides on the shadow tokens as an inset highlight, which is what
    // a plastic surface is: a bright line where light catches the top edge.
    {
      key: 'y2k', name: 'theme.y2k',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.75',
        '--ease-control': '0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '20px 20px',
        '--press-transform': 'translateY(0.5px)', '--press-shadow': 'none',
        '--active-bg': 'var(--ink)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': '0 0 0 2px var(--accent), 0 0 14px var(--accent-tint-strong)',
        '--brand-style': 'normal', '--brand-weight': '800',
        '--brand-track': '0.02em', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '16px',
        '--bd-hair': '1px', '--bd-line': '1px',
        '--bd-bold': '2px', '--shadow-panel': 'inset 0 1px 0 rgba(255,255,255,0.9), 0 3px 10px var(--shadow)',
        '--shadow-float': 'inset 0 1px 0 rgba(255,255,255,0.9), 0 6px 20px var(--shadow)', '--shadow-modal': '0 16px 50px var(--shadow-strong)',
        '--fw-label': '600', '--fw-strong': '700',
        '--ui-sans': "'Inter', system-ui, sans-serif", '--r-control': '999px',
        '--r-surface': '18px', '--label-track': '0.04em',
        '--bg': 'linear-gradient(160deg, #F4E7FB 0%, #E8F0FE 55%, #FDE9F3 100%)', '--bg-canvas': '#F7FAFF',
        '--bg-toolbar': 'linear-gradient(180deg, #FFFFFF 0%, #EDF2FC 100%)', '--bg-soft': '#EDF2FC',
        '--surface': 'linear-gradient(180deg, #FFFFFF 0%, #F2F6FE 100%)', '--surface-strong': '#2A1E3F',
        '--stash-bg': 'linear-gradient(180deg, #F3EDFC 0%, #FBE9F5 100%)', '--ink': '#2A1E3F',
        '--ink-soft': '#5B4A78', '--ink-faint': '#6E5C8C',
        '--ink-inverse': '#FFFFFF', '--line': '#D9CFEC',
        '--line-strong': '#B9A9DA', '--canvas-dot': '#DCE6F8',
        '--trace-grey': '#8878A8', '--domain-tint': '#5A2FD0',
        '--tree-line': '#2A1E3F', '--tree-ink-strong': '#1B1230',
        '--accent': '#D6187B', '--accent-strong': '#A80F5E',
        '--accent-wash': '#FDE9F3', '--accent-tint': 'rgba(214, 24, 123, 0.10)',
        '--accent-tint-soft': 'rgba(214, 24, 123, 0.05)', '--accent-tint-strong': 'rgba(214, 24, 123, 0.32)',
        '--glass': 'rgba(252, 251, 249, 0.88)', '--glass-strong': 'rgba(252, 251, 249, 0.94)',
        '--glass-soft': 'rgba(255, 255, 255, 0.40)', '--hover-tint': 'rgba(122, 92, 255, 0.08)',
        '--backdrop': 'rgba(20, 18, 15, 0.34)', '--shadow': 'rgba(122, 92, 255, 0.22)',
        '--shadow-strong': 'rgba(122, 92, 255, 0.34)', '--scroll-thumb': 'rgba(120, 110, 95, 0.30)',
        '--scroll-thumb-hover': 'rgba(80, 70, 55, 0.55)', '--scroll-thumb-active': 'rgba(60, 50, 40, 0.75)',
        '--badge': '#D6187B', '--danger-bg': '#fee',
        '--danger-ink': '#900', '--danger-line': '#faa',
        '--warn-bg': 'rgba(255, 250, 245, 0.97)', '--warn-line': 'rgba(176, 106, 90, 0.45)',
        '--warn-ink': '#8A4B26', '--err-bg': 'rgba(255, 244, 242, 0.95)',
        '--err-line': 'rgba(192, 57, 43, 0.40)', '--err-ink': '#922B21',
        '--ok-ink': '#2F6F4E',
      }
    },
    // CONSOLE. Not a second dark skin: the existing one is a warm brown with an
    // orange accent and the same shapes as plain, which makes it a palette. This
    // is built on the three things that distinguish the style — LAYERED GREYS
    // rather than one black, so a surface reads as being in front of another
    // without any shadow at all; ONE SIGNAL COLOUR, spent only on state and
    // action, so that a green thing on the screen means something; and content
    // carrying the page, which here means the tree keeps the brightest ink on
    // the screen while the chrome stays a step back.
    //
    // The layers are a sixteenth of a stop apart, enough to separate them and
    // not enough to stripe the interface.
    {
      key: 'console', name: 'theme.console',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.75',
        '--ease-control': '0.14s ease-out',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '20px 20px',
        '--press-transform': 'none', '--press-shadow': 'inset 0 0 0 1px var(--accent)',
        '--active-bg': 'var(--accent-wash)', '--active-ink': 'var(--accent)',
        '--active-shadow': 'inset 0 0 0 1px var(--accent)',
        '--brand-style': 'normal', '--brand-weight': '700',
        '--brand-track': '-0.01em', '--brand-case': 'none',
        '--ui-display': "'SF Mono', 'JetBrains Mono', Menlo, monospace", '--fs-display': '15px',
        '--bd-hair': '0.5px', '--bd-line': '0.5px',
        '--bd-bold': '1px', '--shadow-panel': 'none',
        '--shadow-float': '0 8px 24px var(--shadow)', '--shadow-modal': '0 20px 60px var(--shadow-strong)',
        '--fw-label': '400', '--fw-strong': '600',
        '--ui-sans': "'Inter', system-ui, sans-serif", '--r-control': '4px',
        '--r-surface': '8px', '--label-track': '0.05em',
        '--bg': '#0B0D10', '--bg-canvas': '#12151A',
        '--bg-toolbar': 'linear-gradient(100deg, #0B0D10 0%, #12101C 55%, #0B0D10 100%)', '--bg-soft': '#181C22',
        '--surface': 'linear-gradient(180deg, #1B1826 0%, #181C22 100%)', '--surface-strong': '#E6EAF0',
        '--stash-bg': 'linear-gradient(180deg, #0F1216 0%, #0E0C16 100%)', '--ink': '#E6EAF0',
        '--ink-soft': '#A8B2C0', '--ink-faint': '#8792A3',
        '--ink-inverse': '#0B0D10', '--line': '#242A33',
        '--line-strong': '#39414D', '--canvas-dot': '#1C212A',
        '--trace-grey': '#6B7686', '--domain-tint': '#A594FF',
        '--tree-line': '#D8E0EC', '--tree-ink-strong': '#E6EAF0',
        '--accent': '#3DD68C', '--accent-strong': '#2FB876',
        '--accent-wash': '#0F2118', '--accent-tint': 'rgba(61, 214, 140, 0.10)',
        '--accent-tint-soft': 'rgba(61, 214, 140, 0.05)', '--accent-tint-strong': 'rgba(61, 214, 140, 0.32)',
        '--glass': 'rgba(26, 24, 21, 0.90)', '--glass-strong': 'rgba(26, 24, 21, 0.95)',
        '--glass-soft': 'rgba(40, 36, 30, 0.50)', '--hover-tint': 'rgba(230, 234, 240, 0.05)',
        '--backdrop': 'rgba(0, 0, 0, 0.55)', '--shadow': 'rgba(0, 0, 0, 0.55)',
        '--shadow-strong': 'rgba(0, 0, 0, 0.75)', '--scroll-thumb': 'rgba(200, 190, 170, 0.22)',
        '--scroll-thumb-hover': 'rgba(210, 200, 180, 0.42)', '--scroll-thumb-active': 'rgba(220, 210, 190, 0.60)',
        '--badge': '#3DD68C', '--danger-bg': '#3A1E1C',
        '--danger-ink': '#F5A9A0', '--danger-line': '#6B2E2A',
        '--warn-bg': 'rgba(46, 33, 24, 0.97)', '--warn-line': 'rgba(200, 130, 90, 0.40)',
        '--warn-ink': '#E0A472', '--err-bg': 'rgba(48, 26, 24, 0.95)',
        '--err-line': 'rgba(200, 80, 70, 0.45)', '--err-ink': '#F0928A',
        '--ok-ink': '#6BBF8F',
      }
    },
    // NEUMORPHIC. Surfaces and ground share one colour and only light tells
    // them apart: a white glow from the top left, a blue-grey shade to the
    // bottom right, so a panel reads as pressed out of the background rather
    // than laid on it. Large soft radii to match.
    //
    // ONE DEPARTURE FROM THE PURE FORM, made deliberately. The style proper
    // gives borders the background colour, leaving them at a contrast of 1.0 —
    // invisible — and it is known for exactly that, panels whose edges and
    // pressed states cannot be made out. Here a panel edge does work: a popup
    // sits against the node it describes, the holding area abuts the canvas.
    // The outline stays at 1.45 against the ground: faint enough to keep the
    // manner of the style, firm enough to find.
    {
      key: 'neumorph', name: 'theme.neumorph',
      vars: {
        '--doc-face': 'var(--ui-sans)',
        '--doc-size': '13.5px', '--doc-leading': '1.8',
        '--ease-control': '0.22s ease-in-out',
        '--canvas-pattern': 'radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0)',
        '--canvas-pattern-size': '20px 20px',
        '--press-transform': 'none',
        '--press-shadow': 'inset 3px 3px 6px var(--shadow), inset -3px -3px 6px rgba(255,255,255,0.85)',
        '--active-bg': 'var(--surface)', '--active-ink': 'var(--accent)',
        '--active-shadow': 'inset 3px 3px 6px var(--shadow), inset -3px -3px 6px rgba(255,255,255,0.85)',
        '--brand-style': 'normal', '--brand-weight': '700',
        '--brand-track': '0', '--brand-case': 'none',
        '--ui-display': 'var(--ui-sans)', '--fs-display': '15px',
        '--bd-hair': '1px', '--bd-line': '1px',
        '--bd-bold': '1px', '--shadow-panel': '-4px -4px 8px rgba(255,255,255,0.85), 4px 4px 10px var(--shadow)',
        '--shadow-float': '-6px -6px 12px rgba(255,255,255,0.90), 6px 6px 16px var(--shadow)', '--shadow-modal': '-8px -8px 20px rgba(255,255,255,0.90), 10px 10px 28px var(--shadow-strong)',
        '--fw-label': '600', '--fw-strong': '700',
        '--ui-sans': "'Inter', system-ui, sans-serif", '--r-control': '10px',
        '--r-surface': '16px', '--label-track': '0.05em',
        '--bg': '#EDF1F8', '--bg-canvas': '#EDF1F8',
        '--bg-toolbar': '#EDF1F8', '--bg-soft': '#DCE3EE',
        '--surface': '#EDF1F8', '--surface-strong': '#2A3444',
        '--stash-bg': '#E0E6F0', '--ink': '#2A3444',
        '--ink-soft': '#4E5A6E', '--ink-faint': '#59667B',
        '--ink-inverse': '#FFFFFF', '--line': '#B8C4D6',
        '--line-strong': '#9FAEC5', '--canvas-dot': '#D2DAE7',
        '--trace-grey': '#7C8AA0', '--domain-tint': '#2F49B0',
        '--tree-line': '#2A3444', '--tree-ink-strong': '#1C2531',
        '--accent': '#3B5BDB', '--accent-strong': '#2F49B0',
        '--accent-wash': '#DDE4F7', '--accent-tint': 'rgba(59, 91, 219, 0.09)',
        '--accent-tint-soft': 'rgba(59, 91, 219, 0.05)', '--accent-tint-strong': 'rgba(59, 91, 219, 0.30)',
        '--glass': 'rgba(255, 255, 255, 0.90)', '--glass-strong': 'rgba(255, 255, 255, 0.95)',
        '--glass-soft': 'rgba(255, 255, 255, 0.45)', '--hover-tint': 'rgba(42, 52, 68, 0.04)',
        '--backdrop': 'rgba(20, 20, 20, 0.34)', '--shadow': 'rgba(163, 177, 198, 0.60)',
        '--shadow-strong': 'rgba(163, 177, 198, 0.85)', '--scroll-thumb': 'rgba(0, 0, 0, 0.22)',
        '--scroll-thumb-hover': 'rgba(0, 0, 0, 0.42)', '--scroll-thumb-active': 'rgba(0, 0, 0, 0.60)',
        '--badge': '#3B5BDB', '--danger-bg': '#FDECEC',
        '--danger-ink': '#8E1F1F', '--danger-line': '#F3B5B5',
        '--warn-bg': 'rgba(253, 248, 240, 0.97)', '--warn-line': 'rgba(180, 140, 80, 0.45)',
        '--warn-ink': '#7A5320', '--err-bg': 'rgba(253, 240, 240, 0.95)',
        '--err-line': 'rgba(192, 57, 43, 0.40)', '--err-ink': '#8E1F1F',
        '--ok-ink': '#26654A',
      }
    },
    // ART DECO, taking three of its four elements and saying which one it
    // cannot take.
    //
    // STEPPED CONTOUR: the panel shadows are three solid rings drawing back
    // from the edge with no blur at all — the setback of a tower rather than a
    // cast shadow. RADIATING MOTIF: the canvas ground is a fan of rays from a
    // centre below, which is why the pattern had to become a token and not
    // merely its colour. METALLIC ACCENT: gold, and only on the accent, since
    // the whole point of the guidance is that gold everywhere is not this style.
    //
    // CENTRAL AXIS is the one it cannot have. That symmetry is where the
    // order in this style comes from, and the interface is a toolbar over a
    // holding area beside a canvas — asymmetric by function. The tree in the
    // middle is often near-symmetric, which is as close as an interface built
    // around a document can honestly get.
    {
      key: 'deco', name: 'theme.deco',
      vars: {
        '--doc-face': "'Futura', 'Century Gothic', 'Avenir Next', sans-serif",
        '--doc-size': '13.5px', '--doc-leading': '1.85',
        '--ease-control': '0.18s ease-out',
        '--press-transform': 'none', '--press-shadow': 'inset 0 0 0 2px var(--accent-strong)',
        '--active-bg': 'var(--accent)', '--active-ink': 'var(--ink-inverse)',
        '--active-shadow': '0 0 0 1px var(--accent-strong)', '--brand-style': 'normal',
        '--brand-weight': '600', '--brand-track': '0.18em',
        '--brand-case': 'uppercase', '--ui-display': 'var(--ui-sans)',
        '--fs-display': '16px', '--bd-hair': '1px',
        '--bd-line': '1px', '--bd-bold': '2px',
        '--shadow-panel': '0 0 0 1px #3A3222, 0 0 0 3px #12100C, 0 0 0 4px #6B5C39', '--shadow-float': '0 0 0 1px #6B5C39, 0 0 0 3px #12100C, 0 0 0 4px #C9A227',
        '--shadow-modal': '0 0 0 1px #6B5C39, 0 0 0 4px #12100C, 0 0 0 6px #C9A227, 0 24px 60px var(--shadow-strong)', '--fw-label': '500',
        '--fw-strong': '700', '--ui-sans': "'Inter', system-ui, sans-serif",
        '--r-control': '0px', '--r-surface': '0px',
        '--label-track': '0.16em', '--bg': '#0D0B08',
        '--bg-canvas': '#12100C', '--bg-toolbar': '#0D0B08',
        '--bg-soft': '#1A160F', '--surface': '#17130D',
        '--surface-strong': '#C9A227', '--stash-bg': '#100D09',
        '--ink': '#EDE4CE', '--ink-soft': '#BCAE8E',
        '--ink-faint': '#9A8E73', '--ink-inverse': '#12100C',
        '--line': '#3A3222', '--line-strong': '#6B5C39',
        '--canvas-dot': '#2A2417', '--trace-grey': '#8A7F66',
        '--domain-tint': '#D9B84A', '--tree-line': '#EDE4CE',
        '--tree-ink-strong': '#F5EEDD', '--accent': '#C9A227',
        '--accent-strong': '#A8871C', '--accent-wash': '#231C0C',
        '--accent-tint': 'rgba(201, 162, 39, 0.12)', '--accent-tint-soft': 'rgba(201, 162, 39, 0.06)',
        '--accent-tint-strong': 'rgba(201, 162, 39, 0.35)', '--glass': 'rgba(26, 24, 21, 0.90)',
        '--glass-strong': 'rgba(26, 24, 21, 0.95)', '--glass-soft': 'rgba(40, 36, 30, 0.50)',
        '--hover-tint': 'rgba(201, 162, 39, 0.10)', '--backdrop': 'rgba(0, 0, 0, 0.55)',
        '--shadow': 'rgba(0, 0, 0, 0.70)', '--shadow-strong': 'rgba(0, 0, 0, 0.85)',
        '--scroll-thumb': 'rgba(200, 190, 170, 0.22)', '--scroll-thumb-hover': 'rgba(210, 200, 180, 0.42)',
        '--scroll-thumb-active': 'rgba(220, 210, 190, 0.60)', '--badge': '#C9A227',
        '--danger-bg': '#3A1E1C', '--danger-ink': '#F5A9A0',
        '--danger-line': '#6B2E2A', '--warn-bg': 'rgba(46, 33, 24, 0.97)',
        '--warn-line': 'rgba(200, 130, 90, 0.40)', '--warn-ink': '#E0A472',
        '--err-bg': 'rgba(48, 26, 24, 0.95)', '--err-line': 'rgba(200, 80, 70, 0.45)',
        '--err-ink': '#F0928A', '--ok-ink': '#6BBF8F',
        '--canvas-pattern': 'repeating-conic-gradient(from 0deg at 50% 100%, #2A2417 0deg 1.2deg, transparent 1.2deg 6deg)', '--canvas-pattern-size': '100% 100%',
      }
    },
  ];

  var currentTheme = 'paper';
  // The screen ink, kept in a variable so the render path does not have to ask
  // the DOM for a computed style once per node.
  var screenInk = PAPER_INK;
  var screenInkStrong = PAPER_INK_STRONG;
  // Chrome drawn INTO the canvas SVG rather than by the stylesheet: the fill
  // behind a hollow arrowhead, a drag handle, the pill behind an arrow label.
  // Screen only — every use is already inside a !forExport branch, or is made
  // so below.
  var screenSurface = '#fefdfb';
  var screenAccent = '#B5471F';
  var screenGhost = '#C9C4B6';
  var screenGlass = 'rgba(252, 251, 249, 0.94)';
  var screenFaint = '#9B9890';
  var screenTraceGrey = PAPER_TRACE_GREY;
  // THE DOMAIN SHADE. One opacity serves every skin — 0.11 puts the filled
  // region between 1.20 and 1.21 contrast against the canvas on all four —
  // provided the dark skin gets a colour it can actually carry. At the paper
  // blue a filled region on the dark canvas came out at 1.06, which is to say
  // invisible, and raising the opacity instead would have made the light skins
  // heavy enough to compete with the text.
  var screenDomainTint = '#2540A8';

