import { targets, EffectTrigger, type NativeEffectContext } from '@arcadia-eternity/content-sdk'

const starField = 'golden-zodiac-community:mark_xingxiulingyu'

export function isStarField(ctx: Pick<NativeEffectContext<EffectTrigger.OnHit>, 'read'>) {
  const owner = ctx.read(targets.ownerPet.first())
  return owner?.marks.some(mark => mark.baseId === starField && mark.isActive && !mark.isSuppressed) ?? false
}
