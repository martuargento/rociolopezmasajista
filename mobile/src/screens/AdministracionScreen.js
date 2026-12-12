import { StatusBar } from 'expo-status-bar'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { urlAdministracion } from '../utils/configuracion'
import { colores } from '../theme/colores'

export default function AdministracionScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Administración</Text>
        <Pressable
          accessibilityLabel="Cerrar administración"
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
        >
          <Text style={styles.closeButtonText}>Cerrar</Text>
        </Pressable>
      </View>
      <WebView
        domStorageEnabled
        javaScriptEnabled
        source={{ uri: urlAdministracion }}
        style={styles.webView}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colores.fondo },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: colores.bordeEncabezado,
  },
  title: { color: colores.texto, fontSize: 17, fontFamily: 'serif' },
  closeButton: { paddingVertical: 8, paddingHorizontal: 10 },
  closeButtonText: { color: colores.primario, fontSize: 11, fontWeight: '600' },
  webView: { flex: 1 },
})
