/**
 * Accent color theme for the DeepSeek Harness Web GUI (dsh-theme-kit).
 *
 * One `ctx.theme.overrideTokens` layer stacked over the built-in light/dark
 * palettes, so it follows the Appearance preference (light / dark / system)
 * instead of replacing it. Every value is a `{ light, dark }` pair.
 *
 * The accent color is a Host Config field (`accent`, hex string) persisted in
 * the profile. This module derives a full palette from it and re-tints:
 * 1. the `--dsw-static-deepseek-*` / `--dsw-static-blue-*` scales that the
 *    blue accent aliases resolve to (link, info button, business state,
 *    toast action, chart, document selection, trajectory, deep-diving label);
 * 2. the neutral "ink" brand aliases (primary buttons, progress bars,
 *    radio/checkbox accents) and their on-color labels;
 * 3. the component-specific tints that reference those scales.
 *
 * It also contributes a row to Settings → General with a swatch board of
 * common colors, a native color picker and a hex text field.
 */
window.__ModuleLoader__.load({
  id: '@hitangjun/dsh-theme-kit',
  factory(require) {
    const SOURCE = '@hitangjun/dsh-theme-kit'
    const SETTINGS_NS = 'theme-kit'
    const ROW_LOCALE_NS = 'settings.accent-theme'
    const ACCENT_FIELD = 'accent'
    const DEFAULT_ACCENT = '#7c3aed'

    const React = require('react')
    const h = React.createElement

    // ── color math ────────────────────────────────────────────────────────
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

    /** `#rgb` | `#rrggbb` → `{ r, g, b }` 0–255, or null when unparsable. */
    function parseHex(input) {
      let s = String(input ?? '').trim().toLowerCase()
      if (s.startsWith('#')) s = s.slice(1)
      if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('')
      if (!/^[0-9a-f]{6}$/.test(s)) return null
      return {
        r: parseInt(s.slice(0, 2), 16),
        g: parseInt(s.slice(2, 4), 16),
        b: parseInt(s.slice(4, 6), 16),
      }
    }

    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
    const rgbToHex = ({ r, g, b }) => '#' + toHex(r) + toHex(g) + toHex(b)

    /** RGB → HSL (h in degrees 0–360, s/l in 0–1). */
    function rgbToHsl({ r, g, b }) {
      const rn = r / 255, gn = g / 255, bn = b / 255
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
      const l = (max + min) / 2
      if (max === min) return { h: 0, s: 0, l }
      const d = max - min
      const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      let h
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
      else if (max === gn) h = (bn - rn) / d + 2
      else h = (rn - gn) / d + 4
      return { h: h * 60, s, l }
    }

    function hslToRgb(h, s, l) {
      const hue = ((h % 360) + 360) % 360
      const c = (1 - Math.abs(2 * l - 1)) * s
      const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
      const m = l - c / 2
      let rp = 0, gp = 0, bp = 0
      if (hue < 60) [rp, gp] = [c, x]
      else if (hue < 120) [rp, gp] = [x, c]
      else if (hue < 180) [gp, bp] = [c, x]
      else if (hue < 240) [gp, bp] = [x, c]
      else if (hue < 300) [rp, bp] = [x, c]
      else [rp, bp] = [c, x]
      return { r: (rp + m) * 255, g: (gp + m) * 255, b: (bp + m) * 255 }
    }

    /**
     * Build the 11-step light scale and 9-step dark scale for one accent.
     * Mirrors the shape of the stock `deepseek` scale: light mode leans on
     * saturated mid tones for accents and pale tints for surfaces; dark mode
     * uses lighter, softer tones on deep tinted surfaces.
     */
    function buildPalette(hex) {
      const base = parseHex(hex) ?? parseHex(DEFAULT_ACCENT)
      const { h, s } = rgbToHsl(base)
      // Keep the user's saturation. Near-gray inputs (black/gray presets, whose
      // saturation stays below 0.2) are forced neutral so they read like the
      // stock ink palette instead of a faint tint.
      const sat = s < 0.2 ? 0 : clamp(s, 0.12, 1)
      const light = (l, k = 1) => rgbToHex(hslToRgb(h, sat * k, l))
      const dark = (l, k = 0.78) => rgbToHex(hslToRgb(h, sat * k, l))

      const L = {
        50: light(0.972, 0.55), 100: light(0.94, 0.7), 200: light(0.885), 300: light(0.79),
        400: light(0.69), 450: light(0.58), 500: light(0.47), 600: light(0.4),
        700: light(0.33), 800: light(0.27), 900: light(0.2),
      }
      const D = {
        50: dark(0.09), 100: dark(0.12), 200: dark(0.165), 300: dark(0.25),
        400: dark(0.8), 450: dark(0.74), 500: dark(0.67), 600: dark(0.67),
        700: dark(0.58), 800: dark(0.2), 900: dark(0.14),
      }
      return {
        base: rgbToHex(base),
        light: {
          50: L[50], 100: L[100], 200: L[200], 300: L[300], 400: L[400], 450: L[450],
          500: L[500], 600: L[600], 700: L[700], 800: L[800], 900: L[900],
        },
        dark: {
          50: D[50], 100: D[100], 200: D[200], 300: D[300], 400: D[400], 450: D[450],
          500: D[500], 600: D[600], 700: D[700], 800: D[800], 900: D[900],
        },
      }
    }

    /** `{ light, dark }` pair shorthand. */
    const pair = (light, dark) => ({ light, dark })

    /** Map the palette onto the DSH token set (51 tokens). */
    function buildTokens(accentHex) {
      const { light: L, dark: D } = buildPalette(accentHex)
      const tokens = {
        // ── deepseek scale: light-mode accents + tinted surfaces ─────────────
        '--dsw-static-deepseek-50': pair(L[50], D[50]),
        '--dsw-static-deepseek-100': pair(L[100], D[100]),
        '--dsw-static-deepseek-200': pair(L[200], D[200]),
        '--dsw-static-deepseek-300': pair(L[300], D[300]),
        '--dsw-static-deepseek-400': pair(L[400], D[400]),
        '--dsw-static-deepseek-450': pair(L[450], D[450]),
        '--dsw-static-deepseek-500': pair(L[500], D[500]),
        '--dsw-static-deepseek-600': pair(L[600], D[600]),
        '--dsw-static-deepseek-700-delete': pair(L[700], D[700]),
        '--dsw-static-deepseek-800': pair(L[800], D[800]),
        '--dsw-static-deepseek-900': pair(L[900], D[900]),

        // ── blue scale: chart, document selection, trajectory, deep-diving ────
        '--dsw-static-blue-50': pair(L[50], D[50]),
        '--dsw-static-blue-50p': pair(L[50], D[50]),
        '--dsw-static-blue-75': pair(L[100], D[100]),
        '--dsw-static-blue-100': pair(L[100], D[100]),
        '--dsw-static-blue-300': pair(L[300], D[400]),
        '--dsw-static-blue-450': pair(L[450], D[450]),
        '--dsw-static-blue-400': pair(L[400], D[400]),
        '--dsw-static-blue-500': pair(L[500], D[500]),
        '--dsw-static-blue-600': pair(L[600], D[600]),
        '--dsw-static-blue-800': pair(L[800], D[800]),
        '--dsw-static-blue-900': pair(L[900], D[900]),
        '--dsw-static-blue-950': pair(L[900], D[800]),

        // ── brand "ink" aliases: primary buttons, progress, radio accent ──────
        '--dsw-alias-brand-primary': pair(L[500], D[500]),
        '--dsw-alias-brand-text': pair(L[600], D[400]),
        '--dsw-alias-label-on-color': pair('#ffffff', '#ffffff'),
        '--dsw-alias-brand-primary-invert': pair(L[50], L[900]),
        '--dsw-alias-brand-primary-new-colorprimary-new-color': pair(L[500], D[500]),
        // Primary buttons paint `label-primary-foreground` on the fill; the stock
        // dark value is ink-black (for the near-white dark brand), so pin it to
        // white-on-accent in both palettes.
        '--dsw-alias-label-primary-foreground': pair('#ffffff', '#ffffff'),
        '--dsw-alias-button-primary-fill': pair(L[500], D[500]),
        '--dsw-alias-button-primary-hover': pair(L[600], D[450]),
        '--dsw-alias-button-primary-dimmed': pair(L[100], D[800]),
        '--dsw-alias-button-contrast-fill': pair(L[600], D[400]),

        // ── explicit accent aliases (also covered by the scales above) ────────
        '--dsw-alias-button-info-fill': pair(L[500], D[500]),
        '--dsw-alias-button-info-hover': pair(L[600], D[450]),
        '--dsw-alias-link': pair(L[500], D[400]),
        '--dsw-alias-link-hover': pair(L[600], D[450]),
        '--dsw-alias-state-business-primary': pair(L[500], D[500]),
        '--dsw-alias-state-business-tertiary': pair(L[100], D[800]),
        '--dsw-alias-border-selected': pair(L[450], D[500]),
        '--dsw-alias-toast-action': pair(L[100], D[400]),
        '--dsw-alias-trajectory-accent': pair(L[500], D[500]),
        '--dsw-alias-bg-document-selection': pair(
          `color-mix(in srgb, ${L[500]} 40%, transparent)`,
          `color-mix(in srgb, ${D[500]} 40%, transparent)`,
        ),
        '--dsw-alias-chart-messages': pair(L[450], D[500]),
        '--dsw-alias-label-primary-bluish': pair(L[700], D[50]),
        '--dsw-alias-label-deep-diving': pair(L[600], D[400]),
        '--dsw-alias-label-deep-diving-shimmer': pair(L[450], D[400]),

        // ── component-specific tints that reference the blue scales ───────────
        '--dsw-specific-bubble': pair(L[50], D[50]),
        '--dsw-specific-bubble-highlight': pair(L[200], D[200]),
        '--dsw-specific-sidebar-nav-item-active': pair(L[100], D[100]),
        '--dsw-specific-sidebar-nav-item-active-accent': pair(L[100], D[800]),
        '--dsw-specific-sidebar-right-flash': pair(L[500], D[500]),
      }
      return tokens
    }

    const parseOr = (value, fallback) => parseHex(value) ? rgbToHex(parseHex(value)) : fallback
    const DEFAULT_TOKENS = buildTokens(DEFAULT_ACCENT)

    // ── preset swatches ────────────────────────────────────────────────────
    const PRESETS = [
      { value: '#7c3aed', key: 'purple' },
      { value: '#4176e6', key: 'blue' },
      { value: '#0891b2', key: 'cyan' },
      { value: '#0d9488', key: 'teal' },
      { value: '#16a34a', key: 'green' },
      { value: '#ca8a04', key: 'yellow' },
      { value: '#ea580c', key: 'orange' },
      { value: '#dc2626', key: 'red' },
      { value: '#db2777', key: 'pink' },
      { value: '#4f46e5', key: 'indigo' },
      { value: '#0f1115', key: 'black' },
      { value: '#6b7280', key: 'gray' },
    ]

    // ── CSS (self-authored; only --dsw-alias-* tokens, no class leaks) ────
    const CSS = `
.pt-root{display:flex;flex-direction:column;gap:10px;padding:2px 0}
.pt-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pt-label{font-size:13px;color:var(--dsw-alias-label-primary);flex:0 0 auto}
.pt-control{display:flex;align-items:center;gap:6px;border-radius:8px;padding:2px 8px 2px 2px;min-width:0;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}
.pt-swatchbtn{width:26px;height:26px;border-radius:6px;border:none;padding:0;cursor:pointer;flex:0 0 auto;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.pt-swatchbtn.is-active{outline:2px solid var(--dsw-alias-label-primary);outline-offset:2px}
.pt-swatchbtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.pt-native{width:28px;height:28px;border:none;padding:0;background:none;cursor:pointer}
.pt-native::-webkit-color-swatch-wrapper{padding:0}
.pt-native::-webkit-color-swatch{border:none;border-radius:6px}
.pt-native::-moz-color-swatch{border:none;border-radius:6px}
.pt-field{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 120px}
.pt-field input[type=text]{flex:1 1 100px;min-width:0;height:28px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;padding:0 8px;font-family:ui-monospace,monospace}
.pt-field input[type=text]:focus{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pt-field input.is-invalid{border-color:var(--dsw-alias-state-error-primary)}
.pt-hint{font-size:12px;color:var(--dsw-alias-label-secondary)}
`.trim()

    // ── settings row: preset swatches + native picker + hex field ─────────
    function useSyncExternalStoreCompat(subscribe, getSnapshot) {
      return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    }

    function AccentRow({ t, form }) {
      const snapshot = useSyncExternalStoreCompat(
        (listener) => form.subscribe(listener),
        () => form.getSnapshot(),
      )
      const [draft, setDraft] = React.useState(null)
      const ready = snapshot.status === 'ready'
      const accent = parseOr(snapshot.value && snapshot.value.accent, DEFAULT_ACCENT)
      // Drop the draft once the Host accepts a value matching it.
      React.useEffect(() => { if (draft !== null && draft.normalized === accent) setDraft(null) }, [accent, draft])

      const commit = (hex) => {
        const normalized = rgbToHex(parseHex(hex))
        if (normalized === accent) return
        setDraft({ text: normalized, normalized })
        void form.set(ACCENT_FIELD, normalized)
      }
      const onTextInput = (event) => {
        const text = event.target.value
        const parsed = parseHex(text)
        if (parsed) {
          const normalized = rgbToHex(parsed)
          if (normalized !== accent) {
            setDraft({ text, normalized })
            void form.set(ACCENT_FIELD, normalized)
          } else {
            setDraft(null)
          }
        } else {
          setDraft({ text, normalized: accent })
        }
      }
      const onTextBlur = () => { if (draft !== null) setDraft(null) }

      const text = draft === null ? accent : draft.text
      const invalid = parseHex(text) === null
      const preview = (draft && parseHex(draft.text) && rgbToHex(parseHex(draft.text))) || accent

      return h('div', { className: 'pt-root' },
        h('div', { className: 'pt-row' },
          h('span', { className: 'pt-label' }, t('accent.title')),
          h('div', { className: 'pt-control', role: 'group', 'aria-label': t('accent.presets') },
            PRESETS.map(({ value, key }) => h('button', {
              key: value,
              type: 'button',
              className: 'pt-swatchbtn' + (value.toLowerCase() === preview.toLowerCase() ? ' is-active' : ''),
              style: { background: value },
              title: `${t('accent.preset.' + key)} ${value}`,
              'aria-pressed': value.toLowerCase() === preview.toLowerCase(),
              onClick: () => commit(value),
            })),
          ),
        ),
        h('div', { className: 'pt-row' },
          h('div', { className: 'pt-control' },
            h('input', {
              className: 'pt-native',
              type: 'color',
              value: preview.slice(0, 7),
              'aria-label': t('accent.custom'),
              onChange: (event) => commit(event.target.value),
            }),
            h('div', { className: 'pt-field' },
              h('input', {
                type: 'text',
                className: invalid ? 'is-invalid' : undefined,
                value: text,
                spellCheck: false,
                'aria-label': t('accent.hex'),
                'aria-invalid': invalid || undefined,
                onChange: onTextInput,
                onBlur: onTextBlur,
                onKeyDown: (event) => { if (event.key === 'Enter') event.currentTarget.blur() },
              }),
            ),
          ),
          h('span', { className: 'pt-hint' }, ready ? t('accent.hint') : t('accent.loading')),
        ),
      )
    }

    const Style = () => h('style', null, CSS)

    function SettingsRow({ t, form }) {
      return h(React.Fragment, null, h(Style, null), h(AccentRow, { t, form }))
    }

    // ── plugin entry ──────────────────────────────────────────────────────
    return {
      inject: ['theme', 'slots', 'locale', 'configForms'],
      apply(ctx) {
        // Token layer: re-derive the palette whenever the Host accepts a new accent.
        const form = ctx.configForms.get(SETTINGS_NS)
        let current = null
        const applyTokens = () => {
          const snapshot = form.getSnapshot()
          if (snapshot.status !== 'ready' || !snapshot.value) return
          const accent = parseOr(snapshot.value.accent, DEFAULT_ACCENT)
          if (accent === current) return
          current = accent
          ctx.theme.overrideTokens(SOURCE, buildTokens(accent))
        }
        // Paint the default immediately so there is no blue flash before the form resolves.
        ctx.theme.overrideTokens(SOURCE, DEFAULT_TOKENS)
        ctx.effect(() => form.subscribe(applyTokens), 'accent-theme: settings scope adoption')
        applyTokens()

        ctx.effect(() => ctx.locale.register(ROW_LOCALE_NS, {
          zh: {
            'accent.title': '强调色', 'accent.presets': '常用颜色', 'accent.custom': '自定义颜色',
            'accent.hex': '颜色值', 'accent.hint': '输入任意 #RGB / #RRGGBB 颜色值，或打开调色板选取',
            'accent.loading': '正在读取设置…',
            'accent.preset.purple': '紫色', 'accent.preset.blue': '蓝色', 'accent.preset.cyan': '青色',
            'accent.preset.teal': '蓝绿色', 'accent.preset.green': '绿色', 'accent.preset.yellow': '黄色',
            'accent.preset.orange': '橙色', 'accent.preset.red': '红色', 'accent.preset.pink': '粉色',
            'accent.preset.indigo': '靛蓝', 'accent.preset.black': '黑色', 'accent.preset.gray': '灰色',
          },
          en: {
            'accent.title': 'Accent color', 'accent.presets': 'Common colors', 'accent.custom': 'Custom color',
            'accent.hex': 'Color value', 'accent.hint': 'Type any #RGB / #RRGGBB value, or open the palette to pick one',
            'accent.loading': 'Loading settings…',
            'accent.preset.purple': 'Purple', 'accent.preset.blue': 'Blue', 'accent.preset.cyan': 'Cyan',
            'accent.preset.teal': 'Teal', 'accent.preset.green': 'Green', 'accent.preset.yellow': 'Yellow',
            'accent.preset.orange': 'Orange', 'accent.preset.red': 'Red', 'accent.preset.pink': 'Pink',
            'accent.preset.indigo': 'Indigo', 'accent.preset.black': 'Black', 'accent.preset.gray': 'Gray',
          },
        }), 'accent-theme: locale')

        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item',
          id: 'accent-color',
          order: 12,
          locale: ROW_LOCALE_NS,
        }, (props) => h(SettingsRow, { t: props.t, form })))
      },
    }
  },
})
