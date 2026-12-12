
import {
  conditions, defineEffectState, effect, on, ops, targets, values, EffectTrigger as T,
  type BaseMark, type baseMarkId, type EffectModuleContext, type NativeEffectContext as Frame, type Pet,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'
import { specialDefense } from './stat-scaling'

function prototype(content: EffectModuleContext, id: string, shared = false): BaseMark {
  const mark = content.marks.get((shared ? id : content.id(id)) as baseMarkId)
  if (!mark) throw new Error('Missing mark: ' + id)
  return mark
}

function carries(pet: Pet, baseId: string) {
  return pet.marks.some(mark => mark.baseId === baseId && mark.isActive && !mark.isSuppressed)
}

const thisRoundBalance = defineEffectState({ id: 'golden-zodiac-community:this-round-damage-balance', type: 'number', default: 0 })
const previousBalance = defineEffectState({ id: 'golden-zodiac-community:previous-round-damage-balance', type: 'number', default: 0 })

@effect({ id: 'compare-previous-round-damage', sourceKind: 'skill' })
export class ComparePreviousRoundDamage {
  @on(T.OnDamage)
  static record(ctx: Frame<T.OnDamage>) {
    const owner = ctx.read(targets.ownerPet.first())
    const opponent = ctx.read(targets.opponentActive.first())
    const { origin, result, target } = ctx.parent
    if (!owner || !opponent || !result || origin.trigger === 'effect') return
    let balance = ctx.getEffectState(thisRoundBalance)
    if (origin.petId === owner.id && target === opponent) balance += result.hpLoss
    else if (origin.petId === opponent.id && target === owner) balance -= result.hpLoss
    else return
    ctx.ops.setEffectState(thisRoundBalance, balance)
  }

  @on(T.TurnEnd)
  static finish(ctx: Frame<T.TurnEnd>) {
    ctx.ops.setEffectState(previousBalance, ctx.getEffectState(thisRoundBalance))
    ctx.ops.setEffectState(thisRoundBalance, 0)
  }
}

@effect({ id: 'grant-damage-reflection', sourceKind: 'skill' })
export class GrantDamageReflection {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    ops.addMark(prototype(content, 'mark_shenzhichengjie'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'add-forty-damage-with-punishment', sourceKind: 'skill' })
export class AddFortyDamageWithPunishment {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.read(targets.ownerPet.first())
    if (pet && ctx.parent.origin.trigger !== 'effect' && carries(pet, content.id('mark_shenzhichengjie')))
      ops.modifyDamage({ percent: 0, delta: 40 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-quarter-with-punishment', sourceKind: 'skill' })
export class HealQuarterWithPunishment {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.parent.pet
    if (carries(pet, content.id('mark_shenzhichengjie'))) ops.heal(Math.floor(pet.stat.maxHp / 4))(ctx, [pet])
  }
}

@effect({ id: 'halve-chance-drop-random-offense', sourceKind: 'skill' })
export class HalveChanceDropRandomOffense {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.parent.actualTarget && conditions.chance(50)(ctx)) {
      const stat = ctx.read(values.randomInt(0, 1)) ? 'atk' : 'spa'
      ops.changeStatStage(stat, -1)(ctx, [ctx.parent.actualTarget])
    }
  }
}

@effect({ id: 'grant-divine-protection', sourceKind: 'skill' })
export class GrantDivineProtection {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    ops.addMark(prototype(content, 'mark_shenzhibihu'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'grant-reflecting-shield', sourceKind: 'skill' })
export class GrantReflectingShield {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    ops.addMark(prototype(content, 'mark_shenyouhudun'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'grant-turn-healing-and-heal-with-protection', sourceKind: 'skill' })
export class GrantTurnHealingAndHealWithProtection {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.parent.pet
    ops.addMark(prototype(content, 'mark_shaluoshuangshu'))(ctx, [pet])
    if (carries(pet, content.id('mark_shenzhibihu'))) ops.heal(50)(ctx, [pet])
  }
}

@effect({ id: 'strong-bleed-with-protection', sourceKind: 'skill' })
export class StrongBleedWithProtection {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.parent.actualTarget && carries(ctx.parent.pet, content.id('mark_shenzhibihu')))
      ops.addMark(prototype(content, 'mark_qiangliliuxie', true))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'add-seventeen-percent-special-defense', sourceKind: 'skill' })
export class AddSeventeenPercentSpecialDefense {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.read(targets.ownerPet.first())
    if (pet && ctx.parent.origin.trigger !== 'effect')
      ops.modifyDamage({ percent: 0, delta: specialDefense.map(amount => Math.floor(amount * 17 / 100)) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'raise-defense-in-star-field', sourceKind: 'skill' })
export class RaiseDefenseInStarField {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (isStarField(ctx)) ops.changeStatStage('def', 1)(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'increase-healing-below-quarter', sourceKind: 'petMark' })
export class IncreaseHealingBelowQuarter {
  @on(T.OnBeforeHeal)
  static apply(ctx: Frame<T.OnBeforeHeal>) {
    const pet = ctx.parent.target
    if (conditions.selfBeHealed(ctx) && pet.currentHp * 4 < pet.stat.maxHp)
      ops.modifyHeal({ percent: 35, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'increase-zhushan-power-ten', sourceKind: 'petMark' })
export class IncreaseZhushanPowerTen {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_zhushan'))
      ops.addPower(10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'reflect-fifteen-percent-damage', sourceKind: 'petMark' })
export class ReflectFifteenPercentDamage {
  @on(T.OnDamage)
  static apply(ctx: Frame<T.OnDamage>) {
    if (!conditions.selfBeDamaged(ctx) || ctx.parent.origin.trigger === 'effect') return
    const damage = Math.floor((ctx.parent.result?.hpLoss ?? 0) * 15 / 100)
    if (damage > 0) targets.damageOriginPet.apply(ops.dealDamage(damage))(ctx)
  }
}

@effect({ id: 'reduce-incoming-damage-fifteen-percent', sourceKind: 'petMark' })
export class ReduceIncomingDamageFifteenPercent {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger !== 'effect')
      ops.modifyDamage({ percent: -15, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-one-eighth-each-turn', sourceKind: 'petMark' })
export class HealOneEighthEachTurn {
  @on(T.TurnEnd)
  static apply(ctx: Frame<T.TurnEnd>) {
    const pet = ctx.read(targets.ownerPet.first())
    if (pet && conditions.ownerIsActive(ctx)) ops.heal(Math.floor(pet.stat.maxHp / 8))(ctx, [pet])
  }
}

@effect({ id: 'retaliate-fifty-on-shield-depletion', sourceKind: 'petMark' })
export class RetaliateFiftyOnShieldDepletion {
  @on(T.OnConsumeStack)
  static apply(ctx: Frame<T.OnConsumeStack>) {
    const shield = ctx.read(targets.sourceMark.first())
    if (shield && ctx.parent.mark === shield && ctx.parent.reason === 'shield' && shield.stack === 0)
      targets.opponentActive.apply(ops.dealDamage(50))(ctx)
  }
}

@effect({ id: 'grant-attack-comparison-healing', sourceKind: 'skill' })
export class GrantAttackComparisonHealing {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    ops.addMark(prototype(content, 'mark_qianchuibailian'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'heal-thirty-if-attack-higher', sourceKind: 'petMark' })
export class HealThirtyIfAttackHigher {
  @on(T.TurnEnd)
  static apply(ctx: Frame<T.TurnEnd>) {
    const pet = ctx.read(targets.ownerPet.first())
    const opponent = ctx.read(targets.opponentActive.first())
    if (pet && opponent && conditions.ownerIsActive(ctx) && pet.stat.atk > opponent.stat.atk)
      ops.heal(30)(ctx, [pet])
  }
}

@effect({ id: 'increase-crit-if-outdamaged', sourceKind: 'skill' })
export class IncreaseCritIfOutdamaged {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.getEffectState(previousBalance) < 0) ops.addCritRate(75)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-ward-if-dealt-more', sourceKind: 'skill' })
export class GrantWardIfDealtMore {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.getEffectState(previousBalance) > 0)
      ops.addMark(prototype(content, 'mark_tianlongdun'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'sure-hit-if-outdamaged', sourceKind: 'skill' })
export class SureHitIfOutdamaged {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.getEffectState(previousBalance) < 0) ops.setSureHit(1)(ctx, [ctx.parent])
  }
}

@effect({ id: 'bleed-if-dealt-more', sourceKind: 'skill' })
export class BleedIfDealtMore {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.getEffectState(previousBalance) > 0 && ctx.parent.actualTarget)
      ops.addMark(prototype(content, 'mark_liuxie', true), { stack: 30 })(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'increase-crit-thirty-five', sourceKind: 'skill' })
export class IncreaseCritThirtyFive {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (!conditions.selfUsesSkill(ctx)) return
    ops.addCritRate(35)(ctx, [ctx.parent])
  }
}

@effect({ id: 'increase-critical-damage-fifteen', sourceKind: 'skill' })
export class IncreaseCriticalDamageFifteen {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.parent.origin.trigger !== 'effect' && ctx.parent.crit)
      ops.modifyDamage({ percent: 15, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-thirty-power-without-crit', sourceKind: 'skill' })
export class AddThirtyPowerWithoutCrit {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (!ctx.parent.crit) ops.addPower(30)(ctx, [ctx.parent])
  }
}

@effect({ id: 'both-lose-hp-difference', sourceKind: 'skill' })
export class BothLoseHpDifference {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    if (!conditions.selfUsesSkill(ctx)) return
    const { pet, actualTarget } = ctx.parent
    if (!actualTarget) return
    const amount = Math.min(600, pet.currentHp - actualTarget.currentHp)
    if (amount > 0) {
      ops.dealDamage(amount)(ctx, [pet])
      ops.dealDamage(amount)(ctx, [actualTarget])
    }
  }
}

@effect({ id: 'five-percent-petrify', sourceKind: 'skill' })
export class FivePercentPetrify {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    if (ctx.parent.actualTarget && conditions.chance(5)(ctx))
      ops.addMark(prototype(content, 'mark_shihua', true))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'increase-shunshan-power-ten', sourceKind: 'petMark' })
export class IncreaseShunshanPowerTen {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_shunshan'))
      ops.addPower(10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'heal-thirty-on-critical-hit', sourceKind: 'petMark' })
export class HealThirtyOnCriticalHit {
  @on(T.OnCritPostDamage)
  static apply(ctx: Frame<T.OnCritPostDamage>) {
    const owner = ctx.read(targets.ownerPet.first())
    if (owner && ctx.parent.origin.petId === owner.id && ctx.parent.target !== owner)
      ops.heal(30)(ctx, [owner])
  }
}

@effect({ id: 'reduce-next-damage-thirty-five-percent', sourceKind: 'petMark' })
export class ReduceNextDamageThirtyFivePercent {
  @on(T.OnBeforeCalculateDamage)
  static reduce(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger !== 'effect')
      ops.modifyDamage({ percent: -35, delta: 0 })(ctx, [ctx.parent])
  }

  @on(T.PostDamage)
  static consume(ctx: Frame<T.PostDamage>) {
    if (conditions.selfBeDamaged(ctx)) targets.sourceMark.apply(ops.removeMark())(ctx)
  }
}
