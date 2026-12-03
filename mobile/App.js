import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  Alert,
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
import AsyncStorage from '@react-native-async-storage/async-storage'
import { StatusBar } from 'expo-status-bar'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import * as ExpoLinking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { GestureHandlerRootView, PinchGestureHandler, State } from 'react-native-gesture-handler'
import { WebView } from 'react-native-webview'
import { isAuthConfigured, supabase } from './src/auth'
import { apiImageUrl, apiRequest, trackEvent } from './src/api'

WebBrowser.maybeCompleteAuthSession()

const whatsappNumber = '5491166571262'
const adminUrl = 'https://rociolopezmasajista.netlify.app/admin'
const publicSiteUrl = 'https://rociolopezmasajista.netlify.app'
const authRedirectScheme = 'rocio-masajes'
const reviewTermsVersion = '2026-12-03'
const hiddenReviewsKey = 'rocio-hidden-review-ids'
const timeOptions = Array.from({ length: 29 }, (_, index) => {
  const minutes = 7 * 60 + index * 30
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
})
const categoryLabels = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
}

function getAuthDisplayName(user) {
  const provider = user.app_metadata?.provider || user.identities?.[0]?.provider
  return user.user_metadata?.full_name
    || user.user_metadata?.name
    || user.user_metadata?.preferred_username
    || user.user_metadata?.user_name
    || `Cuenta ${provider === 'google' ? 'Google' : 'Facebook'}`
}

function getAuthProvider(user) {
  const provider = user?.app_metadata?.provider || user?.identities?.[0]?.provider
  return provider === 'google' ? 'Google' : provider === 'facebook' ? 'Facebook' : 'verificada'
}

function ReviewAvatar({ displayName, avatarUrl }) {
  const [imageFailed, setImageFailed] = useState(false)
  if (avatarUrl && !imageFailed) {
    return <Image onError={() => setImageFailed(true)} source={{ uri: avatarUrl }} style={styles.reviewAvatar} />
  }
  return (
    <View style={[styles.reviewAvatar, styles.reviewAvatarFallback]}>
      <Text style={styles.reviewAvatarInitial}>{displayName.trim().charAt(0).toUpperCase() || 'A'}</Text>
    </View>
  )
}

