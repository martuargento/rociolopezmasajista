const jwt = require('jsonwebtoken')

module.exports = function requerirAdmin(req, res, next) {
  const secretoJWT = process.env.JWT_SECRET_KEY
  if (!secretoJWT) {
    res.status(503).json({ error: 'La autenticación administrativa no está configurada.' })
    return
  }

  const cabeceraAutorizacion = req.get('authorization') || ''
  const [esquema, tokenSesion] = cabeceraAutorizacion.split(' ')
  if (esquema !== 'Bearer' || !tokenSesion) {
    res.status(401).json({ error: 'Iniciá sesión para continuar.' })
    return
  }

  try {
    const datosSesion = jwt.verify(tokenSesion, secretoJWT)
    const idAdministrador = Number(datosSesion.sub)
    if (datosSesion.role !== 'admin' || !Number.isInteger(idAdministrador) || idAdministrador < 1) {
      res.status(401).json({ error: 'La sesión no es válida.' })
      return
    }
    req.idAdministrador = idAdministrador
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      res.status(401).json({ error: 'La sesión venció. Volvé a iniciar sesión.' })
      return
    }
    next(error)
  }
}
