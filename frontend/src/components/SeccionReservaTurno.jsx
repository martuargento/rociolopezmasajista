import { useState } from 'react'
import { horariosTurno, obtenerPresentacionServicio } from '../utils/servicios'
import { crearEnlaceWhatsApp } from '../utils/whatsapp'
import { registrarEvento } from '../api/client'

export default function SeccionReservaTurno({ servicioSeleccionado, servicios, alSeleccionarServicio, alCerrar }) {
  const [nombre, setNombre] = useState('')
  const [fecha, setFecha] = useState('')
  const [horario, setHorario] = useState('')
  const [comentario, setComentario] = useState('')
  const [errorFormulario, setErrorFormulario] = useState('')

  const hoy = new Date()
  const fechaMinima = [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, '0'),
    String(hoy.getDate()).padStart(2, '0'),
  ].join('-')

  function enviarSolicitud(evento) {
    evento.preventDefault()
    if (!fecha || !horario) {
      setErrorFormulario('Elegí el día y el horario que preferís.')
      return
    }
    if (!horariosTurno.includes(horario)) {
      setErrorFormulario('Elegí un horario entre las 08:00 y las 21:00, en intervalos de 30 minutos.')
      return
    }

    const fechaFormateada = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(`${fecha}T12:00:00Z`))
    const presentacionServicio = obtenerPresentacionServicio(servicioSeleccionado)
    const lineasMensaje = [
      'Hola Rocío, quisiera consultar por un turno:',
      `• Servicio: ${presentacionServicio.nombre} (${servicioSeleccionado.durationMinutes} min)`,
      servicioSeleccionado.priceArs > 0
        ? `• Precio publicado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(servicioSeleccionado.priceArs)}`
        : '• Precio: a confirmar',
      `• Día: ${fechaFormateada}`,
      `• Horario preferido: ${horario}`,
      nombre.trim() ? `• Mi nombre: ${nombre.trim()}` : '',
      comentario.trim() ? `• Comentario: ${comentario.trim()}` : '',
      '',
      'Entiendo que el turno queda sujeto a confirmación.',
    ].filter(Boolean)

    window.open(crearEnlaceWhatsApp(lineasMensaje.join('\n')), '_blank', 'noopener,noreferrer')
    void registrarEvento('booking_click')
    alCerrar()
  }

  if (!servicioSeleccionado) return null

  return (
    <div className="dialog-backdrop" onMouseDown={alCerrar}>
      <section
        aria-labelledby="booking-title"
        aria-modal="true"
        className="booking-dialog"
        onMouseDown={(evento) => evento.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Cerrar" className="dialog-close" onClick={alCerrar} type="button">
          ×
        </button>
        <span className="eyebrow">Tu momento empieza acá</span>
        <h2 id="booking-title">Pedí tu turno</h2>
        <p className="dialog-intro">
          Elegí una fecha y un horario tentativos. Rocío te responderá por WhatsApp para confirmar.
        </p>
        <form className="booking-form" onSubmit={enviarSolicitud}>
          <label>
            Servicio
            <select
              onChange={(evento) => {
                const servicio = servicios.find((elemento) => String(elemento.id) === evento.target.value)
                if (servicio) alSeleccionarServicio(servicio)
              }}
              value={servicioSeleccionado.id}
            >
              {servicios.map((servicio) => (
                <option key={servicio.id} value={servicio.id}>
                  {obtenerPresentacionServicio(servicio).nombre} · {servicio.durationMinutes} min
                </option>
              ))}
            </select>
          </label>
          <div className="form-row">
            <label>
              Día que preferís
              <input min={fechaMinima} onChange={(evento) => setFecha(evento.target.value)} required type="date" value={fecha} />
            </label>
            <label>
              Horario
              <select onChange={(evento) => setHorario(evento.target.value)} required value={horario}>
                <option disabled value="">Seleccioná un horario</option>
                {horariosTurno.map((horario) => (
                  <option key={horario} value={horario}>{horario}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Tu nombre <span className="optional">(opcional)</span>
            <input autoComplete="name" onChange={(evento) => setNombre(evento.target.value)} placeholder="¿Cómo te llamás?" value={nombre} />
          </label>
          <label>
            ¿Querés contarme algo? <span className="optional">(opcional)</span>
            <textarea onChange={(evento) => setComentario(evento.target.value)} placeholder="Por ejemplo, qué zona te gustaría trabajar" rows="3" value={comentario} />
          </label>
          {errorFormulario && <p className="form-error" role="alert">{errorFormulario}</p>}
          <button className="button button-primary form-submit" type="submit">
            Pedir turno por WhatsApp <span aria-hidden="true">↗</span>
          </button>
          <p className="form-footnote">Enviar la consulta no confirma una reserva ni tiene costo.</p>
        </form>
      </section>
    </div>
  )
}
