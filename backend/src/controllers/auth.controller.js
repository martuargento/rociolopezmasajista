const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')

async function login(req, res) {
  const { username, password } = req.body || {}
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Ingresá usuario y contraseña.' })
    return
  }

  const admin = await prisma.administrador.findUnique({ where: { usuario: username.trim() } })
  const isValid = admin && await bcrypt.compare(password, admin.contrasenaHash)
  if (!isValid) {
    res.status(401).json({ error: 'Usuario o contraseña incorrectos.' })
    return
  }

  const secret = process.env.JWT_SECRET_KEY
  if (!secret) {
    res.status(503).json({ error: 'La autenticación administrativa no está configurada.' })
    return
  }

  const token = jwt.sign(
    { role: 'admin' },
    secret,
    { subject: String(admin.id), expiresIn: '8h' },
  )
  res.json({ token, username: admin.usuario, expiresIn: 28800 })
}

module.exports = { login }
