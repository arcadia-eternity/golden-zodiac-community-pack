import {
  numberParam,
  attributeModifierPoints,
  conditions,
  contexts,
  defineCodeEffect,
  effect,
  ops,
  targets,
  EffectTrigger as T,
  type EffectModuleContext,
  type Pet,
  type baseMarkId,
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
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('inflict-blood-poison'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, 'mark_xuedu'))),
    })
  }
}

@effect({ id: 'lose-current-hp-above-half', sourceKind: 'petMark' })
export class BloodPoison {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('lose-current-hp-above-half'),
      sourceKind: 'petMark',
      triggers: [T.TurnEnd],
      operations: [{ operation: 'dealDamage', target: 'self' }],
      apply(ctx) {
        const pet = ctx.read(targets.ownerPet.first())
        if (pet && conditions.ownerIsActive(ctx) && pet.currentHp * 2 >= pet.stat.maxHp) {
          ops.dealDamage(Math.floor((pet.currentHp * 13) / 100))(ctx, [pet])
        }
      },
    })
  }
}

@effect({ id: 'increase-critical-against-blood-poison', sourceKind: 'skill' })
export class IncreaseCriticalAgainstBloodPoison {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-critical-against-blood-poison'),
      sourceKind: 'skill',
      triggers: [T.AfterUseSkillCheck],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_xuedu') }],
      when: ctx => Boolean(conditions.selfUsesSkill(ctx) && has(ctx.parent.actualTarget, content.id('mark_xuedu'))),
      apply: contexts.skillUse.apply(ops.addCritRate(50)),
    })
  }
}

@effect({ id: 'drain-half-damage-against-blood-poison', sourceKind: 'skill' })
export class DrainAgainstBloodPoison {
  static create(content: EffectModuleContext) {
    const lifestealPercent = numberParam({ default: 50, role: 'lifestealPercent' })
    return defineCodeEffect({
      parameters: { lifestealPercent },
      id: content.id('drain-half-damage-against-blood-poison'),
      sourceKind: 'skill',
      triggers: [T.OnDamage],
      operations: [{ operation: 'lifesteal', target: 'self', parameters: { lifestealPercent } }],
      markRelations: [{ operation: 'check', target: 'skillTarget', markId: content.id('mark_xuedu') }],
      apply(ctx) {
        if (
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.origin.trigger === 'skill' &&
          has(ctx.parent.target, content.id('mark_xuedu'))
        )
          targets.ownerPet.apply(ops.lifesteal(lifestealPercent))(ctx)
      },
    })
  }
}

@effect({ id: 'add-special-attack-difference', sourceKind: 'skill' })
export class AddSpecialAttackDifference {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-special-attack-difference'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const cast = contexts.nearestSkillUse(ctx)
        if (cast && conditions.selfUsesSkill(ctx) && ctx.parent.origin.trigger === 'skill')
          ops.modifyDamage({ percent: 0, delta: specialAttackDifference })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'increase-power-fifty-in-star-field', sourceKind: 'skill' })
export class IncreasePowerInStarField {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-power-fifty-in-star-field'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_xingxiulingyu') }],
      when: ctx => conditions.selfUsesSkill(ctx) && isStarField(ctx),
      apply: contexts.skillUse.apply(ops.addPower(50)),
    })
  }
}

@effect({ id: 'grant-mercury-even-on-miss', sourceKind: 'skill' })
export class GrantMercury {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-mercury-even-on-miss'),
      sourceKind: 'skill',
      triggers: [T.AfterSkillHits],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_shuixing'))),
    })
  }
}

@effect({ id: 'reduce-damage-with-opponent-above-half', sourceKind: 'petMark' })
export class ReduceDamageAboveHalf {
  static create(content: EffectModuleContext) {
    const damagePercent = numberParam({ default: -20, role: 'damagePercent' })
    return defineCodeEffect({
      id: content.id('reduce-damage-with-opponent-above-half'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damagePercent },
      operations: [{ operation: 'modifyDamage', parameters: { damagePercent } }],
      apply(ctx) {
        const enemy = ctx.read(targets.opponentActive.first())
        if (
          enemy &&
          conditions.selfBeDamaged(ctx) &&
          ctx.parent.origin.trigger === 'skill' &&
          enemy.currentHp * 2 > enemy.stat.maxHp
        )
          ops.modifyDamage({ percent: damagePercent, delta: 0 })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'increase-water-spike-power', sourceKind: 'petMark' })
export class IncreaseWaterSpikePower {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-water-spike-power'),
      sourceKind: 'petMark',
      triggers: [T.BeforeHit],
      when: ctx => Boolean(conditions.ownerUsesSkill(ctx) && ctx.parent.skill.baseId === content.id('skill_shuici')),
      apply: contexts.skillUse.apply(ops.addPower(10)),
    })
  }
}

