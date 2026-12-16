import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenario, skill, mark } from './scenario.mjs'
import { testStarGem } from './star-gem.mjs'

testStarGem({ pet: 310, star: 'xuanxing', damage: 10 })
testStarGem({ pet: 311, star: 'fanxing', damage: 10 })

const findMark = (pet, id) => pet.marks.find(m => m.isActive && m.baseId === id)
const rings = pet => findMark(pet, mark('bingjiehuan'))?.stack ?? 0
function refill(player) {
  player.currentRage = player.maxRage
  player.activePet.currentHp = player.activePet.stat.maxHp
}
function guaranteeHits(player) {
  for (const move of player.activePet.skills) move.sureHit = true
}

test('冰结环逐回合增长，消费量决定特攻收益，冰灵柩需要三个环', async t => {
  const apply = skill('bingjiehuan'),
    freeze = skill('binglingjiu'),
    spend = skill('lengkushanji')
  const { a, b, round } = await scenario(t, {
    left: 311,
    leftMoves: [apply, freeze, spend],
    right: 310,
    rightMoves: [skill('zhuangji')],
  })
  guaranteeHits(a)
  const initialSpa = a.activePet.stat.spa
  await round(apply)
  assert.equal(rings(b.activePet), 1)
  await round(freeze)
  assert.equal(rings(b.activePet), 2)
  assert.equal(a.activePet.stat.spa, initialSpa)
  assert.equal(findMark(b.activePet, 'mark_bingdong')?.baseId, undefined)
  refill(a)
  await round(freeze)
  assert.equal(rings(b.activePet), 0)
  assert.ok(findMark(b.activePet, 'mark_bingdong'))
  assert.equal(a.activePet.stat.spa, initialSpa + 30)
  for (let i = 0; i < 5; i++) {
    refill(a)
    refill(b)
    await round(i === 0 ? apply : spend)
  }
  assert.equal(a.activePet.stat.spa, initialSpa + 60)
})

test('冻结冰星在两个环时打一次，三个环时打四次并消费一环', async t => {
  const apply = skill('bingjiehuan'),
    combo = skill('dongjiebingxing')
  const { a, b, round, battle } = await scenario(t, {
    left: 311,
    leftMoves: [apply, combo],
    right: 310,
    rightMoves: [skill('zhuangji')],
  })
  const hits = []
  battle.registerListener(message => {
    if (message.type === 'DAMAGE' && message.data.result?.origin.skillId === combo)
      hits.push(message.data.result.origin.hitCount)
  })
  guaranteeHits(a)
  await round(apply)
  await round(combo)
  assert.deepEqual(hits, [1])
  assert.equal(rings(b.activePet), 2)
  hits.length = 0
  refill(a)
  refill(b)
  await round(combo)
  assert.ok(hits.length >= 1)
  assert.ok(
    hits.every(count => count === 4),
    JSON.stringify(hits),
  )
  assert.equal(rings(b.activePet), 2)
})

test('★旋星未命中也给下一回合增加35点速度', async t => {
  const star = skill('xuanxing')
  const { a, b, round } = await scenario(t, {
    left: 310,
    leftMoves: [star],
    right: 311,
    rightMoves: [skill('zhuangji')],
  })
  const initialSpeed = a.activePet.stat.spe
  const initialHp = b.activePet.currentHp
  const move = a.activePet.skills.find(move => move.baseId === star)
  move.accuracy = 0
  await round(star)
  assert.equal(b.activePet.currentHp, initialHp)
  assert.equal(a.activePet.stat.spe, initialSpeed + 35)
  await round()
  assert.equal(a.activePet.stat.spe, initialSpeed)
})

test('先手旋尾反弹本回合实际损失体力的四分之一', async t => {
  const tail = skill('xuanwei')
  const { a, b, round, battle } = await scenario(t, {
    left: 310,
    leftMoves: [tail],
    right: 311,
    rightMoves: [skill('zhuangji')],
  })
  a.activePet.skills.find(move => move.baseId === tail).priority = 1
  guaranteeHits(a)
  guaranteeHits(b)
  const damage = []
  battle.registerListener(message => {
    if (message.type === 'DAMAGE') damage.push(message.data)
  })
  await round(tail, skill('zhuangji'))
  const incoming = damage.find(hit => hit.target === a.activePet.id)
  const reflected = damage.find(hit => hit.target === b.activePet.id && hit.result.origin.trigger === 'effect')
  assert.ok(incoming)
  assert.ok(reflected)
  assert.equal(reflected.result.hpLoss, Math.floor(incoming.result.hpLoss / 4))
  assert.equal(findMark(a.activePet, mark('xuanwei'))?.baseId, undefined)
})

test('极星命中恢复35点体力，星宿领域使恢复量翻倍', async t => {
  const heal = skill('jixing'),
    field = skill('xingxiu')
  const { a, b, round } = await scenario(t, {
    left: 311,
    leftMoves: [heal, field],
    right: 310,
    rightMoves: [skill('zhuangji')],
  })
  guaranteeHits(a)
  a.activePet.currentHp = 100
  await round(heal)
  assert.equal(a.activePet.currentHp, 135)
  a.currentRage = a.maxRage
  await round(field)
  a.currentRage = a.maxRage
  refill(b)
  a.activePet.currentHp = 100
  await round(heal)
  assert.equal(a.activePet.currentHp, 170)
})

test('冰结环每回合增长，达到六层后再次命中也不超上限', async t => {
  const apply = skill('bingjiehuan')
  const { a, b, round } = await scenario(t, {
    left: 311,
    leftMoves: [apply],
    right: 310,
    rightMoves: [skill('zhuangji')],
  })
  guaranteeHits(a)
  await round(apply)
  for (const expected of [2, 3, 4, 5, 6, 6]) {
    await round()
    assert.equal(rings(b.activePet), expected)
  }
  refill(b)
  await round(apply)
  assert.equal(rings(b.activePet), 6)
})

test('冰结环随原目标换下，后排暂停增长，重新上场后继续叠加', async t => {
  const apply = skill('bingjiehuan')
  const { a, b, round } = await scenario(t, {
    left: 311, leftMoves: [apply], right: 310, rightReserve: 313,
  })
  guaranteeHits(a)
  const target = b.activePet
  await round(apply)
  assert.equal(rings(target), 1)
  await round(undefined, 'switch')
  const saved = rings(target)
  assert.ok(saved > 0)
  assert.equal(rings(b.activePet), 0)
  await round()
  assert.equal(rings(target), saved)
  await round(undefined, 'switch')
  assert.equal(b.activePet, target)
  await round()
  assert.equal(rings(target), saved + 1)
})
