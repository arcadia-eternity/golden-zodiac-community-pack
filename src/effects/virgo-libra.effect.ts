import {
  defineCodeEffect,
  numberParam,
  conditions,
  defineEffectState,
  effect,
  on,
  ops,
  targets,
  values,
  EffectTrigger as T,
  type BaseMark,
  type baseMarkId,
  type EffectModuleContext,
  type NativeEffectContext as Frame,
  type Pet,
  contexts,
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

const thisRoundBalance = defineEffectState({
  id: 'golden-zodiac-community:this-round-damage-balance',
  type: 'number',
  default: 0,
})
const previousBalance = defineEffectState({
  id: 'golden-zodiac-community:previous-round-damage-balance',
  type: 'number',
  default: 0,
})

@effect({ id: 'compare-previous-round-damage', sourceKind: 'skill' })
export class ComparePreviousRoundDamage {
  @on(T.OnDamage)
  static record(ctx: Frame<T.OnDamage>) {
    const owner = ctx.read(targets.ownerPet.first())
    const opponent = ctx.read(targets.opponentActive.first())
    const { origin, result, target } = ctx.parent
    if (!owner || !opponent || !result || origin.trigger === 'effect') return
    let balance = ctx.getEffectState(thisRoundBalance)
    if (origin.petId === owner.id && target === opponent) balance += result.dealtDamage
    else if (origin.petId === opponent.id && target === owner) balance -= result.dealtDamage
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
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-damage-reflection'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_shenzhichengjie'))),
    })
  }
}

@effect({ id: 'add-forty-damage-with-punishment', sourceKind: 'skill' })
export class AddFortyDamageWithPunishment {
  static create(content: EffectModuleContext) {
    const damageDelta = numberParam({ default: 40, role: 'damageDelta' })
    return defineCodeEffect({
      id: content.id('add-forty-damage-with-punishment'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damageDelta },
      operations: [{ operation: 'modifyDamage', parameters: { damageDelta } }],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_shenzhichengjie') }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.read(targets.ownerPet.first())
        if (pet && ctx.parent.origin.trigger !== 'effect' && carries(pet, content.id('mark_shenzhichengjie')))
          ops.modifyDamage({ percent: 0, delta: damageDelta })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'heal-quarter-with-punishment', sourceKind: 'skill' })
export class HealQuarterWithPunishment {
  static create(content: EffectModuleContext) {
    const healMaxHpPercent = numberParam({ default: 25, role: 'healMaxHpPercent' })
    return defineCodeEffect({
      parameters: { healMaxHpPercent },
      id: content.id('heal-quarter-with-punishment'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'healByMaxHp', target: 'self', parameters: { healMaxHpPercent } }],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_shenzhichengjie') }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.parent.pet
        if (carries(pet, content.id('mark_shenzhichengjie'))) ops.healByMaxHp(healMaxHpPercent)(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'halve-chance-drop-random-offense', sourceKind: 'skill' })
export class HalveChanceDropRandomOffense {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('halve-chance-drop-random-offense'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.BeforeHit],
      operations: (['atk', 'spa'] as const).map(
        stat =>
          ({
            operation: 'changeStatStage',
            target: 'skillTarget',
            stat,
            direction: 'down',
            parameters: { triggerChance: chance },
          }) as const,
      ),
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.actualTarget && conditions.chance(chance)(ctx)) {
          const stat = ctx.read(values.randomInt(0, 1)) ? 'atk' : 'spa'
          ops.changeStatStage(stat, -1)(ctx, [ctx.parent.actualTarget])
        }
      },
    })
  }
}

@effect({ id: 'grant-divine-protection', sourceKind: 'skill' })
export class GrantDivineProtection {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-divine-protection'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_shenzhibihu'))),
    })
  }
}

@effect({ id: 'grant-reflecting-shield', sourceKind: 'skill' })
export class GrantReflectingShield {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-reflecting-shield'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_shenyouhudun'))),
    })
  }
}

