import {
  numberParam,
  attributeModifierPoints,
  conditions,
  defineCodeEffect,
  defineEffectState,
  effect,
  ops,
  targets,
  EffectTrigger as T,
  type EffectModuleContext,
  type NativeEffectContext as Frame,
  type UseSkillContext,
  contexts,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'

function prototype(content: EffectModuleContext, id: string) {
  const mark = content.marks.get(id)
  if (!mark) throw new Error('Missing mark ' + id)
  return mark
}

const points = targets.sourceMark
  .first()
  .capture({ key: 'source', scope: 'binding' })
  .attribute('stack')
  .follow({ key: 'stack' })
  .map(stack => attributeModifierPoints(stack))

@effect({ id: 'gain-quarter-healing-increase', sourceKind: 'skill' })
export class GainQuarterHealingIncrease {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-quarter-healing-increase'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_linqi')))),
    })
  }
}

@effect({ id: 'recover-quarter-strike-hp-loss', sourceKind: 'skill' })
export class RecoverQuarterStrikeHpLoss {
  static create(content: EffectModuleContext) {
    const lifestealPercent = numberParam({ default: 25, role: 'lifestealPercent' })
    return defineCodeEffect({
      parameters: { lifestealPercent },
      id: content.id('recover-quarter-strike-hp-loss'),
      sourceKind: 'skill',
      triggers: [T.OnDamage],
      operations: [{ operation: 'lifesteal', target: 'self', parameters: { lifestealPercent } }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx) || ctx.parent.origin.trigger === 'effect') return
        const hpLoss = ctx.parent.result?.hpLoss ?? 0
        if (hpLoss >= 4) targets.ownerPet.apply(ops.lifesteal(lifestealPercent))(ctx)
      },
    })
  }
}

@effect({ id: 'drain-fifty-target-hp', sourceKind: 'skill' })
export class DrainFiftyTargetHp {
  static create(content: EffectModuleContext) {
    const damage = numberParam({ default: 50, role: 'damage' })
    return defineCodeEffect({
      parameters: { damage },
      id: content.id('drain-fifty-target-hp'),
      sourceKind: 'skill',
      triggers: [T.OnHit, T.OnDamage],
      operations: [
        { operation: 'dealDamage', target: 'skillTarget', parameters: { damage } },
        { operation: 'heal', target: 'self' },
      ],
      apply(ctx) {
        if (ctx.trigger === T.OnHit) return DrainFiftyTargetHp.onHit(ctx, ctx.read(damage))
        if (ctx.trigger === T.OnDamage) return DrainFiftyTargetHp.onDamage(ctx)
      },
    })
  }

  static onHit(ctx: Frame<T.OnHit>, amount: number) {
    const target = ctx.parent.actualTarget
    if (!target || !conditions.selfUsesSkill(ctx)) return
    if (amount > 0) ops.dealDamage(amount)(ctx, [target])
  }
  static onDamage(ctx: Frame<T.OnDamage>) {
    const amount = ctx.parent.result?.hpLoss ?? 0
    if (amount > 0 && conditions.thisEffectCausedDamage(ctx)) targets.ownerPet.apply(ops.heal(amount))(ctx)
  }
}

const hpGap = defineEffectState({
  id: 'golden-zodiac-community:pre-hit-positive-hp-difference',
  type: 'number',
  default: 0,
})

