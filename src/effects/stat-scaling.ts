import { contexts, targets, values, type Pet, type Value } from '@arcadia-eternity/content-sdk'

type Stat = 'def' | 'spd' | 'spa'

function statWithoutStages(pet: Value<Pet, 'optional'>, stat: Stat) {
  const read: (key: Stat, options: { ignoreStageStrategy: 'all' }) => Value<number, 'optional'> = pet.attribute
  return read(stat, { ignoreStageStrategy: 'all' })
}

const owner = targets.ownerPet.first()
export const defense = statWithoutStages(owner, 'def')
export const specialDefense = statWithoutStages(owner, 'spd')
export const specialAttackDifference = values.combine(
  statWithoutStages(targets.skillActor.first(), 'spa'),
  statWithoutStages(contexts.damage.select(event => event.target).first(), 'spa'),
  (attack, opposingAttack) => Math.abs(attack - opposingAttack),
)
