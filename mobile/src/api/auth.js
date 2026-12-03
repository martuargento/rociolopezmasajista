import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const urlSupabase = process.env.EXPO_PUBLIC_SUPABASE_URL
const claveAnonimaSupabase = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

export const autenticacionConfigurada = Boolean(urlSupabase && claveAnonimaSupabase)

export const supabase = autenticacionConfigurada
  ? createClient(urlSupabase, claveAnonimaSupabase, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
        persistSession: true,
        storage: AsyncStorage,
      },
    })
  : null
