import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('推荐配置装备本星座的常规纹章', async () => {
  const { data } = JSON.parse(await readFile(new URL('../dist/content.json', import.meta.url), 'utf8'))
  const emblems = new Map(data.species.map(pet => {
    const mark = pet.emblem.find(ref => !ref.$ref.id.includes('_baoshi')).$ref
    return [`${mark.projectId}:${pet.id}`, `${mark.projectId}:${mark.id}`]
  }))
  assert.ok(data.presets.length)
  for (const preset of data.presets) assert.equal(preset.fields.emblem, emblems.get(preset.species), preset.id)
})

test('黄金十二宫十二个原作形态各收录17招，四个隐藏技能在60级', async () => {
  const { data } = JSON.parse(await readFile(new URL('../dist/content.json', import.meta.url), 'utf8'))
  const sorted = data.species.toSorted((a, b) => a.num - b.num)
  assert.deepEqual(sorted.map(pet => pet.num), Array.from({ length: 12 }, (_, i) => i + 308))
  for (const pet of sorted) {
    assert.equal(pet.learnable_skills.length, 17)
    const hidden = pet.learnable_skills.filter(move => move.hidden)
    assert.equal(hidden.length, 4)
    assert.ok(hidden.every(move => move.level === 60))
    assert.equal(pet.emblem.length, 6, '常规纹章及五档魔能宝石')
    assert.equal(new Set(pet.emblem.map(x => x.$ref.id)).size, 6)
  }
})
