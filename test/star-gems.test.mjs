import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenario, skill, mark } from './scenario.mjs'

const gems = [
  { pet: 308, star: 'xingci', power: 10 },
  { pet: 309, star: 'tianxing', accuracy: [49, 54, 58, 63, 67] },
  { pet: 310, star: 'xuanxing', damage: 10 },
  { pet: 311, star: 'fanxing', damage: 10 },
  { pet: 312, star: 'shuixing' },
  { pet: 313, star: 'chenxing', move: 'chenxing_star', stat: 'spd', baseline: 50, buff: 'chenxingqianghua' },
  { pet: 314, star: 'jinxing', stat: 'def', baseline: 0, buff: 'wufangtisheng' },
  { pet: 315, star: 'shuangxing', power: 10 },
  { pet: 316, star: 'qianxing', power: 10 },
  { pet: 317, star: 'mangxing', power: 10 },
  { pet: 318, star: 'xianxing', power: 10 },
  { pet: 319, star: 'baxing', damage: 15 },
]

function gemstone(name, rank) {
  return mark('emblem_' + name + '_baoshi' + (rank === 1 ? '' : '_lv' + rank))
}

for (const spec of gems) {
  test('五级魔能宝石对应专属★技能 ' + spec.pet, async t => {
    const star = skill(spec.move ?? spec.star)
    const other = spec.pet === 312 ? 'skill_paida' : skill('zhuangji')
    for (let rank = 1; rank <= 5; rank++) {
      await t.test(rank + '级', async t => {
        const { battle, a, b, round } = await scenario(t, {
          left: spec.pet, right: 309, leftMoves: [star, other],
          rightMoves: [skill('zhuangji')], leftEmblem: gemstone(spec.star, rank),
        })
        const pet = a.activePet
        const base = pet.skills.find(move => move.baseId === star)
        const baseStat = spec.stat && pet.stat[spec.stat]
        battle.random = () => 0.3
        const casts = new Map()
        const applyEffects = battle.applyEffects.bind(battle)
        battle.applyEffects = (context, trigger, ...rest) => {
          const result = applyEffects(context, trigger, ...rest)
          if (trigger === 'AfterUseSkillCheck' && context.pet === pet)
            casts.set(context.skill.baseId, { power: context.power, accuracy: context.accuracy })
          return result
        }
        const hits = []
        battle.registerListener(event => {
          if (event.type === 'DAMAGE' && event.data.result?.origin.skillId === star)
            hits.push(event.data.result)
        })
        await round(star)
        assert.equal(casts.get(star)?.power, base.power + (spec.power ?? 0) * rank)
        assert.equal(casts.get(star)?.accuracy, spec.accuracy?.[rank - 1] ?? base.accuracy)
        assert.equal(hits.length, 1)
        const emblem = pet.marks.find(m => m.baseId === gemstone(spec.star, rank))
        assert.ok(emblem)
        const gemModifiers = hits[0].trace.filter(step =>
          step.kind === 'modifier' && JSON.parse(step.id)[0] === emblem.id
        )
        assert.deepEqual(gemModifiers.map(step => step.after - step.before), spec.damage ? [spec.damage * rank] : [])
        if (spec.stat) {
          assert.equal(pet.stat[spec.stat], baseStat + spec.baseline + 10 * rank)
          assert.equal(pet.marks.find(m => m.baseId === mark(spec.buff))?.stack, 10 * rank)
        }
        // The emblem only upgrades its own ★ move.
        b.activePet.currentHp = b.activePet.stat.maxHp
        await round(other)
        const ordinary = pet.skills.find(move => move.baseId === other)
        assert.equal(casts.get(other).power, ordinary.power)
        assert.equal(casts.get(other).accuracy, ordinary.accuracy)
      })
    }
  })
}

test('双星威力达到100后无法触发双星连击，印记仍可用于其他低威力攻击', async t => {
  const combo = skill('shuangzilianji'), star = skill('shuangxing')
  const { battle, a, b, round } = await scenario(t, {
    left: 315, right: 309, leftMoves: [combo, star, skill('zhuangji')],
    leftEmblem: gemstone('shuangxing', 1),
  })
  const n = battle.randomInt.bind(battle)
  battle.randomInt = (min, max) => min === 1 && max === 2 ? 1 : n(min, max)
  battle.random = () => 0.3
  await round(combo)
  const activeCombo = () => a.activePet.marks.find(m => m.isActive && m.baseId === mark('shuangxinglianji'))
  assert.ok(activeCombo())
  const hitCounts = new Map()
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.result)
      hitCounts.set(event.data.result.origin.skillId, event.data.result.origin.hitCount)
  })
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(star)
  assert.ok(activeCombo())
  assert.equal(hitCounts.get(star), 1)
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('zhuangji'))
  assert.equal(hitCounts.get(skill('zhuangji')), 2)
  assert.equal(activeCombo()?.baseId, undefined)
})
