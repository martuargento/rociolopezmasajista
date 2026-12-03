const resendEndpoint = 'https://api.resend.com/emails'

async function sendReviewNotification(opinion) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.REVIEW_NOTIFICATION_FROM
  const recipients = (process.env.REVIEW_NOTIFICATION_TO || '')
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean)

  if (!apiKey || !from || recipients.length < 2) {
    throw new Error('Faltan RESEND_API_KEY, REVIEW_NOTIFICATION_FROM o los dos destinatarios de REVIEW_NOTIFICATION_TO.')
  }

  const response = await fetch(resendEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: recipients,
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

  if (!response.ok) {
    const details = (await response.text()).slice(0, 500)
    throw new Error(`Resend respondió HTTP ${response.status}: ${details}`)
  }
}

module.exports = { sendReviewNotification }
