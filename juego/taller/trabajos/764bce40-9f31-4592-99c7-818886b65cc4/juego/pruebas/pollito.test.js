import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SITIO_POLLITO, duracionPollito, esperaDelPollito, posePollito } from '../logica/pollito.js'

test('el pollito se zambulle, espera entre tres y cinco segundos y vuelve al hielo sin saltos de posición', () => {
  const { entrada, vuelta, borde, pie, aguaY } = SITIO_POLLITO
  for (const azar of [() => 0, () => 0.55, () => 1]) {
    const espera = esperaDelPollito(azar)
    const duracion = duracionPollito(entrada, vuelta, espera)
    const visitar = (edad) => posePollito(edad, espera, entrada, vuelta)
    const fases = new Map()
    let anterior = visitar(0)
    for (let edad = 0; edad < duracion; edad += 0.01) {
      const pose = visitar(edad)
      assert.ok(Math.hypot(pose.x - anterior.x, pose.y - anterior.y) < 6)
      if (!fases.has(pose.fase)) fases.set(pose.fase, { edad, pose })
      anterior = pose
    }
    assert.deepEqual([...fases.keys()], ['deslizando', 'preparando', 'zambullendo', 'hundiendo', 'asomando', 'saltando', 'volviendo'])
    assert.equal(fases.get('preparando').pose.x, borde)
    assert.equal(fases.get('hundiendo').pose.mar, aguaY)
    assert.ok(Math.abs(fases.get('saltando').edad - fases.get('hundiendo').edad - espera) < 0.012)
    assert.ok(visitar(fases.get('saltando').edad + 0.45).y < pie)
    const siguiente = posePollito(0, espera, vuelta, vuelta)
    assert.ok(Math.abs(visitar(duracion).x - siguiente.x) < 1e-9)
    assert.equal(visitar(duracion).y, siguiente.y)
  }
})
