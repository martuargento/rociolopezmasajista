const assert = require('node:assert/strict')
const { test } = require('node:test')
const { sendReviewNotification } = require('../src/lib/reviewNotifications')

const notificationEnvKeys = [
  'RESEND_API_KEY',
  'REVIEW_NOTIFICATION_FROM',
  'REVIEW_NOTIFICATION_TO',
]

function configureNotificationEnv(t, values) {
  const previous = Object.fromEntries(notificationEnvKeys.map((key) => [key, process.env[key]]))
  for (const key of notificationEnvKeys) {
    if (values[key] === undefined) delete process.env[key]
    else process.env[key] = values[key]
  }
  t.after(() => {
    for (const key of notificationEnvKeys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  })
}

test('sends the new review to both configured recipients', async (t) => {
  configureNotificationEnv(t, {
    RESEND_API_KEY: 'test-key',
    REVIEW_NOTIFICATION_FROM: 'Rocío López <avisos@example.com>',
    REVIEW_NOTIFICATION_TO: 'rocio@example.com,martin@example.com',
  })
  const originalFetch = global.fetch
  let request
  global.fetch = async (url, options) => {
    request = { url, options }
    return { ok: true, status: 200, text: async () => '' }
  }
  t.after(() => { global.fetch = originalFetch })

  await sendReviewNotification({
    id: 12,
    nombreVisible: 'Ana',
    calificacion: 5,
    comentario: 'Me encantó el masaje.',
    creadoEn: new Date('2026-12-03T04:00:00.000Z'),
  })

  assert.equal(request.url, 'https://api.resend.com/emails')
  assert.equal(request.options.headers.Authorization, 'Bearer test-key')
  const payload = JSON.parse(request.options.body)
  assert.deepEqual(payload.to, ['rocio@example.com', 'martin@example.com'])
  assert.match(payload.text, /Ana/)
  assert.match(payload.text, /Me encantó el masaje\./)
})

test('rejects when email configuration is incomplete', async (t) => {
  configureNotificationEnv(t, {})

  await assert.rejects(
    sendReviewNotification({}),
    /Faltan RESEND_API_KEY/,
  )
})

test('rejects when Resend does not accept the notification', async (t) => {
  configureNotificationEnv(t, {
    RESEND_API_KEY: 'test-key',
    REVIEW_NOTIFICATION_FROM: 'Rocío López <avisos@example.com>',
    REVIEW_NOTIFICATION_TO: 'rocio@example.com,martin@example.com',
  })
  const originalFetch = global.fetch
  global.fetch = async () => ({
    ok: false,
    status: 422,
    text: async () => 'invalid sender',
  })
  t.after(() => { global.fetch = originalFetch })

  await assert.rejects(
    sendReviewNotification({
      nombreVisible: 'Ana',
      calificacion: 5,
      comentario: 'Me encantó el masaje.',
      creadoEn: new Date('2026-12-03T04:00:00.000Z'),
    }),
    /Resend respondió HTTP 422: invalid sender/,
  )
})
