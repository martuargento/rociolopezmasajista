const jwt = require('jsonwebtoken')

module.exports = function requireAdmin(req, res, next) {
  const secret = process.env.JWT_SECRET_KEY
  if (!secret) {
    res.status(503).json({ error: 'La autenticación administrativa no está configurada.' })
    return
  }

  const authorization = req.get('authorization') || ''
  const [scheme, token] = authorization.split(' ')
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Iniciá sesión para continuar.' })
    return
  }

  try {
    const payload = jwt.verify(token, secret)
    const adminId = Number(payload.sub)
    if (payload.role !== 'admin' || !Number.isInteger(adminId) || adminId < 1) {
      res.status(401).json({ error: 'La sesión no es válida.' })
      return
    }
    req.adminId = adminId
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      res.status(401).json({ error: 'La sesión venció. Volvé a iniciar sesión.' })
      return
    }
    next(error)
  }
}