@effect({ id: 'drain-positive-current-hp-difference', sourceKind: 'skill' })
export class DrainPositiveCurrentHpDifference {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('drain-positive-current-hp-difference'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit, T.OnHit, T.OnDamage],
      operations: [
        { operation: 'dealDamage', target: 'skillTarget' },
        { operation: 'heal', target: 'self' },
      ],
      apply(ctx) {
        if (ctx.trigger === T.BeforeHit) return DrainPositiveCurrentHpDifference.beforeHit(ctx)
        if (ctx.trigger === T.OnHit) return DrainPositiveCurrentHpDifference.onHit(ctx)
        if (ctx.trigger === T.OnDamage) return DrainPositiveCurrentHpDifference.onDamage(ctx)
      },
    })
  }

  static beforeHit(ctx: Frame<T.BeforeHit>) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget)
      ctx.ops.setEffectState(hpGap, Math.max(0, ctx.parent.pet.currentHp - ctx.parent.actualTarget.currentHp))
  }
  static onHit(ctx: Frame<T.OnHit>) {
    const target = ctx.parent.actualTarget
    if (!target || !conditions.selfUsesSkill(ctx)) return
    const amount = ctx.getEffectState(hpGap)
    if (amount > 0) ops.dealDamage(amount)(ctx, [target])
  }
  static onDamage(ctx: Frame<T.OnDamage>) {
    const amount = ctx.parent.result?.hpLoss ?? 0
    if (amount > 0 && conditions.thisEffectCausedDamage(ctx)) targets.ownerPet.apply(ops.heal(amount))(ctx)
  }
}

@effect({ id: 'drain-fifteen-on-pincer-sting', sourceKind: 'petMark' })
export class DrainFifteenOnPincerSting {
  static create(content: EffectModuleContext) {
    const damage = numberParam({ default: 15, role: 'damage' })
    return defineCodeEffect({
      parameters: { damage },
      id: content.id('drain-fifteen-on-pincer-sting'),
      sourceKind: 'petMark',
      triggers: [T.OnHit, T.OnDamage],
      operations: [
        { operation: 'dealDamage', target: 'skillTarget', parameters: { damage } },
        { operation: 'heal', target: 'self' },
      ],
      apply(ctx) {
        if (ctx.trigger === T.OnHit) return DrainFifteenOnPincerSting.onHit(ctx, content, ctx.read(damage))
        if (ctx.trigger === T.OnDamage) return DrainFifteenOnPincerSting.onDamage(ctx)
      },
    })
  }

  static onHit(ctx: Frame<T.OnHit>, content: EffectModuleContext, amount: number) {
    const target = ctx.parent.actualTarget
    if (!target || !conditions.ownerUsesSkill(ctx) || ctx.parent.skill.baseId !== content.id('skill_qianci')) return
    if (amount > 0) ops.dealDamage(amount)(ctx, [target])
  }
  static onDamage(ctx: Frame<T.OnDamage>) {
    const amount = ctx.parent.result?.hpLoss ?? 0
    if (amount > 0 && conditions.thisEffectCausedDamage(ctx)) targets.ownerPet.apply(ops.heal(amount))(ctx)
  }
}

@effect({ id: 'raise-attack-or-lower-defense', sourceKind: 'skill' })
export class RaiseAttackOrLowerDefense {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('raise-attack-or-lower-defense'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      parameters: { chance },
      operations: [
        { operation: 'changeStatStage', target: 'self', stat: 'atk', direction: 'up' },
        { operation: 'changeStatStage', target: 'skillTarget', stat: 'def', direction: 'down' },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const target = ctx.parent.actualTarget
        if (conditions.chance(chance)(ctx)) ops.changeStatStage('atk', 1)(ctx, [ctx.parent.pet])
        else if (target) ops.changeStatStage('def', -1)(ctx, [target])
      },
    })
  }
}

@effect({ id: 'raise-special-attack-or-lower-special-defense', sourceKind: 'skill' })
export class RaiseSpecialAttackOrLowerSpecialDefense {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('raise-special-attack-or-lower-special-defense'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      parameters: { chance },
      operations: [
        { operation: 'changeStatStage', target: 'self', stat: 'spa', direction: 'up' },
        { operation: 'changeStatStage', target: 'skillTarget', stat: 'spd', direction: 'down' },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const target = ctx.parent.actualTarget
        if (conditions.chance(chance)(ctx)) ops.changeStatStage('spa', 1)(ctx, [ctx.parent.pet])
        else if (target) ops.changeStatStage('spd', -1)(ctx, [target])
      },
    })
  }
}

