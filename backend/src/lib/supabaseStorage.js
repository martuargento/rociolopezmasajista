const { createClient } = require('@supabase/supabase-js')

let almacenamiento

function almacenamientoSupabaseConfigurado() {
  return Boolean(
    process.env.SUPABASE_URL
    && process.env.SUPABASE_SERVICE_ROLE_KEY
    && process.env.SUPABASE_STORAGE_BUCKET,
  )
}

function obtenerAlmacenamientoSupabase() {
  if (!almacenamientoSupabaseConfigurado()) {
    throw new Error('Configurá las variables de Supabase Storage en el backend.')
  }

  if (!almacenamiento) {
    const cliente = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    almacenamiento = cliente.storage.from(process.env.SUPABASE_STORAGE_BUCKET)
  }

  return almacenamiento
}

module.exports = { almacenamientoSupabaseConfigurado, obtenerAlmacenamientoSupabase }
