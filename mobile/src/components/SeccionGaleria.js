import { FlatList, Image, Pressable, Text, View } from 'react-native'
import { urlImagenApi } from '../api/client'
import useContenido from '../hooks/useContenido'
import { estilosInicio } from '../theme/estilosInicio'
import { etiquetasCategoria } from '../utils/servicios'

export default function SeccionGaleria({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('galeria')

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
              <Text style={estilosInicio.contentSource}>{etiquetasCategoria[elemento.category] || etiquetasCategoria.general}</Text>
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
