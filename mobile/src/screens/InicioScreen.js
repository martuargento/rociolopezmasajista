import { useCallback, useEffect, useState } from 'react'
import { Image, Linking, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { registrarEvento, solicitarApi, urlImagenApi } from '../api/client'
import IconoGoogle from '../components/IconoGoogle'
import SeccionOpiniones from '../components/SeccionOpiniones'
import SeccionReservaTurno from '../components/SeccionReservaTurno'
import SeccionesContenido from '../components/SeccionesContenido'
import { useAuth } from '../context/AuthContext'
import { estilosInicio } from '../theme/estilosInicio'
import { urlSitioPublico } from '../utils/configuracion'

export default function InicioScreen({ navigation }) {
  const [servicios, setServicios] = useState([])
  const [errorServicios, setErrorServicios] = useState('')
  const [imagenDestacada, setImagenDestacada] = useState(null)
  const [galeria, setGaleria] = useState([])
  const [testimonios, setTestimonios] = useState([])
  const [errorContenido, setErrorContenido] = useState('')
  const [visorActivo, setVisorActivo] = useState(false)
  const {
    usuario: usuarioAutenticado,
    mensaje: mensajeAutenticacion,
    setMensaje: setMensajeAutenticacion,
    cargando: cargandoAutenticacion,
    sesionLista: autenticacionLista,
    accesoInvitado,
    setAccesoInvitado,
    iniciarSesion: iniciarSesionProveedor,
    cerrarSesion,
  } = useAuth()
  const mostrarAccesoInvitado = !usuarioAutenticado && !accesoInvitado

  useEffect(() => {
    let activo = true
    solicitarApi('/api/services')
      .then((elementos) => {
        if (!activo) return
        setServicios(elementos)
      })
      .catch((errorSolicitud) => { if (activo) setErrorServicios(errorSolicitud.message) })
    solicitarApi('/api/contenido/destacado')
      .then((elementos) => {
        if (activo) setImagenDestacada(elementos.find((elemento) => elemento.category === 'featured-hero') || null)
      })
      .catch((errorSolicitud) => { if (activo) setErrorContenido(errorSolicitud.message) })
    solicitarApi('/api/contenido?type=galeria')
      .then((elementos) => { if (activo) setGaleria(elementos) })
      .catch((errorSolicitud) => { if (activo) setErrorContenido(errorSolicitud.message) })
    solicitarApi('/api/contenido?type=testimonio')
      .then((elementos) => { if (activo) setTestimonios(elementos) })
      .catch((errorSolicitud) => { if (activo) setErrorContenido(errorSolicitud.message) })
    void registrarEvento('page_view')
    return () => { activo = false }
  }, [])

  const manejarErrorContenido = useCallback((mensaje) => {
    setErrorContenido(mensaje)
  }, [])

  async function abrirPaginaLegal(ruta) {
    try {
      await Linking.openURL(`${urlSitioPublico}${ruta}`)
    } catch (errorSolicitud) {
      setMensajeAutenticacion('No se pudo abrir la página. Revisá tu conexión e intentá nuevamente.')
    }
  }

  return (
    <GestureHandlerRootView style={estilosInicio.gestureRoot}>
      <SafeAreaView style={estilosInicio.safe}>
        <StatusBar style={visorActivo ? 'light' : 'dark'} />
        <ScrollView contentContainerStyle={mostrarAccesoInvitado ? estilosInicio.authGateScroll : estilosInicio.content}>
          {mostrarAccesoInvitado ? (
            <View style={estilosInicio.authGate}>
              <View style={estilosInicio.authGateBrand}>
                <View accessibilityLabel="Rocío López" style={estilosInicio.logo}>
                  <Image resizeMode="contain" source={require('../../assets/rocio-emblem.png')} style={estilosInicio.logoImage} />
                </View>
                <View>
                  <Text style={estilosInicio.brand}>Rocío López</Text>
                  <Text style={estilosInicio.brandCaption}>MASAJES & BIENESTAR</Text>
                </View>
              </View>
              <Text style={estilosInicio.authGateTitle}>Un espacio para volver a vos.</Text>
              <Text style={estilosInicio.authGateDescription}>
                Iniciá sesión para compartir tu experiencia o continuá sin registrarte.
              </Text>
              {!autenticacionLista ? (
                <Text style={estilosInicio.authFootnote}>Preparando tu espacio…</Text>
              ) : (
                <>
                  <View style={estilosInicio.authButtons}>
                    <Pressable
                      accessibilityLabel="Continuar con Google"
                      accessibilityRole="button"
                      disabled={cargandoAutenticacion}
                      onPress={() => iniciarSesionProveedor('google')}
                      style={[estilosInicio.authButton, cargandoAutenticacion && estilosInicio.buttonDisabled]}
                    >
                      <IconoGoogle />
                      <Text style={estilosInicio.authButtonText}>{cargandoAutenticacion ? 'Conectando…' : 'Continuar con Google'}</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setAccesoInvitado(true)
                      setMensajeAutenticacion('')
                    }}
                    style={estilosInicio.authGuestButton}
                  >
                    <Text style={estilosInicio.authGuestButtonText}>Continuar sin iniciar sesión</Text>
                  </Pressable>
                </>
              )}
              {!!mensajeAutenticacion && <Text accessibilityRole="alert" style={estilosInicio.error}>{mensajeAutenticacion}</Text>}
            </View>
          ) : (
            <>
              <View style={estilosInicio.header}>
                <View style={estilosInicio.brandLockup}>
                  <View accessibilityLabel="Rocío López" style={estilosInicio.logo}>
                    <Image resizeMode="contain" source={require('../../assets/rocio-emblem.png')} style={estilosInicio.logoImage} />
                  </View>
                  <View>
                    <Text style={estilosInicio.brand}>Rocío López</Text>
                    <Text style={estilosInicio.brandCaption}>MASAJES & BIENESTAR</Text>
                  </View>
                </View>
                <Pressable
                  accessibilityLabel="Abrir administración"
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Administracion')}
                  style={estilosInicio.adminEntry}
                >
                  <Text style={estilosInicio.adminEntryText}>Admin</Text>
                </Pressable>
              </View>

              <View style={estilosInicio.hero}>
                <Text style={estilosInicio.kicker}>GRAND BOURG · BUENOS AIRES</Text>
                <Text style={estilosInicio.title}>Un espacio para{'\n'}<Text style={estilosInicio.italic}>volver a vos.</Text></Text>
                <Text style={estilosInicio.description}>
                  Aflojá las tensiones, bajá el ritmo y regalate un momento de cuidado.
                </Text>
                {imagenDestacada ? (
                  <Image
                    accessibilityLabel={imagenDestacada.caption || 'Foto principal de Rocío López Masajes'}
                    resizeMode="cover"
                    source={{ uri: urlImagenApi(imagenDestacada.imageUrl) }}
                    style={[estilosInicio.heroArt, estilosInicio.heroArtPhoto]}
                  />
                ) : (
                  <View style={estilosInicio.heroArt}>
                    <View style={estilosInicio.sun} />
                    <View style={estilosInicio.stoneBack} />
                    <View style={estilosInicio.stoneFront} />
                    <Text style={estilosInicio.artLabel}>RESPIRÁ · SOLTÁ · DESCANSÁ</Text>
                  </View>
                )}
              </View>

              <SeccionReservaTurno errorServicios={errorServicios} servicios={servicios} />
              <SeccionesContenido
                errorContenido={errorContenido}
                galeria={galeria}
                onVisorVisibleChange={setVisorActivo}
                testimonios={testimonios}
              />
              <SeccionOpiniones
                errorContenido={errorContenido}
                onAbrirPaginaLegal={abrirPaginaLegal}
                onErrorContenido={manejarErrorContenido}
              />

              <View style={estilosInicio.address}>
                <Text style={estilosInicio.sectionKicker}>EL ESPACIO</Text>
                <Text style={estilosInicio.sectionTitle}>Un lugar cálido.{'\n'}<Text style={estilosInicio.italic}>Tu momento.</Text></Text>
                <Text style={estilosInicio.addressText}>Felipe Lavallol 375{'\n'}Grand Bourg · Malvinas Argentinas</Text>
              </View>
              <Text style={estilosInicio.footer}>© Rocío López · Masajes & Bienestar</Text>
              <Text style={estilosInicio.privacyNote}>Métricas propias: eventos agregados por 90 días. Consultá la política de privacidad.</Text>
              <View style={estilosInicio.legalLinks}>
                <Text onPress={() => { void abrirPaginaLegal('/privacidad') }} style={estilosInicio.legalLink}>Privacidad</Text>
                <Text onPress={() => { void abrirPaginaLegal('/terminos') }} style={estilosInicio.legalLink}>Términos</Text>
                <Text onPress={() => { void abrirPaginaLegal('/eliminar-cuenta') }} style={estilosInicio.legalLink}>Eliminar cuenta</Text>
              </View>
              {!!mensajeAutenticacion && <Text accessibilityRole="alert" style={estilosInicio.error}>{mensajeAutenticacion}</Text>}
              <Pressable
                accessibilityRole="button"
                disabled={cargandoAutenticacion}
                onPress={usuarioAutenticado ? cerrarSesion : () => setAccesoInvitado(false)}
                style={estilosInicio.accountAction}
              >
                <Text style={estilosInicio.accountActionText}>{usuarioAutenticado ? 'Cerrar sesión' : 'Iniciar sesión'}</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GestureHandlerRootView>
  )
}