@effect({ id: 'disable-next-round-attacks-twenty-percent', sourceKind: 'skill' })
export class DisableNextRoundAttacksTwentyPercent {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 20, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('disable-next-round-attacks-twenty-percent'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        {
          operation: 'add',
          target: 'skillTarget',
          markId: content.id('mark_mingjiebo'),
          parameters: { probability: chance },
        },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (!conditions.chance(chance)(ctx)) return
        const target = ctx.parent.actualTarget
        if (target) ops.addMark(prototype(content, content.id('mark_mingjiebo')))(ctx, [target])
      },
    })
  }
}

@effect({ id: 'deal-fifty-to-both-combatants', sourceKind: 'skill' })
export class DealFiftyToBothCombatants {
  static create(content: EffectModuleContext) {
    const damage = numberParam({ default: 50, role: 'damage' })
    const selfDamage = numberParam({ default: 50, role: 'damage' })
    return defineCodeEffect({
      id: content.id('deal-fifty-to-both-combatants'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      parameters: { damage, selfDamage },
      operations: [
        { operation: 'dealDamage', target: 'skillTarget', parameters: { damage } },
        { operation: 'dealDamage', target: 'self', parameters: { damage: selfDamage } },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const target = ctx.parent.actualTarget
        if (target) ops.dealDamage(damage)(ctx, [target])
        ops.dealDamage(selfDamage)(ctx, [ctx.parent.pet])
      },
    })
  }
}

@effect({ id: 'increase-strike-damage-thirty-five-percent', sourceKind: 'skill' })
export class IncreaseStrikeDamageThirtyFivePercent {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 35, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('increase-strike-damage-thirty-five-percent'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.origin.trigger !== 'effect')
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'gain-attack-and-field-special-defense', sourceKind: 'skill' })
export class GainAttackAndFieldSpecialDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-attack-and-field-special-defense'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [
        { operation: 'add', target: 'self', markId: content.id('mark_wugongtisheng_cancer') },
        { operation: 'add', target: 'self', markId: content.id('mark_tefangtisheng_cancer') },
        { operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const pet = ctx.parent.pet
        ops.addMark(prototype(content, content.id('mark_wugongtisheng_cancer')), { stack: 35 })(ctx, [pet])
        if (isStarField(ctx))
          ops.addMark(prototype(content, content.id('mark_tefangtisheng_cancer')), { stack: 35 })(ctx, [pet])
      },
    })
  }
}

@effect({ id: 'gain-speed-thirty-five-on-hit', sourceKind: 'skill' })
export class GainSpeedThirtyFiveOnHit {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-speed-thirty-five-on-hit'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_tisu_35')))),
    })
  }
}

@effect({ id: 'raise-attack-and-special-defense-after-drain', sourceKind: 'petMark' })
export class RaiseAttackAndSpecialDefenseAfterDrain {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-attack-and-special-defense-after-drain'),
      sourceKind: 'petMark',
      triggers: [T.OnHeal],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [
        { operation: 'add', target: 'self', markId: content.id('mark_wugongtisheng_cancer') },
        { operation: 'add', target: 'self', markId: content.id('mark_tefangtisheng_cancer') },
      ],
      apply(ctx) {
        if (!conditions.selfBeHealed(ctx) || ctx.parent.healResult <= 0) return
        const isDrain = ['skill_juxiejiaosha', 'skill_shiguihunfan', 'mark_emblem_qianci', 'skill_juxieqiansha'].some(
          id => content.id(id) === ctx.parent.source.baseId,
        )
        if (!isDrain) return
        for (const stat of ['mark_wugongtisheng_cancer', 'mark_tefangtisheng_cancer'])
          ops.addMark(prototype(content, content.id(stat)), { stack: 10 })(ctx, [ctx.parent.target])
      },
    })
  }
}

