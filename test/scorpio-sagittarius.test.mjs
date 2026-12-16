import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mark, scenario, skill } from './scenario.mjs'
import { testStarGem } from './star-gem.mjs'

testStarGem({ pet: 308, star: 'xingci', power: 10 })
testStarGem({ pet: 309, star: 'tianxing', accuracy: [49, 54, 58, 63, 67] })

function has(pet, id) {
  return pet.marks.some(m => m.isActive && m.baseId === id)
}

function strikes(battle, target) {
  const damage = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.target === target.id && event.data.damageType !== 'Effect')
      damage.push(event.data)
  })
  return damage
}

test('夜蝶双闪取得两种二级武器并移除已有的一级夜叉', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 308,
    right: 309,
    leftMoves: ['yecha', 'xiewu', 'yedieshuangshan'].map(skill),
  })
  battle.random = () => 0.4
  await round(skill('yecha'))
  assert.ok(has(a.activePet, mark('yijiyecha')))
  await round(skill('xiewu'))
  assert.ok(has(a.activePet, 'stat_stage_atk_up'))
  assert.equal(has(a.activePet, 'stat_stage_spd_up'), false)
  a.currentRage = a.maxRage
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('yedieshuangshan'))
  assert.ok(has(a.activePet, mark('erjiyecha')))
  assert.ok(has(a.activePet, mark('erjihudie')))
  assert.equal(has(a.activePet, mark('yijiyecha')), false)
})

test('一级蝴蝶命中特攻后使对手强力流血并激活蝎噬的回复', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 308,
    right: 309,
    leftMoves: ['hudie', 'duzhe', 'xieshi'].map(skill),
  })
  battle.random = () => 0.4
  await round(skill('hudie'))
  await round(skill('duzhe'))
  assert.ok(has(b.activePet, 'mark_qiangliliuxie'))
  a.activePet.currentHp = 100
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('xieshi'))
  assert.ok(has(a.activePet, mark('xieshihuifu')))
  assert.equal(a.activePet.currentHp, 150)
})

test('射手标记让后续每次直接攻击增加35点伤害', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 309,
    right: 308,
    leftMoves: [skill('feixing'), skill('sheshoubiaoji')],
  })
  battle.random = () => 0.6
  const hits = strikes(battle, b.activePet)
  await round(skill('feixing'))
  const baseline = hits.at(-1).damage
  await round(skill('sheshoubiaoji'))
  assert.ok(has(b.activePet, mark('sheshoubiaoji')))
  b.activePet.currentHp = b.activePet.stat.maxHp
  a.currentRage = a.maxRage
  await round(skill('feixing'))
  assert.equal(hits.at(-1).damage, baseline + 35)
})

test('连续使用天星必定暴击并清除对手的特防强化', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 309,
    right: 308,
    leftMoves: [skill('tianxing'), skill('huanbu')],
    rightMoves: [skill('hudie'), skill('xiewu')],
  })
  battle.random = () => 0.35
  const hits = strikes(battle, b.activePet)
  await round(undefined, skill('hudie'))
  await round(undefined, skill('xiewu'))
  assert.ok(has(b.activePet, 'stat_stage_spd_up'))
  await round(skill('tianxing'))
  assert.equal(hits.at(-1).isCrit, false)
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('tianxing'))
  assert.equal(hits.at(-1).isCrit, true)
  assert.equal(has(b.activePet, 'stat_stage_spd_up'), false)
  await round(skill('huanbu'))
  a.currentRage = a.maxRage
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('tianxing'))
  assert.equal(hits.at(-1).isCrit, false)
})

test('充能只在下回合增加伤害', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 309,
    right: 308,
    leftMoves: [skill('feixing'), skill('chongneng')],
  })
  battle.random = () => 0.6
  const hits = strikes(battle, b.activePet)
  const fire = async name => {
    a.currentRage = a.maxRage
    b.activePet.currentHp = b.activePet.stat.maxHp
    await round(skill(name))
    return hits.at(-1).damage
  }
  const uncharged = await fire('feixing')
  await fire('chongneng')
  assert.ok(has(a.activePet, mark('chongneng')))
  const charged = await fire('feixing')
  assert.ok(Math.abs(charged - 1.5 * uncharged) <= 2)
  assert.equal(has(a.activePet, mark('chongneng')), false)
  assert.equal(await fire('feixing'), uncharged)
})

test('流星在自己的星宿领域中从两段攻击变为三段', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 308, right: 309, leftMoves: [skill('xingxiu'), skill('liuxing')],
  })
  battle.random = () => 0.4
  const hits = strikes(battle, b.activePet)
  await round(skill('liuxing'))
  assert.equal(hits[0].result.origin.hitCount, 2)
  await round(skill('xingxiu'))
  assert.ok(has(a.activePet, mark('xingxiulingyu')))
  hits.length = 0
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('liuxing'))
  assert.equal(hits[0].result.origin.hitCount, 3)
})

test('狙击在射手标记下无视零命中，星刺在命中后赋予必中印记', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 309, right: 308, leftMoves: [skill('juji'), skill('sheshoubiaoji')], rightMoves: [skill('xingci')],
  })
  battle.random = () => 0.6
  const hits = strikes(battle, b.activePet)
  a.activePet.skills.find(s => s.baseId === skill('juji')).accuracy = 0
  await round(skill('juji'), skill('xingci'))
  assert.equal(hits.length, 0)
  assert.ok(has(b.activePet, 'mark_bizhong'))
  await round(skill('sheshoubiaoji'))
  assert.ok(has(b.activePet, mark('sheshoubiaoji')))
  hits.length = 0
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('juji'))
  assert.equal(hits.length, 1)
})
