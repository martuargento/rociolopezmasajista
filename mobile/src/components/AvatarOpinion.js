import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { colores } from '../theme/colores'

export default function AvatarOpinion({ nombreVisible, urlAvatar }) {
  const [imagenFallida, setImagenFallida] = useState(false)
  if (urlAvatar && !imagenFallida) {
    return <Image onError={() => setImagenFallida(true)} source={{ uri: urlAvatar }} style={styles.avatar} />
  }
  return (
    <View style={[styles.avatar, styles.avatarFallback]}>
      <Text style={styles.initial}>{nombreVisible.trim().charAt(0).toUpperCase() || 'A'}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: { width: 36, height: 36, borderRadius: 18 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.superficieNeutra },
  initial: { color: colores.primario, fontSize: 15, fontWeight: '600' },
})