@effect({ id: 'gain-counterattack-after-lower-round-damage', sourceKind: 'skill' })
export class GainCounterattackAfterLowerRoundDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-counterattack-after-lower-round-damage'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_fanpu')))),
    })
  }
}

@effect({ id: 'burn-on-multiple-hits', sourceKind: 'skill' })
export class BurnOnMultipleHits {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('burn-on-multiple-hits'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget' }],
      markRelations: [{ operation: 'add', target: 'skillTarget', markId: 'mark_shaoshang' }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.multihitResult > 1 && ctx.parent.actualTarget)
          ops.addMark(prototype(content, 'mark_shaoshang'))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'lower-speed-thirty-percent', sourceKind: 'skill' })
export class LowerSpeedThirtyPercent {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 30, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('lower-speed-thirty-percent'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.BeforeHit],
      operations: [
        {
          operation: 'changeStatStage',
          target: 'skillTarget',
          stat: 'spe',
          direction: 'down',
          parameters: { triggerChance: chance },
        },
      ],
      apply(ctx) {
        const { actualTarget, battle, multihitResult } = ctx.parent
        if (!conditions.selfUsesSkill(ctx) || !actualTarget) return
        const percent = Math.max(0, Math.min(100, ctx.read(chance)))
        const perHit =
          battle.combineMultihitPower || multihitResult <= 1
            ? percent
            : 100 * (1 - (1 - percent / 100) ** (1 / multihitResult))
        if (conditions.chance(perHit)(ctx)) ops.changeStatStage('spe', -1)(ctx, [actualTarget])
      },
    })
  }
}

@effect({ id: 'lower-defense-on-multiple-hits', sourceKind: 'skill' })
export class LowerDefenseOnMultipleHits {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('lower-defense-on-multiple-hits'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: [{ operation: 'changeStatStage', target: 'skillTarget', stat: 'def', direction: 'down' }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.actualTarget && ctx.parent.multihitResult > 1)
          ops.changeStatStage('def', -1)(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'ignore-positive-defenses-on-multiple-hits', sourceKind: 'skill' })
export class IgnorePositiveDefensesOnMultipleHits {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('ignore-positive-defenses-on-multiple-hits'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: ['setIgnoreStageStrategy'],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.multihitResult > 1) ops.setIgnoreStageStrategy('positive')(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'mark-target-as-prey', sourceKind: 'skill' })
export class MarkTargetAsPrey {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('mark-target-as-prey'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, content.id('mark_ruorouqiangshi')))),
    })
  }
}

@effect({ id: 'inflict-strong-bleeding-ten-percent', sourceKind: 'skill' })
export class InflictStrongBleedingTenPercent {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 10, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('inflict-strong-bleeding-ten-percent'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'skillTarget', parameters: { triggerChance: chance } }],
      markRelations: [
        { operation: 'add', target: 'skillTarget', markId: 'mark_qiangliliuxie', parameters: { probability: chance } },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        if (ctx.parent.actualTarget && conditions.chance(chance)(ctx))
          ops.addMark(prototype(content, 'mark_qiangliliuxie'))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'gain-opposing-speed-penalty-doubled-in-field', sourceKind: 'skill' })
export class GainOpposingSpeedPenaltyDoubledInField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-opposing-speed-penalty-doubled-in-field'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [
        { operation: 'add', target: 'self', markId: content.id('mark_yaoxing') },
        { operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') },
      ],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const target = ctx.parent.pet
        if (target)
          ops.addMark(prototype(content, content.id('mark_yaoxing')), { stack: isStarField(ctx) ? 2 : 1 })(ctx, [
            target,
          ])
      },
    })
  }
}

