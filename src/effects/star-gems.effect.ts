import {
  attributeModifierPoints,
  conditions,
  defineCodeEffect,
  effect,
  ops,
  targets,
  EffectTrigger as T,
  type EffectModuleContext,
  type baseMarkId,
} from '@arcadia-eternity/content-sdk'

const namespace = 'golden-zodiac-community:'
const gemNames = [
  'xingci',
  'tianxing',
  'xuanxing',
  'fanxing',
  'shuixing',
  'chenxing',
  'jinxing',
  'shuangxing',
  'qianxing',
  'mangxing',
  'xianxing',
  'baxing',
]
const gemByMark = new Map<string, { skill: string; rank: number }>()
for (const name of gemNames) {
  const skill = namespace + 'skill_' + (name === 'chenxing' ? 'chenxing_star' : name)
  for (let rank = 1; rank <= 5; rank++) {
    const suffix = rank > 1 ? '_lv' + rank : ''
    gemByMark.set(namespace + 'mark_emblem_' + name + '_baoshi' + suffix, { skill, rank })
  }
}

function gemRank(source: { baseId: string } | undefined, skill: string | undefined) {
  const gem = source && gemByMark.get(source.baseId)
  return gem && gem.skill === skill ? gem.rank : 0
}

@effect({ id: 'star-gem-power', sourceKind: 'petMark' })
export class StarGemPower {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('star-gem-power'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      operations: ['addPower'],
      apply(ctx) {
        const rank = gemRank(ctx.read(targets.sourceMark.first()), ctx.parent.skill.baseId)
        if (rank && conditions.ownerUsesSkill(ctx)) ops.addPower(10 * rank)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'star-gem-accuracy', sourceKind: 'petMark' })
export class StarGemAccuracy {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('star-gem-accuracy'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      operations: ['addAccuracy'],
      apply(ctx) {
        const rank = gemRank(ctx.read(targets.sourceMark.first()), ctx.parent.skill.baseId)
        // ★天星 starts at 45 accuracy; the five recorded outcomes are 49, 54, 58, 63 and 67.
        if (rank && conditions.ownerUsesSkill(ctx)) ops.addAccuracy([4, 9, 13, 18, 22][rank - 1])(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'star-gem-extra-damage', sourceKind: 'petMark' })
export class StarGemDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('star-gem-extra-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const { trigger, skillId } = ctx.parent.origin
        const rank = gemRank(ctx.read(targets.sourceMark.first()), skillId)
        if (trigger !== 'skill' || !rank || !conditions.selfUsesSkill(ctx)) return
        const perRank = skillId === content.id('skill_baxing') ? 15 : 10
        ops.modifyDamage({ percent: 0, delta: perRank * rank })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'star-gem-defense-mark', sourceKind: 'petMark' })
export class StarGemDefenseMark {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('star-gem-defense-mark'),
      sourceKind: 'petMark',
      triggers: [T.AfterSkillHits],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [
        { operation: 'add', target: 'self', markId: content.id('mark_chenxingqianghua') },
        { operation: 'add', target: 'self', markId: content.id('mark_wufangtisheng') },
      ],
      apply(ctx) {
        const skill = ctx.parent.skill.baseId
        const rank = gemRank(ctx.read(targets.sourceMark.first()), skill)
        if (!rank || !conditions.ownerUsesSkill(ctx)) return
        const id = skill === content.id('skill_chenxing_star') ? 'mark_chenxingqianghua' : 'mark_wufangtisheng'
        const mark = content.marks.get(content.id(id) as baseMarkId)
        if (!mark) throw new Error('Missing mark ' + id)
        ops.addMark(mark, { stack: 10 * rank })(ctx, [ctx.parent.pet])
      },
    })
  }
}

function defenseFromStacks(id: string, attribute: 'def' | 'spd') {
  return defineCodeEffect({
    id,
    sourceKind: 'petMark',
    triggers: [T.OnMarkCreated],
    apply: targets.ownerPet.apply(
      ops.bindAttribute({
        key: 'star-gem-' + attribute,
        attribute,
        operation: 'delta',
        value: targets.sourceMark
          .first()
          .capture({ key: 'source', scope: 'binding' })
          .attribute('stack')
          .follow({ key: 'points' })
          .map(points => attributeModifierPoints(points)),
        stacking: 'append',
        lifetime: 'sourceMark',
        missing: 'detach',
      }),
    ),
  })
}

@effect({ id: 'defense-per-point', sourceKind: 'petMark' })
export class DefensePerPoint {
  static create({ id }: EffectModuleContext) {
    return defenseFromStacks(id('defense-per-point'), 'def')
  }
}

@effect({ id: 'special-defense-per-point', sourceKind: 'petMark' })
export class SpecialDefensePerPoint {
  static create({ id }: EffectModuleContext) {
    return defenseFromStacks(id('special-defense-per-point'), 'spd')
  }
}
