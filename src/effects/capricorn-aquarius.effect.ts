import {
  attributeModifierPoints,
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
  defineCodeEffect,
  numberParam,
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
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 50, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('higher-def-adds-half-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        if (!directHit(ctx)) return
        const actor = ctx.read(targets.ownerPet.first())
        const target = ctx.parent.target
        if (actor && actor.stat.def > target.stat.def)
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'higher-atk-adds-half-damage', sourceKind: 'skill' })
export class HigherAtkAddsHalfDamage {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 50, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('higher-atk-adds-half-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        if (!directHit(ctx)) return
        const actor = ctx.read(targets.ownerPet.first())
        const target = ctx.parent.target
        if (actor && actor.stat.atk > target.stat.atk)
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'higher-atk-and-def-adds-half-damage', sourceKind: 'skill' })
export class HigherAtkAndDefAddsHalfDamage {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: 50, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('higher-atk-and-def-adds-half-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        if (!directHit(ctx)) return
        const actor = ctx.read(targets.ownerPet.first())
        const target = ctx.parent.target
        if (actor && actor.stat.atk > target.stat.atk && actor.stat.def > target.stat.def)
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'higher-atk-adds-fifty-damage', sourceKind: 'skill' })
export class HigherAtkAddsFiftyDamage {
  static create(content: EffectModuleContext) {
    const damageDelta = numberParam({ default: 50, role: 'damageDelta' })
    return defineCodeEffect({
      id: content.id('higher-atk-adds-fifty-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damageDelta },
      operations: [{ operation: 'modifyDamage', parameters: { damageDelta } }],
      apply(ctx) {
        if (!directHit(ctx)) return
        const actor = ctx.read(targets.ownerPet.first())
        const target = ctx.parent.target
        if (actor && actor.stat.atk > target.stat.atk)
          ops.modifyDamage({ percent: 0, delta: damageDelta })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'minimum-ninety-damage', sourceKind: 'skill' })
export class MinimumNinetyDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('minimum-ninety-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx => Boolean(directHit(ctx)),
      apply: contexts.damage.apply(ops.setDamageThreshold({ min: 90 })),
    })
  }
}

@effect({ id: 'reflect-quarter-on-first-action', sourceKind: 'skill' })
export class ReflectQuarterOnFirstAction {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('reflect-quarter-on-first-action'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: ctx => Boolean(conditions.selfUsesSkill(ctx) && conditions.firstSkillThisTurn(ctx)),
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_xuanwei')))),
    })
  }
}

@effect({ id: 'reflect-quarter-of-damage', sourceKind: 'petMark' })
export class ReflectQuarterOfDamage {
  static create(content: EffectModuleContext) {
    const reflectDamagePercent = numberParam({ default: 25, role: 'reflectDamagePercent' })
    return defineCodeEffect({
      parameters: { reflectDamagePercent },
      id: content.id('reflect-quarter-of-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnDamage],
      operations: [{ operation: 'reflectDamage', parameters: { reflectDamagePercent } }],
      apply(ctx) {
        if (!conditions.selfBeDamaged(ctx)) return
        const origin = ctx.read(targets.damageOriginPet.first())
        const hpLoss = ctx.parent.result?.hpLoss ?? 0
        if (origin && origin !== ctx.parent.target && !conditions.thisEffectCausedDamage(ctx) && hpLoss >= 4)
          ops.reflectDamage(reflectDamagePercent)(ctx, [origin])
      },
    })
  }
}

@effect({ id: 'star-field-adds-sixty-five-damage', sourceKind: 'skill' })
export class StarFieldAddsSixtyFiveDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('star-field-adds-sixty-five-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      when: ctx => Boolean(directHit(ctx) && isStarField(ctx)),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 0, delta: 65 })),
    })
  }
}

@effect({ id: 'grant-speed-35-next-round', sourceKind: 'skill' })
export class GrantSpeed35NextRound {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-speed-35-next-round'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, content.id('mark_tisu_35')))),
    })
  }
}