@effect({ id: 'grant-turn-healing-and-heal-with-protection', sourceKind: 'skill' })
export class GrantTurnHealingAndHealWithProtection {
  static create(content: EffectModuleContext) {
    const healAmount = numberParam({ default: 50, role: 'heal' })
    return defineCodeEffect({
      id: content.id('grant-turn-healing-and-heal-with-protection'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      parameters: { healAmount },
      operations: [
        { operation: 'addMark', target: 'self' },
        { operation: 'heal', target: 'self', parameters: { heal: healAmount } },
      ],
      markRelations: [
        { operation: 'add', target: 'self', markId: content.id('mark_shaluoshuangshu') },
        { operation: 'check', target: 'self', markId: content.id('mark_shenzhibihu') },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.parent.pet
        ops.addMark(prototype(content, 'mark_shaluoshuangshu'))(ctx, [pet])
        if (carries(pet, content.id('mark_shenzhibihu'))) ops.heal(healAmount)(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'strong-bleed-with-protection', sourceKind: 'skill' })
export class StrongBleedWithProtection {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('strong-bleed-with-protection'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget' }],
      markRelations: [
        { operation: 'check', target: 'self', markId: content.id('mark_shenzhibihu') },
        { operation: 'add', target: 'skillTarget', markId: 'mark_qiangliliuxie' },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.actualTarget && carries(ctx.parent.pet, content.id('mark_shenzhibihu')))
          ops.addMark(prototype(content, 'mark_qiangliliuxie', true))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'add-seventeen-percent-special-defense', sourceKind: 'skill' })
export class AddSeventeenPercentSpecialDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-seventeen-percent-special-defense'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.read(targets.ownerPet.first())
        if (pet && ctx.parent.origin.trigger !== 'effect')
          ops.modifyDamage({ percent: 0, delta: specialDefense.map(amount => Math.floor((amount * 17) / 100)) })(ctx, [
            ctx.parent,
          ])
      },
    })
  }
}

@effect({ id: 'raise-defense-in-star-field', sourceKind: 'skill' })
export class RaiseDefenseInStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-defense-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: [{ operation: 'changeStatStage', target: 'self', stat: 'def', direction: 'up' }],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (isStarField(ctx)) ops.changeStatStage('def', 1)(ctx, [ctx.parent.pet])
      },
    })
  }
}

@effect({ id: 'increase-healing-below-quarter', sourceKind: 'petMark' })
export class IncreaseHealingBelowQuarter {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-healing-below-quarter'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeHeal],
      operations: ['modifyHeal'],
      apply(ctx) {
        const pet = ctx.parent.target
        if (conditions.selfBeHealed(ctx) && pet.currentHp * 4 < pet.stat.maxHp)
          ops.modifyHeal({ percent: 35, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'increase-zhushan-power-ten', sourceKind: 'petMark' })
export class IncreaseZhushanPowerTen {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-zhushan-power-ten'),
      sourceKind: 'petMark',
      triggers: [T.BeforeHit],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_zhushan')),
      apply: contexts.skillUse.apply(ops.addPower(10)),
    })
  }
}

@effect({ id: 'reflect-fifteen-percent-damage', sourceKind: 'petMark' })
export class ReflectFifteenPercentDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('reflect-fifteen-percent-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnDamage],
      operations: ['dealDamage'],
      apply(ctx) {
        if (!conditions.selfBeDamaged(ctx) || ctx.parent.origin.trigger === 'effect') return
        const damage = Math.floor(((ctx.parent.result?.hpLoss ?? 0) * 15) / 100)
        if (damage > 0) targets.damageOriginPet.apply(ops.dealDamage(damage))(ctx)
      },
    })
  }
}

@effect({ id: 'reduce-incoming-damage-fifteen-percent', sourceKind: 'petMark' })
export class ReduceIncomingDamageFifteenPercent {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('reduce-incoming-damage-fifteen-percent'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx => conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger !== 'effect',
      apply: contexts.damage.apply(ops.modifyDamage({ percent: -15, delta: 0 })),
    })
  }
}