@effect({ id: 'grant-flourishing-grass', sourceKind: 'skill' })
export class GrantFlourishingGrass {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-flourishing-grass'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_baicaofengmao'))),
    })
  }
}

@effect({ id: 'increase-grass-accuracy', sourceKind: 'petMark' })
export class IncreaseGrassAccuracy {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-grass-accuracy'),
      sourceKind: 'petMark',
      triggers: [T.AfterUseSkillCheck],
      when: ctx => conditions.ownerUsesSkill(ctx) && ctx.parent.element === 'Grass',
      apply: contexts.skillUse.apply(ops.addAccuracy(25)),
    })
  }
}

@effect({ id: 'grant-forest-wall', sourceKind: 'skill' })
export class GrantForestWall {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-forest-wall'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_milinzhibi'))),
    })
  }
}

@effect({ id: 'halve-normal-damage', sourceKind: 'petMark' })
export class HalveNormalDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('halve-normal-damage'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx =>
        conditions.selfBeDamaged(ctx) &&
        ctx.parent.origin.trigger === 'skill' &&
        ctx.parent.origin.skillElement === 'Normal',
      apply: contexts.damage.apply(ops.modifyDamage({ percent: -50, delta: 0 })),
    })
  }
}

@effect({ id: 'chance-raise-attack-with-flourishing-grass', sourceKind: 'skill' })
export class RaiseAttackWithGrass {
  static create(content: EffectModuleContext) {
    const chance = numberParam({ default: 50, role: 'triggerChance', tags: ['skill_effect_probability'] })
    return defineCodeEffect({
      id: content.id('chance-raise-attack-with-flourishing-grass'),
      sourceKind: 'skill',
      parameters: { chance },
      triggers: [T.BeforeHit],
      operations: [
        {
          operation: 'changeStatStage',
          target: 'self',
          stat: 'atk',
          direction: 'up',
          parameters: { triggerChance: chance },
        },
      ],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_baicaofengmao') }],
      apply(ctx) {
        if (
          conditions.selfUsesSkill(ctx) &&
          has(ctx.parent.pet, content.id('mark_baicaofengmao')) &&
          conditions.chance(chance)(ctx)
        )
          ops.changeStatStage('atk', 1)(ctx, [ctx.parent.pet])
      },
    })
  }
}

@effect({ id: 'add-forty-damage-with-flourishing-grass', sourceKind: 'skill' })
export class AddDamageWithGrass {
  static create(content: EffectModuleContext) {
    const damageDelta = numberParam({ default: 40, role: 'damageDelta' })
    return defineCodeEffect({
      id: content.id('add-forty-damage-with-flourishing-grass'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      parameters: { damageDelta },
      operations: [{ operation: 'modifyDamage', parameters: { damageDelta } }],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_baicaofengmao') }],
      apply(ctx) {
        const owner = ctx.read(targets.ownerPet.first())
        if (
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.origin.trigger === 'skill' &&
          has(owner, content.id('mark_baicaofengmao'))
        )
          ops.modifyDamage({ percent: 0, delta: damageDelta })(ctx, [ctx.parent])
      },
    })
  }
}

@effect({ id: 'cleanse-status-with-flourishing-grass', sourceKind: 'skill' })
export class CleanseStatusWithGrass {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('cleanse-status-with-flourishing-grass'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'removeMark', target: 'self' }],
      markRelations: [
        { operation: 'check', target: 'self', markId: content.id('mark_baicaofengmao') },
        { operation: 'remove', target: 'self', mark: { tag: ['status', 'exceptional'] } },
      ],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx) && has(ctx.parent.pet, content.id('mark_baicaofengmao')))
          targets.ownerMarks
            .where(mark => mark.tags.includes('status') || mark.tags.includes('exceptional'))
            .apply(ops.removeMark())(ctx)
      },
    })
  }
}

@effect({ id: 'lower-special-attack-with-flourishing-grass', sourceKind: 'skill' })
export class LowerSpecialAttackWithGrass {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('lower-special-attack-with-flourishing-grass'),
      sourceKind: 'skill',
      triggers: [T.BeforeHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_baicaofengmao') }],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.actualTarget &&
          has(ctx.parent.pet, content.id('mark_baicaofengmao')),
        ),
      apply: targets.skillTarget.apply(ops.changeStatStage('spa', -1)),
    })
  }
}

