import { useEffect, useState } from 'react'
import {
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
import { apiImageUrl, apiRequest, trackEvent } from './src/api'

const whatsappNumber = '5491166571262'
const categoryLabels = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
}

export default function App() {
  const [services, setServices] = useState([])
  const [selected, setSelected] = useState(null)
  const [servicesError, setServicesError] = useState('')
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
  const [reviewMessage, setReviewMessage] = useState('')
  const [reviewSending, setReviewSending] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest('/api/services')
      .then((items) => {
        if (!active) return
        setServices(items)
        setSelected(items[0] || null)
      })
      .catch((error) => { if (active) setServicesError(error.message) })
    apiRequest('/api/reviews')
      .then((items) => { if (active) setReviews(items) })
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
    DateTimePickerAndroid.open({
      value: time || new Date(),
      mode: 'time',
      is24Hour: true,
      onChange(event, value) {
        if (event.type === 'set' && value) setTime(value)
      },
    })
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
      const supported = await Linking.canOpenURL(url)
      if (!supported) {
        setMessage('No se pudo abrir WhatsApp en este dispositivo.')
        return
      }
      setMessage('')
      await Linking.openURL(url)
      void trackEvent('booking_click')
    } catch (error) {
      setMessage('No se pudo abrir WhatsApp. Revisá que esté disponible en el dispositivo.')
    }
  }

  async function submitReview() {
    const cleanComment = reviewComment.trim()
    if (cleanComment.length < 4) {
      setReviewMessage('Escribí un comentario de al menos 4 caracteres.')
      return
    }
    setReviewMessage('')
    setReviewSending(true)
    try {
      const review = await apiRequest('/api/reviews', {
        method: 'POST',
        body: { displayName: reviewName, comment: cleanComment, rating: reviewRating },
      })
      setReviews((current) => [review, ...current])
      setReviewName('')
      setReviewComment('')
      setReviewRating(5)
      setReviewMessage('¡Gracias por compartir tu experiencia!')
      void trackEvent('review_submitted')
    } catch (error) {
      setReviewMessage(error.message)
    } finally {
      setReviewSending(false)
    }
  }

  const activeImage = imageViewer?.items[imageViewer.index] || null

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style={imageViewer ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoText}>R</Text></View>
          <View>
            <Text style={styles.brand}>Rocío López</Text>
            <Text style={styles.brandCaption}>MASAJES & BIENESTAR</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.kicker}>GRAND BOURG · BUENOS AIRES</Text>
          <Text style={styles.title}>Un espacio para{'\n'}<Text style={styles.italic}>volver a vos.</Text></Text>
          <Text style={styles.description}>
            Aflojá las tensiones, bajá el ritmo y regalate un momento de cuidado.
          </Text>
          <View style={styles.heroArt}>
            <View style={styles.sun} />
            <View style={styles.stoneBack} />
            <View style={styles.stoneFront} />
            <Text style={styles.artLabel}>RESPIRÁ · SOLTÁ · DESCANSÁ</Text>
          </View>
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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.contentStrip}>
              {gallery.map((item, index) => (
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
              ))}
            </ScrollView>
          ) : !contentError && <Text style={styles.priceNote}>Las fotos del gabinete, las sesiones y la formación aparecerán acá.</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionKicker}>PALABRAS QUE ACOMPAÑAN</Text>
          <Text style={styles.sectionTitle}>Experiencias de quienes <Text style={styles.italic}>ya pasaron.</Text></Text>
          {testimonials.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.contentStrip}>
              {testimonials.map((item, index) => (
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
              ))}
            </ScrollView>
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
          <Text style={styles.fieldLabel}>Tu nombre (opcional)</Text>
          <TextInput autoComplete="name" onChangeText={setReviewName} placeholder="Podés dejarlo en blanco" placeholderTextColor="#8a8e84" style={styles.input} value={reviewName} />
          <Text style={styles.fieldLabel}>Tu comentario</Text>
          <TextInput maxLength={1200} multiline onChangeText={setReviewComment} placeholder="Contanos tu experiencia" placeholderTextColor="#8a8e84" style={[styles.input, styles.reviewInput]} value={reviewComment} />
          {!!reviewMessage && <Text accessibilityRole="alert" style={styles.error}>{reviewMessage}</Text>}
          <Pressable accessibilityRole="button" disabled={reviewSending} onPress={submitReview} style={[styles.button, reviewSending && styles.buttonDisabled]}>
            <Text style={styles.buttonText}>{reviewSending ? 'Enviando…' : 'Publicar opinión'}</Text>
          </Pressable>
          <Text style={styles.note}>La opinión se publica al enviarla. El nombre es opcional y el comentario será público.</Text>
          <View style={styles.reviewList}>
            {reviews.map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <Text style={styles.reviewStars}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</Text>
                <Text style={styles.reviewText}>{review.comment}</Text>
                <Text style={styles.reviewName}>{review.displayName || 'Anónimo'}</Text>
              </View>
            ))}
            {reviews.length === 0 && !contentError && <Text style={styles.priceNote}>Todavía no hay opiniones publicadas.</Text>}
          </View>
        </View>

        <View style={styles.address}>
          <Text style={styles.sectionKicker}>EL ESPACIO</Text>
          <Text style={styles.sectionTitle}>Un lugar cálido.{'\n'}<Text style={styles.italic}>Tu momento.</Text></Text>
          <Text style={styles.addressText}>Felipe Lavallol 375{'\n'}Grand Bourg · Malvinas Argentinas</Text>
        </View>
        <Text style={styles.footer}>© Rocío López · Masajes & Bienestar</Text>
        <Text style={styles.privacyNote}>Medimos actividad con conteos agregados, sin guardar IP ni identificar visitantes.</Text>
      </ScrollView>
      <Modal
        animationType="fade"
        onRequestClose={() => setImageViewer(null)}
        statusBarTranslucent
        visible={Boolean(activeImage)}
      >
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
              <Image
                accessibilityLabel={activeImage.caption || 'Imagen ampliada'}
                resizeMode="contain"
                source={{ uri: apiImageUrl(activeImage.imageUrl) }}
                style={styles.imageViewerImage}
              />
              <View style={styles.imageViewerDetails}>
                {!!activeImage.caption && <Text style={styles.imageViewerCaption}>{activeImage.caption}</Text>}
                {!!activeImage.source && <Text style={styles.imageViewerCaption}>Mensaje compartido por {activeImage.source}</Text>}
                <Text style={styles.imageViewerCounter}>{imageViewer.index + 1} / {imageViewer.items.length}</Text>
              </View>
            </>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f6f3eb' },
  content: { paddingBottom: 30 },
  header: { minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, gap: 11, borderBottomWidth: 1, borderBottomColor: '#e3e1d7' },
  logo: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#496552', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#496552', fontSize: 23, fontFamily: 'serif' },
  brand: { color: '#23332d', fontSize: 16, fontFamily: 'serif' },
  brandCaption: { color: '#72796f', fontSize: 8, letterSpacing: 1.6, marginTop: 3 },
  hero: { paddingHorizontal: 24, paddingTop: 45 },
  kicker: { color: '#496552', fontSize: 9, letterSpacing: 1.6, fontWeight: '600' },
  title: { color: '#23332d', fontSize: 48, lineHeight: 50, fontFamily: 'serif', marginTop: 22 },
  italic: { color: '#496552', fontStyle: 'italic' },
  description: { color: '#6b756d', fontSize: 13, lineHeight: 21, marginTop: 15, maxWidth: 350 },
  heroArt: { height: 260, marginTop: 26, backgroundColor: '#e4e3d4', overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 18 },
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
  imageViewerImage: { width: '100%', height: '78%' },
  imageViewerDetails: { position: 'absolute', left: 62, right: 62, bottom: 24, alignItems: 'center', gap: 6 },
  imageViewerCaption: { color: '#fff', fontSize: 11, textAlign: 'center' },
  imageViewerCounter: { color: '#c9d1c5', fontSize: 10 },
  contentCaption: { color: '#45554a', fontSize: 11, marginHorizontal: 10, marginTop: 9 },
  contentSource: { color: '#83897e', fontSize: 9, marginHorizontal: 10, marginTop: 5 },
  ratingPicker: { flexDirection: 'row', gap: 7 },
  ratingStar: { color: '#d0cec3', fontSize: 29 },
  ratingStarSelected: { color: '#ba8056' },
  reviewInput: { minHeight: 92, textAlignVertical: 'top', paddingTop: 11 },
  reviewList: { gap: 10, marginTop: 17 },
  reviewCard: { padding: 14, backgroundColor: '#fffdf8', borderWidth: 1, borderColor: '#e5e3d8' },
  reviewStars: { color: '#ba8056', fontSize: 12, letterSpacing: 2 },
  reviewText: { color: '#4c594f', fontSize: 12, lineHeight: 18, marginTop: 8 },
  reviewName: { color: '#83897e', fontSize: 9, marginTop: 8 },
  address: { marginHorizontal: 24, marginTop: 46, padding: 21, backgroundColor: '#e9e9dd' },
  addressText: { color: '#68736a', fontSize: 12, lineHeight: 20, marginTop: 8 },
  footer: { color: '#83877d', fontSize: 9, textAlign: 'center', marginTop: 27 },
  privacyNote: { color: '#8a8e84', fontSize: 8, lineHeight: 13, textAlign: 'center', marginHorizontal: 35, marginTop: 8 },
})