@effect({ id: 'heal-one-eighth-each-turn', sourceKind: 'petMark' })
export class HealOneEighthEachTurn {
  static create(content: EffectModuleContext) {
    const healMaxHpPercent = numberParam({ default: 12.5, role: 'healMaxHpPercent' })
    return defineCodeEffect({
      parameters: { healMaxHpPercent },
      id: content.id('heal-one-eighth-each-turn'),
      sourceKind: 'petMark',
      triggers: [T.TurnEnd],
      operations: [{ operation: 'healByMaxHp', target: 'self', parameters: { healMaxHpPercent } }],
      apply(ctx) {
        const pet = ctx.read(targets.ownerPet.first())
        if (pet && conditions.ownerIsActive(ctx)) ops.healByMaxHp(healMaxHpPercent)(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'retaliate-fifty-on-shield-depletion', sourceKind: 'petMark' })
export class RetaliateFiftyOnShieldDepletion {
  static create(content: EffectModuleContext) {
    const damage = numberParam({ default: 50, role: 'damage' })
    return defineCodeEffect({
      id: content.id('retaliate-fifty-on-shield-depletion'),
      sourceKind: 'petMark',
      triggers: [T.OnConsumeStack],
      parameters: { damage },
      operations: [{ operation: 'dealDamage', target: 'opponent', parameters: { damage } }],
      apply(ctx) {
        const shield = ctx.read(targets.sourceMark.first())
        if (shield && ctx.parent.mark === shield && ctx.parent.reason === 'shield' && shield.stack === 0)
          targets.opponentActive.apply(ops.dealDamage(damage))(ctx)
      },
    })
  }
}

@effect({ id: 'grant-attack-comparison-healing', sourceKind: 'skill' })
export class GrantAttackComparisonHealing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-attack-comparison-healing'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_qianchuibailian'))),
    })
  }
}

@effect({ id: 'heal-thirty-if-attack-higher', sourceKind: 'petMark' })
export class HealThirtyIfAttackHigher {
  static create(content: EffectModuleContext) {
    const healAmount = numberParam({ default: 30, role: 'heal' })
    return defineCodeEffect({
      id: content.id('heal-thirty-if-attack-higher'),
      sourceKind: 'petMark',
      triggers: [T.TurnEnd],
      parameters: { healAmount },
      operations: [{ operation: 'heal', target: 'self', parameters: { heal: healAmount } }],
      apply(ctx) {
        const pet = ctx.read(targets.ownerPet.first())
        const opponent = ctx.read(targets.opponentActive.first())
        if (pet && opponent && conditions.ownerIsActive(ctx) && pet.stat.atk > opponent.stat.atk)
          ops.heal(healAmount)(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'increase-crit-if-outdamaged', sourceKind: 'skill' })
export class IncreaseCritIfOutdamaged {
  static create(content: EffectModuleContext) {
    const critRateDelta = numberParam({ default: 75, role: 'critRateDelta' })
    return defineCodeEffect({
      id: content.id('increase-crit-if-outdamaged'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      parameters: { critRateDelta },
      operations: [{ operation: 'addCritRate', parameters: { critRateDelta } }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.getEffectState(previousBalance) < 0) ops.addCritRate(critRateDelta)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'grant-ward-if-dealt-more', sourceKind: 'skill' })
export class GrantWardIfDealtMore {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-ward-if-dealt-more'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [{ operation: 'add', target: 'self', markId: content.id('mark_tianlongdun') }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.getEffectState(previousBalance) > 0)
          ops.addMark(prototype(content, 'mark_tianlongdun'))(ctx, [ctx.parent.pet])
      },
    })
  }
}

@effect({ id: 'sure-hit-if-outdamaged', sourceKind: 'skill' })
export class SureHitIfOutdamaged {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('sure-hit-if-outdamaged'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      operations: ['setSureHit'],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.getEffectState(previousBalance) < 0) ops.setSureHit(1)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'bleed-if-dealt-more', sourceKind: 'skill' })
export class BleedIfDealtMore {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('bleed-if-dealt-more'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget' }],
      markRelations: [{ operation: 'add', target: 'skillTarget', markId: 'mark_liuxie' }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.getEffectState(previousBalance) > 0 && ctx.parent.actualTarget)
          ops.addMark(prototype(content, 'mark_liuxie', true), { stack: 30 })(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'increase-crit-thirty-five', sourceKind: 'skill' })
export class IncreaseCritThirtyFive {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-crit-thirty-five'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      when: conditions.selfUsesSkill,
      apply: contexts.skillUse.apply(ops.addCritRate(35)),
    })
  }
}

