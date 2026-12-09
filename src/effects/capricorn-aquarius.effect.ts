import {
  attributeModifierPoints,
  conditions,
  contexts,
  defineEffectState,
  effect,
  on,
  ops,
  targets,
  EffectTrigger as T,
  type EffectModuleContext,
  type NativeEffectContext as Frame,
  type Pet,
  type baseMarkId,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'

function prototype(content: EffectModuleContext, id: string) {
  const result = content.marks.get(id as baseMarkId)
  if (!result) throw new Error('Missing mark ' + id)
  return result
}

function iceRing(pet: Pet | undefined, content: EffectModuleContext) {
  return pet?.marks.find(m => m.isActive && !m.isSuppressed && m.baseId === content.id('mark_bingjiehuan'))
}

function payRings(
  ctx: Frame<T.BeforeMultiHit | T.OnHit>,
  content: EffectModuleContext,
  required: number,
  cost: number,
) {
  const ring = iceRing(ctx.parent.actualTarget, content)
  if (!ring || ring.stack < required) return false
  const before = ring.stack
  ops.consumeStacks(cost)(ctx, [ring])
  return before - ring.stack === cost
}

function directHit(ctx: Frame<T.OnBeforeCalculateDamage>) {
  return conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger !== 'effect'
}

@effect({ id: 'higher-def-adds-half-damage', sourceKind: 'skill' })
export class HigherDefAddsHalfDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!directHit(ctx)) return
    const actor = ctx.read(targets.ownerPet.first())
    const target = ctx.parent.target
    if (actor && actor.stat.def > target.stat.def) ops.modifyDamage({ percent: 50, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'higher-atk-adds-half-damage', sourceKind: 'skill' })
export class HigherAtkAddsHalfDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!directHit(ctx)) return
    const actor = ctx.read(targets.ownerPet.first())
    const target = ctx.parent.target
    if (actor && actor.stat.atk > target.stat.atk) ops.modifyDamage({ percent: 50, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'higher-atk-and-def-adds-half-damage', sourceKind: 'skill' })
export class HigherAtkAndDefAddsHalfDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!directHit(ctx)) return
    const actor = ctx.read(targets.ownerPet.first())
    const target = ctx.parent.target
    if (actor && actor.stat.atk > target.stat.atk && actor.stat.def > target.stat.def)
      ops.modifyDamage({ percent: 50, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'higher-atk-adds-fifty-damage', sourceKind: 'skill' })
export class HigherAtkAddsFiftyDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!directHit(ctx)) return
    const actor = ctx.read(targets.ownerPet.first())
    const target = ctx.parent.target
    if (actor && actor.stat.atk > target.stat.atk) ops.modifyDamage({ percent: 0, delta: 50 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'minimum-ninety-damage', sourceKind: 'skill' })
export class MinimumNinetyDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (directHit(ctx)) ops.setDamageThreshold({ min: 90 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'reflect-quarter-on-first-action', sourceKind: 'skill' })
export class ReflectQuarterOnFirstAction {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && conditions.firstSkillThisTurn(ctx))
      ops.addMark(prototype(content, content.id('mark_xuanwei')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'reflect-quarter-of-damage', sourceKind: 'petMark' })
export class ReflectQuarterOfDamage {
  @on(T.OnDamage)
  static apply(ctx: Frame<T.OnDamage>) {
    if (!conditions.selfBeDamaged(ctx)) return
    const origin = ctx.read(targets.damageOriginPet.first())
    const hpLoss = ctx.parent.result?.hpLoss ?? 0
    if (origin && origin !== ctx.parent.target && !conditions.thisEffectCausedDamage(ctx) && hpLoss >= 4)
      ops.dealDamage(Math.floor(hpLoss / 4))(ctx, [origin])
  }
}

