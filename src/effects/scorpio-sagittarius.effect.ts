import {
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

function active(pet: Pet | undefined, id: string) {
  return pet?.marks.find(m => m.baseId === id && m.isActive && !m.isSuppressed)
}

function prototype(content: EffectModuleContext, id: string) {
  const result = content.marks.get(id as baseMarkId)
  if (!result) throw new Error('Missing mark ' + id)
  return result
}

const consecutive = defineEffectState({
  id: 'golden-zodiac-community:sky-star-consecutive',
  type: 'number',
  default: 0,
})

@effect({ id: 'equip-first-yaksha', sourceKind: 'skill' })
export class EquipFirstYaksha {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.pet
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(prototype(content, content.id('mark_yijiyecha')))(ctx, [target])
  }
}

@effect({ id: 'minimum-eighth-target-hp-with-yaksha', sourceKind: 'skill' })
export class MinimumEighthTargetHpWithYaksha {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    const actor = ctx.read(targets.ownerPet.first())
    if (
      conditions.selfUsesSkill(ctx) &&
      ctx.parent.origin.trigger !== 'effect' &&
      active(actor, content.id('mark_yijiyecha'))
    )
      ops.setDamageThreshold({ min: Math.floor(ctx.parent.target.currentHp / 8) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'equip-first-butterfly', sourceKind: 'skill' })
export class EquipFirstButterfly {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.pet
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(prototype(content, content.id('mark_yijihudie')))(ctx, [target])
  }
}

@effect({ id: 'deprive-with-first-butterfly', sourceKind: 'skill' })
export class DepriveWithFirstButterfly {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.selfUsesSkill(ctx) && target && active(ctx.parent.pet, content.id('mark_yijihudie')))
      ops.addMark(prototype(content, content.id('mark_boduo')))(ctx, [target])
  }
}

@effect({ id: 'raise-attack-and-special-defense-with-equipped-weapons', sourceKind: 'skill' })
export class RaiseAttackAndSpecialDefenseWithEquippedWeapons {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.parent.pet
    if (active(ctx.parent.pet, content.id('mark_yijiyecha'))) ops.changeStatStage('atk', 1)(ctx, [pet])
    if (active(ctx.parent.pet, content.id('mark_yijihudie'))) ops.changeStatStage('spd', 1)(ctx, [pet])
  }
}

@effect({ id: 'refresh-strong-bleeding', sourceKind: 'skill' })
export class RefreshStrongBleeding {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>) {
    const bleed = active(ctx.parent.actualTarget, 'mark_qiangliliuxie')
    if (conditions.selfUsesSkill(ctx) && bleed) ops.refreshMarkDuration()(ctx, [bleed])
  }
}

@effect({ id: 'bypass-shield-with-first-yaksha', sourceKind: 'skill' })
export class BypassShieldWithFirstYaksha {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && active(ctx.parent.pet, content.id('mark_yijiyecha')))
      ops.setIgnoreShield()(ctx, [ctx.parent])
  }
}

@effect({ id: 'gain-recovery-against-strong-bleeding', sourceKind: 'skill' })
export class GainRecoveryAgainstStrongBleeding {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.pet
    if (conditions.selfUsesSkill(ctx) && target && active(ctx.parent.actualTarget, 'mark_qiangliliuxie'))
      ops.addMark(prototype(content, content.id('mark_xieshihuifu')))(ctx, [target])
  }
}

@effect({ id: 'raise-critical-rate-with-both-first-weapons', sourceKind: 'skill' })
export class RaiseCriticalRateWithBothFirstWeapons {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (
      conditions.selfUsesSkill(ctx) &&
      active(ctx.parent.pet, content.id('mark_yijiyecha')) &&
      active(ctx.parent.pet, content.id('mark_yijihudie'))
    )
      ops.addCritRate(50)(ctx, [ctx.parent])
  }
}

@effect({ id: 'replace-first-weapons-with-both-second-weapons', sourceKind: 'skill' })
export class ReplaceFirstWeaponsWithBothSecondWeapons {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const pet = ctx.parent.pet
    for (const id of ['mark_yijiyecha', 'mark_yijihudie']) {
      const equipped = active(pet, content.id(id))
      if (equipped) ops.removeMark()(ctx, [equipped])
    }
    for (const id of ['mark_erjiyecha', 'mark_erjihudie']) ops.addMark(prototype(content, content.id(id)))(ctx, [pet])
  }
}

@effect({ id: 'add-strike-in-star-field', sourceKind: 'skill' })
export class AddStrikeInStarField {
  @on(T.BeforeMultiHit)
  static apply(ctx: Frame<T.BeforeMultiHit>) {
    if (conditions.selfUsesSkill(ctx) && isStarField(ctx)) ops.addMultihitResult(1)(ctx, [ctx.parent])
  }
}

@effect({ id: 'apply-archer-target', sourceKind: 'skill' })
export class ApplyArcherTarget {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(prototype(content, content.id('mark_sheshoubiaoji')))(ctx, [target])
  }
}

@effect({ id: 'silence-on-thirty-percent', sourceKind: 'skill' })
export class SilenceOnThirtyPercent {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.selfUsesSkill(ctx) && target && conditions.chance(30)(ctx))
      ops.addMark(prototype(content, 'mark_chenmo'))(ctx, [target])
  }
}

