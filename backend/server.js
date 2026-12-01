require('dotenv').config()

const app = require('./src/config/app')
const prisma = require('./src/lib/prisma')

const port = Number(process.env.PORT || 8000)

async function start() {
  await prisma.$connect()
  app.listen(port, () => {
    console.log(`API lista en http://localhost:${port}`)
  })
}

if (require.main === module) {
  start().catch(async (error) => {
    console.error('No se pudo iniciar la API:', error)
    await prisma.$disconnect()
    process.exitCode = 1
  })
}

module.exports = app
