import {
  conditions, effect, on, ops, targets, EffectTrigger as T,
  type baseMarkId, type EffectModuleContext, type NativeEffectContext as Frame,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'

@effect({ id: 'grant-star-field-to-user', sourceKind: 'skill' })
export class GrantStarField {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx) || isStarField(ctx)) return
    const field = content.marks.get(content.id('mark_xingxiulingyu') as baseMarkId)
    if (!field) throw new Error('Missing 星宿领域')
    ops.addMark(field)(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'add-fifteen-to-combat-stats', sourceKind: 'petMark' })
export class BoostCombatStats {
  @on(T.OnMarkCreated)
  static apply(ctx: Frame<T.OnMarkCreated>) {
    for (const stat of ['atk', 'def', 'spa', 'spd', 'spe'] as const)
      targets.ownerPet.apply(ops.addAttributeModifier(stat, 'delta', 15))(ctx)
  }
}
