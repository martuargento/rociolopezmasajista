const assert = require('node:assert/strict')
const { test } = require('node:test')
const prisma = require('../src/lib/prisma')
const { crearOpinion } = require('../src/controllers/opiniones.controller')

const versionTerminosOpiniones = '2026-12-03-2'

function crearSolicitud(displayName) {
  return {
    body: {
      displayName,
      comment: '',
      rating: 5,
      termsVersion: versionTerminosOpiniones,
    },
    get: () => '',
  }
}

function crearRespuesta() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('requires a guest reviewer to enter first and last name', async (t) => {
  const createOriginal = prisma.opinion.create
  let llamadasCrearOpinion = 0
  prisma.opinion.create = async () => {
    llamadasCrearOpinion += 1
    throw new Error('No se esperaba guardar una opinión inválida.')
  }
  t.after(() => { prisma.opinion.create = createOriginal })

  for (const nombre of ['', 'Ana']) {
    const respuesta = crearRespuesta()
    await crearOpinion(crearSolicitud(nombre), respuesta)

    assert.equal(respuesta.statusCode, 400)
    assert.equal(respuesta.body.error, 'Ingresá tu nombre y apellido para publicar como invitado.')
  }

  assert.equal(llamadasCrearOpinion, 0)
})

test('trims and saves the guest first and last name', async (t) => {
  const createOriginal = prisma.opinion.create
  const fetchOriginal = global.fetch
  const clavesEntorno = ['RESEND_API_KEY', 'REVIEW_NOTIFICATION_FROM', 'REVIEW_NOTIFICATION_TO']
  const entornoAnterior = Object.fromEntries(clavesEntorno.map((clave) => [clave, process.env[clave]]))
  let datosGuardados

  prisma.opinion.create = async ({ data }) => {
    datosGuardados = data
    return {
      id: 1,
      ...data,
      creadoEn: new Date('2026-12-03T04:00:00.000Z'),
      actualizadoEn: new Date('2026-12-03T04:00:00.000Z'),
      oculta: false,
    }
  }
  global.fetch = async () => ({ ok: true, status: 200, text: async () => '' })
  process.env.RESEND_API_KEY = 'test-key'
  process.env.REVIEW_NOTIFICATION_FROM = 'Rocío López <avisos@example.com>'
  process.env.REVIEW_NOTIFICATION_TO = 'rocio@example.com,martin@example.com'

  t.after(() => {
    prisma.opinion.create = createOriginal
    global.fetch = fetchOriginal
    for (const clave of clavesEntorno) {
      if (entornoAnterior[clave] === undefined) delete process.env[clave]
      else process.env[clave] = entornoAnterior[clave]
    }
  })

  const respuesta = crearRespuesta()
  await crearOpinion(crearSolicitud('  Ana   Pérez  '), respuesta)

  assert.equal(respuesta.statusCode, 201)
  assert.equal(datosGuardados.nombreVisible, 'Ana Pérez')
  assert.equal(respuesta.body.displayName, 'Ana Pérez')
})
