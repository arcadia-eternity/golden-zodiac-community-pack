import {
  conditions, contexts, effect, on, ops, stageLevel, targets, EffectTrigger as T,
  type EffectModuleContext, type NativeEffectContext as Frame, type baseMarkId,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'
import { defense } from './stat-scaling'

function mark(content: EffectModuleContext, id: string) {
  const prototype = content.marks.get(id as baseMarkId)
  if (!prototype) throw new Error('Missing mark ' + id)
  return prototype
}

function directSkill(ctx: Frame<T.OnBeforeCalculateDamage>) {
  return conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger !== 'effect'
}

@effect({ id: 'add-forty-power-with-higher-hp', sourceKind: 'skill' })
export class HigherHpPower {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    const { pet, actualTarget } = ctx.parent
    if (conditions.selfUsesSkill(ctx) && actualTarget && pet.currentHp > actualTarget.currentHp)
      ops.addPower(40)(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-thirty-power-with-higher-max-hp', sourceKind: 'skill' })
export class HigherMaxHpPower {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    const { pet, actualTarget } = ctx.parent
    if (conditions.selfUsesSkill(ctx) && actualTarget && pet.stat.maxHp > actualTarget.stat.maxHp)
      ops.addPower(30)(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-quarter-defense', sourceKind: 'skill' })
export class HealQuarterDefense {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>) {
    const { pet } = ctx.parent
    if (conditions.selfUsesSkill(ctx)) ops.heal(defense.map(amount => Math.floor(amount / 4)))(ctx, [pet])
  }
}

@effect({ id: 'inflict-strong-bleeding', sourceKind: 'skill' })
export class StrongBleeding {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(mark(content, 'mark_qiangliliuxie'))(ctx, [target])
  }
}

@effect({ id: 'minimum-hundred-damage-with-higher-hp', sourceKind: 'skill' })
export class HigherHpDamageFloor {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const actor = ctx.read(targets.ownerPet.first())
    if (directSkill(ctx) && actor && actor.currentHp > ctx.parent.target.currentHp)
      ops.setDamageThreshold({ min: 100 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-nine-percent-defense-with-higher-max-hp', sourceKind: 'skill' })
export class HigherMaxHpDefenseDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const actor = ctx.read(targets.ownerPet.first())
    if (directSkill(ctx) && actor && actor.stat.maxHp > ctx.parent.target.stat.maxHp)
      ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor(amount * 9 / 100)) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-twelve-percent-defense-damage', sourceKind: 'skill' })
export class DefenseDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const actor = ctx.read(targets.ownerPet.first())
    if (directSkill(ctx) && actor)
      ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor(amount * 12 / 100)) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-forty-critical-rate-in-star-field', sourceKind: 'skill' })
export class StarFieldCritical {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.selfUsesSkill(ctx) && isStarField(ctx)) ops.addCritRate(40)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-fifty-special-defense-even-on-miss', sourceKind: 'skill' })
export class GrantSpecialDefense {
  @on(T.AfterSkillHits)
  static apply(ctx: Frame<T.AfterSkillHits>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx))
      ops.addMark(mark(content, content.id('mark_tefangtisheng_50')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'reduce-damage-per-two-percent-missing-hp', sourceKind: 'petMark' })
export class MissingHpResistance {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!conditions.selfBeDamaged(ctx)) return
    const pet = ctx.parent.target
    const reduction = Math.floor((pet.stat.maxHp - pet.currentHp) * 50 / pet.stat.maxHp)
    if (reduction > 0) ops.modifyDamage({ percent: -reduction, delta: 0 })(ctx, [ctx.parent])
  }
}

function addEmblemDamage(ctx: Frame<T.OnBeforeCalculateDamage>, skillId: string) {
  if (directSkill(ctx) && ctx.read(contexts.damageSkill.first())?.id === skillId)
    ops.modifyDamage({ percent: 0, delta: 15 })(ctx, [ctx.parent])
}

@effect({ id: 'add-fifteen-damage-to-savage-raid', sourceKind: 'petMark' })
export class SavageRaidBonus {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    addEmblemDamage(ctx, content.id('skill_manxi'))
  }
}

@effect({ id: 'add-fifteen-damage-to-flash-fist', sourceKind: 'petMark' })
export class FlashFistBonus {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    addEmblemDamage(ctx, content.id('skill_shunquan'))
  }
}

