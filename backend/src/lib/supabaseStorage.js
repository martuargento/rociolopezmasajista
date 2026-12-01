const { createClient } = require('@supabase/supabase-js')

let storage

function isSupabaseStorageConfigured() {
  return Boolean(
    process.env.SUPABASE_URL
    && process.env.SUPABASE_SERVICE_ROLE_KEY
    && process.env.SUPABASE_STORAGE_BUCKET,
  )
}

function getSupabaseStorage() {
  if (!isSupabaseStorageConfigured()) {
    throw new Error('Configurá las variables de Supabase Storage en el backend.')
  }

  if (!storage) {
    const client = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    storage = client.storage.from(process.env.SUPABASE_STORAGE_BUCKET)
  }

  return storage
}

module.exports = { getSupabaseStorage, isSupabaseStorageConfigured }
