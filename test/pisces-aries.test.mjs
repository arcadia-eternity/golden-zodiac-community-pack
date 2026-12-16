import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenario, skill, mark } from './scenario.mjs'
import { testStarGem } from './star-gem.mjs'

testStarGem({ pet: 312, star: 'shuixing' })
testStarGem({ pet: 313, star: 'chenxing', move: 'chenxing_star', stat: 'spd', baseline: 50, buff: 'chenxingqianghua' })

function findMark(pet, id) {
  return pet.marks.find(m => m.isActive && m.baseId === id)
}

function guaranteeHits(player) {
  for (const move of player.activePet.skills) move.sureHit = true
}

test('血毒按当前体力扣除13% 低于半血停跳并可在回复后恢复', async t => {
  const poison = skill('xuedu')
  const { a, b, round } = await scenario(t, { left: 312, right: 313, rightReserve: 310, leftMoves: [poison], rightMoves: [skill('zhuangji')] })
  guaranteeHits(a)
  await round(poison)
  const target = b.activePet
  assert.ok(findMark(target, mark('xuedu')))
  const high = Math.floor(target.stat.maxHp * 0.8)
  target.currentHp = high
  await round()
  assert.equal(target.currentHp, high - Math.floor(high * 13 / 100))
  const low = Math.floor((target.stat.maxHp - 1) / 2)
  target.currentHp = low
  await round()
  assert.equal(target.currentHp, low)
  target.currentHp = high
  await round()
  assert.equal(target.currentHp, high - Math.floor(high * 13 / 100))
  const remaining = target.currentHp
  await round(undefined, 'switch')
  assert.equal(findMark(target, mark('xuedu')), undefined)
  assert.equal(findMark(b.activePet, mark('xuedu')), undefined)
  assert.equal(target.currentHp, remaining)
})

test('尘星叠在对手身上 ★辰星第一次使用即给自己加50点特防', async t => {
  const dust = skill('chenxing'), star = skill('chenxing_star')
  const { a, b, round } = await scenario(t, { left: 313, right: 312, leftMoves: [dust, star], rightMoves: ['skill_paida'] })
  guaranteeHits(a)
  const attacker = a.activePet, target = b.activePet
  const ownDefense = attacker.stat.spd, foeDefense = target.stat.spd
  for (let use = 1; use <= 4; use++) {
    target.currentHp = target.stat.maxHp
    a.currentRage = a.maxRage
    await round(dust)
    assert.equal(findMark(target, mark('chenxing')).stack, Math.min(use, 3))
    assert.equal(target.stat.spd, foeDefense + 35 * Math.min(use, 3))
    assert.equal(attacker.stat.spd, ownDefense)
  }
  target.currentHp = target.stat.maxHp
  a.currentRage = a.maxRage
  await round(star)
  assert.equal(attacker.stat.spd, ownDefense + 50)
})

test('水星首次使用即提升50点特攻 再次使用保留同一印记', async t => {
  const star = skill('shuixing')
  const { a, b, round } = await scenario(t, { left: 312, right: 313, leftMoves: [star], rightMoves: [skill('zhuangji')] })
  const pet = a.activePet, initial = pet.stat.spa
  pet.skills.find(move => move.baseId === star).accuracy = 0
  for (let i = 0; i < 2; i++) {
    b.activePet.currentHp = b.activePet.stat.maxHp
    a.currentRage = a.maxRage
    await round(star)
    assert.equal(b.activePet.currentHp, b.activePet.stat.maxHp)
    assert.ok(findMark(pet, mark('shuixing')))
    assert.equal(pet.stat.spa, initial + 50)
  }
})