@effect({ id: 'increase-critical-damage-fifteen', sourceKind: 'skill' })
export class IncreaseCriticalDamageFifteen {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 15, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('increase-critical-damage-fifteen'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.origin.trigger !== 'effect' && ctx.parent.crit)
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'add-thirty-power-without-crit', sourceKind: 'skill' })
export class AddThirtyPowerWithoutCrit {
  static create(content: EffectModuleContext) {
    const powerDelta = numberParam({ default: 30, role: 'powerDelta' })
    return defineCodeEffect({
      id: content.id('add-thirty-power-without-crit'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      parameters: { powerDelta },
      operations: [{ operation: 'addPower', parameters: { powerDelta } }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (!ctx.parent.crit) ops.addPower(powerDelta)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'both-lose-hp-difference', sourceKind: 'skill' })
export class BothLoseHpDifference {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('both-lose-hp-difference'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: [
        { operation: 'dealDamage', target: 'self' },
        { operation: 'dealDamage', target: 'skillTarget' },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const { pet, actualTarget } = ctx.parent
        if (!actualTarget) return
        const amount = Math.min(600, pet.currentHp - actualTarget.currentHp)
        if (amount > 0) {
          ops.dealDamage(amount)(ctx, [pet])
          ops.dealDamage(amount)(ctx, [actualTarget])
        }
      },
    })
  }
}

@effect({ id: 'five-percent-petrify', sourceKind: 'skill' })
export class FivePercentPetrify {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 5, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('five-percent-petrify'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        { operation: 'add', target: 'skillTarget', markId: 'mark_shihua', parameters: { probability: chance } },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.actualTarget && conditions.chance(chance)(ctx))
          ops.addMark(prototype(content, 'mark_shihua', true))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'increase-shunshan-power-ten', sourceKind: 'petMark' })
export class IncreaseShunshanPowerTen {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-shunshan-power-ten'),
      sourceKind: 'petMark',
      triggers: [T.BeforeHit],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_shunshan')),
      apply: contexts.skillUse.apply(ops.addPower(10)),
    })
  }
}

@effect({ id: 'heal-thirty-on-critical-hit', sourceKind: 'petMark' })
export class HealThirtyOnCriticalHit {
  static create(content: EffectModuleContext) {
    const healAmount = numberParam({ default: 30, role: 'heal' })
    return defineCodeEffect({
      id: content.id('heal-thirty-on-critical-hit'),
      sourceKind: 'petMark',
      triggers: [T.OnCritPostDamage],
      parameters: { healAmount },
      operations: [{ operation: 'heal', target: 'self', parameters: { heal: healAmount } }],
      apply(ctx) {
        const owner = ctx.read(targets.ownerPet.first())
        if (owner && ctx.parent.origin.petId === owner.id && ctx.parent.target !== owner)
          ops.heal(healAmount)(ctx, [owner])
      },
    })
  }
}

@effect({ id: 'reduce-next-damage-thirty-five-percent', sourceKind: 'petMark' })
export class ReduceNextDamageThirtyFivePercent {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('reduce-next-damage-thirty-five-percent'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage, T.PostDamage],
      operations: ['modifyDamage', { operation: 'removeMark', target: 'self' }],
      apply(ctx) {
        if (ctx.trigger === T.OnBeforeCalculateDamage) return ReduceNextDamageThirtyFivePercent.reduce(ctx)
        if (ctx.trigger === T.PostDamage) return ReduceNextDamageThirtyFivePercent.consume(ctx)
      },
    })
  }

  static reduce(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger !== 'effect')
      ops.modifyDamage({ percent: -35, delta: 0 })(ctx, [ctx.parent])
  }

  static consume(ctx: Frame<T.PostDamage>) {
    if (conditions.selfBeDamaged(ctx)) targets.sourceMark.apply(ops.removeMark())(ctx)
  }
}