@effect({ id: 'gain-fifty-attack-on-hit-or-miss', sourceKind: 'skill' })
export class GainFiftyAttackOnHitOrMiss {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-fifty-attack-on-hit-or-miss'),
      sourceKind: 'skill',
      triggers: [T.OnHit, T.OnMiss],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [{ operation: 'add', target: 'self', markId: content.id('mark_mangxing') }],
      apply(ctx) {
        if (ctx.trigger === T.OnHit) return GainFiftyAttackOnHitOrMiss.onHit(ctx, content)
        if (ctx.trigger === T.OnMiss) return GainFiftyAttackOnHitOrMiss.onMiss(ctx, content)
      },
    })
  }

  static onHit(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const target = ctx.parent.pet
    if (target) ops.addMark(prototype(content, content.id('mark_mangxing')))(ctx, [target])
  }
  static onMiss(ctx: Frame<T.OnMiss>, content: EffectModuleContext) {
    if (!conditions.selfUsesSkill(ctx)) return
    const target = ctx.parent.pet
    if (target) ops.addMark(prototype(content, content.id('mark_mangxing')))(ctx, [target])
  }
}

@effect({ id: 'heal-twenty-five-against-strong-bleeding', sourceKind: 'petMark' })
export class HealTwentyFiveAgainstStrongBleeding {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('heal-twenty-five-against-strong-bleeding'),
      sourceKind: 'petMark',
      triggers: [T.TurnEnd],
      markRelations: [{ operation: 'check', target: 'opponent', markId: 'mark_qiangliliuxie' }],
      when: ctx =>
        Boolean(
          conditions.ownerIsActive(ctx) &&
          ctx
            .read(targets.opponentActive.first())
            ?.marks.some(mark => mark.baseId === 'mark_qiangliliuxie' && mark.isActive && !mark.isSuppressed),
        ),
      apply: targets.ownerPet.apply(ops.heal(25)),
    })
  }
}

@effect({ id: 'add-fifteen-damage-to-predation', sourceKind: 'petMark' })
export class AddFifteenDamageToPredation {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-damage-to-predation'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx =>
        Boolean(
          ctx.parent.origin.trigger !== 'effect' &&
          ctx.parent.origin.skillId === content.id('skill_bushi') &&
          ctx.read(targets.damageOriginPet.first()) === ctx.read(targets.ownerPet.first()),
        ),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 0, delta: 15 })),
    })
  }
}

@effect({ id: 'block-offensive-skills-next-round', sourceKind: 'petMark' })
export class BlockOffensiveSkillsNextRound {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('block-offensive-skills-next-round'),
      sourceKind: 'petMark',
      triggers: [T.BeforeUseSkillCheck],
      operations: ['disableContext'],
      apply(ctx) {
        if (conditions.markInCountingRound(ctx) && conditions.ownerUsesSkill(ctx) && ctx.parent.category !== 'Status')
          ops.disableContext()(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'raise-attack-by-mark-points', sourceKind: 'petMark' })
export class RaiseAttackByMarkPoints {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-attack-by-mark-points'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(
        ops.bindAttribute({
          key: 'mark-attack-points',
          attribute: 'atk',
          operation: 'delta',
          value: points,
          stacking: 'append',
          lifetime: 'sourceMark',
          missing: 'detach',
        }),
      ),
    })
  }
}

@effect({ id: 'raise-special-defense-by-mark-points', sourceKind: 'petMark' })
export class RaiseSpecialDefenseByMarkPoints {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-special-defense-by-mark-points'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(
        ops.bindAttribute({
          key: 'mark-special-defense-points',
          attribute: 'spd',
          operation: 'delta',
          value: points,
          stacking: 'append',
          lifetime: 'sourceMark',
          missing: 'detach',
        }),
      ),
    })
  }
}

const counterRound = defineEffectState({
  id: 'golden-zodiac-community:counterattack-round',
  type: 'number',
  default: -1,
})

