import { useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { supabase } from '../api/auth'
import { registrarEvento, solicitarApi } from '../api/client'
import AvatarOpinion from './AvatarOpinion'
import IconoGoogle from './IconoGoogle'
import { useAuth } from '../context/AuthContext'
import { colores } from '../theme/colores'
import { estilosInicio } from '../theme/estilosInicio'
import { obtenerNombreProveedor, obtenerNombreUsuario } from '../utils/autenticacion'
import { versionTerminosOpiniones } from '../utils/configuracion'

export default function SeccionOpiniones({ onAbrirPaginaLegal }) {
  const [opiniones, setOpiniones] = useState([])
  const [errorOpiniones, setErrorOpiniones] = useState('')
  const [nombreOpinion, setNombreOpinion] = useState('')
  const [comentarioOpinion, setComentarioOpinion] = useState('')
  const [calificacionOpinion, setCalificacionOpinion] = useState(5)
  const [terminosAceptados, setTerminosAceptados] = useState(false)
  const [mensajeOpinion, setMensajeOpinion] = useState('')
  const [enviandoOpinion, setEnviandoOpinion] = useState(false)
  const {
    usuario: usuarioAutenticado,
    cargando: cargandoAutenticacion,
    iniciarSesion: iniciarSesionProveedor,
    cerrarSesion,
  } = useAuth()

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
        if (activo) setErrorOpiniones(errorSolicitud.message)
      }
    }
    void cargarOpiniones()
    return () => { activo = false }
  }, [usuarioAutenticado])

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

  const nombreUsuarioAutenticado = usuarioAutenticado ? obtenerNombreUsuario(usuarioAutenticado) : ''
  const urlAvatarUsuario = usuarioAutenticado?.user_metadata?.avatar_url || usuarioAutenticado?.user_metadata?.picture || ''

  return (
    <View style={estilosInicio.section}>
      <Text style={estilosInicio.sectionKicker}>OPINIONES CON ESTRELLAS</Text>
      <Text style={estilosInicio.sectionTitle}>Contanos cómo <Text style={estilosInicio.italic}>te sentiste.</Text></Text>
      {!!errorOpiniones && <Text accessibilityRole="alert" style={estilosInicio.error}>{errorOpiniones}</Text>}
      <Text style={estilosInicio.fieldLabel}>Tu calificación</Text>
      <View style={estilosInicio.ratingPicker}>
        {[1, 2, 3, 4, 5].map((valor) => (
          <Pressable
            accessibilityLabel={`${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`}
            accessibilityRole="button"
            accessibilityState={{ selected: calificacionOpinion === valor }}
            key={valor}
            onPress={() => setCalificacionOpinion(valor)}
          >
            <Text style={[estilosInicio.ratingStar, valor <= calificacionOpinion && estilosInicio.ratingStarSelected]}>★</Text>
          </Pressable>
        ))}
      </View>
      {usuarioAutenticado ? (
        <View style={estilosInicio.reviewSignedIn}>
          <AvatarOpinion urlAvatar={urlAvatarUsuario} nombreVisible={nombreUsuarioAutenticado} />
          <View style={estilosInicio.reviewAccountText}>
            <Text style={estilosInicio.reviewAccountName}>{nombreUsuarioAutenticado}</Text>
            <Text style={estilosInicio.reviewAccountProvider}>Se publicará con tu cuenta de {obtenerNombreProveedor(usuarioAutenticado)}.</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={cerrarSesion} style={estilosInicio.reviewSignOut}>
            <Text style={estilosInicio.reviewSignOutText}>Salir</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={estilosInicio.reviewLogin}>
            <Text style={estilosInicio.reviewLoginText}>Iniciá sesión para mostrar tu nombre y foto, o seguí como invitado.</Text>
            {supabase ? (
              <View style={estilosInicio.reviewLoginButtons}>
                <Pressable accessibilityLabel="Continuar con Google" accessibilityRole="button" disabled={cargandoAutenticacion} onPress={() => iniciarSesionProveedor('google')} style={[estilosInicio.authButton, estilosInicio.reviewProviderButton]}>
                  <IconoGoogle />
                  <Text style={estilosInicio.authButtonText}>Continuar con Google</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={estilosInicio.reviewLoginUnavailable}>El inicio social no está configurado; podés publicar como invitado.</Text>
            )}
          </View>
          <Text style={estilosInicio.fieldLabel}>Nombre y apellido</Text>
          <TextInput
            autoComplete="name"
            autoCapitalize="words"
            maxLength={80}
            onChangeText={setNombreOpinion}
            placeholder="Ej.: María Pérez"
            placeholderTextColor={colores.textoPlaceholder}
            style={estilosInicio.input}
            value={nombreOpinion}
          />
        </>
      )}
      <Text style={estilosInicio.fieldLabel}>Tu comentario (opcional)</Text>
      <TextInput maxLength={1200} multiline onChangeText={setComentarioOpinion} placeholder="Contanos tu experiencia" placeholderTextColor={colores.textoPlaceholder} style={[estilosInicio.input, estilosInicio.reviewInput]} value={comentarioOpinion} />
      {!!mensajeOpinion && <Text accessibilityRole="alert" style={estilosInicio.error}>{mensajeOpinion}</Text>}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: terminosAceptados }}
        onPress={() => setTerminosAceptados((aceptados) => !aceptados)}
        style={estilosInicio.reviewTerms}
      >
        <Text style={estilosInicio.reviewTermsCheck}>{terminosAceptados ? '✓' : ''}</Text>
        <Text style={estilosInicio.reviewTermsText}>
          Acepto los <Text onPress={() => { void onAbrirPaginaLegal('/terminos') }} style={estilosInicio.legalLink}>términos de opiniones</Text>. Mi opinión será pública y el equipo recibirá un aviso por email con su contenido. <Text onPress={() => { void onAbrirPaginaLegal('/privacidad') }} style={estilosInicio.legalLink}>Privacidad</Text>.
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={enviandoOpinion || !terminosAceptados} onPress={publicarOpinion} style={[estilosInicio.button, (enviandoOpinion || !terminosAceptados) && estilosInicio.buttonDisabled]}>
        <Text style={estilosInicio.buttonText}>{enviandoOpinion ? 'Enviando…' : 'Publicar opinión'}</Text>
      </Pressable>
      <View style={estilosInicio.reviewList}>
        {opiniones.map((opinion) => (
          <View key={opinion.id} style={estilosInicio.reviewCard}>
            <Text style={estilosInicio.reviewStars}>{'★'.repeat(opinion.rating)}{'☆'.repeat(5 - opinion.rating)}</Text>
            {!!opinion.comment && <Text style={estilosInicio.reviewText}>{opinion.comment}</Text>}
            <View style={estilosInicio.reviewAuthor}>
              <AvatarOpinion urlAvatar={opinion.avatarUrl} nombreVisible={opinion.displayName || 'Anónimo'} />
              <View style={estilosInicio.reviewAccountText}>
                <Text style={estilosInicio.reviewName}>{opinion.displayName || 'Anónimo'}</Text>
                {opinion.authenticatedAccount && <Text style={estilosInicio.reviewAccountProvider}>Cuenta de {opinion.authProvider === 'google' ? 'Google' : opinion.authProvider === 'facebook' ? 'Facebook' : 'usuario verificado'}</Text>}
              </View>
            </View>
          </View>
        ))}
        {opiniones.length === 0 && !errorOpiniones && <Text style={estilosInicio.priceNote}>Todavía no hay opiniones publicadas.</Text>}
      </View>
    </View>
  )
}
