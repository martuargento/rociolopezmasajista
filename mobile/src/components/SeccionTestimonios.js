import { FlatList, Image, Pressable, Text, View } from 'react-native'
import { urlImagenApi } from '../api/client'
import useContenido from '../hooks/useContenido'
import { estilosInicio } from '../theme/estilosInicio'

export default function SeccionTestimonios({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('testimonio')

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