@effect({ id: 'add-hit-after-dealing-less-round-damage', sourceKind: 'petMark' })
export class AddHitAfterDealingLessRoundDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-hit-after-dealing-less-round-damage'),
      sourceKind: 'petMark',
      triggers: [T.TurnEnd, T.BeforeMultiHit],
      operations: ['addMultihitResult'],
      apply(ctx) {
        if (ctx.trigger === T.TurnEnd) return AddHitAfterDealingLessRoundDamage.turnEnd(ctx)
        if (ctx.trigger === T.BeforeMultiHit) return AddHitAfterDealingLessRoundDamage.beforeMultiHit(ctx)
      },
    })
  }

  static turnEnd(ctx: Frame<T.TurnEnd>) {
    if (!conditions.ownerIsActive(ctx)) return
    const pet = ctx.read(targets.ownerPet.first())
    let ownDamage = 0
    let rivalDamage = 0
    for (const action of ctx.parent.contexts) {
      const use = action as UseSkillContext
      if (use.type !== 'use-skill' || !use.damageSummary) continue
      const damage = use.damageSummary.hits.reduce((sum, hit) => sum + hit.dealtDamage, 0)
      if (use.pet === pet) ownDamage += damage
      else rivalDamage += damage
    }
    if (ownDamage < rivalDamage) ctx.ops.setEffectState(counterRound, ctx.parent.battle.currentTurn + 1)
  }
  static beforeMultiHit(ctx: Frame<T.BeforeMultiHit>) {
    if (conditions.ownerUsesSkill(ctx) && ctx.getEffectState(counterRound) === ctx.parent.battle.currentTurn) {
      ops.addMultihitResult(1)(ctx, [ctx.parent])
      ctx.ops.setEffectState(counterRound, -1)
    }
  }
}

@effect({ id: 'increase-damage-and-heal-opponent-above-hp-threshold', sourceKind: 'petMark' })
export class IncreaseDamageAndHealOpponentAboveHpThreshold {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-damage-and-heal-opponent-above-hp-threshold'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage, T.OnDamage],
      operations: ['modifyDamage', { operation: 'healByMaxHp', target: 'opponent' }],
      apply(ctx) {
        if (ctx.trigger === T.OnBeforeCalculateDamage)
          return IncreaseDamageAndHealOpponentAboveHpThreshold.onBeforeCalculateDamage(ctx)
        if (ctx.trigger === T.OnDamage) return IncreaseDamageAndHealOpponentAboveHpThreshold.onDamage(ctx)
      },
    })
  }

  static onBeforeCalculateDamage(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfBeDamaged(ctx)) ops.modifyDamage({ percent: 20, delta: 0 })(ctx, [ctx.parent])
  }
  static onDamage(ctx: Frame<T.OnDamage>) {
    const rival = ctx.read(targets.opponentActive.first())
    if (conditions.selfBeDamaged(ctx) && rival && (ctx.parent.result?.dealtDamage ?? 0) > rival.currentHp)
      ops.healByMaxHp(25)(ctx, [rival])
  }
}

@effect({ id: 'reduce-opponent-speed-per-stack', sourceKind: 'petMark' })
export class ReduceOpponentSpeedPerStack {
  static create(content: EffectModuleContext) {
    const penalty = points.map(count => attributeModifierPoints(-35 * count))
    const reduceSpeed = ops.bindAttribute({
      key: 'opposing-speed-penalty',
      attribute: 'spe',
      operation: 'delta',
      value: penalty,
      stacking: 'append',
      lifetime: 'sourceMark',
      missing: 'detach',
    })
    return defineCodeEffect({
      id: content.id('reduce-opponent-speed-per-stack'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      operations: ['bindAttribute'],
      bindings: { 'opposing-speed-penalty': penalty },
      apply(ctx) {
        const opponent = ctx.read(targets.opponentPlayer.first())
        if (opponent) reduceSpeed(ctx, opponent.team)
      },
    })
  }
}

@effect({ id: 'raise-attack-fifty', sourceKind: 'petMark' })
export class RaiseAttackFifty {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('raise-attack-fifty'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(ops.addAttributeModifier('atk', 'delta', 50)),
    })
  }
}
