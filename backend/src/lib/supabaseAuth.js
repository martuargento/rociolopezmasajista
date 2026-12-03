const { createClient } = require('@supabase/supabase-js')

let supabase

function errorAutenticacion(statusCode, mensaje) {
  const error = new Error(mensaje)
  error.statusCode = statusCode
  return error
}

function obtenerClienteSupabase() {
  const urlSupabase = process.env.SUPABASE_URL
  const claveRolServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!urlSupabase || !claveRolServicio) {
    throw errorAutenticacion(503, 'La verificación de cuentas sociales no está configurada.')
  }

  if (!supabase) {
    supabase = createClient(urlSupabase, claveRolServicio, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }
  return supabase
}

async function obtenerIdentidadOpinion(encabezadoAutorizacion) {
  if (!encabezadoAutorizacion) return null

  const coincidencia = /^Bearer\s+([^\s]+)$/i.exec(encabezadoAutorizacion.trim())
  if (!coincidencia) {
    throw errorAutenticacion(401, 'La sesión no es válida. Volvé a iniciar sesión.')
  }

  const { data: datosRespuesta, error } = await obtenerClienteSupabase().auth.getUser(coincidencia[1])
  if (error || !datosRespuesta?.user) {
    throw errorAutenticacion(401, 'La sesión no es válida o venció. Volvé a iniciar sesión.')
  }

  const usuario = datosRespuesta.user
  const proveedor = usuario.app_metadata?.provider
    || usuario.identities?.find((identidad) => identidad.provider)?.provider
  if (proveedor !== 'google' && proveedor !== 'facebook') {
    throw errorAutenticacion(403, 'Usá una cuenta de Google o Facebook para publicar con perfil.')
  }

  const metadatos = usuario.user_metadata || {}
  const nombreCandidato = [
    metadatos.full_name,
    metadatos.name,
    metadatos.preferred_username,
    metadatos.user_name,
  ].find((value) => typeof value === 'string' && value.trim())
  const nombreVisible = (nombreCandidato || `Cuenta ${proveedor === 'google' ? 'Google' : 'Facebook'}`)
    .trim()
    .slice(0, 80)
  const avatarCandidato = metadatos.avatar_url || metadatos.picture
  let urlAvatar = null
  if (typeof avatarCandidato === 'string' && URL.canParse(avatarCandidato)) {
    const urlAnalizada = new URL(avatarCandidato)
    if (urlAnalizada.protocol === 'https:') urlAvatar = urlAnalizada.href
  }

  return {
    userId: usuario.id,
    displayName: nombreVisible,
    avatarUrl: urlAvatar,
    provider: proveedor,
  }
}

async function eliminarUsuarioSupabase(idUsuario) {
  const { error } = await obtenerClienteSupabase().auth.admin.deleteUser(idUsuario)
  if (error) {
    throw errorAutenticacion(502, 'No se pudo eliminar la cuenta social. Intentá nuevamente.')
  }
}

module.exports = { eliminarUsuarioSupabase, obtenerIdentidadOpinion }
