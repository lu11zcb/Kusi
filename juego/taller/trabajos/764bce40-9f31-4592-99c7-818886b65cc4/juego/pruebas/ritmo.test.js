import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fraseAcierto, frasePedido, FRASES, FRASES_SECRETO, frasesDeKusi } from '../frases.js'
import { crearLeccion, pasosDelSecreto } from '../logica/leccion.js'
import { crearNivel, registrarCorte } from '../logica/niveles.js'
import { crearRelojDeVoz, duracionFrase } from '../logica/ritmo.js'

test('el reloj reserva 350 ms más 70 ms por carácter y respeta la pausa', () => {
  assert.equal(duracionFrase(''), 350)
  assert.equal(duracionFrase('¡Sí!'), 630)
  let ahora = 100
  const reloj = crearRelojDeVoz(() => ahora, (_frase, turno) => {
    turno.alEmpezar()
    turno.alTerminar()
  })
  reloj.decir({ texto: '¡Sí!', tipo: 'respuesta' })
  ahora = 150
  reloj.decir({ texto: '¿A?', tipo: 'pregunta' })
  ahora = 1289
  assert.equal(reloj.libre(), false)
  ahora = 1290
  assert.equal(reloj.libre(), true)
  assert.equal(reloj.libre(300), false)
  ahora = 1590
  assert.equal(reloj.libre(300), true)
})

test('los cortes rápidos dejan sonar las tres explicaciones y los seis pedidos', () => {
  let ahora = 0
  let estado = crearNivel(1)
  const globos = []
  let turno
  const reloj = crearRelojDeVoz(() => ahora, (frase, eventos) => {
    turno = {
      empezar() {
        globos.push(frase.texto)
        eventos.alEmpezar()
      },
      terminar: eventos.alTerminar,
    }
  })
  const esperadas = []
  while (estado.pedido) {
    const { pedido, fase } = estado
    const consigna = frasePedido(pedido)
    const corte = registrarCorte(estado, pedido.vocal)
    const respuesta = corte.nivelTerminado ? FRASES.finNivel : fase === 'descubrir' ? fraseAcierto(pedido.vocal) : corte.frase
    esperadas.push(consigna.texto, respuesta.texto)
    reloj.decir(consigna)
    ahora += 90
    turno.empezar()
    const terminaEn = ahora + duracionFrase(consigna.texto) + 400

    if (fase === 'descubrir') {
      ahora += 150
      reloj.decir(respuesta)
    }
    ahora = terminaEn - 1
    reloj.actualizar()
    assert.equal(globos.at(-1), consigna.texto)
    assert.equal(reloj.libre(), false)
    ahora = terminaEn
    turno.terminar()
    if (fase === 'practicar') {
      assert.equal(reloj.libre(), true)
      ahora += 100
      reloj.decir(respuesta)
    }
    reloj.actualizar()
    turno.empezar()
    assert.equal(globos.at(-1), respuesta.texto)
    ahora += duracionFrase(respuesta.texto) + 100
    turno.terminar()
    assert.equal(reloj.libre(300), false)
    ahora += 300
    assert.equal(reloj.libre(300), true)
    estado = corte.estado
  }
  assert.equal(estado.notas, 6)
  assert.deepEqual(globos, esperadas)
})

test('si la voz nunca empieza, el reloj deja continuar con el globo', () => {
  let ahora = 0
  const reloj = crearRelojDeVoz(() => ahora, () => {})
  reloj.decir({ texto: '¡Suelta la E!', tipo: 'pregunta' })
  ahora = 6000
  reloj.actualizar()
  assert.equal(reloj.libre(), false)
  ahora = 6300
  reloj.actualizar()
  assert.equal(reloj.libre(), true)
})

