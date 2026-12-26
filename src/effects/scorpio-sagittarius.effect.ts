import {
  defineCodeEffect,
  numberParam,
  conditions,
  contexts,
  defineEffectState,
  effect,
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
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('equip-first-yaksha'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_yijiyecha')))),
    })
  }
}

@effect({ id: 'minimum-eighth-target-hp-with-yaksha', sourceKind: 'skill' })
export class MinimumEighthTargetHpWithYaksha {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('minimum-eighth-target-hp-with-yaksha'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['setDamageThreshold'],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_yijiyecha') }],
      apply(ctx) {
        const actor = ctx.read(targets.ownerPet.first())
        if (
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.origin.trigger !== 'effect' &&
          active(actor, content.id('mark_yijiyecha'))
        )
          ops.setDamageThreshold({ min: Math.floor(ctx.parent.target.currentHp / 8) })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'equip-first-butterfly', sourceKind: 'skill' })
export class EquipFirstButterfly {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('equip-first-butterfly'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_yijihudie')))),
    })
  }
}

@effect({ id: 'deprive-with-first-butterfly', sourceKind: 'skill' })
export class DepriveWithFirstButterfly {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('deprive-with-first-butterfly'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_yijihudie') }],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.actualTarget &&
          active(ctx.parent.pet, content.id('mark_yijihudie')),
        ),
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, content.id('mark_boduo')))),
    })
  }
}

@effect({ id: 'raise-attack-and-special-defense-with-equipped-weapons', sourceKind: 'skill' })
export class RaiseAttackAndSpecialDefenseWithEquippedWeapons {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-attack-and-special-defense-with-equipped-weapons'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: [
        { operation: 'changeStatStage', target: 'self', stat: 'atk', direction: 'up' },
        { operation: 'changeStatStage', target: 'self', stat: 'spd', direction: 'up' },
      ],
      markRelations: [
        { operation: 'check', target: 'self', markId: content.id('mark_yijiyecha') },
        { operation: 'check', target: 'self', markId: content.id('mark_yijihudie') },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.parent.pet
        if (active(ctx.parent.pet, content.id('mark_yijiyecha'))) ops.changeStatStage('atk', 1)(ctx, [pet])
        if (active(ctx.parent.pet, content.id('mark_yijihudie'))) ops.changeStatStage('spd', 1)(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'refresh-strong-bleeding', sourceKind: 'skill' })
export class RefreshStrongBleeding {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('refresh-strong-bleeding'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'refreshMarkDuration', target: 'skillTarget' }],
      markRelations: [{ operation: 'modify', target: 'skillTarget', markId: 'mark_qiangliliuxie' }],
      apply(ctx) {
        const bleed = active(ctx.parent.actualTarget, 'mark_qiangliliuxie')
        if (conditions.selfUsesSkill(ctx) && bleed) ops.refreshMarkDuration()(ctx, [bleed])
      },
    })
  }
}

@effect({ id: 'bypass-shield-with-first-yaksha', sourceKind: 'skill' })
export class BypassShieldWithFirstYaksha {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('bypass-shield-with-first-yaksha'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_yijiyecha') }],
      when: ctx => Boolean(conditions.selfUsesSkill(ctx) && active(ctx.parent.pet, content.id('mark_yijiyecha'))),
      apply: contexts.skillUse.apply(ops.setIgnoreShield()),
    })
  }
}

@effect({ id: 'gain-recovery-against-strong-bleeding', sourceKind: 'skill' })
export class GainRecoveryAgainstStrongBleeding {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-recovery-against-strong-bleeding'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: 'mark_qiangliliuxie' }],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) && ctx.parent.pet && active(ctx.parent.actualTarget, 'mark_qiangliliuxie'),
        ),
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_xieshihuifu')))),
    })
  }
}

@effect({ id: 'raise-critical-rate-with-both-first-weapons', sourceKind: 'skill' })
export class RaiseCriticalRateWithBothFirstWeapons {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-critical-rate-with-both-first-weapons'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [
        { operation: 'check', target: 'self', markId: content.id('mark_yijiyecha') },
        { operation: 'check', target: 'self', markId: content.id('mark_yijihudie') },
      ],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          active(ctx.parent.pet, content.id('mark_yijiyecha')) &&
          active(ctx.parent.pet, content.id('mark_yijihudie')),
        ),
      apply: contexts.skillUse.apply(ops.addCritRate(50)),
    })
  }
}

