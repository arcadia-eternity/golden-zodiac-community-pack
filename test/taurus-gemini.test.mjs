import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenario, skill, mark } from './scenario.mjs'

const active = (pet, id) => pet.marks.find(m => m.isActive && m.baseId === id)

function damageEvents(battle, pet) {
  const events = []
  battle.registerListener(event => {
    if (event.type === 'DAMAGE' && event.data.target === pet.id) events.push(event.data)
  })
  return events
}

test('野牛之心读取当前物防，金星的特防提升重复施放不会叠加', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 314, right: 315, leftMoves: ['juhezhili', 'yeniuzhixin', 'jinxing'].map(skill),
  })
  battle.random = () => 0.4
  const pet = a.activePet
  await round(skill('juhezhili'))
  assert.equal(active(pet, 'stat_stage_def_up')?.stack, 1)
  assert.equal(active(pet, 'stat_stage_atk_up')?.stack, 1)
  pet.currentHp = 100
  const amount = Math.floor(pet.stat.def / 4)
  await round(skill('yeniuzhixin'))
  assert.equal(pet.currentHp, 100 + amount)
  const spd = pet.stat.spd
  await round(skill('jinxing'))
  assert.equal(pet.stat.spd, spd + 50)
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('jinxing'))
  assert.equal(pet.stat.spd, spd + 50)
})

test('双子连击落空仍可获得双星连击，属性技能保留印记，双生暗影用掉印记并获得额外怒气', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 315, right: 314, leftMoves: ['shuangzilianji', 'guangzhinian', 'shuangshenganying'].map(skill),
  })
  const strikes = damageEvents(battle, b.activePet)
  const chooseInt = battle.randomInt.bind(battle)
  battle.randomInt = (min, max) => min === 1 && max === 2 ? 1 : chooseInt(min, max)
  battle.random = () => 0.999
  await round(skill('shuangzilianji'))
  assert.equal(strikes.length, 0)
  assert.ok(active(a.activePet, mark('shuangxinglianji')))
  battle.random = () => 0.4
  await round(skill('guangzhinian'))
  assert.ok(active(a.activePet, mark('shuangxinglianji')))
  a.currentRage = 45
  const gains = []
  battle.registerListener(event => {
    if (event.type === 'RAGE_CHANGE' && event.data.player === a.id && event.data.reason === 'effect')
      gains.push(event.data.after - event.data.before)
  })
  await round(skill('shuangshenganying'))
  assert.deepEqual(gains, [15])
  assert.equal(active(a.activePet, mark('shuangxinglianji'))?.baseId, undefined)
  assert.ok(strikes.length > 0)
})

test('毁灭次元消耗对手的异元空间且只结算一次200点伤害加成', async t => {
  const { b, battle, round } = await scenario(t, {
    left: 315, right: 309, leftMoves: ['yiciyuankongjian', 'huimieciyuan'].map(skill),
  })
  const target = b.activePet
  const speed = target.stat.spe
  battle.random = () => 0.75
  await round(skill('yiciyuankongjian'))
  assert.equal(target.stat.spe, speed - 50)
  const damage = damageEvents(battle, target)
  await round(skill('huimieciyuan'))
  assert.equal(active(target, mark('yiyuankongjian'))?.baseId, undefined)
  assert.equal(target.stat.spe, speed)
  assert.equal(damage.length, 1)
  assert.ok(damage[0].damage >= 200)
})

test('银河星爆的翻倍只覆盖下一回合，冥想傀儡按本击实际扣血反弹', async t => {
  const { a, b, battle, round } = await scenario(t, {
    left: 315, right: 314, leftMoves: ['yinhexingbao', 'yingzhinian', 'mingxiangkuilei'].map(skill),
    rightMoves: [skill('manniuyazhi')],
  })
  battle.random = () => 0.4
  a.currentRage = a.maxRage
  await round(skill('yinhexingbao'))
  await round(skill('yingzhinian'))
  assert.equal(active(a.activePet, 'stat_stage_spa_up')?.stack, 2)
  await round(skill('yingzhinian'))
  assert.equal(active(a.activePet, 'stat_stage_spa_up')?.stack, 3)
  b.activePet.currentHp = b.activePet.stat.maxHp
  await round(skill('mingxiangkuilei'))
  const received = damageEvents(battle, a.activePet)
  const reflected = damageEvents(battle, b.activePet)
  await round(undefined, skill('manniuyazhi'))
  assert.equal(received.length, 1)
  assert.equal(reflected.length, 1)
  assert.equal(reflected[0].damage, Math.floor(received[0].result.hpLoss / 4))
})