test('el pedido cantado espera la voz de Kusi y la frase espera el canto', () => {
  let ahora = 0
  let turno
  const oido = []
  const reloj = crearRelojDeVoz(() => ahora, (frase, eventos) => {
    oido.push(frase.texto)
    turno = eventos
    turno.alEmpezar()
  })
  reloj.decir({ texto: '¡Sí!', tipo: 'respuesta' })
  reloj.encadenar(() => {
    oido.push('aaa cantada')
    return 1000
  }, frasePedido({ tipo: 'sonido', vocal: 'a' }))
  ahora = 1000
  reloj.actualizar()
  assert.deepEqual(oido, ['¡Sí!'])
  turno.alTerminar()
  reloj.actualizar()
  assert.equal(reloj.libre(), false)
  ahora = 1999
  reloj.actualizar()
  assert.deepEqual(oido, ['¡Sí!', 'aaa cantada'])
  ahora = 2000
  reloj.actualizar()
  assert.deepEqual(oido, ['¡Sí!', 'aaa cantada', 'El director canta aaa. ¡Toca la A!'])
})


test('el secreto hace sonar cada boca en orden y deja dos segundos tras cada invitación', () => {
  const pasos = pasosDelSecreto()
  const ejemplos = [['a', 'La A: aaa.'], ['e', 'La E: eee.'], ['o', 'La O: ooo.'], ['i', 'La I: iii.'], ['u', 'La U: uuu.']]
  assert.deepEqual(pasos.filter(({ boca }) => boca).map(({ boca, frase }) => [boca, frase.texto]), ejemplos)
  const grabables = frasesDeKusi()
  assert.ok(ejemplos.every(([, texto]) => grabables.includes(texto)))
  assert.ok(!grabables.some((texto) => /^[aeiou]+$/iu.test(texto)))
  const narracion = pasos.filter(({ boca, frase }) => !boca && frase).map(({ frase }) => frase)
  assert.deepEqual(narracion, FRASES_SECRETO)
  assert.deepEqual(pasos.flatMap(({ pausa }) => pausa ? [pausa] : []), [
    { grupo: 'fuerte', segundos: 4 }, { grupo: 'debil', segundos: 4 },
  ])

  let ahora = 0
  let libre = true
  let final = false
  const voces = []
  const ritmo = {
    libre: () => libre,
    decir(frase) { voces.push(frase); libre = false },
  }
  const leccion = crearLeccion(pasos, ritmo, () => {}, () => { final = true })
  for (const paso of pasos) {
    assert.equal(libre, true)
    leccion.actualizar(ahora)
    if (paso.pausa) {
      const cantidad = voces.length
      assert.equal(leccion.enPausa(), true)
      ahora += 1999
      leccion.actualizar(ahora)
      assert.equal(voces.length, cantidad)
      assert.equal(final, false)
      assert.equal(leccion.enPausa(), true)
      ahora += 1
    } else {
      const cantidad = voces.length
      leccion.actualizar(++ahora)
      assert.equal(voces.length, cantidad)
      assert.equal(leccion.enPausa(), false)
      libre = true
    }
  }
  leccion.actualizar(ahora)
  assert.equal(final, true)
  assert.deepEqual(voces, pasos.flatMap(({ frase }) => frase ? [frase] : []))
})

test('la lección escucha una vez después de Kusi y espera la respuesta para seguir', async () => {
  const pedido = { vocal: 'a', segundos: 2.5 }
  const invitacion = { texto: 'Dilo conmigo: ¡aaa!', tipo: 'respuesta' }
  const voces = []
  const escuchas = []
  let libre = true
  let final = false
  let terminarEscucha
  const resultado = new Promise((resolver) => { terminarEscucha = resolver })
  const leccion = crearLeccion([{ frase: invitacion }, { pausa: pedido }], {
    libre: () => libre,
    decir(frase) {
      voces.push(frase.texto)
      libre = false
    },
  }, () => {}, () => { final = true }, (pedidoDeEscucha) => {
    escuchas.push(pedidoDeEscucha)
    return resultado
  })

  leccion.actualizar(0)
  leccion.actualizar(800)
  assert.deepEqual(escuchas, [])
  libre = true
  leccion.actualizar(1000)
  leccion.actualizar(3300)
  assert.deepEqual(escuchas, [pedido])
  assert.equal(final, false)
  terminarEscucha({ oyo: true, vocal: 'a', seguro: true })
  await resultado
  leccion.actualizar(3500)
  assert.deepEqual(voces, [invitacion.texto, '¡Te oí! Eso es aaa.'])
  leccion.actualizar(4000)
  assert.equal(final, false)
  libre = true
  leccion.actualizar(4500)
  assert.equal(final, true)
  assert.deepEqual(escuchas, [pedido])
})
