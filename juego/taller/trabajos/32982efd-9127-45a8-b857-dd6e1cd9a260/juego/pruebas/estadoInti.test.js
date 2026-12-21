import test from 'node:test'
import assert from 'node:assert/strict'
import { estadoInti } from '../logica/estadoInti.js'

const ESTADOS = [
  [[], 'figura-inti'],
  [['poncho'], 'inti-p'],
  [['poncho', 'manga'], 'inti-pm'],
  [['guante', 'poncho'], 'inti-pg'],
  [['poncho', 'manga', 'guante'], 'inti-pmg'],
  [['poncho', 'manga', 'guante', 'pantalon'], 'inti-pmgt'],
  [['poncho', 'manga', 'guante', 'bota'], 'inti-pmgb'],
  [['poncho', 'manga', 'guante', 'pantalon', 'bota'], 'inti-pmgtb'],
]

test('cada combinación jugable tiene un dibujo entero', () => {
  for (const [prendas, textura] of ESTADOS) {
    assert.deepEqual(estadoInti(prendas), { textura, capas: [] })
  }
})

test('elige el dibujo con más prendas puestas y devuelve las capas que faltan', () => {
  assert.deepEqual(estadoInti(['bota', 'poncho', 'guante', 'pantalon']), {
    textura: 'inti-pg', capas: ['pantalon', 'bota'],
  })
  assert.deepEqual(estadoInti(['manga', 'guante', 'pantalon', 'bota']), {
    textura: 'figura-inti', capas: ['pantalon', 'bota', 'manga', 'guante'],
  })
})

test('el sombrero no cuenta para el cuerpo ni para sus capas de respaldo', () => {
  for (const [prendas, textura] of ESTADOS) {
    assert.deepEqual(estadoInti(['sombrero', ...prendas]), { textura, capas: [] })
  }
  assert.deepEqual(estadoInti(['pantalon', 'sombrero']), estadoInti(['pantalon']))
})
