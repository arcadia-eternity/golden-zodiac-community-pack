import {
  conditions,
  contexts,
  effect,
  ops,
  stageLevel,
  targets,
  EffectTrigger as T,
  type EffectModuleContext,
  type NativeEffectContext as Frame,
  type baseMarkId,
  defineCodeEffect,
  numberParam,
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
  static create(content: EffectModuleContext) {
    const powerDelta = numberParam({ default: 40, role: 'powerDelta' })
    return defineCodeEffect({
      id: content.id('add-forty-power-with-higher-hp'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      parameters: { powerDelta },
      operations: [{ operation: 'addPower', parameters: { powerDelta } }],
      apply(ctx) {
        const { pet, actualTarget } = ctx.parent
        if (conditions.selfUsesSkill(ctx) && actualTarget && pet.currentHp > actualTarget.currentHp)
          ops.addPower(powerDelta)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'add-thirty-power-with-higher-max-hp', sourceKind: 'skill' })
export class HigherMaxHpPower {
  static create(content: EffectModuleContext) {
    const powerDelta = numberParam({ default: 30, role: 'powerDelta' })
    return defineCodeEffect({
      id: content.id('add-thirty-power-with-higher-max-hp'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      parameters: { powerDelta },
      operations: [{ operation: 'addPower', parameters: { powerDelta } }],
      apply(ctx) {
        const { pet, actualTarget } = ctx.parent
        if (conditions.selfUsesSkill(ctx) && actualTarget && pet.stat.maxHp > actualTarget.stat.maxHp)
          ops.addPower(powerDelta)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'heal-quarter-defense', sourceKind: 'skill' })
export class HealQuarterDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('heal-quarter-defense'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'heal', target: 'self' }],
      apply(ctx) {
        const { pet } = ctx.parent
        if (conditions.selfUsesSkill(ctx)) ops.heal(defense.map(amount => Math.floor(amount / 4)))(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'inflict-strong-bleeding', sourceKind: 'skill' })
export class StrongBleeding {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('inflict-strong-bleeding'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(mark(content, 'mark_qiangliliuxie'))),
    })
  }
}

@effect({ id: 'minimum-hundred-damage-with-higher-hp', sourceKind: 'skill' })
export class HigherHpDamageFloor {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('minimum-hundred-damage-with-higher-hp'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['setDamageThreshold'],
      apply(ctx) {
        const actor = ctx.read(targets.ownerPet.first())
        if (directSkill(ctx) && actor && actor.currentHp > ctx.parent.target.currentHp)
          ops.setDamageThreshold({ min: 100 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'add-nine-percent-defense-with-higher-max-hp', sourceKind: 'skill' })
export class HigherMaxHpDefenseDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-nine-percent-defense-with-higher-max-hp'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const actor = ctx.read(targets.ownerPet.first())
        if (directSkill(ctx) && actor && actor.stat.maxHp > ctx.parent.target.stat.maxHp)
          ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor((amount * 9) / 100)) })(ctx, [
            ctx.parent,
          ])
      },
    })
  }
}

@effect({ id: 'add-twelve-percent-defense-damage', sourceKind: 'skill' })
export class DefenseDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-twelve-percent-defense-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const actor = ctx.read(targets.ownerPet.first())
        if (directSkill(ctx) && actor)
          ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor((amount * 12) / 100)) })(ctx, [
            ctx.parent,
          ])
      },
    })
  }
}

@effect({ id: 'add-forty-critical-rate-in-star-field', sourceKind: 'skill' })
export class StarFieldCritical {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-forty-critical-rate-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      when: ctx => conditions.selfUsesSkill(ctx) && isStarField(ctx),
      apply: contexts.skillUse.apply(ops.addCritRate(40)),
    })
  }
}

@effect({ id: 'grant-fifty-special-defense-even-on-miss', sourceKind: 'skill' })
export class GrantSpecialDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-fifty-special-defense-even-on-miss'),
      sourceKind: 'skill',
      triggers: [T.AfterSkillHits],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(mark(content, content.id('mark_tefangtisheng_50')))),
    })
  }
}