@effect({ id: 'grant-next-round-charged-damage', sourceKind: 'skill' })
export class GrantNextRoundChargedDamage {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.pet
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(prototype(content, content.id('mark_chongneng')))(ctx, [target])
  }
}

@effect({ id: 'raise-critical-rate-against-archer-target', sourceKind: 'skill' })
export class RaiseCriticalRateAgainstArcherTarget {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && active(ctx.parent.actualTarget, content.id('mark_sheshoubiaoji')))
      ops.addCritRate(25)(ctx, [ctx.parent])
  }
}

@effect({ id: 'guarantee-hit-against-archer-target', sourceKind: 'skill' })
export class GuaranteeHitAgainstArcherTarget {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && active(ctx.parent.actualTarget, content.id('mark_sheshoubiaoji')))
      ops.setSureHit(1)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-next-round-critical-rate', sourceKind: 'skill' })
export class GrantNextRoundCriticalRate {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.pet
    if (conditions.selfUsesSkill(ctx) && target)
      ops.addMark(prototype(content, content.id('mark_jianmangshanyao')))(ctx, [target])
  }
}

@effect({ id: 'add-comet-critical-rate-in-star-field', sourceKind: 'skill' })
export class AddCometCriticalRateInStarField {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.selfUsesSkill(ctx)) ops.addCritRate(isStarField(ctx) ? 40 : 10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'guarantee-critical-on-consecutive-attempts', sourceKind: 'skill' })
export class GuaranteeCriticalOnConsecutiveAttempts {
  @on(T.OnSkillAttempt)
  static record(ctx: Frame<T.OnSkillAttempt>) {
    if (conditions.ownerUsesSkill(ctx))
      ctx.ops.setEffectState(consecutive, conditions.selfUsesSkill(ctx) ? ctx.getEffectState(consecutive) + 1 : 0)
  }

  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.selfUsesSkill(ctx) && ctx.getEffectState(consecutive) > 1) ops.setSureCrit(1)(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-physical-power-against-strong-bleeding', sourceKind: 'petMark' })
export class AddPhysicalPowerAgainstStrongBleeding {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (
      conditions.ownerUsesSkill(ctx) &&
      ctx.parent.category === 'Physical' &&
      active(ctx.parent.actualTarget, 'mark_qiangliliuxie')
    )
      ops.addPower(10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'boost-flash-sting-damage', sourceKind: 'petMark' })
export class BoostFlashStingDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    const attack = ctx.read(contexts.damageSkill.first())
    if (
      conditions.selfUsesSkill(ctx) &&
      ctx.parent.origin.trigger !== 'effect' &&
      attack?.id === content.id('skill_shunci')
    )
      ops.modifyDamage({ percent: 20, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'remove-positive-defenses-on-critical-hit', sourceKind: 'petMark' })
export class RemovePositiveDefensesOnCriticalHit {
  @on(T.OnCritPreDamage)
  static apply(ctx: Frame<T.OnCritPreDamage>) {
    const target = ctx.parent.actualTarget
    if (!conditions.ownerUsesSkill(ctx) || !target) return
    for (const stat of ['def', 'spd'] as const) {
      const boost = active(target, 'stat_stage_' + stat + '_up')
      if (boost) ops.consumeStacks(1)(ctx, [boost])
    }
  }
}

@effect({ id: 'boost-flying-star-critical-rate', sourceKind: 'petMark' })
export class BoostFlyingStarCriticalRate {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_feixing'))
      ops.addCritRate(20)(ctx, [ctx.parent])
  }
}

@effect({ id: 'apply-strong-bleeding-on-special-hit-50', sourceKind: 'petMark' })
export class ApplyStrongBleedingOnSpecialHit50 {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.category === 'Special' && target && conditions.chance(50)(ctx))
      ops.addMark(prototype(content, 'mark_qiangliliuxie'))(ctx, [target])
  }
}

@effect({ id: 'apply-strong-bleeding-on-special-hit-70', sourceKind: 'petMark' })
export class ApplyStrongBleedingOnSpecialHit70 {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    const target = ctx.parent.actualTarget
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.category === 'Special' && target && conditions.chance(70)(ctx))
      ops.addMark(prototype(content, 'mark_qiangliliuxie'))(ctx, [target])
  }
}

@effect({ id: 'limit-next-round-attack-damage-to-one-hundred', sourceKind: 'petMark' })
export class LimitNextRoundAttackDamageToOneHundred {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfUsesSkill(ctx) && conditions.markInCountingRound(ctx) && ctx.parent.origin.trigger !== 'effect')
      ops.setDamageThreshold({ max: 100 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'boost-physical-damage-forty-five-percent', sourceKind: 'petMark' })
export class BoostPhysicalDamageFortyFivePercent {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.damageType === 'Physical')
      ops.modifyDamage({ percent: 45, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'boost-next-round-damage-fifty-percent', sourceKind: 'petMark' })
export class BoostNextRoundDamageFiftyPercent {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfUsesSkill(ctx) && conditions.markInCountingRound(ctx) && ctx.parent.origin.trigger !== 'effect')
      ops.modifyDamage({ percent: 50, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'boost-next-round-critical-rate-twenty', sourceKind: 'petMark' })
export class BoostNextRoundCriticalRateTwenty {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.ownerUsesSkill(ctx) && conditions.markInCountingRound(ctx)) ops.addCritRate(20)(ctx, [ctx.parent])
  }
}
