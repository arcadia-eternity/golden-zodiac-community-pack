import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mark, scenario, skill } from './scenario.mjs'

const field = mark('xingxiulingyu')
const cast = skill('xingxiu')
const stats = ['atk', 'def', 'spa', 'spd', 'spe']
const combatStats = pet => stats.map(stat => pet.stat[stat])
const fields = pet => pet.marks.filter(item => item.isActive && item.baseId === field)

test('星宿只给使用者五项能力值各加15，重复使用不会叠加，换场后保留', async t => {
  const { a, b, round } = await scenario(t, {
    left: 308, leftMoves: [cast], leftReserve: 309,
    right: 310, rightMoves: [cast],
  })
  const pet = a.activePet
  const initial = combatStats(pet)
  const boosted = initial.map(stat => stat + 15)
  const maxHp = pet.stat.maxHp
  a.currentRage = 100
  await round(cast)
  assert.deepEqual(combatStats(pet), boosted)
  assert.equal(pet.stat.maxHp, maxHp)
  assert.equal(fields(pet).length, 1)
  assert.ok(fields(pet)[0].base.tags.includes('immune_star_shift'))
  assert.equal(fields(a.team[1]).length, 0)
  assert.equal(fields(b.activePet).length, 0)

  await round(cast)
  assert.equal(fields(pet).length, 1)
  assert.deepEqual(combatStats(pet), boosted)

  await round('switch')
  assert.equal(fields(a.activePet).length, 0)
  assert.equal(fields(pet).length, 1)
  await round('switch')
  assert.equal(a.activePet, pet)
  assert.equal(fields(pet).length, 1)
  assert.deepEqual(combatStats(pet), boosted)
})
