const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')

async function iniciarSesion(req, res) {
  const { username: nombreUsuario, password: contrasena } = req.body || {}
  if (typeof nombreUsuario !== 'string' || typeof contrasena !== 'string') {
    res.status(400).json({ error: 'Ingresá usuario y contraseña.' })
    return
  }

  const administrador = await prisma.administrador.findUnique({ where: { usuario: nombreUsuario.trim() } })
  const credencialesValidas = administrador && await bcrypt.compare(contrasena, administrador.contrasenaHash)
  if (!credencialesValidas) {
    res.status(401).json({ error: 'Usuario o contraseña incorrectos.' })
    return
  }

  const secretoJWT = process.env.JWT_SECRET_KEY
  if (!secretoJWT) {
    res.status(503).json({ error: 'La autenticación administrativa no está configurada.' })
    return
  }

  const token = jwt.sign(
    { role: 'admin' },
    secretoJWT,
    { subject: String(administrador.id), expiresIn: '8h' },
  )
  res.json({ token, username: administrador.usuario, expiresIn: 28800 })
}

module.exports = { iniciarSesion }