@effect({ id: 'replace-first-weapons-with-both-second-weapons', sourceKind: 'skill' })
export class ReplaceFirstWeaponsWithBothSecondWeapons {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('replace-first-weapons-with-both-second-weapons'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [
        { operation: 'removeMark', target: 'self' },
        { operation: 'addMark', target: 'self' },
      ],
      markRelations: [
        { operation: 'remove', target: 'self', markId: content.id('mark_yijiyecha') },
        { operation: 'remove', target: 'self', markId: content.id('mark_yijihudie') },
        { operation: 'add', target: 'self', markId: content.id('mark_erjiyecha') },
        { operation: 'add', target: 'self', markId: content.id('mark_erjihudie') },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.parent.pet
        for (const id of ['mark_yijiyecha', 'mark_yijihudie']) {
          const equipped = active(pet, content.id(id))
          if (equipped) ops.removeMark()(ctx, [equipped])
        }
        for (const id of ['mark_erjiyecha', 'mark_erjihudie'])
          ops.addMark(prototype(content, content.id(id)))(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'add-strike-in-star-field', sourceKind: 'skill' })
export class AddStrikeInStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-strike-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.BeforeMultiHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      when: ctx => conditions.selfUsesSkill(ctx) && isStarField(ctx),
      apply: contexts.skillUse.apply(ops.addMultihitResult(1)),
    })
  }
}

@effect({ id: 'apply-archer-target', sourceKind: 'skill' })
export class ApplyArcherTarget {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('apply-archer-target'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, content.id('mark_sheshoubiaoji')))),
    })
  }
}

@effect({ id: 'silence-on-thirty-percent', sourceKind: 'skill' })
export class SilenceOnThirtyPercent {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 30, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('silence-on-thirty-percent'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        { operation: 'add', target: 'skillTarget', markId: 'mark_chenmo', parameters: { probability: chance } },
      ],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (conditions.selfUsesSkill(ctx) && target && conditions.chance(chance)(ctx))
          ops.addMark(prototype(content, 'mark_chenmo'))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'grant-next-round-charged-damage', sourceKind: 'skill' })
export class GrantNextRoundChargedDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-next-round-charged-damage'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_chongneng')))),
    })
  }
}

@effect({ id: 'raise-critical-rate-against-archer-target', sourceKind: 'skill' })
export class RaiseCriticalRateAgainstArcherTarget {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-critical-rate-against-archer-target'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_sheshoubiaoji') }],
      when: ctx =>
        Boolean(conditions.selfUsesSkill(ctx) && active(ctx.parent.actualTarget, content.id('mark_sheshoubiaoji'))),
      apply: contexts.skillUse.apply(ops.addCritRate(25)),
    })
  }
}

@effect({ id: 'guarantee-hit-against-archer-target', sourceKind: 'skill' })
export class GuaranteeHitAgainstArcherTarget {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('guarantee-hit-against-archer-target'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_sheshoubiaoji') }],
      when: ctx =>
        Boolean(conditions.selfUsesSkill(ctx) && active(ctx.parent.actualTarget, content.id('mark_sheshoubiaoji'))),
      apply: contexts.skillUse.apply(ops.setSureHit(1)),
    })
  }
}

@effect({ id: 'grant-next-round-critical-rate', sourceKind: 'skill' })
export class GrantNextRoundCriticalRate {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-next-round-critical-rate'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_jianmangshanyao')))),
    })
  }
}

@effect({ id: 'add-comet-critical-rate-in-star-field', sourceKind: 'skill' })
export class AddCometCriticalRateInStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-comet-critical-rate-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      operations: ['addCritRate'],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx)) ops.addCritRate(isStarField(ctx) ? 40 : 10)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'guarantee-critical-on-consecutive-attempts', sourceKind: 'skill' })
export class GuaranteeCriticalOnConsecutiveAttempts {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('guarantee-critical-on-consecutive-attempts'),
      sourceKind: 'skill',
      triggers: [T.OnSkillAttempt, T.AfterUseSkillCheck],
      operations: ['setSureCrit'],
      apply(ctx) {
        if (ctx.trigger === T.OnSkillAttempt) return GuaranteeCriticalOnConsecutiveAttempts.record(ctx)
        if (ctx.trigger === T.AfterUseSkillCheck) return GuaranteeCriticalOnConsecutiveAttempts.apply(ctx)
      },
    })
  }

  static record(ctx: Frame<T.OnSkillAttempt>) {
    if (conditions.ownerUsesSkill(ctx))
      ctx.ops.setEffectState(consecutive, conditions.selfUsesSkill(ctx) ? ctx.getEffectState(consecutive) + 1 : 0)
  }

  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.selfUsesSkill(ctx) && ctx.getEffectState(consecutive) > 1) ops.setSureCrit(1)(ctx, [ctx.parent])
  }
}

@effect({ id: 'add-physical-power-against-strong-bleeding', sourceKind: 'petMark' })
export class AddPhysicalPowerAgainstStrongBleeding {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-physical-power-against-strong-bleeding'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: 'mark_qiangliliuxie' }],
      when: ctx =>
        Boolean(
          conditions.ownerUsesSkill(ctx) &&
          ctx.parent.category === 'Physical' &&
          active(ctx.parent.actualTarget, 'mark_qiangliliuxie'),
        ),
      apply: contexts.skillUse.apply(ops.addPower(10)),
    })
  }
}

