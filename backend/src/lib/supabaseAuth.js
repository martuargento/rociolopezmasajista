const { createClient } = require('@supabase/supabase-js')

let supabase

function authError(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function getSupabase() {
  const url = process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    throw authError(503, 'La verificación de cuentas sociales no está configurada.')
  }

  if (!supabase) {
    supabase = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }
  return supabase
}

async function getReviewIdentity(authorization) {
  if (!authorization) return null

  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization.trim())
  if (!match) {
    throw authError(401, 'La sesión no es válida. Volvé a iniciar sesión.')
  }

  const { data, error } = await getSupabase().auth.getUser(match[1])
  if (error || !data?.user) {
    throw authError(401, 'La sesión no es válida o venció. Volvé a iniciar sesión.')
  }

  const user = data.user
  const provider = user.app_metadata?.provider
    || user.identities?.find((identity) => identity.provider)?.provider
  if (provider !== 'google' && provider !== 'facebook') {
    throw authError(403, 'Usá una cuenta de Google o Facebook para publicar con perfil.')
  }

  const metadata = user.user_metadata || {}
  const candidateName = [
    metadata.full_name,
    metadata.name,
    metadata.preferred_username,
    metadata.user_name,
  ].find((value) => typeof value === 'string' && value.trim())
  const displayName = (candidateName || `Cuenta ${provider === 'google' ? 'Google' : 'Facebook'}`)
    .trim()
    .slice(0, 80)
  const candidateAvatar = metadata.avatar_url || metadata.picture
  let avatarUrl = null
  if (typeof candidateAvatar === 'string' && URL.canParse(candidateAvatar)) {
    const parsedUrl = new URL(candidateAvatar)
    if (parsedUrl.protocol === 'https:') avatarUrl = parsedUrl.href
  }

  return { userId: user.id, displayName, avatarUrl, provider }
}

async function deleteSupabaseUser(userId) {
  const { error } = await getSupabase().auth.admin.deleteUser(userId)
  if (error) {
    throw authError(502, 'No se pudo eliminar la cuenta social. Intentá nuevamente.')
  }
}

module.exports = { deleteSupabaseUser, getReviewIdentity }