export default function App() {
  const [services, setServices] = useState([])
  const [selected, setSelected] = useState(null)
  const [servicesError, setServicesError] = useState('')
  const [featuredHero, setFeaturedHero] = useState(null)
  const [gallery, setGallery] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [imageViewer, setImageViewer] = useState(null)
  const [reviews, setReviews] = useState([])
  const [contentError, setContentError] = useState('')
  const [name, setName] = useState('')
  const [date, setDate] = useState(null)
  const [time, setTime] = useState(null)
  const [message, setMessage] = useState('')
  const [reviewName, setReviewName] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTermsAccepted, setReviewTermsAccepted] = useState(false)
  const [reviewMessage, setReviewMessage] = useState('')
  const [reviewSending, setReviewSending] = useState(false)
  const [reportingReview, setReportingReview] = useState(null)
  const [reportTarget, setReportTarget] = useState('content')
  const [hiddenReviewIds, setHiddenReviewIds] = useState([])
  const [authUser, setAuthUser] = useState(null)
  const [authMessage, setAuthMessage] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authReady, setAuthReady] = useState(!supabase)
  const [guestAccess, setGuestAccess] = useState(false)
  const imageSwipeStart = useRef(null)
  const imageTouchGesture = useRef({ pinching: false })
  const zoomLevel = useRef(1)
  const baseZoom = useRef(new Animated.Value(1)).current
  const pinchZoom = useRef(new Animated.Value(1)).current
  const imageScale = useMemo(() => Animated.multiply(baseZoom, pinchZoom), [baseZoom, pinchZoom])
  const [timePickerVisible, setTimePickerVisible] = useState(false)
  const [adminPanelVisible, setAdminPanelVisible] = useState(false)

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthMessage(error.message)
          setAuthReady(true)
          return
        }
        setAuthUser(data.session?.user || null)
        setAuthReady(true)
      })
      .catch((error) => {
        if (!active) return
        setAuthMessage(error.message)
        setAuthReady(true)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user || null)
      setAuthReady(true)
      if (session?.user) setGuestAccess(false)
      setAuthMessage('')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(hiddenReviewsKey)
      .then((value) => {
        if (!active || !value) return
        const parsed = JSON.parse(value)
        if (Array.isArray(parsed)) setHiddenReviewIds(parsed.filter(Number.isInteger))
      })
      .catch((error) => console.error('No se pudieron cargar las opiniones ocultas:', error))
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    apiRequest('/api/services')
      .then((items) => {
        if (!active) return
        setServices(items)
        setSelected(items[0] || null)
      })
      .catch((error) => { if (active) setServicesError(error.message) })
    apiRequest('/api/content/featured')
      .then((items) => {
        if (active) setFeaturedHero(items.find((item) => item.category === 'featured-hero') || null)
      })
      .catch((error) => { if (active) setContentError(error.message) })
    apiRequest('/api/content?type=gallery')
      .then((items) => { if (active) setGallery(items) })
      .catch((error) => { if (active) setContentError(error.message) })
    apiRequest('/api/content?type=testimonial')
      .then((items) => { if (active) setTestimonials(items) })
      .catch((error) => { if (active) setContentError(error.message) })
    void trackEvent('page_view')
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    async function loadReviews() {
      try {
        let token
        if (authUser && supabase) {
          const { data, error } = await supabase.auth.getSession()
          if (error) throw error
          token = data.session?.access_token
        }
        const items = await apiRequest('/api/reviews', { token })
        if (active) setReviews(items)
      } catch (error) {
        if (active) setContentError(error.message)
      }
    }
    void loadReviews()
    return () => { active = false }
  }, [authUser])

  useEffect(() => {
    zoomLevel.current = 1
    baseZoom.setValue(1)
    pinchZoom.setValue(1)
    imageTouchGesture.current.pinching = false
    imageSwipeStart.current = null
  }, [baseZoom, pinchZoom, imageViewer?.index])

  function moveImageViewer(direction) {
    setImageViewer((current) => {
      if (!current || current.items.length < 2) return current
      return {
        ...current,
        index: (current.index + direction + current.items.length) % current.items.length,
      }
    })
  }

  function chooseDate() {
    DateTimePickerAndroid.open({
      value: date || new Date(),
      mode: 'date',
      minimumDate: new Date(),
      onChange(event, value) {
        if (event.type === 'set' && value) setDate(value)
      },
    })
  }

  function chooseTime() {
    setTimePickerVisible(true)
  }

  function selectTime(value) {
    const [hours, minutes] = value.split(':').map(Number)
    const selectedTime = new Date(date || new Date())
    selectedTime.setHours(hours, minutes, 0, 0)
    setTime(selectedTime)
    setTimePickerVisible(false)
  }

  async function signInWithProvider(provider) {
    if (!supabase || !isAuthConfigured) {
      setAuthMessage('Falta configurar Supabase Auth y las credenciales públicas de la app para activar el inicio de sesión.')
      return
    }

    setAuthLoading(true)
    setAuthMessage('')
    try {
      const redirectTo = ExpoLinking.createURL('auth/callback', { scheme: authRedirectScheme })
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      })
      if (error) throw error
      if (!data.url) throw new Error('No se pudo iniciar el acceso con ese proveedor.')

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
      if (result.type === 'cancel' || result.type === 'dismiss') {
        setAuthMessage('Inicio de sesión cancelado.')
        return
      }
      if (result.type !== 'success') {
        throw new Error('No se pudo volver a la app después de iniciar sesión.')
      }

      const callback = ExpoLinking.parse(result.url)
      const callbackParams = callback.queryParams || {}
      const providerError = callbackParams.error_description || callbackParams.error
      if (typeof providerError === 'string' && providerError) throw new Error(providerError)

      const codeValue = callbackParams.code
      const code = Array.isArray(codeValue) ? codeValue[0] : codeValue
      if (typeof code !== 'string' || !code) {
        throw new Error('El proveedor no devolvió un código de acceso válido.')
      }
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
      if (exchangeError) throw exchangeError
    } catch (error) {
      setAuthMessage(error.message || 'No se pudo iniciar sesión. Intentá nuevamente.')
    } finally {
      setAuthLoading(false)
    }
  }

  async function signOut() {
    if (!supabase) return
    setAuthMessage('')
    const { error } = await supabase.auth.signOut()
    if (error) setAuthMessage(error.message)
  }

  async function openLegalPage(path) {
    try {
      await Linking.openURL(`${publicSiteUrl}${path}`)
    } catch (error) {
      setAuthMessage('No se pudo abrir la página. Revisá tu conexión e intentá nuevamente.')
    }
  }

  function handlePinchStateChange(event) {
    const { oldState, scale, state } = event.nativeEvent
    if (state === State.ACTIVE) {
      imageTouchGesture.current.pinching = true
      imageSwipeStart.current = null
    }
    if (oldState === State.ACTIVE) {
      zoomLevel.current = Math.min(4, Math.max(1, zoomLevel.current * scale))
      baseZoom.setValue(zoomLevel.current)
      pinchZoom.setValue(1)
      imageTouchGesture.current.pinching = false
    }
  }

  function handleImageTouchStart(event) {
    if (event.nativeEvent.touches?.length > 1 || imageTouchGesture.current.pinching || zoomLevel.current > 1) {
      imageTouchGesture.current.pinching = true
      imageSwipeStart.current = null
      return
    }
    imageSwipeStart.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    }
  }

  function handleImageTouchEnd(event) {
    const touches = event.nativeEvent.touches || []
    if (imageTouchGesture.current.pinching || zoomLevel.current > 1) {
      if (touches.length === 0 && zoomLevel.current <= 1) imageTouchGesture.current.pinching = false
      imageSwipeStart.current = null
      return
    }

    const start = imageSwipeStart.current
    imageSwipeStart.current = null
    if (!start || imageViewer?.items.length < 2) return

    const deltaX = event.nativeEvent.pageX - start.x
    const deltaY = event.nativeEvent.pageY - start.y
    if (Math.abs(deltaX) < 50 || Math.abs(deltaX) <= Math.abs(deltaY)) return
    moveImageViewer(deltaX < 0 ? 1 : -1)
  }

  async function sendRequest() {
    if (!selected || !date || !time) {
      setMessage('Elegí un servicio, un día y un horario.')
      return
    }

    const formattedDate = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(date)
    const formattedTime = new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(time)
    const lines = [
      'Hola Rocío, quisiera consultar por un turno:',
      `• Servicio: ${selected.name} (${selected.durationMinutes} min)`,
      selected.priceArs > 0
        ? `• Precio publicado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(selected.priceArs)}`
        : '• Precio: a confirmar',
      `• Día: ${formattedDate}`,
      `• Horario preferido: ${formattedTime}`,
      name.trim() ? `• Mi nombre: ${name.trim()}` : '',
      '',
      'Entiendo que el turno queda sujeto a confirmación.',
    ].filter(Boolean)
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`
    try {
      setMessage('')
      await Linking.openURL(url)
      void trackEvent('booking_click')
    } catch (error) {
      setMessage('No se pudo abrir WhatsApp. Revisá que esté disponible en el dispositivo.')
    }
  }

  async function submitReview() {
    const cleanComment = reviewComment.trim()
    if (!reviewTermsAccepted) {
      setReviewMessage('Aceptá los términos de opiniones antes de publicar.')
      return
    }
    if (cleanComment.length > 0 && cleanComment.length < 4) {
      setReviewMessage('Si escribís un comentario, debe tener al menos 4 caracteres.')
      return
    }
    setReviewMessage('')
    setReviewSending(true)
    try {
      let accessToken
      if (authUser) {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        accessToken = data.session?.access_token
        if (!accessToken) throw new Error('Tu sesión venció. Volvé a iniciar sesión para publicar con tu perfil.')
      }
      const review = await apiRequest('/api/reviews', {
        method: 'POST',
        token: accessToken,
        body: {
          displayName: authUser ? undefined : reviewName,
          comment: cleanComment,
          rating: reviewRating,
          termsVersion: reviewTermsVersion,
        },
      })
      setReviews((current) => [review, ...current])
      setReviewName('')
      setReviewComment('')
      setReviewRating(5)
      setReviewTermsAccepted(false)
      setReviewMessage(review.notificationSent === false
        ? 'Tu opinión se publicó, pero no se pudo enviar el aviso por email al equipo.'
        : '¡Gracias por compartir tu experiencia!')
      void trackEvent('review_submitted')
    } catch (error) {
      setReviewMessage(error.message)
    } finally {
      setReviewSending(false)
    }
  }

  async function reportReview(review, reason, target) {
    try {
      let token
      if (supabase) {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        token = data.session?.access_token
      }
      await apiRequest(`/api/reviews/${review.id}/report`, {
        method: 'POST',
        token,
        body: { reason, target },
      })
      setReportingReview(null)
      Alert.alert('Denuncia enviada', 'Gracias. Rocío revisará esta opinión.')
    } catch (error) {
      Alert.alert('No se pudo enviar', error.message)
    }
  }

  function promptReviewReport(review) {
    setReportTarget('content')
    setReportingReview(review)
  }

  async function blockReview(review) {
    if (review.isOwn) return
    if (authUser && supabase) {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        const token = data.session?.access_token
        if (!token) throw new Error('Tu sesión venció. Volvé a iniciar sesión.')
        await apiRequest(`/api/reviews/${review.id}/block`, { method: 'POST', token })
        setReviews(await apiRequest('/api/reviews', { token }))
      } catch (error) {
        Alert.alert('No se pudo bloquear', error.message)
      }
      return
    }

    const updated = [...new Set([...hiddenReviewIds, review.id])]
    try {
      await AsyncStorage.setItem(hiddenReviewsKey, JSON.stringify(updated))
      setHiddenReviewIds(updated)
    } catch (error) {
      Alert.alert('No se pudo ocultar', 'Intentá nuevamente más tarde.')
    }
  }

  const activeImage = imageViewer?.items[imageViewer.index] || null
  const authDisplayName = authUser ? getAuthDisplayName(authUser) : ''
  const authAvatarUrl = authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || ''
  const showAuthGate = !authUser && !guestAccess
  const selectedTimeLabel = time
    ? `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`
    : null

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
    <SafeAreaView style={styles.safe}>
      <StatusBar style={imageViewer ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={showAuthGate ? styles.authGateScroll : styles.content}>
        {showAuthGate ? (
          <View style={styles.authGate}>
            <View style={styles.authGateBrand}>
              <View accessibilityLabel="Rocío López" style={styles.logo}>
                <Image resizeMode="contain" source={require('./assets/rocio-emblem.png')} style={styles.logoImage} />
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
            {!authReady ? (
              <Text style={styles.authFootnote}>Preparando tu espacio…</Text>
            ) : (
              <>
                <View style={styles.authButtons}>
                  <Pressable
                    accessibilityLabel="Continuar con Google"
                    accessibilityRole="button"
                    disabled={authLoading}
                    onPress={() => signInWithProvider('google')}
                    style={[styles.authButton, authLoading && styles.buttonDisabled]}
                  >
                    <Text style={styles.googleMark}>G</Text>
                    <Text style={styles.authButtonText}>{authLoading ? 'Conectando…' : 'Continuar con Google'}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Continuar con Facebook"
                    accessibilityRole="button"
                    disabled={authLoading}
                    onPress={() => signInWithProvider('facebook')}
                    style={[styles.authButton, authLoading && styles.buttonDisabled]}
                  >
                    <Text style={styles.facebookMark}>f</Text>
                    <Text style={styles.authButtonText}>{authLoading ? 'Conectando…' : 'Continuar con Facebook'}</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setGuestAccess(true)
                    setAuthMessage('')
                  }}
                  style={styles.authGuestButton}
                >
                  <Text style={styles.authGuestButtonText}>Continuar sin iniciar sesión</Text>
                </Pressable>
              </>
            )}
            {!!authMessage && <Text accessibilityRole="alert" style={styles.error}>{authMessage}</Text>}
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.brandLockup}>
                <View accessibilityLabel="Rocío López" style={styles.logo}>
                  <Image resizeMode="contain" source={require('./assets/rocio-emblem.png')} style={styles.logoImage} />
                </View>
                <View>
                  <Text style={styles.brand}>Rocío López</Text>
                  <Text style={styles.brandCaption}>MASAJES & BIENESTAR</Text>
                </View>
              </View>
              <Pressable
                accessibilityLabel="Abrir administración"
                accessibilityRole="button"
                onPress={() => setAdminPanelVisible(true)}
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
          {featuredHero ? (
            <Image
              accessibilityLabel={featuredHero.caption || 'Foto principal de Rocío López Masajes'}
              resizeMode="cover"
              source={{ uri: apiImageUrl(featuredHero.imageUrl) }}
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
          {!!servicesError && <Text accessibilityRole="alert" style={styles.error}>{servicesError}</Text>}
          {services.map((service) => {
            const active = selected?.id === service.id
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={service.id}
                onPress={() => setSelected(service)}
                style={[styles.service, active && styles.serviceActive]}
              >
                <View style={styles.serviceHeader}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceDuration}>{service.durationMinutes} min</Text>
                </View>
                <Text style={styles.serviceDetail}>{service.description}</Text>
                <Text style={styles.price}>{service.priceArs > 0
                  ? new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(service.priceArs)
                  : 'Precio a consultar'}</Text>
              </Pressable>
            )
          })}
          {!servicesError && services.length === 0 && <Text style={styles.priceNote}>Cargando servicios…</Text>}
          <Text style={styles.priceNote}>El valor se confirma por WhatsApp si todavía no fue publicado.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>PEDÍ TU TURNO</Text>
          <Text style={styles.sectionTitle}>¿Cuándo te gustaría venir?</Text>
          <Text style={styles.fieldLabel}>Día que preferís</Text>
          <Pressable accessibilityLabel="Elegir día" accessibilityRole="button" onPress={chooseDate} style={styles.picker}>
            <Text style={date ? styles.pickerValue : styles.pickerPlaceholder}>
              {date ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(date) : 'Elegí una fecha'}
            </Text>
            <Text style={styles.pickerIcon}>▦</Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Horario preferido</Text>
          <Pressable accessibilityLabel="Elegir horario" accessibilityRole="button" onPress={chooseTime} style={styles.picker}>
            <Text style={time ? styles.pickerValue : styles.pickerPlaceholder}>
              {time
                ? new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(time)
                : 'Elegí un horario'}
            </Text>
            <Text style={styles.pickerIcon}>◷</Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Tu nombre (opcional)</Text>
          <TextInput
            accessibilityLabel="Tu nombre, opcional"
            autoComplete="name"
            onChangeText={setName}
            placeholder="¿Cómo te llamás?"
            placeholderTextColor="#8a8e84"
            style={styles.input}
            value={name}
          />
          {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
          <Pressable accessibilityRole="button" disabled={!selected} onPress={sendRequest} style={[styles.button, !selected && styles.buttonDisabled]}>
            <Text style={styles.buttonText}>{selected ? 'Pedir turno por WhatsApp ↗' : 'Cargando servicios…'}</Text>
          </Pressable>
          <Text style={styles.note}>Enviar la consulta no confirma una reserva.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>EL ESPACIO Y SU HISTORIA</Text>
          <Text style={styles.sectionTitle}>Un poquito <Text style={styles.italic}>de este lugar.</Text></Text>
          {!!contentError && <Text accessibilityRole="alert" style={styles.error}>{contentError}</Text>}
          {gallery.length > 0 ? (
            <FlatList
              data={gallery}
              horizontal
              initialNumToRender={3}
              keyExtractor={(item) => String(item.id)}
              maxToRenderPerBatch={3}
              nestedScrollEnabled
              removeClippedSubviews
              showsHorizontalScrollIndicator={false}
              style={styles.contentStrip}
              windowSize={3}
              renderItem={({ item, index }) => (
                <View key={item.id} style={styles.contentCard}>
                  <Pressable
                    accessibilityHint="Abre la foto en pantalla completa"
                    accessibilityLabel={`Ampliar foto ${index + 1}`}
                    accessibilityRole="button"
                    onPress={() => setImageViewer({ items: gallery, index })}
                  >
                    <Image accessibilityLabel={item.caption || 'Foto de la galería'} source={{ uri: apiImageUrl(item.imageUrl) }} style={styles.contentImage} />
                  </Pressable>
                  {!!item.caption && <Text style={styles.contentCaption}>{item.caption}</Text>}
                  <Text style={styles.contentSource}>{categoryLabels[item.category] || categoryLabels.general}</Text>
                </View>
              )}
            />
          ) : !contentError && <Text style={styles.priceNote}>Las fotos del gabinete, las sesiones y la formación aparecerán acá.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>PALABRAS QUE ACOMPAÑAN</Text>
          <Text style={styles.sectionTitle}>Experiencias de quienes <Text style={styles.italic}>ya pasaron.</Text></Text>
          {testimonials.length > 0 ? (
            <FlatList
              data={testimonials}
              horizontal
              initialNumToRender={3}
              keyExtractor={(item) => String(item.id)}
              maxToRenderPerBatch={3}
              nestedScrollEnabled
              removeClippedSubviews
              showsHorizontalScrollIndicator={false}
              style={styles.contentStrip}
              windowSize={3}
              renderItem={({ item, index }) => (
                <View key={item.id} style={styles.contentCard}>
                  <Pressable
                    accessibilityHint="Abre la imagen en pantalla completa"
                    accessibilityLabel={`Ampliar testimonio ${index + 1}`}
                    accessibilityRole="button"
                    onPress={() => setImageViewer({ items: testimonials, index })}
                  >
                    <Image accessibilityLabel={item.caption || 'Captura de un mensaje de experiencia'} source={{ uri: apiImageUrl(item.imageUrl) }} style={styles.testimonialImage} />
                  </Pressable>
                  {!!item.caption && <Text style={styles.contentCaption}>{item.caption}</Text>}
                  {!!item.source && <Text style={styles.contentSource}>Mensaje compartido por {item.source}</Text>}
                </View>
              )}
            />
          ) : !contentError && <Text style={styles.priceNote}>Los mensajes antiguos se mostrarán acá, separados de las opiniones con estrellas.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>OPINIONES CON ESTRELLAS</Text>
          <Text style={styles.sectionTitle}>Contanos cómo <Text style={styles.italic}>te sentiste.</Text></Text>
          <Text style={styles.fieldLabel}>Tu calificación</Text>
          <View style={styles.ratingPicker}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                accessibilityLabel={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`}
                accessibilityRole="button"
                accessibilityState={{ selected: reviewRating === value }}
                key={value}
                onPress={() => setReviewRating(value)}
              >
                <Text style={[styles.ratingStar, value <= reviewRating && styles.ratingStarSelected]}>★</Text>
              </Pressable>
            ))}
          </View>
          {authUser ? (
            <View style={styles.reviewSignedIn}>
              <ReviewAvatar avatarUrl={authAvatarUrl} displayName={authDisplayName} />
              <View style={styles.reviewAccountText}>
                <Text style={styles.reviewAccountName}>{authDisplayName}</Text>
                <Text style={styles.reviewAccountProvider}>Se publicará con tu cuenta de {getAuthProvider(authUser)}.</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={signOut} style={styles.reviewSignOut}>
                <Text style={styles.reviewSignOutText}>Salir</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.reviewLogin}>
                <Text style={styles.reviewLoginText}>Iniciá sesión para mostrar tu nombre y foto, o seguí como invitado.</Text>
                {supabase ? (
                  <View style={styles.reviewLoginButtons}>
                    <Pressable accessibilityRole="button" disabled={authLoading} onPress={() => signInWithProvider('google')} style={styles.authButton}>
                      <Text style={styles.googleMark}>G</Text>
                      <Text style={styles.authButtonText}>Google</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" disabled={authLoading} onPress={() => signInWithProvider('facebook')} style={styles.authButton}>
                      <Text style={styles.facebookMark}>f</Text>
                      <Text style={styles.authButtonText}>Facebook</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={styles.reviewLoginUnavailable}>El inicio social no está configurado; podés publicar como invitado.</Text>
                )}
              </View>
              <Text style={styles.fieldLabel}>Tu nombre (opcional)</Text>
              <TextInput
                autoComplete="name"
                onChangeText={setReviewName}
                placeholder="Podés dejarlo en blanco"
                placeholderTextColor="#8a8e84"
                style={styles.input}
                value={reviewName}
              />
            </>
          )}
          <Text style={styles.fieldLabel}>Tu comentario (opcional)</Text>
          <TextInput maxLength={1200} multiline onChangeText={setReviewComment} placeholder="Contanos tu experiencia" placeholderTextColor="#8a8e84" style={[styles.input, styles.reviewInput]} value={reviewComment} />
          {!!reviewMessage && <Text accessibilityRole="alert" style={styles.error}>{reviewMessage}</Text>}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: reviewTermsAccepted }}
            onPress={() => setReviewTermsAccepted((accepted) => !accepted)}
            style={styles.reviewTerms}
          >
            <Text style={styles.reviewTermsCheck}>{reviewTermsAccepted ? '✓' : ''}</Text>
            <Text style={styles.reviewTermsText}>
              Acepto los <Text onPress={() => { void openLegalPage('/terminos') }} style={styles.legalLink}>términos de opiniones</Text>. Mi opinión será pública y el equipo recibirá un aviso por email con su contenido. <Text onPress={() => { void openLegalPage('/privacidad') }} style={styles.legalLink}>Privacidad</Text>.
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={reviewSending || !reviewTermsAccepted} onPress={submitReview} style={[styles.button, (reviewSending || !reviewTermsAccepted) && styles.buttonDisabled]}>
            <Text style={styles.buttonText}>{reviewSending ? 'Enviando…' : 'Publicar opinión'}</Text>
          </Pressable>
          <View style={styles.reviewList}>
            {reviews.filter((review) => !hiddenReviewIds.includes(review.id)).map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <Text style={styles.reviewStars}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</Text>
                {!!review.comment && <Text style={styles.reviewText}>{review.comment}</Text>}
                <View style={styles.reviewAuthor}>
                  <ReviewAvatar avatarUrl={review.avatarUrl} displayName={review.displayName || 'Anónimo'} />
                  <View style={styles.reviewAccountText}>
                    <Text style={styles.reviewName}>{review.displayName || 'Anónimo'}</Text>
                    {review.authenticatedAccount && <Text style={styles.reviewAccountProvider}>Cuenta de {review.authProvider === 'google' ? 'Google' : review.authProvider === 'facebook' ? 'Facebook' : 'usuario verificado'}</Text>}
                  </View>
                </View>
                {!review.isOwn && (
                  <View style={styles.reviewTools}>
                    <Pressable accessibilityRole="button" onPress={() => promptReviewReport(review)} style={styles.reviewToolButton}>
                      <Text style={styles.reviewToolText}>Denunciar</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" onPress={() => { void blockReview(review) }} style={styles.reviewToolButton}>
                      <Text style={styles.reviewToolText}>
                        {authUser && review.authorLinked ? 'Bloquear autor' : 'Ocultar opinión'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
            {reviews.filter((review) => !hiddenReviewIds.includes(review.id)).length === 0 && !contentError && <Text style={styles.priceNote}>Todavía no hay opiniones publicadas.</Text>}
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
          <Text onPress={() => { void openLegalPage('/privacidad') }} style={styles.legalLink}>Privacidad</Text>
          <Text onPress={() => { void openLegalPage('/terminos') }} style={styles.legalLink}>Términos</Text>
          <Text onPress={() => { void openLegalPage('/eliminar-cuenta') }} style={styles.legalLink}>Eliminar cuenta</Text>
        </View>
        {!!authMessage && <Text accessibilityRole="alert" style={styles.error}>{authMessage}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={authLoading}
          onPress={authUser ? signOut : () => setGuestAccess(false)}
          style={styles.accountAction}
        >
          <Text style={styles.accountActionText}>{authUser ? 'Cerrar sesión' : 'Iniciar sesión'}</Text>
        </Pressable>
          </>
        )}
      </ScrollView>
      <Modal
        animationType="slide"
        onRequestClose={() => setAdminPanelVisible(false)}
        visible={adminPanelVisible}
      >
        <SafeAreaView style={styles.adminPanel}>
          <View style={styles.adminPanelHeader}>
            <Text style={styles.adminPanelTitle}>Administración</Text>
            <Pressable
              accessibilityLabel="Cerrar administración"
              accessibilityRole="button"
              onPress={() => setAdminPanelVisible(false)}
              style={styles.adminPanelClose}
            >
              <Text style={styles.adminPanelCloseText}>Cerrar</Text>
            </Pressable>
          </View>
          <WebView
            domStorageEnabled
            javaScriptEnabled
            source={{ uri: adminUrl }}
            style={styles.adminWebView}
          />
        </SafeAreaView>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setReportingReview(null)}
        transparent
        visible={Boolean(reportingReview)}
      >
        <View style={styles.timePickerBackdrop}>
          <View style={styles.reportDialog}>
            <Text style={styles.timePickerTitle}>Reportar opinión</Text>
            <Text style={styles.timePickerNote}>Elegí el motivo que mejor describe el problema.</Text>
            {reportingReview?.authorLinked && (
              <View style={styles.reportTargets}>
                {[
                  ['content', 'Contenido'],
                  ['user', 'Autor'],
                ].map(([target, label]) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: reportTarget === target }}
                    key={target}
                    onPress={() => setReportTarget(target)}
                    style={[styles.reportTarget, reportTarget === target && styles.reportTargetActive]}
                  >
                    <Text style={styles.timeOptionText}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {[
              ['privacy', 'Datos personales'],
              ['harassment', 'Acoso o contenido ofensivo'],
              ['spam', 'Spam'],
              ['other', 'Otro motivo'],
            ].map(([reason, label]) => (
              <Pressable
                accessibilityRole="button"
                key={reason}
                onPress={() => { void reportReview(reportingReview, reason, reportTarget) }}
                style={styles.reportOption}
              >
                <Text style={styles.timeOptionText}>{label}</Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => setReportingReview(null)} style={styles.timePickerCancel}>
              <Text style={styles.timePickerCancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setTimePickerVisible(false)}
        transparent
        visible={timePickerVisible}
      >
        <View style={styles.timePickerBackdrop}>
          <View style={styles.timePickerCard}>
            <Text style={styles.timePickerTitle}>Elegí un horario</Text>
            <Text style={styles.timePickerNote}>Disponible de 07:00 a 21:00, cada 30 minutos.</Text>
            <FlatList
              columnWrapperStyle={styles.timePickerRow}
              data={timeOptions}
              keyExtractor={(item) => item}
              numColumns={3}
              style={styles.timePickerList}
              renderItem={({ item }) => {
                const active = selectedTimeLabel === item
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => selectTime(item)}
                    style={[styles.timeOption, active && styles.timeOptionActive]}
                  >
                    <Text style={[styles.timeOptionText, active && styles.timeOptionTextActive]}>{item}</Text>
                  </Pressable>
                )
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setTimePickerVisible(false)}
              style={styles.timePickerCancel}
            >
              <Text style={styles.timePickerCancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        onRequestClose={() => setImageViewer(null)}
        statusBarTranslucent
        visible={Boolean(activeImage)}
      >
        <GestureHandlerRootView style={styles.gestureRoot}>
        <View accessibilityViewIsModal style={styles.imageViewer}>
          <Pressable
            accessibilityLabel="Volver a la página"
            accessibilityRole="button"
            onPress={() => setImageViewer(null)}
            style={styles.imageViewerBack}
          >
            <Text style={styles.imageViewerBackText}>← Volver</Text>
          </Pressable>
          {imageViewer?.items.length > 1 && (
            <>
              <Pressable
                accessibilityLabel="Imagen anterior"
                accessibilityRole="button"
                onPress={() => moveImageViewer(-1)}
                style={[styles.imageViewerArrow, styles.imageViewerPrevious]}
              >
                <Text style={styles.imageViewerArrowText}>‹</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Imagen siguiente"
                accessibilityRole="button"
                onPress={() => moveImageViewer(1)}
                style={[styles.imageViewerArrow, styles.imageViewerNext]}
              >
                <Text style={styles.imageViewerArrowText}>›</Text>
              </Pressable>
            </>
          )}
          {activeImage && (
            <>
              <PinchGestureHandler
                onGestureEvent={Animated.event(
                  [{ nativeEvent: { scale: pinchZoom } }],
                  { useNativeDriver: true },
                )}
                onHandlerStateChange={handlePinchStateChange}
              >
                <Animated.View style={styles.imageViewerImageStage}>
                  <Animated.Image
                    accessibilityLabel={activeImage.caption || 'Imagen ampliada'}
                    accessibilityHint="Pellizca para ampliar y desliza horizontalmente para cambiar de foto"
                    onTouchStart={handleImageTouchStart}
                    onTouchEnd={handleImageTouchEnd}
                    resizeMode="contain"
                    source={{ uri: apiImageUrl(activeImage.imageUrl) }}
                    style={[styles.imageViewerImage, { transform: [{ scale: imageScale }] }]}
                  />
                </Animated.View>
              </PinchGestureHandler>
              <View style={styles.imageViewerDetails}>
                {!!activeImage.caption && <Text style={styles.imageViewerCaption}>{activeImage.caption}</Text>}
                {!!activeImage.source && <Text style={styles.imageViewerCaption}>Mensaje compartido por {activeImage.source}</Text>}
                <Text style={styles.imageViewerCounter}>{imageViewer.index + 1} / {imageViewer.items.length}</Text>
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
  authButtonText: { color: '#34443a', fontSize: 11, fontWeight: '600' },
  googleMark: { color: '#4285f4', fontSize: 17, fontWeight: '700' },
  facebookMark: { color: '#1877f2', fontSize: 19, fontWeight: '700' },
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
  testimonialImage: { width: 228, height: 230, backgroundColor: '#f0eee6', resizeMode: 'contain' },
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
  reviewAvatar: { width: 36, height: 36, borderRadius: 18 },
  reviewAvatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#e9e9dd' },
  reviewAvatarInitial: { color: '#496552', fontSize: 15, fontWeight: '600' },
  reviewAccountText: { flex: 1, gap: 3 },
  reviewAccountName: { color: '#506052', fontSize: 11, fontWeight: '600' },
  reviewAccountProvider: { color: '#83897e', fontSize: 9, lineHeight: 14 },
  reviewSignOut: { padding: 6 },
  reviewSignOutText: { color: '#6d786e', fontSize: 9, textDecorationLine: 'underline' },
  reviewLogin: { gap: 8, padding: 10, backgroundColor: '#fffdf8' },
  reviewLoginText: { color: '#657166', fontSize: 10, lineHeight: 15 },
  reviewLoginButtons: { flexDirection: 'row', gap: 8 },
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
  reviewTools: { flexDirection: 'row', gap: 16, marginTop: 12 },
  reviewToolButton: { paddingVertical: 5 },
  reviewToolText: { color: '#68756b', fontSize: 9, textDecorationLine: 'underline' },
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
  reportDialog: { width: '100%', maxWidth: 400, padding: 20, backgroundColor: '#f6f3eb' },
  reportTargets: { flexDirection: 'row', gap: 8, marginTop: 12 },
  reportTarget: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fffdf8' },
  reportTargetActive: { borderColor: '#496552', backgroundColor: '#e9e9dd' },
  reportOption: { minHeight: 42, justifyContent: 'center', marginTop: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: '#d6d9cd', backgroundColor: '#fffdf8' },
})