test('深源漩涡按双方特攻差附伤，保留水星加成并忽略对方特攻强化', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 312, right: 315, leftMoves: ['shuixing', 'shenyuanxuanwo'].map(skill), rightMoves: [skill('yingzhinian')],
  })
  const actor = a.activePet, target = b.activePet
  actor.attributeSystem.updateBaseValue('spa', 360)
  target.attributeSystem.updateBaseValue('spa', 300)
  guaranteeHits(a)
  await round(skill('shuixing'), skill('yingzhinian'))
  assert.equal(actor.stat.spa, 410)
  assert.ok(target.stat.spa > 300)
  target.currentHp = target.stat.maxHp
  const hits = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.target === target.id) hits.push(event.data.result)
  })
  await round(skill('shenyuanxuanwo'))
  assert.ok(hits[0].trace.some(step => step.kind === 'modifier' && step.after - step.before === 110))
})

test('百草丰茂激活林之锢的特攻弱化及百草特性回复', async t => {
  const flourish = skill('baicaofengmao'), weaken = skill('linzhigu')
  const { a, b, round } = await scenario(t, { left: 313, right: 312, leftMoves: [flourish, weaken], rightMoves: ['skill_paida'] })
  guaranteeHits(a)
  a.currentRage = a.maxRage
  a.activePet.currentHp = 100
  await round(weaken)
  assert.ok(findMark(b.activePet, 'stat_stage_atk_down'))
  assert.equal(findMark(b.activePet, 'stat_stage_spa_down')?.baseId, undefined)
  assert.equal(a.activePet.currentHp, 100)
  await round(flourish)
  assert.ok(findMark(a.activePet, mark('baicaofengmao')))
  const before = a.activePet.currentHp
  await round(weaken)
  assert.ok(findMark(b.activePet, 'stat_stage_spa_down'))
  assert.equal(a.activePet.currentHp, before + 30)
})

test('水晶墙以特防的一半生成护盾 可吸收普通攻击', async t => {
  const wall = skill('shuijingqiang')
  const { a, b, round } = await scenario(t, { left: 313, right: 312, leftMoves: [wall, skill('chenxing_star')], rightMoves: ['skill_paida'] })
  guaranteeHits(b)
  a.currentRage = a.maxRage
  const pet = a.activePet
  const initial = pet.stat.spd
  await round(skill('chenxing_star'))
  assert.equal(pet.stat.spd, initial + 50)
  await round(wall)
  const shield = findMark(pet, mark('shuijingqiang'))
  const durability = Math.floor((initial + 50) / 2)
  assert.equal(shield?.stack, durability)
  const hp = pet.currentHp
  await round(undefined, 'skill_paida')
  assert.ok((findMark(pet, mark('shuijingqiang'))?.stack ?? 0) < durability)
  assert.equal(pet.currentHp, hp)
})

test('星辰旋转功按物防值的17%附伤', async t => {
  const move = skill('xingchenxuanzhuangong')
  const { a, b, battle, round } = await scenario(t, { left: 313, right: 312, leftMoves: [move], rightMoves: ['skill_paida'] })
  a.activePet.attributeSystem.updateBaseValue('def', 400)
  b.activePet.attributeSystem.updateBaseValue('maxHp', 5000)
  b.activePet.currentHp = 5000
  const hits = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.target === b.activePet.id) hits.push(event.data.result)
  })
  await round(move)
  assert.ok(hits[0].trace.some(step => step.kind === 'modifier' && step.after - step.before === 68))
})

test('旋刺纹章给玄草附加15点伤害 旋刺本身没有该加成', async t => {
  const mysticGrass = skill('xuancao'), spinSpike = skill('xuanci')
  const { a, b, battle, round } = await scenario(t, {
    left: 313, right: 313, leftMoves: [mysticGrass, spinSpike], rightMoves: [skill('zhuangji')],
  })
  guaranteeHits(a)
  const dealt = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.target === b.activePet.id) dealt.push(event.data.result)
  })
  for (const move of [mysticGrass, spinSpike]) {
    a.currentRage = a.maxRage
    b.activePet.currentHp = b.activePet.stat.maxHp
    await round(move)
  }
  assert.equal(dealt.length, 2)
  const bonuses = dealt.map(result => result.trace.filter(step => step.kind === 'modifier' && step.after - step.before === 15))
  assert.equal(bonuses[0].length, 1)
  assert.equal(bonuses[1].length, 0)
})
