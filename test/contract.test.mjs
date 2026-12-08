import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/** Load client.js the way the DSH browser module system does and capture its registration. */
function captureRegistration() {
  let registration
  globalThis.window = { __ModuleLoader__: { load: (entry) => { registration = entry } } }
  try {
    new Function(source)()
  } finally {
    delete globalThis.window
  }
  return registration
}

const HEX = /^#[0-9a-f]{6}$/
const rgb = (hex) => {
  assert.match(hex, HEX)
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}

/** Run the plugin's `apply` against a minimal stand-in for the DSH client context. */
function boot(accent) {
  const registration = captureRegistration()
  const overrides = []
  const disposers = []
  const slots = []
  const locales = []
  const snapshot = { status: 'ready', value: accent === undefined ? undefined : { accent } }
  let listener = null
  const form = {
    getSnapshot: () => snapshot,
    subscribe: (fn) => { listener = fn; return () => { listener = null } },
    set: async () => {},
  }
  const ctx = {
    effect: (setup) => { const dispose = setup(); if (typeof dispose === 'function') disposers.push(dispose) },
    theme: { overrideTokens: (owner, tokens) => overrides.push({ owner, tokens }) },
    locale: { register: (ns, table) => { locales.push({ ns, table }); return () => {} } },
    slots: {
      inject: (name, setup) => setup(),
      register: (meta) => { slots.push(meta); return () => {} },
    },
    configForms: { get: (ns) => (ns === 'theme-kit' ? form : undefined) },
  }
  const plugin = registration.factory(() => ({ createElement: () => null }))
  plugin.apply(ctx)
  return {
    overrides, disposers, slots, locales, plugin,
    setAccent: (value) => { snapshot.value = { accent: value }; if (listener) listener() },
  }
}

const lastTokens = (app) => app.overrides.at(-1).tokens

test('registers under the package name and contributes a Settings → General row', () => {
  const registration = captureRegistration()
  assert.equal(registration.id, pkg.name)
  const app = boot()
  assert.deepEqual(Array.from(app.plugin.inject, (name) => typeof name), ['string', 'string', 'string', 'string'])
  assert.deepEqual(app.slots.map(({ name, id }) => [name, id]), [['settings.general.item', 'accent-color']])
})

test('paints the default palette before the settings form resolves', () => {
  const app = boot(undefined)
  assert.ok(app.overrides.length >= 1)
  assert.ok(app.overrides.every(({ owner }) => owner === pkg.name))
  assert.match(lastTokens(app)['--dsw-alias-brand-primary'].light, HEX)
})

test('derives one { light, dark } pair for every token it overrides', () => {
  const tokens = lastTokens(boot('#7c3aed'))
  const names = Object.keys(tokens)
  assert.equal(names.length, 52)
  assert.equal(new Set(names).size, 52)
  for (const name of names) {
    assert.match(name, /^--dsw-(static|alias|specific)-/)
    const value = tokens[name]
    for (const mode of ['light', 'dark']) {
      assert.match(value[mode], /^(#[0-9a-f]{6}|color-mix\(in srgb, #[0-9a-f]{6} 40%, transparent\))$/)
    }
  }
})

test('re-tints the brand aliases when the accent changes', () => {
  const app = boot('#7c3aed')
  const [defaultR, , defaultB] = rgb(lastTokens(app)['--dsw-alias-brand-primary'].light)
  assert.ok(defaultB > defaultR, 'the default accent is purple: blue should lead red')

  app.setAccent('#dc2626')
  const [redR, redG, redB] = rgb(lastTokens(app)['--dsw-alias-brand-primary'].light)
  assert.ok(redR > redG && redR > redB, 'a red accent should keep red dominant')

  app.setAccent('#16a34a')
  const [greenR, greenG] = rgb(lastTokens(app)['--dsw-alias-brand-primary'].light)
  assert.ok(greenG > greenR, 'a green accent should keep green dominant')
})

test('falls back to the default accent for a missing or unparsable value', () => {
  const expected = lastTokens(boot('#7c3aed'))
  assert.deepEqual(lastTokens(boot(undefined)), expected)
  const app = boot('#dc2626')
  app.setAccent('not-a-color')
  assert.deepEqual(lastTokens(app), expected)
})

test('keeps near-gray accents neutral instead of tinting them', () => {
  for (const name of ['--dsw-alias-brand-primary', '--dsw-static-deepseek-300', '--dsw-alias-link']) {
    for (const mode of ['light', 'dark']) {
      const [r, g, b] = rgb(lastTokens(boot('#0f1115'))[name][mode])
      assert.ok(r === g && g === b, `${name}.${mode} should be neutral`)
    }
  }
})

test('locale tables cover every key the settings row renders', () => {
  const app = boot()
  assert.deepEqual(app.locales.map(({ ns }) => ns), ['settings.accent-theme'])
  const { table: { zh, en } } = app.locales[0]
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const [, key] of source.matchAll(/t\('(accent\.[a-z.-]+)'\)/g)) {
    assert.ok(key in en, `missing en.${key}`)
    assert.ok(key in zh, `missing zh.${key}`)
  }
  const presets = Array.from(source.matchAll(/key: '([a-z]+)' \}/g), ([, key]) => key)
  assert.equal(presets.length, 12)
  for (const key of presets) assert.ok(`accent.preset.${key}` in en)
})

test('stops following the settings form once the plugin is disposed', () => {
  const app = boot('#7c3aed')
  const before = app.overrides.length
  assert.ok(app.disposers.length >= 1)
  for (const dispose of app.disposers) dispose()
  app.setAccent('#dc2626')
  assert.equal(app.overrides.length, before)
})
