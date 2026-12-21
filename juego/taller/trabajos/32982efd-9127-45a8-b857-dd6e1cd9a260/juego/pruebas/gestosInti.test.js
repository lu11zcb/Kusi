import test from 'node:test'
import assert from 'node:assert/strict'
import { estadoInti } from '../logica/estadoInti.js'
import { TIRAS_INTI, tiraParaGesto } from '../logica/gestosInti.js'

test('cada gesto elige la tira de su estado de ropa sin contar el sombrero', () => {
  const estados = [
    [[], '0', ['frio', 'comer']],
    [['poncho'], 'p', ['frio', 'comer', 'flauta']],
    [['poncho', 'manga'], 'pm', ['frio', 'flauta']],
    [['poncho', 'guante'], 'pg', ['frio', 'flauta']],
    [['poncho', 'manga', 'guante'], 'pmg', ['frio']],
    [['poncho', 'manga', 'guante', 'pantalon'], 'pmgt', ['frio']],
    [['poncho', 'manga', 'guante', 'bota'], 'pmgb', ['frio']],
    [['poncho', 'manga', 'guante', 'pantalon', 'bota'], 'pmgtb', []],
  ]
  const elegidas = []
  for (const [ropa, sufijo, gestos] of estados) {
    for (const gesto of ['frio', 'comer', 'flauta']) {
      const tira = gestos.includes(gesto) ? gesto + '-' + sufijo : null
      assert.equal(tiraParaGesto(gesto, estadoInti(ropa)), tira)
      assert.equal(tiraParaGesto(gesto, estadoInti(['sombrero', ...ropa])), tira)
      if (tira) elegidas.push(tira)
    }
  }
  assert.deepEqual([...TIRAS_INTI].sort(), elegidas.sort())
})

test('un estado con capas de respaldo o un gesto desconocido no tiene tira', () => {
  assert.equal(tiraParaGesto('frio', estadoInti(['manga'])), null)
  assert.equal(tiraParaGesto('flauta', estadoInti(['poncho', 'bota'])), null)
  assert.equal(tiraParaGesto('alegria', estadoInti(['poncho'])), null)
})
