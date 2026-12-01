require('dotenv').config()

const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seed() {
  const usuario = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD

  if (usuario || password) {
    if (!usuario || !password) {
      throw new Error('Para crear el admin definí ADMIN_USERNAME y ADMIN_PASSWORD juntos.')
    }
    if (password.length < 12) {
      throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.')
    }

    const contrasenaHash = await bcrypt.hash(password, 12)
    await prisma.administrador.upsert({
      where: { usuario },
      update: { contrasenaHash },
      create: { usuario, contrasenaHash },
    })
    console.log(`Cuenta administrativa inicializada para ${usuario}.`)
  } else {
    console.log('No se creó la cuenta admin. Definí ADMIN_USERNAME y ADMIN_PASSWORD y repetí db:seed.')
  }

  const servicios = [
    {
      slug: 'ritual-profundo',
      nombre: 'Ritual profundo',
      duracionMinutos: 60,
      descripcion: 'Masaje completo con piedras calientes',
      orden: 1,
    },
    {
      slug: 'pausa-alivio',
      nombre: 'Pausa alivio',
      duracionMinutos: 30,
      descripcion: 'Descontracturante con piedras calientes',
      orden: 2,
    },
  ]

  for (const servicio of servicios) {
    await prisma.servicio.upsert({
      where: { slug: servicio.slug },
      update: {
        nombre: servicio.nombre,
        duracionMinutos: servicio.duracionMinutos,
        descripcion: servicio.descripcion,
        orden: servicio.orden,
      },
      create: servicio,
    })
  }
}

seed()
  .catch((error) => {
    console.error('No se pudo inicializar la base de datos:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
