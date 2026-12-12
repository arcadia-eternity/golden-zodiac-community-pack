import {
  attributeModifierPoints, conditions, contexts, defineCodeEffect, effect, on, ops, targets, EffectTrigger as T,
  type EffectModuleContext, type NativeEffectContext as Frame, type Pet, type baseMarkId,
} from '@arcadia-eternity/content-sdk'
import { isStarField } from './field'
import { defense, specialAttackDifference, specialDefense } from './stat-scaling'

function has(pet: Pet | undefined, id: string) {
  return pet?.marks.some(mark => mark.baseId === id && mark.isActive && !mark.isSuppressed)
}

function prototype(content: EffectModuleContext, id: string) {
  const mark = content.marks.get(content.id(id) as baseMarkId)
  if (!mark) throw new Error('Missing mark ' + id)
  return mark
}

@effect({ id: 'inflict-blood-poison', sourceKind: 'skill' })
export class InflictBloodPoison {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget)
      ops.addMark(prototype(content, 'mark_xuedu'))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'lose-current-hp-above-half', sourceKind: 'petMark' })
export class BloodPoison {
  @on(T.TurnEnd)
  static tick(ctx: Frame<T.TurnEnd>) {
    const pet = ctx.read(targets.ownerPet.first())
    if (pet && conditions.ownerIsActive(ctx) && pet.currentHp * 2 >= pet.stat.maxHp)
      ops.dealDamage(Math.floor(pet.currentHp * 13 / 100))(ctx, [pet])
  }
}

@effect({ id: 'increase-critical-against-blood-poison', sourceKind: 'skill' })
export class IncreaseCriticalAgainstBloodPoison {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && has(ctx.parent.actualTarget, content.id('mark_xuedu')))
      ops.addCritRate(50)(ctx, [ctx.parent])
  }
}

@effect({ id: 'drain-half-damage-against-blood-poison', sourceKind: 'skill' })
export class DrainAgainstBloodPoison {
  @on(T.OnDamage)
  static apply(ctx: Frame<T.OnDamage>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger === 'skill' && has(ctx.parent.target, content.id('mark_xuedu')))
      targets.ownerPet.apply(ops.heal(Math.floor((ctx.parent.result?.hpLoss ?? 0) / 2)))(ctx)
  }
}

@effect({ id: 'add-special-attack-difference', sourceKind: 'skill' })
export class AddSpecialAttackDifference {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const cast = contexts.nearestSkillUse(ctx)
    if (cast && conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger === 'skill')
      ops.modifyDamage({ percent: 0, delta: specialAttackDifference })(ctx, [ctx.parent])
  }
}

@effect({ id: 'increase-power-fifty-in-star-field', sourceKind: 'skill' })
export class IncreasePowerInStarField {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>) {
    if (conditions.selfUsesSkill(ctx) && isStarField(ctx)) ops.addPower(50)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-mercury-even-on-miss', sourceKind: 'skill' })
export class GrantMercury {
  @on(T.AfterSkillHits)
  static apply(ctx: Frame<T.AfterSkillHits>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx)) ops.addMark(prototype(content, 'mark_shuixing'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'reduce-damage-with-opponent-above-half', sourceKind: 'petMark' })
export class ReduceDamageAboveHalf {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const enemy = ctx.read(targets.opponentActive.first())
    if (enemy && conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger === 'skill' && enemy.currentHp * 2 > enemy.stat.maxHp)
      ops.modifyDamage({ percent: -20, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'increase-water-spike-power', sourceKind: 'petMark' })
export class IncreaseWaterSpikePower {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_shuici'))
      ops.addPower(10)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-flourishing-grass', sourceKind: 'skill' })
export class GrantFlourishingGrass {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx)) ops.addMark(prototype(content, 'mark_baicaofengmao'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'increase-grass-accuracy', sourceKind: 'petMark' })
export class IncreaseGrassAccuracy {
  @on(T.AfterUseSkillCheck)
  static apply(ctx: Frame<T.AfterUseSkillCheck>) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.element === 'Grass')
      ops.addAccuracy(25)(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-forest-wall', sourceKind: 'skill' })
export class GrantForestWall {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx)) ops.addMark(prototype(content, 'mark_milinzhibi'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'halve-normal-damage', sourceKind: 'petMark' })
export class HalveNormalDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    if (conditions.selfBeDamaged(ctx) && ctx.parent.origin.trigger === 'skill' && ctx.parent.origin.skillElement === 'Normal')
      ops.modifyDamage({ percent: -50, delta: 0 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'chance-raise-attack-with-flourishing-grass', sourceKind: 'skill' })
export class RaiseAttackWithGrass {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && has(ctx.parent.pet, content.id('mark_baicaofengmao')) && conditions.chance(50)(ctx))
      ops.changeStatStage('atk', 1)(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'add-forty-damage-with-flourishing-grass', sourceKind: 'skill' })
export class AddDamageWithGrass {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    const owner = ctx.read(targets.ownerPet.first())
    if (conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger === 'skill' && has(owner, content.id('mark_baicaofengmao')))
      ops.modifyDamage({ percent: 0, delta: 40 })(ctx, [ctx.parent])
  }
}