@effect({ id: 'shield-half-special-defense', sourceKind: 'skill' })
export class ShieldHalfSpecialDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('shield-half-special-defense'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      operations: [{ operation: 'addMark', target: 'self' }],
      markRelations: [{ operation: 'add', target: 'self', markId: content.id('mark_shuijingqiang') }],
      apply(ctx) {
        if (conditions.selfUsesSkill(ctx))
          ops.addMark(prototype(content, 'mark_shuijingqiang'), {
            stack: specialDefense.map(amount => Math.floor(amount / 2)),
          })(ctx, [ctx.parent.pet])
      },
    })
  }
}

@effect({ id: 'add-seventeen-percent-defense-to-damage', sourceKind: 'skill' })
export class AddDefenseToDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-seventeen-percent-defense-to-damage'),
      sourceKind: 'skill',
      triggers: [T.OnBeforeCalculateDamage],
      operations: ['modifyDamage'],
      apply(ctx) {
        const owner = ctx.read(targets.ownerPet.first())
        if (conditions.selfUsesSkill(ctx) && owner && ctx.parent.origin.trigger === 'skill')
          ops.modifyDamage({ percent: 0, delta: defense.map(amount => Math.floor((amount * 17) / 100)) })(ctx, [
            ctx.parent,
          ])
      },
    })
  }
}

@effect({ id: 'grant-dust-star-to-opponent', sourceKind: 'skill' })
export class GrantOpponentDustStar {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-dust-star-to-opponent'),
      sourceKind: 'skill',
      triggers: [T.OnHit],
      when: conditions.selfUsesSkill,
      apply: targets.skillTarget.apply(ops.addMark(prototype(content, 'mark_chenxing'))),
    })
  }
}

@effect({ id: 'increase-special-defense-by-dust-stacks', sourceKind: 'petMark' })
export class DustStarDefense {
  static create({ id }: EffectModuleContext) {
    return defineCodeEffect({
      id: id('increase-special-defense-by-dust-stacks'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(
        ops.bindAttribute({
          key: 'dust-star-special-defense',
          attribute: 'spd',
          operation: 'delta',
          value: targets.sourceMark
            .first()
            .capture({ key: 'source', scope: 'binding' })
            .attribute('stack')
            .follow({ key: 'stack' })
            .map(n => attributeModifierPoints(n * 35)),
          stacking: 'append',
          lifetime: 'sourceMark',
          missing: 'detach',
        }),
      ),
    })
  }
}

@effect({ id: 'grant-special-defense-even-on-miss', sourceKind: 'skill' })
export class GrantStarDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('grant-special-defense-even-on-miss'),
      sourceKind: 'skill',
      triggers: [T.AfterSkillHits],
      when: conditions.selfUsesSkill,
      apply: targets.ownerPet.apply(ops.addMark(prototype(content, 'mark_tefangtisheng_50'))),
    })
  }
}

@effect({ id: 'increase-special-defense-fifty', sourceKind: 'petMark' })
export class StarDefense {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('increase-special-defense-fifty'),
      sourceKind: 'petMark',
      triggers: [T.OnMarkCreated],
      apply: targets.ownerPet.apply(ops.addAttributeModifier('spd', 'delta', 50)),
    })
  }
}

@effect({ id: 'heal-thirty-on-grass-hit-while-flourishing', sourceKind: 'petMark' })
export class HealOnGrassHit {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('heal-thirty-on-grass-hit-while-flourishing'),
      sourceKind: 'petMark',
      triggers: [T.OnHit],
      markRelations: [{ operation: 'check', target: 'self', markId: content.id('mark_baicaofengmao') }],
      when: ctx =>
        Boolean(
          conditions.ownerUsesSkill(ctx) &&
          ctx.parent.element === 'Grass' &&
          has(ctx.parent.pet, content.id('mark_baicaofengmao')),
        ),
      apply: targets.ownerPet.apply(ops.heal(30)),
    })
  }
}

@effect({ id: 'add-fifteen-damage-to-mystic-grass', sourceKind: 'petMark' })
export class AddMysticGrassDamage {
  static create(content: EffectModuleContext) {
    return defineCodeEffect({
      id: content.id('add-fifteen-damage-to-mystic-grass'),
      sourceKind: 'petMark',
      triggers: [T.OnBeforeCalculateDamage],
      when: ctx =>
        Boolean(
          conditions.selfUsesSkill(ctx) &&
          ctx.parent.origin.trigger === 'skill' &&
          ctx.parent.origin.skillId === content.id('skill_xuancao'),
        ),
      apply: contexts.damage.apply(ops.modifyDamage({ percent: 0, delta: 15 })),
    })
  }
}