@effect({ id: 'gain-thirty-five-speed', sourceKind: 'petMark' })
export class GainThirtyFiveSpeed {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-thirty-five-speed'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(ops.addAttributeModifier('spe', 'delta', 35)),
    })
  }
}

@effect({ id: 'physical-hits-add-thirty-five-percent-of-power', sourceKind: 'petMark' })
export class PhysicalHitsAddThirtyFivePercentOfPower {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('physical-hits-add-thirty-five-percent-of-power'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const use = contexts.nearestSkillUse(ctx)
        if (directHit(ctx) && use?.category === 'Physical')
          ops.modifyDamage({ percent: 0, delta: Math.floor((use.power * 35) / 100) })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'add-twenty-accuracy-to-leaping-strike', sourceKind: 'petMark' })
export class AddTwentyAccuracyToLeapingStrike {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-twenty-accuracy-to-leaping-strike'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_yuexi')),
      apply: contexts.skillUse.apply(ops.addAccuracy(20)),
    })
  }
}

@effect({ id: 'grant-ice-ring', sourceKind: 'skill' })
export class GrantIceRing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-ice-ring'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, content.id('mark_bingjiehuan')))),
    })
  }
}

@effect({ id: 'grow-ice-ring-each-round', sourceKind: 'petMark' })
export class GrowIceRingEachRound {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grow-ice-ring-each-round'),
      sourceKind: 'petMark',
      triggers: [T.TurnStart],
      markRelations: [{ operation: 'modify', target: 'self', markId: content.id('mark_bingjiehuan') }],
      when: conditions.ownerIsActive,
      apply: targets.sourceMark.apply(ops.addStacks(1)),
    })
  }
}

@effect({ id: 'ten-power-per-ice-ring', sourceKind: 'skill' })
export class TenPowerPerIceRing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('ten-power-per-ice-ring'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      operations: ['addPower'],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') }],
      apply(ctx) {
        if (!conditions.selfUsesSkill(ctx)) return
        const ring = iceRing(ctx.parent.actualTarget, content)
        if (ring) ops.addPower(ring.stack * 10)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'spend-ice-ring-for-fifty-damage', sourceKind: 'skill' })
