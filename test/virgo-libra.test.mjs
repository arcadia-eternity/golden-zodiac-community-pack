import assert from 'node:assert/strict'
import test from 'node:test'
import { mark, scenario, skill } from './scenario.mjs'

const has = (pet, id) => pet.marks.some(m => m.isActive && m.baseId === id)

test('沙罗之果 requires 神之惩戒 and receives 沙罗 healing below one quarter', async t => {
  const fruit = skill('shaluozhiguo')
  const punishment = skill('shenzhichengjie')
  const { a, round } = await scenario(t, {
    left: 318, right: 319, leftMoves: [fruit, punishment], rightMoves: ['skill_zhuangji'],
  })
  const pet = a.activePet
  pet.currentHp = 1
  await round(fruit)
  assert.equal(pet.currentHp, 1)
  await round(punishment)
  assert.ok(has(pet, mark('shenzhichengjie')))
  await round(fruit)
  assert.equal(pet.currentHp, 1 + Math.floor(Math.floor(pet.stat.maxHp / 4) * 135 / 100))
})

test('神佑护盾 absorbs 120 and returns 50 only on depletion', async t => {
  const shield = skill('shenyouhudun')
  const { a, b, round } = await scenario(t, {
    left: 318, right: 318, leftMoves: [shield], rightMoves: [skill('tianwubaolun')],
  })
  await round(shield)
  const getShield = () => a.activePet.marks.find(m => m.baseId === mark('shenyouhudun'))
  assert.equal(getShield()?.stack, 120)
  const hp = b.activePet.currentHp
  for (let strikes = 0; getShield() && strikes < 12; strikes++) {
    assert.equal(b.activePet.currentHp, hp)
    await round(undefined, skill('tianwubaolun'))
  }
  assert.equal(getShield(), undefined)
  assert.equal(b.activePet.currentHp, hp - 50)
})

test('破碎 compares the preceding round and clears its total after an idle round', async t => {
  const shatter = skill('posui')
  const { b, round } = await scenario(t, {
    left: 319, right: 318, leftMoves: [shatter, 'skill_zhuangji'], rightMoves: ['skill_zhuangji'],
  })
  await round(shatter)
  assert.equal(has(b.activePet, 'mark_liuxie'), false)
  await round('skill_zhuangji')
  await round(shatter)
  assert.equal(b.activePet.marks.find(m => m.baseId === 'mark_liuxie')?.stack, 30)
  await round()
  await round()
  await round(shatter)
  assert.equal(has(b.activePet, 'mark_liuxie'), false)
})

test('沙罗双树 provides an immediate heal with protection plus recurring healing', async t => {
  const shelter = skill('shenzhibihu')
  const trees = skill('shaluoshuangshu')
  const { a, round } = await scenario(t, {
    left: 318, right: 319, leftMoves: [shelter, trees], rightMoves: ['skill_zhuangji'],
  })
  await round(shelter)
  const pet = a.activePet
  assert.ok(has(pet, mark('shenzhibihu')))
  pet.currentHp = Math.floor(pet.stat.maxHp / 2)
  const hp = pet.currentHp
  const healing = Math.floor(pet.stat.maxHp / 8)
  await round(trees)
  assert.equal(pet.currentHp, hp + 50 + healing)
  await round()
  assert.equal(pet.currentHp, hp + 50 + 2 * healing)
})

test('庐山亢龙霸 charges the positive pre-hit HP difference to both pets', async t => {
  const move = skill('lushankanglongba')
  const { a, b, battle, round } = await scenario(t, {
    left: 319, right: 318, leftMoves: [move], rightMoves: ['skill_zhuangji'],
  })
  a.activePet.currentHp = 400
  b.activePet.currentHp = 300
  const changes = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE') changes.push([event.data.target, event.data.result.hpLoss])
  })
  await round(move)
  assert.deepEqual(changes.slice(0, 2), [[a.activePet.id, 100], [b.activePet.id, 100]])
  assert.ok(b.activePet.currentHp < 200)
})
