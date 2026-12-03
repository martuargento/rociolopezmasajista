import { createContext, useContext, useEffect, useState } from 'react'
import * as ExpoLinking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { autenticacionConfigurada, supabase } from '../api/auth'
import { esquemaRedireccionAuth } from '../utils/configuracion'

WebBrowser.maybeCompleteAuthSession()

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)
  const [sesionLista, setSesionLista] = useState(!supabase)
  const [accesoInvitado, setAccesoInvitado] = useState(false)

  useEffect(() => {
    if (!supabase) return undefined

    let activo = true
    supabase.auth.getSession()
      .then(({ data: datos, error: errorSolicitud }) => {
        if (!activo) return
        if (errorSolicitud) {
          setMensaje(errorSolicitud.message)
          setSesionLista(true)
          return
        }
        setUsuario(datos.session?.user || null)
        setSesionLista(true)
      })
      .catch((errorSolicitud) => {
        if (!activo) return
        setMensaje(errorSolicitud.message)
        setSesionLista(true)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(sesion?.user || null)
      setSesionLista(true)
      if (sesion?.user) setAccesoInvitado(false)
      setMensaje('')
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  async function iniciarSesion(proveedor) {
    if (!supabase || !autenticacionConfigurada) {
      setMensaje('Falta configurar Supabase Auth y las credenciales públicas de la app para activar el inicio de sesión.')
      return
    }

    setCargando(true)
    setMensaje('')
    try {
      const enlaceRedireccion = ExpoLinking.createURL('auth/callback', { scheme: esquemaRedireccionAuth })
      const { data: datos, error: errorSolicitud } = await supabase.auth.signInWithOAuth({
        provider: proveedor,
        options: { redirectTo: enlaceRedireccion, skipBrowserRedirect: true },
      })
      if (errorSolicitud) throw errorSolicitud
      if (!datos.url) throw new Error('No se pudo iniciar el acceso con ese proveedor.')

      const resultado = await WebBrowser.openAuthSessionAsync(datos.url, enlaceRedireccion)
      if (resultado.type === 'cancel' || resultado.type === 'dismiss') {
        setMensaje('Inicio de sesión cancelado.')
        return
      }
      if (resultado.type !== 'success') {
        throw new Error('No se pudo volver a la app después de iniciar sesión.')
      }

      const respuesta = ExpoLinking.parse(resultado.url)
      const parametrosRespuesta = respuesta.queryParams || {}
      const errorProveedor = parametrosRespuesta.error_description || parametrosRespuesta.error
      if (typeof errorProveedor === 'string' && errorProveedor) throw new Error(errorProveedor)

      const valorCodigo = parametrosRespuesta.code
      const codigo = Array.isArray(valorCodigo) ? valorCodigo[0] : valorCodigo
      if (typeof codigo !== 'string' || !codigo) {
        throw new Error('El proveedor no devolvió un código de acceso válido.')
      }
      const { error: errorIntercambio } = await supabase.auth.exchangeCodeForSession(codigo)
      if (errorIntercambio) throw errorIntercambio
    } catch (errorSolicitud) {
      setMensaje(errorSolicitud.message || 'No se pudo iniciar sesión. Intentá nuevamente.')
    } finally {
      setCargando(false)
    }
  }

  async function cerrarSesion() {
    if (!supabase) return
    setMensaje('')
    const { error: errorSolicitud } = await supabase.auth.signOut()
    if (errorSolicitud) setMensaje(errorSolicitud.message)
  }

  const valorContexto = {
    usuario,
    mensaje,
    setMensaje,
    cargando,
    sesionLista,
    accesoInvitado,
    setAccesoInvitado,
    iniciarSesion,
    cerrarSesion,
  }

  return <AuthContext.Provider value={valorContexto}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return context
}