export class SpendIceRingForFiftyDamage {
  static create(content: EffectModuleContext) {
    const cost = numberParam({
      default: 1,
      tags: ['skill_effect_consume_stack'],
      markId: content.id('mark_bingjiehuan'),
    })
    return defineCodeEffect({
      parameters: { cost },
      id: content.id('spend-ice-ring-for-fifty-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: [{ operation: 'payDamageStacks', target: 'skillTarget', parameters: { cost } }],
      markRelations: [
        { operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') },
        { operation: 'consume', target: 'skillTarget', markId: content.id('mark_bingjiehuan'), parameters: { cost } },
      ],
      apply(ctx) {
        if (!directHit(ctx)) return
        const ring = iceRing(ctx.parent.target, content)
        if (ring) ops.payDamageStacks(cost, undefined, { percent: 0, delta: 50 })(ctx, [ring])
      },
    })
  }
}

@effect({ id: 'four-strikes-above-two-ice-rings', sourceKind: 'skill' })
export class FourStrikesAboveTwoIceRings {
  static create(content: EffectModuleContext) {
    const cost = numberParam({
      default: 1,
      tags: ['skill_effect_consume_stack'],
      markId: content.id('mark_bingjiehuan'),
    })
    return defineCodeEffect({
      parameters: { cost },
      id: content.id('four-strikes-above-two-ice-rings'),
      sourceKind: 'skill',
      triggers: [T.BeforeMultiHit],
      operations: ['addMultihitResult', { operation: 'consumeStacks', target: 'skillTarget', parameters: { cost } }],
      markRelations: [
        { operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') },
        { operation: 'consume', target: 'skillTarget', markId: content.id('mark_bingjiehuan'), parameters: { cost } },
      ],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx) && ctx.parent.hitResult && payRings(ctx, content, 3, ctx.read(cost)))
          ops.addMultihitResult(3)(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'ten-damage-per-ice-ring', sourceKind: 'skill' })
export class TenDamagePerIceRing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('ten-damage-per-ice-ring'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') }],
      apply(ctx) {
        if (!directHit(ctx)) return
        const ring = iceRing(ctx.parent.target, content)
        if (ring) ops.modifyDamage({ percent: 0, delta: ring.stack * 10 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'spend-three-ice-rings-to-freeze', sourceKind: 'skill' })
export class SpendThreeIceRingsToFreeze {
  static create(content: EffectModuleContext) {
    const cost = numberParam({
      default: 3,
      tags: ['skill_effect_consume_stack'],
      markId: content.id('mark_bingjiehuan'),
    })
    return defineCodeEffect({
      parameters: { cost },
      id: content.id('spend-three-ice-rings-to-freeze'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [
        { operation: 'addMark', target: 'skillTarget' },
        { operation: 'consumeStacks', target: 'skillTarget', parameters: { cost } },
      ],
      markRelations: [
        { operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') },
        { operation: 'consume', target: 'skillTarget', markId: content.id('mark_bingjiehuan'), parameters: { cost } },
        { operation: 'add', target: 'skillTarget', markId: 'mark_bingdong' },
      ],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget && payRings(ctx, content, 3, ctx.read(cost)))
          ops.addMark(prototype(content, 'mark_bingdong'))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'spend-one-of-three-ice-rings-for-frostbite', sourceKind: 'skill' })
export class SpendOneOfThreeIceRingsForFrostbite {
  static create(content: EffectModuleContext) {
    const cost = numberParam({
      default: 1,
      tags: ['skill_effect_consume_stack'],
      markId: content.id('mark_bingjiehuan'),
    })
    return defineCodeEffect({
      parameters: { cost },
      id: content.id('spend-one-of-three-ice-rings-for-frostbite'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [
        { operation: 'addMark', target: 'skillTarget' },
        { operation: 'consumeStacks', target: 'skillTarget', parameters: { cost } },
      ],
      markRelations: [
        { operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') },
        { operation: 'consume', target: 'skillTarget', markId: content.id('mark_bingjiehuan'), parameters: { cost } },
        { operation: 'add', target: 'skillTarget', markId: 'mark_dongshang' },
      ],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget && payRings(ctx, content, 3, ctx.read(cost)))
          ops.addMark(prototype(content, 'mark_dongshang'))(ctx, [ctx.parent.actualTarget])
      },
    })
  }
}

@effect({ id: 'ten-percent-damage-above-one-ice-ring', sourceKind: 'skill' })
export class TenPercentDamageAboveOneIceRing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('ten-percent-damage-above-one-ice-ring'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') }],
      when: ctx => Boolean(directHit(ctx) && (iceRing(ctx.parent.target, content)?.stack ?? 0) > 1),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 10, delta: 0 })),
    })
  }
}

@effect({ id: 'heal-thirty-five-doubled-in-star-field', sourceKind: 'skill' })
export class HealThirtyFiveDoubledInStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('heal-thirty-five-doubled-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'heal', target: 'self' }],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx)) ops.heal(isStarField(ctx) ? 70 : 35)(ctx, [ctx.parent.pet])
      },
    })
  }
}

const ringBonus = defineEffectState({ id: 'golden-zodiac-community:consumed-ice-ring-spa', type: 'number', default: 0 })

@effect({ id: 'gain-ten-special-attack-per-ice-ring', sourceKind: 'petMark' })
export class GainTenSpecialAttackPerIceRing {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('gain-ten-special-attack-per-ice-ring'),
      sourceKind: 'petMark',
      triggers: [T.OnConsumeStack],
      operations: [{ operation: 'addAttributeModifier', target: 'self' }],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_bingjiehuan') }],
      apply(ctx) {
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
      },
    })
  }
}

@effect({ id: 'add-fifteen-damage-to-star-drill', sourceKind: 'petMark' })
export class AddFifteenDamageToStarDrill {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-damage-to-star-drill'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx => Boolean(directHit(ctx) && ctx.parent.origin.skillId === content.id('skill_xingzuan')),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 0, delta: 15 })),
    })
  }
}
