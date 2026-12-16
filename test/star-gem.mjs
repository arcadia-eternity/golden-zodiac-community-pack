import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenario, skill, mark } from './scenario.mjs'

export function gemstone(name, rank) {
  return mark('emblem_' + name + '_baoshi' + (rank === 1 ? '' : '_lv' + rank))
}

export function testStarGem(spec) {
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
