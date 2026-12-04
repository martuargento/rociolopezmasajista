import { useEffect, useState } from 'react'
import { registrarEvento, solicitarApi } from '../api/client'
import { supabase } from '../api/auth'

const claveRetornoInicioSesion = 'rocio-review-login-return'
const versionTerminosOpiniones = '2026-12-03-2'

function CalificacionEstrellas({ rating: calificacion, label: etiqueta }) {
  return (
    <span aria-label={etiqueta || `${calificacion} de 5 estrellas`} className="review-stars">
      {'★'.repeat(calificacion)}<span>{'★'.repeat(5 - calificacion)}</span>
    </span>
  )
}

function obtenerPerfil(usuario) {
  const metadata = usuario?.user_metadata || {}
  const provider = usuario?.app_metadata?.provider
    || usuario?.identities?.find((identity) => identity.provider)?.provider
    || ''
  const nombreVisible = metadata.full_name
    || metadata.name
    || metadata.preferred_username
    || metadata.user_name
    || `Cuenta ${provider === 'google' ? 'Google' : 'Facebook'}`
  return {
    nombreVisible,
    urlAvatar: metadata.avatar_url || metadata.picture || '',
    provider,
  }
}

function AvatarOpinion({ nombreVisible, urlAvatar }) {
  const [imagenFallida, setImagenFallida] = useState(false)
  if (urlAvatar && !imagenFallida) {
    return (
      <img
        alt=""
        aria-hidden="true"
        className="review-avatar"
        onError={() => setImagenFallida(true)}
        src={urlAvatar}
      />
    )
  }
  return <span aria-hidden="true" className="review-avatar review-avatar-fallback">{nombreVisible.trim().charAt(0).toUpperCase() || 'A'}</span>
}

function etiquetaProveedor(provider) {
  if (provider === 'google') return 'Google'
  if (provider === 'facebook') return 'Facebook'
  return 'cuenta verificada'
}

