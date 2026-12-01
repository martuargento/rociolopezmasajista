require('dotenv').config()

const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seed() {
  const username = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD

  if (username || password) {
    if (!username || !password) {
      throw new Error('Para crear el admin definí ADMIN_USERNAME y ADMIN_PASSWORD juntos.')
    }
    if (password.length < 12) {
      throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.')
    }

    const passwordHash = await bcrypt.hash(password, 12)
    await prisma.adminUser.upsert({
      where: { username },
      update: { passwordHash },
      create: { username, passwordHash },
    })
    console.log(`Cuenta administrativa inicializada para ${username}.`)
  } else {
    console.log('No se creó la cuenta admin. Definí ADMIN_USERNAME y ADMIN_PASSWORD y repetí db:seed.')
  }

  const services = [
    {
      slug: 'pausa-alivio',
      name: 'Pausa alivio',
      durationMinutes: 30,
      description: 'Descontracturante con piedras calientes',
      sortOrder: 1,
    },
    {
      slug: 'ritual-profundo',
      name: 'Ritual profundo',
      durationMinutes: 60,
      description: 'Masaje completo con piedras calientes',
      sortOrder: 2,
    },
  ]

  for (const service of services) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {
        name: service.name,
        durationMinutes: service.durationMinutes,
        description: service.description,
        sortOrder: service.sortOrder,
      },
      create: service,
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
