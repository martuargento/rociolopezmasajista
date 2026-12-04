import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { GestureHandlerRootView, PinchGestureHandler, State } from 'react-native-gesture-handler'
import { WebView } from 'react-native-webview'
import { supabase } from '../api/auth'
import { registrarEvento, solicitarApi, urlImagenApi } from '../api/client'
import AvatarOpinion from '../components/AvatarOpinion'
import IconoFacebook from '../components/IconoFacebook'
import IconoGoogle from '../components/IconoGoogle'
import { useAuth } from '../context/AuthContext'
import { obtenerNombreProveedor, obtenerNombreUsuario } from '../utils/autenticacion'
import {
  numeroWhatsApp,
  urlAdministracion,
  urlSitioPublico,
  versionTerminosOpiniones,
} from '../utils/configuracion'
import { etiquetasCategoria, obtenerPresentacionServicio, opcionesHorarios } from '../utils/servicios'

export default function InicioScreen() {
  const [servicios, setServicios] = useState([])
  const [servicioSeleccionado, setServicioSeleccionado] = useState(null)
  const [errorServicios, setErrorServicios] = useState('')
  const [imagenDestacada, setImagenDestacada] = useState(null)
  const [galeria, setGaleria] = useState([])
  const [testimonios, setTestimonios] = useState([])
  const [visorImagenes, setVisorImagenes] = useState(null)
  const [opiniones, setOpiniones] = useState([])
  const [errorContenido, setErrorContenido] = useState('')
  const [nombre, setNombre] = useState('')
  const [fecha, setFecha] = useState(null)
  const [horario, setHorario] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [nombreOpinion, setNombreOpinion] = useState('')
  const [comentarioOpinion, setComentarioOpinion] = useState('')
  const [calificacionOpinion, setCalificacionOpinion] = useState(5)
  const [terminosAceptados, setTerminosAceptados] = useState(false)
  const [mensajeOpinion, setMensajeOpinion] = useState('')
  const [enviandoOpinion, setEnviandoOpinion] = useState(false)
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
  const inicioDeslizamientoImagen = useRef(null)
  const gestoImagen = useRef({ pellizcando: false })
  const nivelZoom = useRef(1)
  const zoomBase = useRef(new Animated.Value(1)).current
  const zoomPellizco = useRef(new Animated.Value(1)).current
  const escalaImagen = useMemo(() => Animated.multiply(zoomBase, zoomPellizco), [zoomBase, zoomPellizco])
  const [selectorHorarioVisible, setSelectorHorarioVisible] = useState(false)
  const [panelAdministracionVisible, setPanelAdministracionVisible] = useState(false)

  useEffect(() => {
    let activo = true
    solicitarApi('/api/services')
      .then((elementos) => {
        if (!activo) return
        setServicios(elementos)
        setServicioSeleccionado(elementos[0] || null)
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

  useEffect(() => {
    let activo = true
    async function cargarOpiniones() {
      try {
        let tokenSesion
        if (usuarioAutenticado && supabase) {
          const { data: datos, error: errorSolicitud } = await supabase.auth.getSession()
          if (errorSolicitud) throw errorSolicitud
          tokenSesion = datos.session?.access_token
        }
        const elementos = await solicitarApi('/api/opiniones', { token: tokenSesion })
        if (activo) setOpiniones(elementos)
      } catch (errorSolicitud) {
        if (activo) setErrorContenido(errorSolicitud.message)
      }
    }
    void cargarOpiniones()
    return () => { activo = false }
  }, [usuarioAutenticado])

  useEffect(() => {
    nivelZoom.current = 1
    zoomBase.setValue(1)
    zoomPellizco.setValue(1)
    gestoImagen.current.pellizcando = false
    inicioDeslizamientoImagen.current = null
  }, [zoomBase, zoomPellizco, visorImagenes?.indice])

  function moverVisorImagenes(direccion) {
    setVisorImagenes((actual) => {
      if (!actual || actual.elementos.length < 2) return actual
      return {
        ...actual,
        indice: (actual.indice + direccion + actual.elementos.length) % actual.elementos.length,
      }
    })
  }

  function elegirFecha() {
    DateTimePickerAndroid.open({
      value: fecha || new Date(),
      mode: 'date',
      minimumDate: new Date(),
      onChange(evento, valor) {
        if (evento.type === 'set' && valor) setFecha(valor)
      },
    })
  }

  function elegirHorario() {
    setSelectorHorarioVisible(true)
  }

  function seleccionarHorario(valor) {
    const [horas, minutos] = valor.split(':').map(Number)
    const horarioElegido = new Date(fecha || new Date())
    horarioElegido.setHours(horas, minutos, 0, 0)
    setHorario(horarioElegido)
    setSelectorHorarioVisible(false)
  }

  async function abrirPaginaLegal(ruta) {
    try {
      await Linking.openURL(`${urlSitioPublico}${ruta}`)
    } catch (errorSolicitud) {
      setMensajeAutenticacion('No se pudo abrir la página. Revisá tu conexión e intentá nuevamente.')
    }
  }

  function manejarCambioEstadoPellizco(evento) {
    const { oldState: estadoAnterior, scale: escala, state: estado } = evento.nativeEvent
    if (estado === State.ACTIVE) {
      gestoImagen.current.pellizcando = true
      inicioDeslizamientoImagen.current = null
    }
    if (estadoAnterior === State.ACTIVE) {
      nivelZoom.current = Math.min(4, Math.max(1, nivelZoom.current * escala))
      zoomBase.setValue(nivelZoom.current)
      zoomPellizco.setValue(1)
      gestoImagen.current.pellizcando = false
    }
  }

  function iniciarToqueImagen(evento) {
    if (evento.nativeEvent.touches?.length > 1 || gestoImagen.current.pellizcando || nivelZoom.current > 1) {
      gestoImagen.current.pellizcando = true
      inicioDeslizamientoImagen.current = null
      return
    }
    inicioDeslizamientoImagen.current = {
      x: evento.nativeEvent.pageX,
      y: evento.nativeEvent.pageY,
    }
  }

  function finalizarToqueImagen(evento) {
    const toques = evento.nativeEvent.touches || []
    if (gestoImagen.current.pellizcando || nivelZoom.current > 1) {
      if (toques.length === 0 && nivelZoom.current <= 1) gestoImagen.current.pellizcando = false
      inicioDeslizamientoImagen.current = null
      return
    }

    const inicio = inicioDeslizamientoImagen.current
    inicioDeslizamientoImagen.current = null
    if (!inicio || visorImagenes?.elementos.length < 2) return

    const desplazamientoX = evento.nativeEvent.pageX - inicio.x
    const desplazamientoY = evento.nativeEvent.pageY - inicio.y
    if (Math.abs(desplazamientoX) < 50 || Math.abs(desplazamientoX) <= Math.abs(desplazamientoY)) return
    moverVisorImagenes(desplazamientoX < 0 ? 1 : -1)
  }

  async function solicitarTurno() {
    if (!servicioSeleccionado || !fecha || !horario) {
      setMensaje('Elegí un servicio, un día y un horario.')
      return
    }

    const fechaFormateada = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(fecha)
    const horarioFormateado = new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(horario)
    const lineasMensaje = [
      'Hola Rocío, quisiera consultar por un turno:',
      `• Servicio: ${obtenerPresentacionServicio(servicioSeleccionado).nombre} (${servicioSeleccionado.durationMinutes} min)`,
      servicioSeleccionado.priceArs > 0
        ? `• Precio publicado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(servicioSeleccionado.priceArs)}`
        : '• Precio: a confirmar',
      `• Día: ${fechaFormateada}`,
      `• Horario preferido: ${horarioFormateado}`,
      nombre.trim() ? `• Mi nombre: ${nombre.trim()}` : '',
      '',
      'Entiendo que el turno queda sujeto a confirmación.',
    ].filter(Boolean)
    const enlace = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(lineasMensaje.join('\n'))}`
    try {
      setMensaje('')
      await Linking.openURL(enlace)
      void registrarEvento('booking_click')
    } catch (errorSolicitud) {
      setMensaje('No se pudo abrir WhatsApp. Revisá que esté disponible en el dispositivo.')
    }
  }

  async function publicarOpinion() {
    const comentarioLimpio = comentarioOpinion.trim()
    const nombreOpinionLimpio = nombreOpinion.trim().replace(/\s+/g, ' ')
    if (!usuarioAutenticado && nombreOpinionLimpio.split(' ').filter(Boolean).length < 2) {
      setMensajeOpinion('Ingresá tu nombre y apellido para publicar como invitado.')
      return
    }
    if (!terminosAceptados) {
      setMensajeOpinion('Aceptá los términos de opiniones antes de publicar.')
      return
    }
    if (comentarioLimpio.length > 0 && comentarioLimpio.length < 4) {
      setMensajeOpinion('Si escribís un comentario, debe tener al menos 4 caracteres.')
      return
    }
    setMensajeOpinion('')
    setEnviandoOpinion(true)
    try {
      let tokenAcceso
      if (usuarioAutenticado) {
        const { data: datos, error: errorSolicitud } = await supabase.auth.getSession()
        if (errorSolicitud) throw errorSolicitud
        tokenAcceso = datos.session?.access_token
        if (!tokenAcceso) throw new Error('Tu sesión venció. Volvé a iniciar sesión para publicar con tu perfil.')
      }
      const opinion = await solicitarApi('/api/opiniones', {
        method: 'POST',
        token: tokenAcceso,
        body: {
          displayName: usuarioAutenticado ? undefined : nombreOpinionLimpio,
          comment: comentarioLimpio,
          rating: calificacionOpinion,
          termsVersion: versionTerminosOpiniones,
        },
      })
      setOpiniones((actual) => [opinion, ...actual])
      setNombreOpinion('')
      setComentarioOpinion('')
      setCalificacionOpinion(5)
      setTerminosAceptados(false)
      setMensajeOpinion(opinion.notificationSent === false
        ? 'Tu opinión se publicó, pero no se pudo enviar el aviso por email al equipo.'
        : '¡Gracias por compartir tu experiencia!')
      void registrarEvento('review_submitted')
    } catch (errorSolicitud) {
      setMensajeOpinion(errorSolicitud.message)
    } finally {
      setEnviandoOpinion(false)
    }
  }

  const imagenActiva = visorImagenes?.elementos[visorImagenes.indice] || null
  const nombreUsuarioAutenticado = usuarioAutenticado ? obtenerNombreUsuario(usuarioAutenticado) : ''
  const urlAvatarUsuario = usuarioAutenticado?.user_metadata?.avatar_url || usuarioAutenticado?.user_metadata?.picture || ''
  const mostrarAccesoInvitado = !usuarioAutenticado && !accesoInvitado
  const horarioSeleccionado = horario
    ? `${String(horario.getHours()).padStart(2, '0')}:${String(horario.getMinutes()).padStart(2, '0')}`
    : null

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
    <SafeAreaView style={styles.safe}>
      <StatusBar style={visorImagenes ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={mostrarAccesoInvitado ? styles.authGateScroll : styles.content}>
        {mostrarAccesoInvitado ? (
          <View style={styles.authGate}>
            <View style={styles.authGateBrand}>
              <View accessibilityLabel="Rocío López" style={styles.logo}>
                <Image resizeMode="contain" source={require('../../assets/rocio-emblem.png')} style={styles.logoImage} />
              </View>
              <View>
                <Text style={styles.brand}>Rocío López</Text>
                <Text style={styles.brandCaption}>MASAJES & BIENESTAR</Text>
              </View>
            </View>
            <Text style={styles.authGateTitle}>Un espacio para volver a vos.</Text>
            <Text style={styles.authGateDescription}>
              Iniciá sesión para compartir tu experiencia o continuá sin registrarte.
            </Text>
            {!autenticacionLista ? (
              <Text style={styles.authFootnote}>Preparando tu espacio…</Text>
            ) : (
              <>
                <View style={styles.authButtons}>
                  <Pressable
                    accessibilityLabel="Continuar con Google"
                    accessibilityRole="button"
                    disabled={cargandoAutenticacion}
                    onPress={() => iniciarSesionProveedor('google')}
                    style={[styles.authButton, cargandoAutenticacion && styles.buttonDisabled]}
                  >
                    <IconoGoogle />
                    <Text style={styles.authButtonText}>{cargandoAutenticacion ? 'Conectando…' : 'Continuar con Google'}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Continuar con Facebook"
                    accessibilityRole="button"
                    disabled={cargandoAutenticacion}
                    onPress={() => iniciarSesionProveedor('facebook')}
                    style={[styles.authButton, cargandoAutenticacion && styles.buttonDisabled]}
                  >
                    <IconoFacebook />
                    <Text style={styles.authButtonText}>{cargandoAutenticacion ? 'Conectando…' : 'Continuar con Facebook'}</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setAccesoInvitado(true)
                    setMensajeAutenticacion('')
                  }}
                  style={styles.authGuestButton}
                >
                  <Text style={styles.authGuestButtonText}>Continuar sin iniciar sesión</Text>
                </Pressable>
              </>
            )}
            {!!mensajeAutenticacion && <Text accessibilityRole="alert" style={styles.error}>{mensajeAutenticacion}</Text>}
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.brandLockup}>
                <View accessibilityLabel="Rocío López" style={styles.logo}>
                  <Image resizeMode="contain" source={require('../../assets/rocio-emblem.png')} style={styles.logoImage} />
                </View>
                <View>
                  <Text style={styles.brand}>Rocío López</Text>
                  <Text style={styles.brandCaption}>MASAJES & BIENESTAR</Text>
                </View>
              </View>
              <Pressable
                accessibilityLabel="Abrir administración"
                accessibilityRole="button"
                onPress={() => setPanelAdministracionVisible(true)}
                style={styles.adminEntry}
              >
                <Text style={styles.adminEntryText}>Admin</Text>
              </Pressable>
            </View>

        <View style={styles.hero}>
          <Text style={styles.kicker}>GRAND BOURG · BUENOS AIRES</Text>
          <Text style={styles.title}>Un espacio para{'\n'}<Text style={styles.italic}>volver a vos.</Text></Text>
          <Text style={styles.description}>
            Aflojá las tensiones, bajá el ritmo y regalate un momento de cuidado.
          </Text>
          {imagenDestacada ? (
            <Image
              accessibilityLabel={imagenDestacada.caption || 'Foto principal de Rocío López Masajes'}
              resizeMode="cover"
              source={{ uri: urlImagenApi(imagenDestacada.imageUrl) }}
              style={[styles.heroArt, styles.heroArtPhoto]}
            />
          ) : (
            <View style={styles.heroArt}>
              <View style={styles.sun} />
              <View style={styles.stoneBack} />
              <View style={styles.stoneFront} />
              <Text style={styles.artLabel}>RESPIRÁ · SOLTÁ · DESCANSÁ</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>ELEGÍ TU PAUSA</Text>
          <Text style={styles.sectionTitle}>Un masaje, <Text style={styles.italic}>a tu manera.</Text></Text>
          {!!errorServicios && <Text accessibilityRole="alert" style={styles.error}>{errorServicios}</Text>}
          {servicios.map((servicio) => {
            const activo = servicioSeleccionado?.id === servicio.id
            const presentacionServicio = obtenerPresentacionServicio(servicio)
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                key={servicio.id}
                onPress={() => setServicioSeleccionado(servicio)}
                style={[styles.service, activo && styles.serviceActive]}
              >
                <View style={styles.serviceHeader}>
                  <Text style={styles.serviceName}>{presentacionServicio.nombre}</Text>
                  <Text style={styles.serviceDuration}>{servicio.durationMinutes} min</Text>
                </View>
                <Text style={styles.serviceDetail}>{presentacionServicio.descripcion}</Text>
                <Text style={styles.price}>{servicio.priceArs > 0
                  ? new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(servicio.priceArs)
                  : 'Precio a consultar'}</Text>
              </Pressable>
            )
          })}
          {!errorServicios && servicios.length === 0 && <Text style={styles.priceNote}>Cargando servicios…</Text>}
          <Text style={styles.priceNote}>El valor se confirma por WhatsApp si todavía no fue publicado.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>PEDÍ TU TURNO</Text>
          <Text style={styles.sectionTitle}>¿Cuándo te gustaría venir?</Text>
          <Text style={styles.fieldLabel}>Día que preferís</Text>
          <Pressable accessibilityLabel="Elegir día" accessibilityRole="button" onPress={elegirFecha} style={styles.picker}>
            <Text style={fecha ? styles.pickerValue : styles.pickerPlaceholder}>
              {fecha ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(fecha) : 'Elegí una fecha'}
            </Text>
            <Text style={styles.pickerIcon}>▦</Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Horario preferido</Text>
          <Pressable accessibilityLabel="Elegir horario" accessibilityRole="button" onPress={elegirHorario} style={styles.picker}>
            <Text style={horario ? styles.pickerValue : styles.pickerPlaceholder}>
              {horario
                ? new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(horario)
                : 'Elegí un horario'}
            </Text>
            <Text style={styles.pickerIcon}>◷</Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Tu nombre (opcional)</Text>
          <TextInput
            accessibilityLabel="Tu nombre, opcional"
            autoComplete="name"
            onChangeText={setNombre}
            placeholder="¿Cómo te llamás?"
            placeholderTextColor="#8a8e84"
            style={styles.input}
            value={nombre}
          />
          {!!mensaje && <Text accessibilityRole="alert" style={styles.error}>{mensaje}</Text>}
          <Pressable accessibilityRole="button" disabled={!servicioSeleccionado} onPress={solicitarTurno} style={[styles.button, !servicioSeleccionado && styles.buttonDisabled]}>
            <Text style={styles.buttonText}>{servicioSeleccionado ? 'Pedir turno por WhatsApp ↗' : 'Cargando servicios…'}</Text>
          </Pressable>
          <Text style={styles.note}>Enviar la consulta no confirma una reserva.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>EL ESPACIO Y SU HISTORIA</Text>
          <Text style={styles.sectionTitle}>Un poquito <Text style={styles.italic}>de este lugar.</Text></Text>
          {!!errorContenido && <Text accessibilityRole="alert" style={styles.error}>{errorContenido}</Text>}
          {galeria.length > 0 ? (
            <FlatList
              data={galeria}
              horizontal
              initialNumToRender={3}
              keyExtractor={(elemento) => String(elemento.id)}
              maxToRenderPerBatch={3}
              nestedScrollEnabled
              removeClippedSubviews
              showsHorizontalScrollIndicator={false}
              style={styles.contentStrip}
              windowSize={3}
              renderItem={({ item: elemento, index: indice }) => (
                <View key={elemento.id} style={styles.contentCard}>
                  <Pressable
                    accessibilityHint="Abre la foto en pantalla completa"
                    accessibilityLabel={`Ampliar foto ${indice + 1}`}
                    accessibilityRole="button"
                    onPress={() => setVisorImagenes({ elementos: galeria, indice })}
                  >
                    <Image accessibilityLabel={elemento.caption || 'Foto de la galería'} source={{ uri: urlImagenApi(elemento.imageUrl) }} style={styles.contentImage} />
                  </Pressable>
                  {!!elemento.caption && <Text style={styles.contentCaption}>{elemento.caption}</Text>}
                  <Text style={styles.contentSource}>{etiquetasCategoria[elemento.category] || etiquetasCategoria.general}</Text>
                </View>
              )}
            />
          ) : !errorContenido && <Text style={styles.priceNote}>Las fotos del gabinete, las sesiones y la formación aparecerán acá.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>PALABRAS QUE ACOMPAÑAN</Text>
          <Text style={styles.sectionTitle}>Experiencias de quienes <Text style={styles.italic}>ya pasaron.</Text></Text>
          {testimonios.length > 0 ? (
            <FlatList
              data={testimonios}
              horizontal
              initialNumToRender={3}
              keyExtractor={(elemento) => String(elemento.id)}
              maxToRenderPerBatch={3}
              nestedScrollEnabled
              removeClippedSubviews
              showsHorizontalScrollIndicator={false}
              style={styles.contentStrip}
              windowSize={3}
              renderItem={({ item: elemento, index: indice }) => (
                <View key={elemento.id} style={styles.contentCard}>
                  <Pressable
                    accessibilityHint="Abre la imagen en pantalla completa"
                    accessibilityLabel={`Ampliar testimonio ${indice + 1}`}
                    accessibilityRole="button"
                    onPress={() => setVisorImagenes({ elementos: testimonios, indice })}
                  >
                    <Image accessibilityLabel={elemento.caption || 'Captura de un mensaje de experiencia'} source={{ uri: urlImagenApi(elemento.imageUrl) }} style={styles.imagenTestimonio} />
                  </Pressable>
                  {!!elemento.caption && <Text style={styles.contentCaption}>{elemento.caption}</Text>}
                  {!!elemento.source && <Text style={styles.contentSource}>Mensaje compartido por {elemento.source}</Text>}
                </View>
              )}
            />
          ) : !errorContenido && <Text style={styles.priceNote}>Los mensajes antiguos se mostrarán acá, separados de las opiniones con estrellas.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>OPINIONES CON ESTRELLAS</Text>
          <Text style={styles.sectionTitle}>Contanos cómo <Text style={styles.italic}>te sentiste.</Text></Text>
          <Text style={styles.fieldLabel}>Tu calificación</Text>
          <View style={styles.ratingPicker}>
            {[1, 2, 3, 4, 5].map((valor) => (
              <Pressable
                accessibilityLabel={`${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`}
                accessibilityRole="button"
                accessibilityState={{ selected: calificacionOpinion === valor }}
                key={valor}
                onPress={() => setCalificacionOpinion(valor)}
              >
                <Text style={[styles.ratingStar, valor <= calificacionOpinion && styles.ratingStarSelected]}>★</Text>
              </Pressable>
            ))}
          </View>
          {usuarioAutenticado ? (
            <View style={styles.reviewSignedIn}>
              <AvatarOpinion urlAvatar={urlAvatarUsuario} nombreVisible={nombreUsuarioAutenticado} />
              <View style={styles.reviewAccountText}>
                <Text style={styles.reviewAccountName}>{nombreUsuarioAutenticado}</Text>
                <Text style={styles.reviewAccountProvider}>Se publicará con tu cuenta de {obtenerNombreProveedor(usuarioAutenticado)}.</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={cerrarSesion} style={styles.reviewSignOut}>
                <Text style={styles.reviewSignOutText}>Salir</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.reviewLogin}>
                <Text style={styles.reviewLoginText}>Iniciá sesión para mostrar tu nombre y foto, o seguí como invitado.</Text>
                {supabase ? (
                  <View style={styles.reviewLoginButtons}>
                    <Pressable accessibilityLabel="Continuar con Google" accessibilityRole="button" disabled={cargandoAutenticacion} onPress={() => iniciarSesionProveedor('google')} style={[styles.authButton, styles.reviewProviderButton]}>
                      <IconoGoogle />
                      <Text style={styles.authButtonText}>Continuar con Google</Text>
                    </Pressable>
                    <Pressable accessibilityLabel="Continuar con Facebook" accessibilityRole="button" disabled={cargandoAutenticacion} onPress={() => iniciarSesionProveedor('facebook')} style={[styles.authButton, styles.reviewProviderButton]}>
                      <IconoFacebook />
                      <Text style={styles.authButtonText}>Continuar con Facebook</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={styles.reviewLoginUnavailable}>El inicio social no está configurado; podés publicar como invitado.</Text>
                )}
              </View>
              <Text style={styles.fieldLabel}>Nombre y apellido</Text>
              <TextInput
                autoComplete="name"
                autoCapitalize="words"
                maxLength={80}
                onChangeText={setNombreOpinion}
                placeholder="Ej.: María Pérez"
                placeholderTextColor="#8a8e84"
                style={styles.input}
                value={nombreOpinion}
              />
            </>
          )}
          <Text style={styles.fieldLabel}>Tu comentario (opcional)</Text>
          <TextInput maxLength={1200} multiline onChangeText={setComentarioOpinion} placeholder="Contanos tu experiencia" placeholderTextColor="#8a8e84" style={[styles.input, styles.reviewInput]} value={comentarioOpinion} />
          {!!mensajeOpinion && <Text accessibilityRole="alert" style={styles.error}>{mensajeOpinion}</Text>}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: terminosAceptados }}
            onPress={() => setTerminosAceptados((aceptados) => !aceptados)}
            style={styles.reviewTerms}
          >
            <Text style={styles.reviewTermsCheck}>{terminosAceptados ? '✓' : ''}</Text>
            <Text style={styles.reviewTermsText}>
              Acepto los <Text onPress={() => { void abrirPaginaLegal('/terminos') }} style={styles.legalLink}>términos de opiniones</Text>. Mi opinión será pública y el equipo recibirá un aviso por email con su contenido. <Text onPress={() => { void abrirPaginaLegal('/privacidad') }} style={styles.legalLink}>Privacidad</Text>.
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={enviandoOpinion || !terminosAceptados} onPress={publicarOpinion} style={[styles.button, (enviandoOpinion || !terminosAceptados) && styles.buttonDisabled]}>
            <Text style={styles.buttonText}>{enviandoOpinion ? 'Enviando…' : 'Publicar opinión'}</Text>
          </Pressable>
          <View style={styles.reviewList}>
            {opiniones.map((opinion) => (
              <View key={opinion.id} style={styles.reviewCard}>
                <Text style={styles.reviewStars}>{'★'.repeat(opinion.rating)}{'☆'.repeat(5 - opinion.rating)}</Text>
                {!!opinion.comment && <Text style={styles.reviewText}>{opinion.comment}</Text>}
                <View style={styles.reviewAuthor}>
                  <AvatarOpinion urlAvatar={opinion.avatarUrl} nombreVisible={opinion.displayName || 'Anónimo'} />
                  <View style={styles.reviewAccountText}>
                    <Text style={styles.reviewName}>{opinion.displayName || 'Anónimo'}</Text>
                    {opinion.authenticatedAccount && <Text style={styles.reviewAccountProvider}>Cuenta de {opinion.authProvider === 'google' ? 'Google' : opinion.authProvider === 'facebook' ? 'Facebook' : 'usuario verificado'}</Text>}
                  </View>
                </View>
              </View>
            ))}
            {opiniones.length === 0 && !errorContenido && <Text style={styles.priceNote}>Todavía no hay opiniones publicadas.</Text>}
          </View>
        </View>

        <View style={styles.address}>
          <Text style={styles.sectionKicker}>EL ESPACIO</Text>
          <Text style={styles.sectionTitle}>Un lugar cálido.{'\n'}<Text style={styles.italic}>Tu momento.</Text></Text>
          <Text style={styles.addressText}>Felipe Lavallol 375{'\n'}Grand Bourg · Malvinas Argentinas</Text>
        </View>
        <Text style={styles.footer}>© Rocío López · Masajes & Bienestar</Text>
        <Text style={styles.privacyNote}>Métricas propias: eventos agregados por 90 días. Consultá la política de privacidad.</Text>
        <View style={styles.legalLinks}>
          <Text onPress={() => { void abrirPaginaLegal('/privacidad') }} style={styles.legalLink}>Privacidad</Text>
          <Text onPress={() => { void abrirPaginaLegal('/terminos') }} style={styles.legalLink}>Términos</Text>
          <Text onPress={() => { void abrirPaginaLegal('/eliminar-cuenta') }} style={styles.legalLink}>Eliminar cuenta</Text>
        </View>
        {!!mensajeAutenticacion && <Text accessibilityRole="alert" style={styles.error}>{mensajeAutenticacion}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={cargandoAutenticacion}
          onPress={usuarioAutenticado ? cerrarSesion : () => setAccesoInvitado(false)}
          style={styles.accountAction}
        >
          <Text style={styles.accountActionText}>{usuarioAutenticado ? 'Cerrar sesión' : 'Iniciar sesión'}</Text>
        </Pressable>
          </>
        )}
      </ScrollView>
      <Modal
        animationType="slide"
        onRequestClose={() => setPanelAdministracionVisible(false)}
        visible={panelAdministracionVisible}
      >
        <SafeAreaView style={styles.adminPanel}>
          <View style={styles.adminPanelHeader}>
            <Text style={styles.adminPanelTitle}>Administración</Text>
            <Pressable
              accessibilityLabel="Cerrar administración"
              accessibilityRole="button"
              onPress={() => setPanelAdministracionVisible(false)}
              style={styles.adminPanelClose}
            >
              <Text style={styles.adminPanelCloseText}>Cerrar</Text>
            </Pressable>
          </View>
          <WebView
            domStorageEnabled
            javaScriptEnabled
            source={{ uri: urlAdministracion }}
            style={styles.adminWebView}
          />
        </SafeAreaView>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setSelectorHorarioVisible(false)}
        transparent
        visible={selectorHorarioVisible}
      >
        <View style={styles.timePickerBackdrop}>
          <View style={styles.timePickerCard}>
            <Text style={styles.timePickerTitle}>Elegí un horario</Text>
            <Text style={styles.timePickerNote}>Disponible de 07:00 a 21:00, cada 30 minutos.</Text>
            <FlatList
              columnWrapperStyle={styles.timePickerRow}
              data={opcionesHorarios}
              keyExtractor={(elemento) => elemento}
              numColumns={3}
              style={styles.timePickerList}
              renderItem={({ item: elemento }) => {
                const activo = horarioSeleccionado === elemento
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: activo }}
                    onPress={() => seleccionarHorario(elemento)}
                    style={[styles.timeOption, activo && styles.timeOptionActive]}
                  >
                    <Text style={[styles.timeOptionText, activo && styles.timeOptionTextActive]}>{elemento}</Text>
                  </Pressable>
                )
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectorHorarioVisible(false)}
              style={styles.timePickerCancel}
            >
              <Text style={styles.timePickerCancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setVisorImagenes(null)}
        statusBarTranslucent
        visible={Boolean(imagenActiva)}
      >
        <GestureHandlerRootView style={styles.gestureRoot}>
        <View accessibilityViewIsModal style={styles.imageViewer}>
          <Pressable
            accessibilityLabel="Volver a la página"
            accessibilityRole="button"
            onPress={() => setVisorImagenes(null)}
            style={styles.imageViewerBack}
          >
            <Text style={styles.imageViewerBackText}>← Volver</Text>
          </Pressable>
          {visorImagenes?.elementos.length > 1 && (
            <>
              <Pressable
                accessibilityLabel="Imagen anterior"
                accessibilityRole="button"
                onPress={() => moverVisorImagenes(-1)}
                style={[styles.imageViewerArrow, styles.imageViewerPrevious]}
              >
                <Text style={styles.imageViewerArrowText}>‹</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Imagen siguiente"
                accessibilityRole="button"
                onPress={() => moverVisorImagenes(1)}
                style={[styles.imageViewerArrow, styles.imageViewerNext]}
              >
                <Text style={styles.imageViewerArrowText}>›</Text>
              </Pressable>
            </>
          )}
          {imagenActiva && (
            <>
              <PinchGestureHandler
                onGestureEvent={Animated.event(
                  [{ nativeEvent: { scale: zoomPellizco } }],
                  { useNativeDriver: true },
                )}
                onHandlerStateChange={manejarCambioEstadoPellizco}
              >
                <Animated.View style={styles.imageViewerImageStage}>
                  <Animated.Image
                    accessibilityLabel={imagenActiva.caption || 'Imagen ampliada'}
                    accessibilityHint="Pellizca para ampliar y desliza horizontalmente para cambiar de foto"
                    onTouchStart={iniciarToqueImagen}
                    onTouchEnd={finalizarToqueImagen}
                    resizeMode="contain"
                    source={{ uri: urlImagenApi(imagenActiva.imageUrl) }}
                    style={[styles.imageViewerImage, { transform: [{ scale: escalaImagen }] }]}
                  />
                </Animated.View>
              </PinchGestureHandler>
              <View style={styles.imageViewerDetails}>
                {!!imagenActiva.caption && <Text style={styles.imageViewerCaption}>{imagenActiva.caption}</Text>}
                {!!imagenActiva.source && <Text style={styles.imageViewerCaption}>Mensaje compartido por {imagenActiva.source}</Text>}
                <Text style={styles.imageViewerCounter}>{visorImagenes.indice + 1} / {visorImagenes.elementos.length}</Text>
              </View>
            </>
          )}
        </View>
        </GestureHandlerRootView>
      </Modal>
    </SafeAreaView>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#f6f3eb' },
  content: { paddingBottom: 30 },
  authGateScroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  authGate: { marginHorizontal: 22, padding: 24, backgroundColor: '#fffdf8', borderWidth: 1, borderColor: '#e1e2d7' },
  authGateBrand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, marginBottom: 21 },
  logo: { width: 40, height: 38, alignItems: 'center', justifyContent: 'center' },
  logoImage: { width: 40, height: 34 },
  authGateTitle: { color: '#23332d', fontSize: 29, lineHeight: 34, fontFamily: 'serif', textAlign: 'center' },
  authGateDescription: { color: '#6b756d', fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 10 },
  authGuestButton: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 14, backgroundColor: '#496552' },
  authGuestButtonText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  header: { minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, borderBottomWidth: 1, borderBottomColor: '#e3e1d7' },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brand: { color: '#23332d', fontSize: 16, fontFamily: 'serif' },
  brandCaption: { color: '#72796f', fontSize: 8, letterSpacing: 1.6, marginTop: 3 },
  adminEntry: { paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: '#cbd2c8' },
  adminEntryText: { color: '#496552', fontSize: 10, fontWeight: '600' },
  authButtons: { gap: 8, marginTop: 12 },
  authButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fbfaf6' },
  authButtonText: { color: '#34443a', fontSize: 11, fontWeight: '600', flexShrink: 1 },
  reviewProviderButton: { flex: 1, paddingHorizontal: 7 },
  authFootnote: { color: '#858a80', fontSize: 10, lineHeight: 15, marginTop: 14, textAlign: 'center' },
  accountAction: { alignSelf: 'center', padding: 10, marginTop: 7 },
  accountActionText: { color: '#72796f', fontSize: 10, textDecorationLine: 'underline' },
  hero: { paddingHorizontal: 24, paddingTop: 45 },
  kicker: { color: '#496552', fontSize: 9, letterSpacing: 1.6, fontWeight: '600' },
  title: { color: '#23332d', fontSize: 48, lineHeight: 50, fontFamily: 'serif', marginTop: 22 },
  italic: { color: '#496552', fontStyle: 'italic' },
  description: { color: '#6b756d', fontSize: 13, lineHeight: 21, marginTop: 15, maxWidth: 350 },
  heroArt: { height: 260, marginTop: 26, backgroundColor: '#e4e3d4', overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 18 },
  heroArtPhoto: { paddingBottom: 0, borderTopLeftRadius: 130, borderTopRightRadius: 130 },
  sun: { width: 118, height: 118, borderRadius: 59, backgroundColor: '#d7a47c', position: 'absolute', top: 35 },
  stoneBack: { width: 165, height: 54, borderRadius: 80, backgroundColor: '#c4c0ac', position: 'absolute', bottom: 76, transform: [{ rotate: '-5deg' }] },
  stoneFront: { width: 220, height: 68, borderRadius: 100, backgroundColor: '#a9a995', position: 'absolute', bottom: 28, transform: [{ rotate: '4deg' }] },
  artLabel: { color: '#526457', fontSize: 8, letterSpacing: 2 },
  section: { paddingHorizontal: 24, paddingTop: 47 },
  sectionKicker: { color: '#496552', fontSize: 9, fontWeight: '600', letterSpacing: 1.6 },
  sectionTitle: { color: '#23332d', fontSize: 31, lineHeight: 37, fontFamily: 'serif', marginTop: 13, marginBottom: 18 },
  service: { padding: 17, borderWidth: 1, borderColor: '#deded3', marginBottom: 11, backgroundColor: '#f9f7f1' },
  serviceActive: { borderColor: '#496552', backgroundColor: '#eef0e7' },
  serviceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  serviceName: { color: '#23332d', fontSize: 18, fontFamily: 'serif' },
  serviceDuration: { color: '#496552', fontSize: 11, fontWeight: '700' },
  serviceDetail: { color: '#737b72', fontSize: 11, marginTop: 7 },
  price: { color: '#72796f', fontSize: 10, marginTop: 13 },
  priceNote: { color: '#858a80', fontSize: 9, lineHeight: 15 },
  fieldLabel: { color: '#536258', fontSize: 10, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  input: { minHeight: 44, paddingHorizontal: 11, borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fbfaf6', color: '#23332d', fontSize: 12 },
  picker: { minHeight: 44, paddingHorizontal: 11, borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fbfaf6', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerValue: { color: '#23332d', fontSize: 12 },
  pickerPlaceholder: { color: '#8a8e84', fontSize: 12 },
  pickerIcon: { color: '#496552', fontSize: 16 },
  timePickerBackdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(20, 28, 23, 0.48)' },
  timePickerCard: { maxHeight: '85%', padding: 19, backgroundColor: '#f6f3eb' },
  timePickerTitle: { color: '#23332d', fontSize: 22, fontFamily: 'serif' },
  timePickerNote: { color: '#72796f', fontSize: 10, marginTop: 6 },
  timePickerList: { maxHeight: 330, marginTop: 15 },
  timePickerRow: { justifyContent: 'space-between' },
  timeOption: { width: '31%', minHeight: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fbfaf6' },
  timeOptionActive: { borderColor: '#496552', backgroundColor: '#496552' },
  timeOptionText: { color: '#23332d', fontSize: 12 },
  timeOptionTextActive: { color: '#fff' },
  timePickerCancel: { minHeight: 42, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  timePickerCancelText: { color: '#496552', fontSize: 12, fontWeight: '600' },
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#496552', marginTop: 15 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  note: { color: '#878b80', fontSize: 9, textAlign: 'center', marginTop: 10 },
  error: { color: '#a44f3c', fontSize: 11, marginTop: 10 },
  contentStrip: { marginTop: 8 },
  contentCard: { width: 230, marginRight: 12, paddingBottom: 10, backgroundColor: '#fffdf8', borderWidth: 1, borderColor: '#e1e2d7' },
  contentImage: { width: 228, height: 190, backgroundColor: '#e9e9dd' },
  imagenTestimonio: { width: 228, height: 230, backgroundColor: '#f0eee6', resizeMode: 'contain' },
  imageViewer: { flex: 1, backgroundColor: '#101713', alignItems: 'center', justifyContent: 'center' },
  imageViewerBack: { position: 'absolute', top: 48, left: 18, zIndex: 2, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.12)' },
  imageViewerBackText: { color: '#fff', fontSize: 13 },
  imageViewerArrow: { position: 'absolute', top: '50%', zIndex: 2, width: 46, height: 56, marginTop: -28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  imageViewerPrevious: { left: 8 },
  imageViewerNext: { right: 8 },
  imageViewerArrowText: { color: '#fff', fontSize: 40, lineHeight: 44 },
  imageViewerImageStage: { width: '100%', height: '78%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  imageViewerImage: { width: '100%', height: '100%' },
  imageViewerDetails: { position: 'absolute', left: 62, right: 62, bottom: 24, alignItems: 'center', gap: 6 },
  imageViewerCaption: { color: '#fff', fontSize: 11, textAlign: 'center' },
  imageViewerCounter: { color: '#c9d1c5', fontSize: 10 },
  contentCaption: { color: '#45554a', fontSize: 11, marginHorizontal: 10, marginTop: 9 },
  contentSource: { color: '#83897e', fontSize: 9, marginHorizontal: 10, marginTop: 5 },
  ratingPicker: { flexDirection: 'row', gap: 7 },
  ratingStar: { color: '#d0cec3', fontSize: 29 },
  ratingStarSelected: { color: '#ba8056' },
  reviewInput: { minHeight: 92, textAlignVertical: 'top', paddingTop: 11 },
  reviewSignedIn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: '#fffdf8' },
  reviewAccountText: { flex: 1, gap: 3 },
  reviewAccountName: { color: '#506052', fontSize: 11, fontWeight: '600' },
  reviewAccountProvider: { color: '#83897e', fontSize: 9, lineHeight: 14 },
  reviewSignOut: { padding: 6 },
  reviewSignOutText: { color: '#6d786e', fontSize: 9, textDecorationLine: 'underline' },
  reviewLogin: { gap: 8, padding: 10, backgroundColor: '#fffdf8' },
  reviewLoginText: { color: '#657166', fontSize: 10, lineHeight: 15 },
  reviewLoginButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reviewLoginUnavailable: { color: '#83897e', fontSize: 9, lineHeight: 14 },
  reviewTerms: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 16 },
  reviewTermsCheck: { width: 18, height: 18, borderWidth: 1, borderColor: '#9da99c', color: '#496552', textAlign: 'center', fontSize: 13 },
  reviewTermsText: { flex: 1, color: '#657166', fontSize: 9, lineHeight: 15 },
  legalLink: { color: '#496552', textDecorationLine: 'underline' },
  reviewList: { gap: 10, marginTop: 17 },
  reviewCard: { padding: 14, backgroundColor: '#fffdf8', borderWidth: 1, borderColor: '#e5e3d8' },
  reviewStars: { color: '#ba8056', fontSize: 12, letterSpacing: 2 },
  reviewText: { color: '#4c594f', fontSize: 12, lineHeight: 18, marginTop: 8 },
  reviewAuthor: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 },
  reviewName: { color: '#506052', fontSize: 10 },
  address: { marginHorizontal: 24, marginTop: 46, padding: 21, backgroundColor: '#e9e9dd' },
  addressText: { color: '#68736a', fontSize: 12, lineHeight: 20, marginTop: 8 },
  adminPanel: { flex: 1, backgroundColor: '#f6f3eb' },
  adminPanelHeader: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#e3e1d7' },
  adminPanelTitle: { color: '#23332d', fontSize: 17, fontFamily: 'serif' },
  adminPanelClose: { paddingVertical: 8, paddingHorizontal: 10 },
  adminPanelCloseText: { color: '#496552', fontSize: 11, fontWeight: '600' },
  adminWebView: { flex: 1 },
  footer: { color: '#83877d', fontSize: 9, textAlign: 'center', marginTop: 27 },
  privacyNote: { color: '#8a8e84', fontSize: 8, lineHeight: 13, textAlign: 'center', marginHorizontal: 35, marginTop: 8 },
  legalLinks: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 14, marginTop: 8 },
})