@effect({ id: 'reduce-damage-per-two-percent-missing-hp', sourceKind: 'petMark' })
export class MissingHpResistance {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('reduce-damage-per-two-percent-missing-hp'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        if (!conditions.selfBeDamaged(ctx)) return
        const pet = ctx.parent.target
        const reduction = Math.floor(((pet.stat.maxHp - pet.currentHp) * 50) / pet.stat.maxHp)
        if (reduction > 0) ops.modifyDamage({ percent: -reduction, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

function addEmblemDamage(ctx: Frame<T.OnBeforeCalculateDamage>, skillId: string) {
  if (directSkill(ctx) && ctx.read(contexts.damageSkill.first())?.id === skillId)
    ops.modifyDamage({ percent: 0, delta: 15 })(ctx, [ctx.parent])
}

@effect({ id: 'add-fifteen-damage-to-savage-raid', sourceKind: 'petMark' })
export class SavageRaidBonus {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-damage-to-savage-raid'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        addEmblemDamage(ctx, content.id('skill_manxi'))
      },
    })
  }
}

@effect({ id: 'add-fifteen-damage-to-flash-fist', sourceKind: 'petMark' })
export class FlashFistBonus {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-damage-to-flash-fist'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        addEmblemDamage(ctx, content.id('skill_shunquan'))
      },
    })
  }
}

@effect({ id: 'grant-extra-low-power-hit-after-single-roll', sourceKind: 'skill' })
export class GrantExtraHit {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-extra-low-power-hit-after-single-roll'),
      sourceKind: 'skill',
      triggers: [T.AfterSkillHits],
      when: ctx => conditions.selfUsesSkill(ctx) && ctx.parent.multihitResult === 1,
      apply: targets.ownerPet.apply(ops.addMark(mark(content, content.id('mark_shuangzilianji')))),
    })
  }
}

@effect({ id: 'extra-hit-below-hundred-power', sourceKind: 'petMark' })
export class ExtraHit {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('extra-hit-below-hundred-power'),
      sourceKind: 'petMark',
      triggers: [T.BeforeMultiHit],
      operations: ['addMultihitResult', { operation: 'removeMark', target: 'self' }],
      apply(ctx) {
        if (!conditions.ownerUsesSkill(ctx) || ctx.parent.category === 'Status' || ctx.parent.power >= 100) return
        ops.addMultihitResult(1)(ctx, [ctx.parent])
        targets.sourceMark.apply(ops.removeMark())(ctx)
      },
    })
  }
}

@effect({ id: 'gain-fifteen-rage-on-multiple-hits', sourceKind: 'skill' })
export class MultipleHitRage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-fifteen-rage-on-multiple-hits'),
      sourceKind: 'skill',
      triggers: [T.AfterSkillHits],
      when: ctx => conditions.selfUsesSkill(ctx) && ctx.parent.hitResult && ctx.parent.multihitResult > 1,
      apply: targets.selfPlayer.apply(ops.addRage(15)),
    })
  }
}

@effect({ id: 'lower-speed-or-apply-dimension', sourceKind: 'skill' })
export class DimensionOrSlow {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('lower-speed-or-apply-dimension'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      parameters: { chance },
      operations: [
        { operation: 'changeStatStage', target: 'skillTarget', stat: 'spe', direction: 'down' },
        { operation: 'addMark', target: 'skillTarget' },
      ],
      markRelations: [{ operation: 'add', target: 'skillTarget', markId: content.id('mark_yiciyuankongjian') }],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (!conditions.selfUsesSkill(ctx) || !target) return
        if (conditions.chance(chance)(ctx)) ops.changeStatStage('spe', -1)(ctx, [target])
        else ops.addMark(mark(content, content.id('mark_yiciyuankongjian')))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'lower-speed-fifty', sourceKind: 'petMark' })
export class DimensionSlow {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('lower-speed-fifty'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(ops.addAttributeModifier('spe', 'delta', -50)),
    })
  }
}

