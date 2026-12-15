import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, FlatList, Image, Modal, Pressable, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView, PinchGestureHandler, State } from 'react-native-gesture-handler'
import { urlImagenApi, solicitarApi } from '../api/client'
import { estilosInicio } from '../theme/estilosInicio'

const etiquetasCategorias = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
}

function useContenido(tipo) {
  const [elementos, setElementos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    solicitarApi(`/api/contenido?type=${encodeURIComponent(tipo)}`)
      .then((resultado) => { if (activo) setElementos(resultado) })
      .catch((errorSolicitud) => { if (activo) setError(errorSolicitud.message) })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [tipo])

  return { elementos, cargando, error }
}

function SeccionGaleria({ elementos, cargando, error, onAbrirVisor }) {
  return (
    <View style={estilosInicio.section}>
      <Text style={estilosInicio.sectionKicker}>EL ESPACIO Y SU HISTORIA</Text>
      <Text style={estilosInicio.sectionTitle}>Un poquito <Text style={estilosInicio.italic}>de este lugar.</Text></Text>
      {!!error && <Text accessibilityRole="alert" style={estilosInicio.error}>No se pudo cargar la galería.</Text>}
      {elementos.length > 0 ? (
        <FlatList
          data={elementos}
          horizontal
          initialNumToRender={3}
          keyExtractor={(elemento) => String(elemento.id)}
          maxToRenderPerBatch={3}
          nestedScrollEnabled
          removeClippedSubviews
          showsHorizontalScrollIndicator={false}
          style={estilosInicio.contentStrip}
          windowSize={3}
          renderItem={({ item: elemento, index: indice }) => (
            <View style={estilosInicio.contentCard}>
              <Pressable
                accessibilityHint="Abre la foto en pantalla completa"
                accessibilityLabel={`Ampliar foto ${indice + 1}`}
                accessibilityRole="button"
                onPress={() => onAbrirVisor(elementos, indice)}
              >
                <Image accessibilityLabel={elemento.caption || 'Foto de la galería'} source={{ uri: urlImagenApi(elemento.imageUrl) }} style={estilosInicio.contentImage} />
              </Pressable>
              {!!elemento.caption && <Text style={estilosInicio.contentCaption}>{elemento.caption}</Text>}
              <Text style={estilosInicio.contentSource}>{etiquetasCategorias[elemento.category] || etiquetasCategorias.general}</Text>
            </View>
          )}
        />
      ) : cargando ? (
        <Text style={estilosInicio.priceNote}>Cargando contenido…</Text>
      ) : !error && (
        <Text style={estilosInicio.priceNote}>Las fotos del gabinete, las sesiones y la formación aparecerán acá.</Text>
      )}
    </View>
  )
}

function SeccionTestimonios({ elementos, cargando, error, onAbrirVisor }) {
  return (
    <View style={estilosInicio.section}>
      <Text style={estilosInicio.sectionKicker}>PALABRAS QUE ACOMPAÑAN</Text>
      <Text style={estilosInicio.sectionTitle}>Experiencias de quienes <Text style={estilosInicio.italic}>ya pasaron.</Text></Text>
      {!!error && <Text accessibilityRole="alert" style={estilosInicio.error}>No se pudieron cargar los testimonios.</Text>}
      {elementos.length > 0 ? (
        <FlatList
          data={elementos}
          horizontal
          initialNumToRender={3}
          keyExtractor={(elemento) => String(elemento.id)}
          maxToRenderPerBatch={3}
          nestedScrollEnabled
          removeClippedSubviews
          showsHorizontalScrollIndicator={false}
          style={estilosInicio.contentStrip}
          windowSize={3}
          renderItem={({ item: elemento, index: indice }) => (
            <View style={estilosInicio.contentCard}>
              <Pressable
                accessibilityHint="Abre la imagen en pantalla completa"
                accessibilityLabel={`Ampliar testimonio ${indice + 1}`}
                accessibilityRole="button"
                onPress={() => onAbrirVisor(elementos, indice)}
              >
                <Image accessibilityLabel={elemento.caption || 'Captura de un mensaje de experiencia'} source={{ uri: urlImagenApi(elemento.imageUrl) }} style={estilosInicio.imagenTestimonio} />
              </Pressable>
              {!!elemento.caption && <Text style={estilosInicio.contentCaption}>{elemento.caption}</Text>}
              {!!elemento.source && <Text style={estilosInicio.contentSource}>Mensaje compartido por {elemento.source}</Text>}
            </View>
          )}
        />
      ) : cargando ? (
        <Text style={estilosInicio.priceNote}>Cargando contenido…</Text>
      ) : !error && (
        <Text style={estilosInicio.priceNote}>Los mensajes antiguos se mostrarán acá, separados de las opiniones con estrellas.</Text>
      )}
    </View>
  )
}

