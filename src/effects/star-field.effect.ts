import {
  conditions,
  effect,
  ops,
  targets,
  EffectTrigger as T,
  type baseMarkId,
  type EffectModuleContext,
  defineCodeEffect,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'

function requireMark(content: EffectModuleContext, id: string) {
  const mark = content.marks.get(id as baseMarkId)
  if (!mark) throw new Error('Missing mark ' + id)
  return mark
}

@effect({ id: 'grant-star-field-to-user', sourceKind: 'skill' })
export class GrantStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-star-field-to-user'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      when: ctx => Boolean(conditions.selfUsesSkill(ctx) && !isStarField(ctx)),
      apply: targets.ownerPet.apply(ops.addMark(requireMark(content, content.id('mark_xingxiulingyu')))),
    })
  }
}

@effect({ id: 'add-fifteen-to-combat-stats', sourceKind: 'petMark' })
export class BoostCombatStats {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-to-combat-stats'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      operations: [{ operation: 'addAttributeModifier', target: 'self' }],
      apply(ctx) {
        for (const stat of ['atk', 'def', 'spa', 'spd', 'spe'] as const)
          targets.ownerPet.apply(ops.addAttributeModifier(stat, 'delta', 15))(ctx)
      },
    })
  }
}
