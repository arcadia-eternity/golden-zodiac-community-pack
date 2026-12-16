import assert from 'node:assert/strict'
import test from 'node:test'
import { scenario, mark, skill } from './scenario.mjs'
import { testStarGem } from './star-gem.mjs'

testStarGem({ pet: 316, star: 'qianxing', power: 10 })
testStarGem({ pet: 317, star: 'mangxing', power: 10 })

function active(pet, id) {
  return pet.marks.find(instance => instance.baseId === id && instance.isActive && !instance.isSuppressed)
}

test('磷气、钳刺纹章和尸气按实际吸血结算', async t => {
  const { a, b, round } = await scenario(t, {
    left: 316, right: 317,
    leftMoves: [skill('linqi'), skill('qianci'), skill('juxiejiaosha')],
    rightMoves: [skill('haodangqishi')],
  })
  const user = a.activePet
  const attack = user.stat.atk
  const defense = user.stat.spd
  user.currentHp = 120
  await round(skill('linqi'))
  assert.ok(active(user, mark('linqi')))
  assert.equal(user.currentHp, 120)
  await round(skill('qianci'))
  assert.equal(user.currentHp, 138)
  assert.equal(user.stat.atk, attack + 10)
  assert.equal(user.stat.spd, defense + 10)
  b.activePet.currentHp = b.activePet.stat.maxHp
  a.currentRage = 100
  await round(skill('juxiejiaosha'))
  assert.equal(user.currentHp, 200)
  assert.equal(user.stat.atk, attack + 20)
  assert.equal(user.stat.spd, defense + 20)
})

test('金狮破使对手强力流血并触发猎血', async t => {
  const { a, b, round } = await scenario(t, {
    left: 317, right: 316, leftMoves: [skill('jinshipo')], rightMoves: [skill('jiaoli')],
  })
  a.activePet.currentHp = 100
  await round(skill('jinshipo'))
  const bleed = active(b.activePet, 'mark_qiangliliuxie')
  assert.ok(bleed)
  assert.equal(bleed.stack, 50)
  assert.equal(a.activePet.currentHp, 125)
  const hp = b.activePet.currentHp
  await round()
  assert.equal(b.activePet.currentHp, hp - 50)
  assert.equal(a.activePet.currentHp, 150)
})

test('芒星的物攻提升在首次使用生效且不叠加', async t => {
  const { a, round } = await scenario(t, {
    left: 317, right: 316, leftMoves: [skill('mangxing')], rightMoves: [skill('jiaoli')],
  })
  const attack = a.activePet.stat.atk
  for (let i = 0; i < 2; i++) {
    a.currentRage = 100
    await round(skill('mangxing'))
    assert.equal(a.activePet.stat.atk, attack + 50)
  }
})

test('耀星随星宿领域与层数降低对手速度', async t => {
  const { a, b, round } = await scenario(t, {
    left: 317, right: 316,
    leftMoves: [skill('yaoxing'), skill('xingxiu')], rightMoves: [skill('jiaoli')],
  })
  const speed = b.activePet.stat.spe
  await round(skill('yaoxing'))
  assert.equal(b.activePet.stat.spe, speed - 35)
  a.currentRage = 100
  await round(skill('xingxiu'))
  b.activePet.currentHp = b.activePet.stat.maxHp
  a.currentRage = 100
  await round(skill('yaoxing'))
  assert.equal(b.activePet.stat.spe, speed - 105)
  assert.equal(active(a.activePet, mark('yaoxing')).stack, 3)
})

for (const [draw, expected] of [[0.1633, 2], [0.1634, 0]]) {
  test(`双刃交叉斩将30%降速概率分摊到两击 ${draw}`, async t => {
    const move = skill('shuangrenjiaochazhan')
    const { b, battle, round } = await scenario(t, {
      left: 317, right: 316, leftMoves: [move], rightMoves: [skill('jiaoli')],
    })
    battle.random = () => draw
    await round(move)
    assert.equal(active(b.activePet, 'stat_stage_spe_down')?.stack ?? 0, expected)
  })
}

test('反扑在攻击伤害较低的回合后让烈火斩连击并烧伤', async t => {
  const fireSlash = skill('liehuozhan')
  const { a, b, battle, round } = await scenario(t, {
    left: 317, right: 316,
    leftMoves: [skill('xiongshifanpu'), skill('haodangqishi'), fireSlash],
    rightMoves: [skill('hengxingbadao')],
  })
  for (const move of a.activePet.skills) move.sureHit = true
  const hits = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.result?.origin.skillId === fireSlash && event.data.result.origin.trigger === 'skill') {
      hits.push(event.data.result.origin.hitCount)
    }
  })
  await round(skill('xiongshifanpu'))
  await round(skill('haodangqishi'), skill('hengxingbadao'))
  b.activePet.currentHp = b.activePet.stat.maxHp
  a.currentRage = 100
  await round(fireSlash)
  assert.deepEqual(hits, [2, 2])
  assert.ok(active(b.activePet, 'mark_shaoshang'))
})