@effect({ id: 'grant-extra-low-power-hit-after-single-roll', sourceKind: 'skill' })
export class GrantExtraHit {
  @on(T.AfterSkillHits)
  static apply(ctx: Frame<T.AfterSkillHits>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.multihitResult === 1)
      ops.addMark(mark(content, content.id('mark_shuangzilianji')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'extra-hit-below-hundred-power', sourceKind: 'petMark' })
export class ExtraHit {
  @on(T.BeforeMultiHit)
  static apply(ctx: Frame<T.BeforeMultiHit>) {
    if (!conditions.ownerUsesSkill(ctx) || ctx.parent.category === 'Status' || ctx.parent.power >= 100) return
    ops.addMultihitResult(1)(ctx, [ctx.parent])
    targets.sourceMark.apply(ops.removeMark())(ctx)
  }
}

@effect({ id: 'gain-fifteen-rage-on-multiple-hits', sourceKind: 'skill' })
export class MultipleHitRage {
  @on(T.AfterSkillHits)
  static apply(ctx: Frame<T.AfterSkillHits>) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.hitResult && ctx.parent.multihitResult > 1)
      ops.addRage(15)(ctx, [ctx.parent.origin])
  }
}

@effect({ id: 'lower-speed-or-apply-dimension', sourceKind: 'skill' })
export class DimensionOrSlow {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (!conditions.selfUsesSkill(ctx) || !target) return
    if (conditions.chance(50)(ctx)) ops.changeStatStage('spe', -1)(ctx, [target])
    else ops.addMark(mark(content, content.id('mark_yiciyuankongjian')))(ctx, [target])
  }
}

@effect({ id: 'lower-speed-fifty', sourceKind: 'petMark' })
export class DimensionSlow {
  @on(T.OnMarkCreated)
  static apply(ctx: Frame<T.OnMarkCreated>) {
    targets.ownerPet.apply(ops.addAttributeModifier('spe', 'delta', -50))(ctx)
  }
}

@effect({ id: 'lower-attack-or-charm', sourceKind: 'skill' })
export class AttackDropOrCharm {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (!conditions.selfUsesSkill(ctx) || !target) return
    if (conditions.chance(70)(ctx)) ops.changeStatStage('atk', -1)(ctx, [target])
    else ops.addMark(mark(content, 'mark_meihuo'))(ctx, [target])
  }
}

@effect({ id: 'consume-dimension-for-two-hundred-damage', sourceKind: 'skill' })
export class ConsumeDimension {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (!directSkill(ctx)) return
    const dimension = ctx.parent.target.marks.find(instance =>
      instance.isActive && !instance.isSuppressed && instance.baseId === content.id('mark_yiciyuankongjian'))
    if (!dimension) return
    ops.payDamageStacks('all', undefined, { percent: 0, delta: 200 })(ctx, [dimension])
  }
}

@effect({ id: 'grant-quarter-reflection', sourceKind: 'skill' })
export class GrantReflection {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx))
      ops.addMark(mark(content, content.id('mark_mingxiangkuilei')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'reflect-quarter-attack-damage', sourceKind: 'petMark' })
export class ReflectQuarterDamage {
  @on(T.PostDamage)
  static apply(ctx: Frame<T.PostDamage>) {
    const damage = ctx.parent.result
    if (conditions.selfBeDamaged(ctx) && damage && damage.hpLoss >= 4)
      targets.damageOriginPet.apply(ops.dealDamage(Math.floor(damage.hpLoss / 4)))(ctx)
  }
}

@effect({ id: 'execute-below-one-hundred-hp', sourceKind: 'skill' })
export class ExecuteBelowHundred {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    const target = ctx.parent.actualTarget
    if (conditions.selfUsesSkill(ctx) && target && target.currentHp < 100)
      ops.executeKill()(ctx, [target])
  }
}

@effect({ id: 'grant-double-boost-next-round', sourceKind: 'skill' })
export class GrantDoubleBoost {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx))
      ops.addMark(mark(content, content.id('mark_qianghuafanbei')))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'double-positive-stages-next-round', sourceKind: 'petMark' })
export class DoublePositiveStages {
  @on(T.OnBeforeAddMark)
  static apply(ctx: Frame<T.OnBeforeAddMark>) {
    if (conditions.ownerReceivesMark(ctx) && conditions.markInCountingRound(ctx) && conditions.statStageChange(undefined, 'up')(ctx))
      ops.setStatLevelMarkLevel(stageLevel(ctx.parent.stack * 2))(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-thirteen-percent-on-even-damage', sourceKind: 'petMark' })
export class HealOnEvenDamage {
  @on(T.OnDamage)
  static apply(ctx: Frame<T.OnDamage>) {
    const { target, result } = ctx.parent
    if (conditions.selfBeDamaged(ctx) && target.isAlive && result && result.hpLoss % 2 === 0)
      ops.heal(Math.floor(target.stat.maxHp * 13 / 100))(ctx, [target])
  }
}
