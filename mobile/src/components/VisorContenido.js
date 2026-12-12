import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Modal, Pressable, Text, View } from 'react-native'
import { GestureHandlerRootView, PinchGestureHandler, State } from 'react-native-gesture-handler'
import { urlImagenApi } from '../api/client'
import { estilosInicio } from '../theme/estilosInicio'

export default function VisorContenido({ elementos, indiceInicial, onCerrar }) {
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
    <Modal
      animationType="fade"
      onRequestClose={onCerrar}
      statusBarTranslucent
      visible
    >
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