@effect({ id: 'cleanse-status-with-flourishing-grass', sourceKind: 'skill' })
export class CleanseStatusWithGrass {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && has(ctx.parent.pet, content.id('mark_baicaofengmao')))
      targets.ownerMarks.where(mark => mark.tags.includes('status') || mark.tags.includes('exceptional')).apply(ops.removeMark())(ctx)
  }
}

@effect({ id: 'lower-special-attack-with-flourishing-grass', sourceKind: 'skill' })
export class LowerSpecialAttackWithGrass {
  @on(T.BeforeHit)
  static apply(ctx: Frame<T.BeforeHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget && has(ctx.parent.pet, content.id('mark_baicaofengmao')))
      ops.changeStatStage('spa', -1)(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'shield-half-special-defense', sourceKind: 'skill' })
export class ShieldHalfSpecialDefense {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx))
      ops.addMark(prototype(content, 'mark_shuijingqiang'), { stack: specialDefense.map(amount => Math.floor(amount / 2)) })(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'add-seventeen-percent-defense-to-damage', sourceKind: 'skill' })
export class AddDefenseToDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>) {
    const owner = ctx.read(targets.ownerPet.first())
    if (conditions.selfUsesSkill(ctx) && owner && ctx.parent.origin.trigger === 'skill')
      ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor(amount * 17 / 100)) })(ctx, [ctx.parent])
  }
}

@effect({ id: 'grant-dust-star-to-opponent', sourceKind: 'skill' })
export class GrantOpponentDustStar {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.actualTarget)
      ops.addMark(prototype(content, 'mark_chenxing'))(ctx, [ctx.parent.actualTarget])
  }
}

@effect({ id: 'increase-special-defense-by-dust-stacks', sourceKind: 'petMark' })
export class DustStarDefense {
  static create({ id }: EffectModuleContext) {
    return defineCodeEffect({
      id: id('increase-special-defense-by-dust-stacks'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(ops.bindAttribute({
        key: 'dust-star-special-defense', attribute: 'spd', operation: 'delta',
        value: targets.sourceMark.first().capture({ key: 'source', scope: 'binding' })
          .attribute('stack').follow({ key: 'stack' }).map(n => attributeModifierPoints(n * 35)),
        stacking: 'append', lifetime: 'sourceMark', missing: 'detach',
      })),
    })
  }
}

@effect({ id: 'grant-special-defense-even-on-miss', sourceKind: 'skill' })
export class GrantStarDefense {
  @on(T.AfterSkillHits)
  static apply(ctx: Frame<T.AfterSkillHits>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx)) ops.addMark(prototype(content, 'mark_tefangtisheng_50'))(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'increase-special-defense-fifty', sourceKind: 'petMark' })
export class StarDefense {
  @on(T.OnMarkCreated)
  static apply(ctx: Frame<T.OnMarkCreated>) {
    targets.ownerPet.apply(ops.addAttributeModifier('spd', 'delta', 50))(ctx)
  }
}

@effect({ id: 'heal-thirty-on-grass-hit-while-flourishing', sourceKind: 'petMark' })
export class HealOnGrassHit {
  @on(T.OnHit)
  static apply(ctx: Frame<T.OnHit>, content: EffectModuleContext) {
    if (conditions.ownerUsesSkill(ctx) && ctx.parent.element === 'Grass' && has(ctx.parent.pet, content.id('mark_baicaofengmao')))
      ops.heal(30)(ctx, [ctx.parent.pet])
  }
}

@effect({ id: 'add-fifteen-damage-to-mystic-grass', sourceKind: 'petMark' })
export class AddMysticGrassDamage {
  @on(T.OnBeforeCalculateDamage)
  static apply(ctx: Frame<T.OnBeforeCalculateDamage>, content: EffectModuleContext) {
    if (conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger === 'skill' && ctx.parent.origin.skillId === content.id('skill_xuancao'))
      ops.modifyDamage({ percent: 0, delta: 15 })(ctx, [ctx.parent])
  }
}