@effect({ id: 'boost-flash-sting-damage', sourceKind: 'petMark' })
export class BoostFlashStingDamage {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 20, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('boost-flash-sting-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        const attack = ctx.read(contexts.damageSkill.first())
        if (
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.origin.trigger !== 'effect' &&
          attack?.id === content.id('skill_shunci')
        )
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'remove-positive-defenses-on-critical-hit', sourceKind: 'petMark' })
export class RemovePositiveDefensesOnCriticalHit {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('remove-positive-defenses-on-critical-hit'),
      sourceKind: 'petMark',
      triggers: [T.OnCritPreDamage],
      operations: [{ operation: 'consumeStacks', target: 'skillTarget' }],
      markRelations: [
        { operation: 'check', target: 'skillTarget', markId: ['stat_stage_def_up', 'stat_stage_spd_up'] },
        { operation: 'consume', target: 'skillTarget', markId: ['stat_stage_def_up', 'stat_stage_spd_up'] },
      ],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (!conditions.ownerUsesSkill(ctx) || !target) return
        for (const stat of ['def', 'spd'] as const) {
          const boost = active(target, 'stat_stage_' + stat + '_up')
          if (boost) ops.consumeStacks(1)(ctx, [boost])
        }
      },
    })
  }
}

@effect({ id: 'boost-flying-star-critical-rate', sourceKind: 'petMark' })
export class BoostFlyingStarCriticalRate {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('boost-flying-star-critical-rate'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_feixing')),
      apply: contexts.skillUse.apply(ops.addCritRate(20)),
    })
  }
}

@effect({ id: 'apply-strong-bleeding-on-special-hit-50', sourceKind: 'petMark' })
export class ApplyStrongBleedingOnSpecialHit50 {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance' })
    return defineCodeEffect({
      id: content.id('apply-strong-bleeding-on-special-hit-50'),
      sourceKind: 'petMark',
      triggers: [T.OnHit],
      parameters: { chance },
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        { operation: 'add', target: 'skillTarget', markId: 'mark_qiangliliuxie', parameters: { probability: chance } },
      ],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (
          conditions.ownerUsesSkill(ctx) &&
          ctx.parent.category === 'Special' &&
          target &&
          conditions.chance(chance)(ctx)
        )
          ops.addMark(prototype(content, 'mark_qiangliliuxie'))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'apply-strong-bleeding-on-special-hit-70', sourceKind: 'petMark' })
export class ApplyStrongBleedingOnSpecialHit70 {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 70, role: 'triggerChance' })
    return defineCodeEffect({
      id: content.id('apply-strong-bleeding-on-special-hit-70'),
      sourceKind: 'petMark',
      triggers: [T.OnHit],
      parameters: { chance },
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        { operation: 'add', target: 'skillTarget', markId: 'mark_qiangliliuxie', parameters: { probability: chance } },
      ],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (
          conditions.ownerUsesSkill(ctx) &&
          ctx.parent.category === 'Special' &&
          target &&
          conditions.chance(chance)(ctx)
        )
          ops.addMark(prototype(content, 'mark_qiangliliuxie'))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'limit-next-round-attack-damage-to-one-hundred', sourceKind: 'petMark' })
export class LimitNextRoundAttackDamageToOneHundred {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('limit-next-round-attack-damage-to-one-hundred'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          conditions.markInCountingRound(ctx) &&
          ctx.parent.origin.trigger !== 'effect',
        ),
      apply: contexts.damage.apply(ops.setDamageThreshold({ max: 100 })),
    })
  }
}

@effect({ id: 'boost-physical-damage-forty-five-percent', sourceKind: 'petMark' })
export class BoostPhysicalDamageFortyFivePercent {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('boost-physical-damage-forty-five-percent'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx => conditions.selfUsesSkill(ctx) && ctx.parent.damageType === 'Physical',
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 45, delta: 0 })),
    })
  }
}

@effect({ id: 'boost-next-round-damage-fifty-percent', sourceKind: 'petMark' })
export class BoostNextRoundDamageFiftyPercent {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('boost-next-round-damage-fifty-percent'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          conditions.markInCountingRound(ctx) &&
          ctx.parent.origin.trigger !== 'effect',
        ),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 50, delta: 0 })),
    })
  }
}

@effect({ id: 'boost-next-round-critical-rate-twenty', sourceKind: 'petMark' })
export class BoostNextRoundCriticalRateTwenty {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('boost-next-round-critical-rate-twenty'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && conditions.markInCountingRound(ctx)),
      apply: contexts.skillUse.apply(ops.addCritRate(20)),
    })
  }
}
