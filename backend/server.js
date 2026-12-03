require('dotenv').config()

const app = require('./src/config/app')
const prisma = require('./src/lib/prisma')

const puerto = Number(process.env.PORT || 8000)

async function iniciarServidor() {
  await prisma.$connect()
  app.listen(puerto, () => {
    console.log(`API lista en http://localhost:${puerto}`)
  })
}

if (require.main === module) {
  iniciarServidor().catch(async (error) => {
    console.error('No se pudo iniciar la API:', error)
    await prisma.$disconnect()
    process.exitCode = 1
  })
}

module.exports = app
