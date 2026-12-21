import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { consultarRetos, crearReto } from '../servicios/resultados'
import type { RetosAmistosos } from '../servicios/resultados'

export function RetosDeSeccion({ seccion, nombres }: { seccion: string; nombres: Map<string, string> }) {
  const id = useId()
  const [abierto, establecerAbierto] = useState(false)
  const [datos, establecerDatos] = useState<RetosAmistosos>()
  const [recarga, establecerRecarga] = useState(0)
  const [titulo, establecerTitulo] = useState('')
  const [actividades, establecerActividades] = useState<string[]>([])
  const [participantes, establecerParticipantes] = useState<string[]>([])
  const [guardando, establecerGuardando] = useState(false)
  const [error, establecerError] = useState('')

  useEffect(() => {
    if (!abierto) return
    const control = new AbortController()
    consultarRetos(seccion, control.signal).then(establecerDatos).catch((fallo: unknown) => {
      if (!control.signal.aborted) establecerError(fallo instanceof Error ? fallo.message : 'Intenta cargar los retos otra vez.')
    })
    return () => control.abort()
  }, [abierto, seccion, recarga])

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (guardando) return
    establecerGuardando(true)
    establecerError('')
    try {
      await crearReto(seccion, titulo.trim(), actividades, participantes)
      establecerTitulo('')
      establecerActividades([])
      establecerParticipantes([])
      establecerRecarga(n => n + 1)
    } catch (fallo) {
      establecerError(fallo instanceof Error ? fallo.message : 'Intenta guardar el reto otra vez.')
    } finally {
      establecerGuardando(false)
    }
  }

  return <section className="doc-curso">
    <button type="button" className="secundario" aria-expanded={abierto} aria-controls={id}
      onClick={() => { establecerError(''); establecerAbierto(!abierto) }}>
      Retos amistosos
    </button>
    {abierto && <div id={id}>
      {error && <p role="alert">{error}</p>}
      {!datos && !error && <p role="status">Cargando los retos…</p>}
      {!datos && error && <button type="button" className="secundario" onClick={() => {
        establecerError(''); establecerRecarga(n => n + 1)
      }}>Volver a cargar</button>}
      {datos && <>
        {datos.retos.map(reto => <details key={reto.id}>
          <summary>{reto.titulo}</summary>
          <table className="doc-tabla">
            <thead><tr><th scope="col">Participante</th><th scope="col">Puntos</th></tr></thead>
            <tbody>{reto.clasificacion.map((puesto, indice) => <tr key={indice}>
              <th scope="row">{puesto.alias}</th><td>{puesto.puntos}</td>
            </tr>)}</tbody>
          </table>
        </details>)}
        {datos.actividades.length > 0 && datos.participantes.length > 0
          ? <form className="formulario" onSubmit={guardar}>
            <label>Título del reto<input required maxLength={100} value={titulo} onChange={evento => establecerTitulo(evento.target.value)} /></label>
            <fieldset disabled={guardando}>
              <legend>Actividades</legend>
              {datos.actividades.map(actividad => <label key={actividad.id}>
                <input type="checkbox" checked={actividades.includes(actividad.id)} onChange={evento => {
                  establecerActividades(evento.target.checked ? [...actividades, actividad.id] : actividades.filter(id => id !== actividad.id))
                }} /> {actividad.titulo}
              </label>)}
            </fieldset>
            <fieldset disabled={guardando}>
              <legend>Participantes</legend>
              {datos.participantes.map(estudiante => <label key={estudiante}>
                <input type="checkbox" checked={participantes.includes(estudiante)} onChange={evento => {
                  establecerParticipantes(evento.target.checked ? [...participantes, estudiante] : participantes.filter(id => id !== estudiante))
                }} /> {nombres.get(estudiante) ?? 'Estudiante'}
              </label>)}
            </fieldset>
            <button type="submit" disabled={guardando || !titulo.trim() || !actividades.length || !participantes.length}>
              {guardando ? 'Guardando…' : 'Crear reto'}
            </button>
          </form>
          : <p>Publica una actividad y asígnala a los estudiantes de esta sección para crear un reto.</p>}
      </>}
    </div>}
  </section>
}
