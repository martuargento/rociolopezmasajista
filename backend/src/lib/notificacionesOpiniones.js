const urlApiResend = 'https://api.resend.com/emails'

async function enviarAvisoOpinion(opinion) {
  const claveApi = process.env.RESEND_API_KEY
  const remitente = process.env.REVIEW_NOTIFICATION_FROM
  const destinatarios = (process.env.REVIEW_NOTIFICATION_TO || '')
    .split(',')
    .map((correo) => correo.trim())
    .filter(Boolean)

  if (!claveApi || !remitente || destinatarios.length < 2) {
    throw new Error('Faltan RESEND_API_KEY, REVIEW_NOTIFICATION_FROM o los dos destinatarios de REVIEW_NOTIFICATION_TO.')
  }

  const respuesta = await fetch(urlApiResend, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${claveApi}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: remitente,
      to: destinatarios,
      subject: `Nueva opinión (${opinion.calificacion}/5)`,
      text: [
        'Se publicó una nueva opinión en Rocío López Masajes.',
        `Nombre: ${opinion.nombreVisible || 'Anónimo'}`,
        `Calificación: ${opinion.calificacion}/5`,
        `Comentario: ${opinion.comentario || '(sin comentario)'}`,
        `Fecha: ${opinion.creadoEn.toISOString()}`,
        `ID de opinión: ${opinion.id}`,
      ].join('\n'),
    }),
  })

  if (!respuesta.ok) {
    const detalles = (await respuesta.text()).slice(0, 500)
    throw new Error(`Resend respondió HTTP ${respuesta.status}: ${detalles}`)
  }
}

module.exports = { enviarAvisoOpinion }