export default function Opiniones() {
  const [opiniones, setOpiniones] = useState([])
  const [sesion, setSesion] = useState(null)
  const [autenticacionLista, setAutenticacionLista] = useState(!supabase)
  const [terminosAceptados, setTerminosAceptados] = useState(false)
  const [nombreVisible, setNombreVisible] = useState('')
  const [comentario, setComentario] = useState('')
  const [calificacion, setCalificacion] = useState(5)
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [autenticacionPendiente, setAutenticacionPendiente] = useState(false)
  const [errorOpinion, setErrorOpinion] = useState('')
  const [errorAutenticacion, setErrorAutenticacion] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let activo = true
    setCargando(true)
    solicitarApi('/api/opiniones', { token: sesion?.access_token })
      .then((opinionesRecibidas) => { if (activo) setOpiniones(opinionesRecibidas) })
      .catch((errorSolicitud) => { if (activo) setErrorOpinion(errorSolicitud.message) })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [sesion?.access_token])

  useEffect(() => {
    if (!supabase) return undefined

    let activo = true
    function finalizarRetornoInicioSesion(sesionSiguiente) {
      if (!sesionSiguiente || window.sessionStorage.getItem(claveRetornoInicioSesion) !== '1') return
      window.sessionStorage.removeItem(claveRetornoInicioSesion)
      window.history.replaceState(null, '', `${window.location.pathname}#opiniones`)
      window.requestAnimationFrame(() => {
        document.getElementById('review-comment')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, sesionSiguiente) => {
      if (!activo) return
      setSesion(sesionSiguiente)
      setAutenticacionLista(true)
      setErrorAutenticacion('')
      finalizarRetornoInicioSesion(sesionSiguiente)
    })

    supabase.auth.getSession()
      .then(({ data, error: errorSesion }) => {
        if (!activo) return
        if (errorSesion) {
          setErrorAutenticacion(errorSesion.message)
          setAutenticacionLista(true)
          return
        }
        setSesion(data.session)
        setAutenticacionLista(true)
        finalizarRetornoInicioSesion(data.session)
      })
      .catch((errorSesion) => {
        if (!activo) return
        setErrorAutenticacion(errorSesion.message)
        setAutenticacionLista(true)
      })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  async function iniciarSesionSocial(provider) {
    if (!supabase) {
      setErrorAutenticacion('El inicio social no está configurado todavía; podés continuar como invitado.')
      return
    }
    setErrorAutenticacion('')
    setAutenticacionPendiente(true)
    try {
      window.sessionStorage.setItem(claveRetornoInicioSesion, '1')
      const redireccion = `${window.location.origin}${window.location.pathname}`
      const { error: errorInicioSesion } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: redireccion },
      })
      if (errorInicioSesion) throw errorInicioSesion
    } catch (errorInicioSesion) {
      window.sessionStorage.removeItem(claveRetornoInicioSesion)
      setErrorAutenticacion(errorInicioSesion.message)
      setAutenticacionPendiente(false)
    }
  }

  async function cerrarSesion() {
    if (!supabase) return
    const { error: errorCierreSesion } = await supabase.auth.signOut()
    if (errorCierreSesion) setErrorAutenticacion(errorCierreSesion.message)
  }

  async function publicarOpinion(evento) {
    evento.preventDefault()
    setErrorOpinion('')
    setAviso('')
    setEnviando(true)
    try {
      const opinion = await solicitarApi('/api/opiniones', {
        method: 'POST',
        token: sesion?.access_token,
        body: {
          displayName: sesion ? undefined : nombreVisible,
          comment: comentario,
          rating: calificacion,
          termsVersion: terminosAceptados ? versionTerminosOpiniones : undefined,
        },
      })
      setOpiniones((actual) => [opinion, ...actual])
      if (!sesion) setNombreVisible('')
      setComentario('')
      setCalificacion(5)
      setTerminosAceptados(false)
      setAviso(opinion.notificationSent === false
        ? 'Tu opinión se publicó, pero no se pudo enviar el aviso por email al equipo.'
        : '¡Gracias por compartir tu experiencia!')
      void registrarEvento('review_submitted')
    } catch (errorSolicitud) {
      setErrorOpinion(errorSolicitud.message)
    } finally {
      setEnviando(false)
    }
  }

  const promedio = opiniones.length
    ? (opiniones.reduce((acumulado, opinion) => acumulado + opinion.rating, 0) / opiniones.length).toFixed(1)
    : null
  const perfilAutenticado = sesion ? obtenerPerfil(sesion.user) : null

  return (
    <section className="reviews-section section-wrap" id="opiniones">
      <div className="section-label"><span>06</span> OPINIONES CON ESTRELLAS</div>
      <div className="reviews-heading">
        <div>
          <h2>Unas palabras <em>de vos.</em></h2>
          {promedio && <p className="review-average"><CalificacionEstrellas rating={Math.round(Number(promedio))} /> {promedio} · {opiniones.length} opiniones</p>}
        </div>
        <p>Si ya recibiste un masaje conmigo, contame cómo fue tu experiencia.</p>
      </div>

      <div className="review-layout">
        <form className="review-form" onSubmit={publicarOpinion}>
          <h3>Dejá tu opinión</h3>
          {!autenticacionLista ? (
            <p aria-live="polite" className="review-auth-loading">Comprobando tu sesión…</p>
          ) : sesion ? (
            <div className="review-signed-in">
              <AvatarOpinion {...perfilAutenticado} />
              <div>
                <strong>{perfilAutenticado.nombreVisible}</strong>
                <small>Publicarás con tu cuenta de {etiquetaProveedor(perfilAutenticado.provider)}.</small>
              </div>
              <button className="review-signout" onClick={cerrarSesion} type="button">Cerrar sesión</button>
            </div>
          ) : (
            <div className="review-login">
              <p>Iniciá sesión para mostrar tu nombre y foto, o seguí como invitado.</p>
              <div className="review-login-actions">
                <button disabled={autenticacionPendiente || !supabase} onClick={() => iniciarSesionSocial('google')} type="button">
                  {/* Google G mark from https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg */}
                  <svg aria-hidden="true" className="review-provider-icon" viewBox="0 0 120 120">
                    <path d="M117.6 61.36c0-4.25-.38-8.34-1.09-12.27H60v23.21h32.29c-1.39 7.5-5.62 13.85-11.97 18.11v15.05h19.39c11.35-10.45 17.89-25.83 17.89-44.1Z" fill="#4285F4" />
                    <path d="M60 120c16.2 0 29.78-5.37 39.71-14.54L80.32 90.41c-5.37 3.6-12.25 5.73-20.32 5.73-15.63 0-28.85-10.56-33.57-24.74H6.38v15.55C16.25 106.55 36.55 120 60 120Z" fill="#34A853" />
                    <path d="M26.43 71.4c-1.2-3.6-1.88-7.45-1.88-11.4s.68-7.8 1.88-11.4V33.05H6.38C2.32 41.15 0 50.32 0 60s2.32 18.85 6.38 26.95L26.43 71.4Z" fill="#FBBC05" />
                    <path d="M60 23.86c8.81 0 16.72 3.03 22.94 8.98l17.21-17.21C89.75 5.95 76.17 0 60 0 36.55 0 16.25 13.45 6.38 33.05L26.43 48.6C31.15 34.42 44.37 23.86 60 23.86Z" fill="#EA4335" />
                  </svg>
                  {autenticacionPendiente ? 'Conectando…' : 'Continuar con Google'}
                </button>
                <button disabled={autenticacionPendiente || !supabase} onClick={() => iniciarSesionSocial('facebook')} type="button">
                  {/* Facebook f path from Font Awesome Free 6.7.2, CC BY 4.0: https://fontawesome.com/license/free (recolored to Facebook blue). */}
                  <svg aria-hidden="true" className="review-provider-icon review-provider-facebook" viewBox="0 0 320 512">
                    <path d="M80 299.3V512h116V299.3h86.5l18-97.8H196v-34.6c0-51.7 20.3-71.5 72.7-71.5 16.3 0 29.4.4 37 1.2V7.9C291.4 4 256.4 0 236.2 0 129.3 0 80 50.5 80 159.4v42.1H14v97.8h66Z" fill="#1877F2" />
                  </svg>
                  Continuar con Facebook
                </button>
              </div>
              {!supabase && <small>El inicio social estará disponible cuando se configure Supabase en la web.</small>}
            </div>
          )}
          {errorAutenticacion && <p className="form-error" role="alert">{errorAutenticacion}</p>}
          <fieldset className="rating-picker">
            <legend>Tu calificación</legend>
            <div>
              {[1, 2, 3, 4, 5].map((valor) => (
                <button
                  aria-label={`${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`}
                  aria-pressed={calificacion === valor}
                  className={valor <= calificacion ? 'rating-star is-selected' : 'rating-star'}
                  key={valor}
                  onClick={() => setCalificacion(valor)}
                  type="button"
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>
          {autenticacionLista && !sesion && <label>
            Nombre y apellido
            <input
              autoComplete="name"
              maxLength="80"
              onChange={(evento) => setNombreVisible(evento.target.value)}
              pattern="\S+(?:\s+\S+)+"
              placeholder="Ej.: María Pérez"
              required
              title="Escribí tu nombre y apellido."
              value={nombreVisible}
            />
          </label>}
          <label>
            Tu comentario <span className="optional">(opcional)</span>
            <textarea id="review-comment" maxLength="1200" onChange={(evento) => setComentario(evento.target.value)} rows="4" value={comentario} />
          </label>
          <label className="review-terms">
            <input checked={terminosAceptados} onChange={(evento) => setTerminosAceptados(evento.target.checked)} required type="checkbox" />
            <span>Acepto los <a href="/terminos">términos de opiniones</a>. Mi opinión será pública y el equipo recibirá un aviso por email con su contenido. <a href="/privacidad">Privacidad</a>.</span>
          </label>
          {errorOpinion && <p className="form-error" role="alert">{errorOpinion}</p>}
          {aviso && <p className="form-success" role="status">{aviso}</p>}
          <button className="button button-primary" disabled={enviando || !autenticacionLista} type="submit">
            {enviando ? 'Enviando…' : 'Publicar opinión'} <span aria-hidden="true">↗</span>
          </button>
        </form>

        <div aria-live="polite" className="review-list">
          {cargando && <p className="content-state">Cargando opiniones…</p>}
          {!cargando && errorOpinion && <p className="content-state content-error">No se pudieron cargar las opiniones.</p>}
          {!cargando && !errorOpinion && opiniones.length === 0 && (
            <p className="content-state">Todavía no hay opiniones publicadas. Si querés, podés ser la primera.</p>
          )}
          {opiniones.map((opinion) => (
            <article className="review-card" key={opinion.id}>
              <CalificacionEstrellas rating={opinion.rating} />
              {opinion.comment && <p>{opinion.comment}</p>}
              <div className="review-byline">
                <span className="review-author">
                  <AvatarOpinion urlAvatar={opinion.avatarUrl} nombreVisible={opinion.displayName || 'Anónimo'} />
                  <span className="review-author-details">
                    <strong>{opinion.displayName || 'Anónimo'}</strong>
                    {opinion.authenticatedAccount && <small>Cuenta de {etiquetaProveedor(opinion.authProvider)}</small>}
                  </span>
                </span>
                <time dateTime={opinion.createdAt}>
                  {new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(opinion.createdAt))}
                </time>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
