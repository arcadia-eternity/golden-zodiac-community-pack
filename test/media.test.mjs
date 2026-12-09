import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('packaged portraits, battle models, sounds and icons resolve without embedded media', async () => {
  const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
  const [{ data }, manifest, base] = await Promise.all([
    read('../dist/content.json'),
    read('../dist/presentation.json'),
    read('../node_modules/@arcadia-eternity/data-pack-base/dist/presentation.json'),
  ])
  const resources = new Map(manifest.resources.map(row => [row.id, row]))
  const baseResources = new Map(base.resources.map(row => [row.id, row]))
  for (const res of manifest.resources) {
    assert.equal(res.kind, 'http', res.id)
    assert.equal(new URL(res.source).protocol, 'https:', res.id)
    assert.match(res.sha256, /^[0-9a-f]{64}$/, res.id)
  }
  function check(ref, mime, target) {
    assert.ok(ref, target)
    if (typeof ref !== 'string') assert.equal(ref.namespace, 'base', target)
    const resource = typeof ref === 'string' ? resources.get(ref) : baseResources.get(ref.id)
    assert.ok(resource, target)
    assert.equal(resource.mime, mime, target)
  }
  for (const kind of ['species', 'skills', 'marks']) {
    const bindings = manifest.bindings.filter(row => row.target.kind === kind)
    assert.deepEqual(bindings.map(row => row.target.id).sort(), data[kind].map(row => row.id).sort())
    for (const row of bindings) {
      if (kind === 'species') {
        check(row.icon, 'image/png', row.id)
        check(row.portrait, 'image/png', row.id)
        check(row.cry, 'audio/mpeg', row.id)
        assert.equal(row.battle?.renderer, 'seer2-swf', row.id)
        check(row.battle.source, 'application/x-shockwave-flash', row.id)
        check(row.battle.fallback, 'image/png', row.id)
      }
      if (kind === 'skills') {
        check(row.sfx, 'audio/mpeg', row.id)
        check(row.vfx, 'application/x-shockwave-flash', row.id)
      }
      if (kind === 'marks') check(row.icon, 'image/png', row.id)
    }
  }
})