@effect({ id: 'star-field-adds-sixty-five-damage', sourceKind: 'skill' })
export class StarFieldAddsSixtyFiveDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (directHit(ctx) && isStarField(ctx)) ops.modifyDamage({ percent: 0, delta: 65 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-speed-35-next-round', sourceKind: 'skill' })
export class GrantSpeed35NextRound {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx))
      ops.addMark(prototype(content, content.id('mark_tisu_35')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'gain-thirty-five-speed', sourceKind: 'petMark' })
export class GainThirtyFiveSpeed {
  @on(T.OnMarkCreated)
  static apply(ctx: Frame<T.OnMarkCreated>) {
    targets.ownerPet.apply(ops.addAttributeModifier('spe', 'delta', 35))(ctx)
  }
}

@effect({ id: 'physical-hits-add-thirty-five-percent-of-power', sourceKind: 'petMark' })
export class PhysicalHitsAddThirtyFivePercentOfPower {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const use = contexts.nearestSkillUse(ctx)
    if (directHit(ctx) && use?.category === 'Physical')
      ops.modifyDamage({ percent: 0, delta: Math.floor((use.power * 35) / 100) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-twenty-accuracy-to-leaping-strike', sourceKind: 'petMark' })
export class AddTwentyAccuracyToLeapingStrike {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_yuexi'))
      ops.addAccuracy(20)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-ice-ring', sourceKind: 'skill' })
export class GrantIceRing {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget)
      ops.addMark(prototype(content, content.id('mark_bingjiehuan')))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'grow-ice-ring-each-round', sourceKind: 'petMark' })
export class GrowIceRingEachRound {
  @on(T.TurnStart)
  static apply(ctx: Frame<T.TurnStart>) {
    if (conditions.ownerIsActive(ctx)) targets.sourceMark.apply(ops.addStacks(1))(ctx)
  }
}

@effect({ id: 'ten-power-per-ice-ring', sourceKind: 'skill' })
export class TenPowerPerIceRing {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const ring = iceRing(ctx.parent.actualTarget, content)
    if (ring) ops.addPower(ring.stack * 10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'spend-ice-ring-for-fifty-damage', sourceKind: 'skill' })
export class SpendIceRingForFiftyDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (!directHit(ctx)) return
    const ring = iceRing(ctx.parent.target, content)
    if (ring) ops.payDamageStacks(1, undefined, { percent: 0, delta: 50 })(ctx, [ring])
  }
}

@effect({ id: 'four-strikes-above-two-ice-rings', sourceKind: 'skill' })
export class FourStrikesAboveTwoIceRings {
  @on(T.BeforeMultiHit)
  static apply(ctx: Frame<T.BeforeMultiHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.hitResult && payRings(ctx, content, 3, 1))
      ops.addMultihitResult(3)(ctx, [ctx.parent])
  }
}

@effect({ id: 'ten-damage-per-ice-ring', sourceKind: 'skill' })
export class TenDamagePerIceRing {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (!directHit(ctx)) return
    const ring = iceRing(ctx.parent.target, content)
    if (ring) ops.modifyDamage({ percent: 0, delta: ring.stack * 10 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'spend-three-ice-rings-to-freeze', sourceKind: 'skill' })
export class SpendThreeIceRingsToFreeze {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget && payRings(ctx, content, 3, 3))
      ops.addMark(prototype(content, 'mark_bingdong'))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'spend-one-of-three-ice-rings-for-frostbite', sourceKind: 'skill' })
export class SpendOneOfThreeIceRingsForFrostbite {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget && payRings(ctx, content, 3, 1))
      ops.addMark(prototype(content, 'mark_dongshang'))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'ten-percent-damage-above-one-ice-ring', sourceKind: 'skill' })
export class TenPercentDamageAboveOneIceRing {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (directHit(ctx) && (iceRing(ctx.parent.target, content)?.stack ?? 0) > 1)
      ops.modifyDamage({ percent: 10, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-thirty-five-doubled-in-star-field', sourceKind: 'skill' })
export class HealThirtyFiveDoubledInStarField {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>) {
    if (conditions.selfUsesSkill(ctx)) ops.heal(isStarField(ctx) ? 70 : 35)(ctx, [ctx.parent.pet])
  }
}

const ringBonus = defineEffectState({ id: 'golden-zodiac-community:consumed-ice-ring-spa', type: 'number', default: 0 })

@effect({ id: 'gain-ten-special-attack-per-ice-ring', sourceKind: 'petMark' })
export class GainTenSpecialAttackPerIceRing {
  @on(T.OnConsumeStack)
  static apply(ctx: Frame<T.OnConsumeStack>, content: EffectModuleContext) {
    const actor = ctx.read(targets.ownerPet.first())
    if (
      !actor ||
      ctx.parent.mark.baseId !== content.id('mark_bingjiehuan') ||
      contexts.nearestSkillUse(ctx)?.pet !== actor
    )
      return
    const previous = ctx.getEffectState(ringBonus)
    const gain = Math.min(60 - previous, ctx.parent.actualAmount * 10)
    if (gain <= 0) return
    ctx.ops.setEffectState(ringBonus, previous + gain)
    ops.addAttributeModifier('spa', 'delta', attributeModifierPoints(gain))(ctx, [actor])
  }
}

@effect({ id: 'add-fifteen-damage-to-star-drill', sourceKind: 'petMark' })
export class AddFifteenDamageToStarDrill {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (directHit(ctx) && ctx.parent.origin.skillId === content.id('skill_xingzuan'))
      ops.modifyDamage({ percent: 0, delta: 15 })(ctx, [ctx.parent])
  }
}
