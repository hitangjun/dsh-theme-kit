import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (file) => readFileSync(path.join(root, file), 'utf8')
const json = (file) => JSON.parse(read(file))
const pkg = json('package.json')
const client = read('client.js')
/** Expand the one wildcard form the manifest uses (`locale/*.json`) into concrete paths. */
const expand = (entry) => (entry.includes('*')
  ? ['en', 'zh'].map((lang) => entry.replace('*', lang))
  : [entry])

test('manifest identifies a publishable DSH bundle', () => {
  assert.equal(pkg.name, '@hitangjun/dsh-theme-kit')
  assert.ok(/^\d+\.\d+\.\d+$/.test(pkg.version), 'a release version has no prerelease tag')
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.license, 'MIT')
  assert.match(read('LICENSE'), /^MIT License/)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.keywords.includes('dsh-plugin'))
  assert.equal(pkg.repository.url, 'git+https://github.com/hitangjun/dsh-theme-kit.git')
  assert.equal(pkg.peerDependencies['@deepseek-ai/cordis'], '^4.1.0')
  assert.equal(pkg.peerDependencies['@deepseek-ai/schemastery'], '>=3.18.5 <4')
})

test('the patch row, the client module and the settings form share one identity', () => {
  const patch = read('cordis.patch.yml')
  const row = /- id: ([\w-]+)\n\s+name: '?([^'\n]+)'?/.exec(patch)
  assert.ok(row, 'patch declares one inserted row')
  assert.equal(row[2], pkg.name)
  assert.ok(client.includes(`id: '${pkg.name}'`), 'client module id equals the package name')
  const ns = /const SETTINGS_NS = '([\w-]+)'/.exec(client)
  assert.equal(ns[1], row[1], 'the settings form namespace is the Host entry id')
})

test('every declared file and export target exists', () => {
  for (const entry of pkg.files) {
    const matches = expand(entry)
    assert.ok(matches.length > 0, entry)
    for (const file of matches) assert.ok(existsSync(path.join(root, file)), `${file} is listed but missing`)
  }
  for (const target of Object.values(pkg.exports)) {
    for (const file of expand(target.replace(/^\.\//, ''))) {
      assert.ok(existsSync(path.join(root, file)), `${file} is exported but missing`)
    }
  }
})

test('locale metadata is complete in English and Chinese', () => {
  for (const lang of ['en', 'zh']) {
    const { meta } = json(`locale/${lang}.json`)
    assert.ok(meta.title.trim().length > 0, `${lang}.meta.title`)
    assert.ok(meta.description.trim().length > 0, `${lang}.meta.description`)
  }
  assert.match(json('locale/en.json').meta.description, /\.$/, 'the English description is one sentence ending with a period')
})

test('the changelog leads with the package version', () => {
  const heading = /^## \[([^\]]+)\]/m.exec(read('CHANGELOG.md'))
  assert.ok(heading, 'CHANGELOG.md has a version heading')
  assert.equal(heading[1], pkg.version)
})

test('the npm tarball contains exactly the shipped files', (t) => {
  const packOptions = {
    cwd: root,
    env: { ...process.env, npm_config_cache: mkdtempSync(path.join(tmpdir(), 'dsh-theme-kit-npm-')) },
    stdio: ['ignore', 'pipe', 'pipe'],
  }
  let packed
  try {
    // Under `npm test`, npm_cli is the JavaScript entry of the running npm, so no shell is needed.
    const npmCli = process.env.npm_execpath
    const run = npmCli
      ? () => execFileSync(process.execPath, [npmCli, 'pack', '--dry-run', '--json'], packOptions)
      : () => execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--dry-run', '--json'], { ...packOptions, shell: process.platform === 'win32' })
    packed = JSON.parse(run().toString())[0]
  } catch (error) {
    t.skip(`npm pack is unavailable here: ${error.message.split('\n')[0]}`)
    return
  }
  const shipped = packed.files.map(({ path: file }) => file).sort()
  const expected = new Set(['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'])
  for (const entry of pkg.files) for (const file of expand(entry)) expected.add(file)
  assert.deepEqual(shipped, Array.from(expected).sort())
  assert.equal(packed.entryCount, shipped.length)
})
