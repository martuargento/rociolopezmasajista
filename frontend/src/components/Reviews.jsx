import { useEffect, useState } from 'react'
import { apiRequest, trackEvent } from '../api'
import { supabase } from '../auth'

const reviewLoginReturnKey = 'rocio-review-login-return'
const hiddenReviewsKey = 'rocio-hidden-review-ids'
const reviewTermsVersion = '2026-12-01'

function ReviewReportForm({ review, token }) {
  const [target, setTarget] = useState('content')
  const [reason, setReason] = useState('other')
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    setSending(true)
    setMessage('')
    try {
      await apiRequest(`/api/reviews/${review.id}/report`, {
        method: 'POST',
        token,
        body: { target, reason, details },
      })
      setMessage('Gracias. Rocío revisará la denuncia.')
      setDetails('')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <details className="review-report">
      <summary>Reportar</summary>
      <form onSubmit={submit}>
        {review.authorLinked && (
          <label>
            Qué querés denunciar
            <select onChange={(event) => setTarget(event.target.value)} value={target}>
              <option value="content">El contenido</option>
              <option value="user">El autor</option>
            </select>
          </label>
        )}
        <label>
          Motivo
          <select onChange={(event) => setReason(event.target.value)} value={reason}>
            <option value="privacy">Datos personales</option>
            <option value="harassment">Acoso o contenido ofensivo</option>
            <option value="spam">Spam</option>
            <option value="other">Otro motivo</option>
          </select>
        </label>
        <label>
          Detalle <span className="optional">(opcional)</span>
          <textarea maxLength="500" onChange={(event) => setDetails(event.target.value)} rows="2" value={details} />
        </label>
        {message && <small aria-live="polite">{message}</small>}
        <button className="review-tool-button" disabled={sending} type="submit">
          {sending ? 'Enviando…' : 'Enviar denuncia'}
        </button>
      </form>
    </details>
  )
}

function StarRating({ rating, label }) {
  return (
    <span aria-label={label || `${rating} de 5 estrellas`} className="review-stars">
      {'★'.repeat(rating)}<span>{'★'.repeat(5 - rating)}</span>
    </span>
  )
}

function getProfile(user) {
  const metadata = user?.user_metadata || {}
  const provider = user?.app_metadata?.provider
    || user?.identities?.find((identity) => identity.provider)?.provider
    || ''
  const displayName = metadata.full_name
    || metadata.name
    || metadata.preferred_username
    || metadata.user_name
    || `Cuenta ${provider === 'google' ? 'Google' : 'Facebook'}`
  return {
    displayName,
    avatarUrl: metadata.avatar_url || metadata.picture || '',
    provider,
  }
}

function ReviewAvatar({ displayName, avatarUrl }) {
  const [imageFailed, setImageFailed] = useState(false)
  if (avatarUrl && !imageFailed) {
    return (
      <img
        alt=""
        aria-hidden="true"
        className="review-avatar"
        onError={() => setImageFailed(true)}
        src={avatarUrl}
      />
    )
  }
  return <span aria-hidden="true" className="review-avatar review-avatar-fallback">{displayName.trim().charAt(0).toUpperCase() || 'A'}</span>
}

function providerLabel(provider) {
  if (provider === 'google') return 'Google'
  if (provider === 'facebook') return 'Facebook'
  return 'cuenta verificada'
}

