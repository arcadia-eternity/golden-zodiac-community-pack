import assert from 'node:assert/strict'
import { after } from 'node:test'
import {
  AttackTargetOpinion,
  cancelled,
  nextTurn,
  prepareContentPack,
  setGlobalLogger,
} from '@arcadia-eternity/content-sdk/testing'


const ns = 'golden-zodiac-community:'
export const skill = name => ns + 'skill_' + name
export const mark = name => ns + 'mark_' + name

let prepared
export function project() {
  return prepared ??= prepareContentPack(process.cwd(), { environmentId: 'baseline' })
}
after(async () => { await (await prepared)?.dispose() })
setGlobalLogger({ debug() {}, info() {}, warn() {}, error() {} })

export async function scenario(t, {
  left = 308, right = 309, leftMoves, rightMoves, leftReserve, rightReserve,
  leftEmblem, rightEmblem, seed = 'golden-zodiac'
}) {
  const pack = await project()
  const players = pack.defaultPlayers()
  const members = players.flatMap(player => player.team)
  function member(num, moves, emblem) {
    const species = pack.environment.data.species.find(s => s.id.startsWith(ns) && s.num === num)
    assert.ok(species, 'Unknown species ' + num)
    const saved = members.find(pet => pet.species === species.id)
    assert.ok(saved, species.id)
    return { ...saved, skills: moves ?? saved.skills, emblem: emblem ?? saved.emblem }
  }
  players[0].team = [member(left, leftMoves, leftEmblem)]
  players[1].team = [member(right, rightMoves, rightEmblem)]
  if (leftReserve) players[0].team.push(member(leftReserve))
  if (rightReserve) players[1].team.push(member(rightReserve))
  const battle = await pack.createBattle(seed, { players, runtimeIds: true })
  const failures = []
  battle.registerListener(event => {
    if (['EFFECT_APPLY_FAIL', 'ERROR'].includes(event.type)) failures.push(event)
  })
  const running = battle.startBattle().catch(cancelled)
  await battle.waitForInputReady()
  t.after(async () => {
    await battle.cleanup()
    pack.untrack(battle)
    await running
    assert.deepEqual(failures, [])
  })
  const { playerA: a, playerB: b } = battle
  a.currentRage = a.maxRage
  b.currentRage = b.maxRage
  function select(player, name) {
    if (name === undefined) {
      // Hold the other side idle in this scenario; the normal selector only offers a pass
      // when no skill is available. Restrict this selection window, then clear it.
      player.setDisabledSelections(player.getAvailableSkills())
      return { type: 'do-nothing', player: player.id }
    }
    if (name === 'switch') {
      const replacement = player.team.find(pet => pet !== player.activePet && pet.isAlive)
      assert.ok(replacement)
      return { type: 'switch-pet', player: player.id, pet: replacement.id }
    }
    const move = player.activePet.skills.find(s => s.baseId === name)
    assert.ok(move, name)
    return {
      type: 'use-skill',
      player: player.id,
      skill: move.id,
      target: move.base.target ?? AttackTargetOpinion.opponent,
    }
  }
  async function round(left, right) {
    const next = nextTurn(battle)
    for (const [player, name] of [
      [a, left],
      [b, right],
    ]) {
      const action = select(player, name)
      assert.equal(battle.setSelection(action), true, JSON.stringify(action))
    }
    await next
    for (const [player, name] of [[a, left], [b, right]]) {
      if (name === undefined) player.setDisabledSelections([])
    }
  }
  return { a, b, battle, round }
}