@effect({ id: 'lower-attack-or-charm', sourceKind: 'skill' })
export class AttackDropOrCharm {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 70, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('lower-attack-or-charm'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      parameters: { chance },
      operations: [
        { operation: 'changeStatStage', target: 'skillTarget', stat: 'atk', direction: 'down' },
        { operation: 'addMark', target: 'skillTarget' },
      ],
      markRelations: [{ operation: 'add', target: 'skillTarget', markId: 'mark_meihuo' }],
      apply(ctx) {
        const target = ctx.parent.actualTarget
        if (!conditions.selfUsesSkill(ctx) || !target) return
        if (conditions.chance(chance)(ctx)) ops.changeStatStage('atk', -1)(ctx, [target])
        else ops.addMark(mark(content, 'mark_meihuo'))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'consume-dimension-for-two-hundred-damage', sourceKind: 'skill' })
export class ConsumeDimension {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('consume-dimension-for-two-hundred-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: [{ operation: 'payDamageStacks', target: 'skillTarget' }],
      markRelations: [{ operation: 'consume', target: 'skillTarget', markId: content.id('mark_yiciyuankongjian') }],
      apply(ctx) {
        if (!directSkill(ctx)) return
        const dimension = ctx.parent.target.marks.find(
          instance =>
            instance.isActive && !instance.isSuppressed && instance.baseId === content.id('mark_yiciyuankongjian'),
        )
        if (!dimension) return
        ops.payDamageStacks('all', undefined, { percent: 0, delta: 200 })(ctx, [dimension])
      },
    })
  }
}

@effect({ id: 'grant-quarter-reflection', sourceKind: 'skill' })
export class GrantReflection {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-quarter-reflection'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(mark(content, content.id('mark_mingxiangkuilei')))),
    })
  }
}

@effect({ id: 'reflect-quarter-attack-damage', sourceKind: 'petMark' })
export class ReflectQuarterDamage {
  static create(content: EffectModuleContext) {
    const reflectDamagePercent = numberParam({ default: 25, role: 'reflectDamagePercent' })
    return defineCodeEffect({
      parameters: { reflectDamagePercent },
      id: content.id('reflect-quarter-attack-damage'),
      sourceKind: 'petMark',
      triggers: [T.PostDamage],
      operations: [{ operation: 'reflectDamage', parameters: { reflectDamagePercent } }],
      apply(ctx) {
        const damage = ctx.parent.result
        if (conditions.selfBeDamaged(ctx) && damage && damage.hpLoss >= 4)
          targets.damageOriginPet.apply(ops.reflectDamage(reflectDamagePercent))(ctx)
      },
    })
  }
}

@effect({ id: 'execute-below-one-hundred-hp', sourceKind: 'skill' })
export class ExecuteBelowHundred {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('execute-below-one-hundred-hp'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      when: ctx =>
        conditions.selfUsesSkill(ctx) &&
        ctx.parent.actualTarget !== undefined &&
        ctx.parent.actualTarget.currentHp < 100,
      apply: targets.skillTarget.apply(ops.executeKill()),
    })
  }
}

@effect({ id: 'grant-double-boost-next-round', sourceKind: 'skill' })
export class GrantDoubleBoost {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-double-boost-next-round'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(mark(content, content.id('mark_qianghuafanbei')))),
    })
  }
}

@effect({ id: 'double-positive-stages-next-round', sourceKind: 'petMark' })
export class DoublePositiveStages {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('double-positive-stages-next-round'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeAddMark],
      operations: ['setStatLevelMarkLevel'],
      apply(ctx) {
        if (
          conditions.ownerReceivesMark(ctx) &&
          conditions.markInCountingRound(ctx) &&
          conditions.statStageChange(undefined, 'up')(ctx)
        )
          ops.setStatLevelMarkLevel(stageLevel(ctx.parent.stack * 2))(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'heal-thirteen-percent-on-even-damage', sourceKind: 'petMark' })
export class HealOnEvenDamage {
  static create(content: EffectModuleContext) {
    const healMaxHpPercent = numberParam({ default: 13, role: 'healMaxHpPercent' })
    return defineCodeEffect({
      parameters: { healMaxHpPercent },
      id: content.id('heal-thirteen-percent-on-even-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnDamage],
      operations: [{ operation: 'healByMaxHp', target: 'self', parameters: { healMaxHpPercent } }],
      apply(ctx) {
        const { target, result } = ctx.parent
        if (conditions.selfBeDamaged(ctx) && target.isAlive && result && result.hpLoss % 2 === 0)
          ops.healByMaxHp(healMaxHpPercent)(ctx, [target])
      },
    })
  }
}