export default function Reviews() {
  const [reviews, setReviews] = useState([])
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [hiddenReviewIds, setHiddenReviewIds] = useState([])
  const [displayName, setDisplayName] = useState('')
  const [comment, setComment] = useState('')
  const [rating, setRating] = useState(5)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [authPending, setAuthPending] = useState(false)
  const [error, setError] = useState('')
  const [authError, setAuthError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(hiddenReviewsKey) || '[]')
      if (Array.isArray(saved)) setHiddenReviewIds(saved.filter(Number.isInteger))
    } catch (storageError) {
      console.error('No se pudieron leer las opiniones ocultas en este dispositivo:', storageError)
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    apiRequest('/api/reviews', { token: session?.access_token })
      .then((items) => { if (active) setReviews(items) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [session?.access_token])

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    function finishLoginReturn(nextSession) {
      if (!nextSession || window.sessionStorage.getItem(reviewLoginReturnKey) !== '1') return
      window.sessionStorage.removeItem(reviewLoginReturnKey)
      window.history.replaceState(null, '', `${window.location.pathname}#opiniones`)
      window.requestAnimationFrame(() => {
        document.getElementById('opiniones')?.scrollIntoView({ behavior: 'smooth' })
      })
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setAuthReady(true)
      setAuthError('')
      finishLoginReturn(nextSession)
    })

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        if (sessionError) {
          setAuthError(sessionError.message)
          setAuthReady(true)
          return
        }
        setSession(data.session)
        setAuthReady(true)
        finishLoginReturn(data.session)
      })
      .catch((sessionError) => {
        if (!active) return
        setAuthError(sessionError.message)
        setAuthReady(true)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(provider) {
    if (!supabase) {
      setAuthError('El inicio social no está configurado todavía; podés continuar como invitado.')
      return
    }
    setAuthError('')
    setAuthPending(true)
    try {
      window.sessionStorage.setItem(reviewLoginReturnKey, '1')
      const redirectTo = `${window.location.origin}${window.location.pathname}`
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      })
      if (signInError) throw signInError
    } catch (signInError) {
      window.sessionStorage.removeItem(reviewLoginReturnKey)
      setAuthError(signInError.message)
      setAuthPending(false)
    }
  }

  async function signOut() {
    if (!supabase) return
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) setAuthError(signOutError.message)
  }

  async function submitReview(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSending(true)
    try {
      const review = await apiRequest('/api/reviews', {
        method: 'POST',
        token: session?.access_token,
        body: {
          displayName: session ? undefined : displayName,
          comment,
          rating,
          termsVersion: termsAccepted ? reviewTermsVersion : undefined,
        },
      })
      setReviews((current) => [review, ...current])
      if (!session) setDisplayName('')
      setComment('')
      setRating(5)
      setTermsAccepted(false)
      setNotice('¡Gracias por compartir tu experiencia!')
      void trackEvent('review_submitted')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  async function blockReview(review) {
    if (review.isOwn) return
    if (session?.access_token) {
      try {
        await apiRequest(`/api/reviews/${review.id}/block`, {
          method: 'POST',
          token: session.access_token,
        })
        setReviews(await apiRequest('/api/reviews', { token: session.access_token }))
        setNotice('Se ocultaron las opiniones de ese autor para tu cuenta.')
      } catch (blockError) {
        setError(blockError.message)
      }
      return
    }

    const updated = [...new Set([...hiddenReviewIds, review.id])]
    try {
      window.localStorage.setItem(hiddenReviewsKey, JSON.stringify(updated))
      setHiddenReviewIds(updated)
    } catch (storageError) {
      console.error('No se pudo guardar la opinión oculta:', storageError)
      setError('No se pudo ocultar la opinión en este dispositivo.')
    }
  }

  const visibleReviews = reviews.filter((review) => !hiddenReviewIds.includes(review.id))
  const average = visibleReviews.length
    ? (visibleReviews.reduce((sum, review) => sum + review.rating, 0) / visibleReviews.length).toFixed(1)
    : null
  const signedInProfile = session ? getProfile(session.user) : null

  return (
    <section className="reviews-section section-wrap" id="opiniones">
      <div className="section-label"><span>05</span> OPINIONES CON ESTRELLAS</div>
      <div className="reviews-heading">
        <div>
          <h2>Unas palabras <em>de vos.</em></h2>
          {average && <p className="review-average"><StarRating rating={Math.round(Number(average))} /> {average} · {visibleReviews.length} opiniones</p>}
        </div>
        <p>Si ya compartiste un momento con Rocío, contanos cómo fue tu experiencia.</p>
      </div>

      <div className="review-layout">
        <form className="review-form" onSubmit={submitReview}>
          <h3>Dejá tu opinión</h3>
          {!authReady ? (
            <p aria-live="polite" className="review-auth-loading">Comprobando tu sesión…</p>
          ) : session ? (
            <div className="review-signed-in">
              <ReviewAvatar {...signedInProfile} />
              <div>
                <strong>{signedInProfile.displayName}</strong>
                <small>Publicarás con tu cuenta de {providerLabel(signedInProfile.provider)}.</small>
              </div>
              <button className="review-signout" onClick={signOut} type="button">Cerrar sesión</button>
            </div>
          ) : (
            <div className="review-login">
              <p>Iniciá sesión para mostrar tu nombre y foto, o seguí como invitado.</p>
              <div className="review-login-actions">
                <button disabled={authPending || !supabase} onClick={() => signIn('google')} type="button">
                  {authPending ? 'Conectando…' : 'Continuar con Google'}
                </button>
                <button disabled={authPending || !supabase} onClick={() => signIn('facebook')} type="button">
                  Continuar con Facebook
                </button>
              </div>
              {!supabase && <small>El inicio social estará disponible cuando se configure Supabase en la web.</small>}
            </div>
          )}
          {authError && <p className="form-error" role="alert">{authError}</p>}
          <fieldset className="rating-picker">
            <legend>Tu calificación</legend>
            <div>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`}
                  aria-pressed={rating === value}
                  className={value <= rating ? 'rating-star is-selected' : 'rating-star'}
                  key={value}
                  onClick={() => setRating(value)}
                  type="button"
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>
          {authReady && !session && <label>
            Tu nombre <span className="optional">(opcional)</span>
            <input maxLength="80" onChange={(event) => setDisplayName(event.target.value)} placeholder="Podés dejarlo en blanco" value={displayName} />
          </label>}
          <label>
            Tu comentario <span className="optional">(opcional)</span>
            <textarea maxLength="1200" onChange={(event) => setComment(event.target.value)} rows="4" value={comment} />
          </label>
          <label className="review-terms">
            <input checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} required type="checkbox" />
            <span>Acepto los <a href="/terminos">términos de opiniones</a>. Mi calificación y comentario serán públicos; con sesión también se mostrarán mi nombre y foto. <a href="/privacidad">Privacidad</a>.</span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status">{notice}</p>}
          <button className="button button-primary" disabled={sending || !authReady} type="submit">
            {sending ? 'Enviando…' : 'Publicar opinión'} <span aria-hidden="true">↗</span>
          </button>
        </form>

        <div aria-live="polite" className="review-list">
          {loading && <p className="content-state">Cargando opiniones…</p>}
          {!loading && error && <p className="content-state content-error">No se pudieron cargar las opiniones.</p>}
          {!loading && !error && visibleReviews.length === 0 && (
            <p className="content-state">Todavía no hay opiniones publicadas. Si querés, podés ser la primera.</p>
          )}
          {visibleReviews.map((review) => (
            <article className="review-card" key={review.id}>
              <StarRating rating={review.rating} />
              {review.comment && <p>{review.comment}</p>}
              <div className="review-byline">
                <span className="review-author">
                  <ReviewAvatar avatarUrl={review.avatarUrl} displayName={review.displayName || 'Anónimo'} />
                  <span className="review-author-details">
                    <strong>{review.displayName || 'Anónimo'}</strong>
                    {review.authenticatedAccount && <small>Cuenta de {providerLabel(review.authProvider)}</small>}
                  </span>
                </span>
                <time dateTime={review.createdAt}>
                  {new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(review.createdAt))}
                </time>
              </div>
              {!review.isOwn && (
                <div className="review-tools">
                  <ReviewReportForm review={review} token={session?.access_token} />
                  <button className="review-tool-button" onClick={() => blockReview(review)} type="button">
                    {session?.access_token && review.authorLinked ? 'Bloquear autor' : 'Ocultar opinión'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