function VisorContenido({ elementos, indiceInicial, onCerrar }) {
  const [indice, setIndice] = useState(indiceInicial)
  const inicioDeslizamientoImagen = useRef(null)
  const gestoImagen = useRef({ pellizcando: false })
  const nivelZoom = useRef(1)
  const zoomBase = useRef(new Animated.Value(1)).current
  const zoomPellizco = useRef(new Animated.Value(1)).current
  const escalaImagen = useMemo(() => Animated.multiply(zoomBase, zoomPellizco), [zoomBase, zoomPellizco])
  const imagenActiva = elementos[indice]

  useEffect(() => {
    nivelZoom.current = 1
    zoomBase.setValue(1)
    zoomPellizco.setValue(1)
    gestoImagen.current.pellizcando = false
    inicioDeslizamientoImagen.current = null
  }, [indice, zoomBase, zoomPellizco])

  function moverVisorImagenes(direccion) {
    if (elementos.length < 2) return
    setIndice((actual) => (actual + direccion + elementos.length) % elementos.length)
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
    if (!inicio || elementos.length < 2) return

    const desplazamientoX = evento.nativeEvent.pageX - inicio.x
    const desplazamientoY = evento.nativeEvent.pageY - inicio.y
    if (Math.abs(desplazamientoX) < 50 || Math.abs(desplazamientoX) <= Math.abs(desplazamientoY)) return
    moverVisorImagenes(desplazamientoX < 0 ? 1 : -1)
  }

  return (
    <Modal animationType="fade" onRequestClose={onCerrar} statusBarTranslucent visible>
      <StatusBar style="light" />
      <GestureHandlerRootView style={estilosInicio.gestureRoot}>
        <View accessibilityViewIsModal style={estilosInicio.imageViewer}>
          <Pressable
            accessibilityLabel="Volver a la página"
            accessibilityRole="button"
            onPress={onCerrar}
            style={estilosInicio.imageViewerBack}
          >
            <Text style={estilosInicio.imageViewerBackText}>← Volver</Text>
          </Pressable>
          {elementos.length > 1 && (
            <>
              <Pressable
                accessibilityLabel="Imagen anterior"
                accessibilityRole="button"
                onPress={() => moverVisorImagenes(-1)}
                style={[estilosInicio.imageViewerArrow, estilosInicio.imageViewerPrevious]}
              >
                <Text style={estilosInicio.imageViewerArrowText}>‹</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Imagen siguiente"
                accessibilityRole="button"
                onPress={() => moverVisorImagenes(1)}
                style={[estilosInicio.imageViewerArrow, estilosInicio.imageViewerNext]}
              >
                <Text style={estilosInicio.imageViewerArrowText}>›</Text>
              </Pressable>
            </>
          )}
          <PinchGestureHandler
            onGestureEvent={Animated.event(
              [{ nativeEvent: { scale: zoomPellizco } }],
              { useNativeDriver: true },
            )}
            onHandlerStateChange={manejarCambioEstadoPellizco}
          >
            <Animated.View style={estilosInicio.imageViewerImageStage}>
              <Animated.Image
                accessibilityLabel={imagenActiva.caption || 'Imagen ampliada'}
                accessibilityHint="Pellizca para ampliar y desliza horizontalmente para cambiar de foto"
                onTouchStart={iniciarToqueImagen}
                onTouchEnd={finalizarToqueImagen}
                resizeMode="contain"
                source={{ uri: urlImagenApi(imagenActiva.imageUrl) }}
                style={[estilosInicio.imageViewerImage, { transform: [{ scale: escalaImagen }] }]}
              />
            </Animated.View>
          </PinchGestureHandler>
          <View style={estilosInicio.imageViewerDetails}>
            {!!imagenActiva.caption && <Text style={estilosInicio.imageViewerCaption}>{imagenActiva.caption}</Text>}
            {!!imagenActiva.source && <Text style={estilosInicio.imageViewerCaption}>Mensaje compartido por {imagenActiva.source}</Text>}
            <Text style={estilosInicio.imageViewerCounter}>{indice + 1} / {elementos.length}</Text>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  )
}

export default function SeccionesGaleriaYTestimonios() {
  const galeria = useContenido('galeria')
  const testimonios = useContenido('testimonio')
  const [visor, setVisor] = useState(null)

  function abrirVisor(elementos, indice) {
    setVisor({ elementos, indice })
  }

  function cerrarVisor() {
    setVisor(null)
  }

  return (
    <>
      <SeccionGaleria {...galeria} onAbrirVisor={abrirVisor} />
      <SeccionTestimonios {...testimonios} onAbrirVisor={abrirVisor} />
      {visor && (
        <VisorContenido
          elementos={visor.elementos}
          indiceInicial={visor.indice}
          onCerrar={cerrarVisor}
        />
      )}
    </>
  )
}
