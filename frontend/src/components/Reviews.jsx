import { useEffect, useState } from 'react'
import { apiRequest, trackEvent } from '../api'

function StarRating({ rating, label }) {
  return (
    <span aria-label={label || `${rating} de 5 estrellas`} className="review-stars">
      {'★'.repeat(rating)}<span>{'★'.repeat(5 - rating)}</span>
    </span>
  )
}

export default function Reviews() {
  const [reviews, setReviews] = useState([])
  const [displayName, setDisplayName] = useState('')
  const [comment, setComment] = useState('')
  const [rating, setRating] = useState(5)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    apiRequest('/api/reviews')
      .then(setReviews)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function submitReview(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSending(true)
    try {
      const review = await apiRequest('/api/reviews', {
        method: 'POST',
        body: { displayName, comment, rating },
      })
      setReviews((current) => [review, ...current])
      setDisplayName('')
      setComment('')
      setRating(5)
      setNotice('¡Gracias por compartir tu experiencia!')
      void trackEvent('review_submitted')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  const average = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : null

  return (
    <section className="reviews-section section-wrap" id="opiniones">
      <div className="section-label"><span>05</span> OPINIONES CON ESTRELLAS</div>
      <div className="reviews-heading">
        <div>
          <h2>Unas palabras <em>de vos.</em></h2>
          {average && <p className="review-average"><StarRating rating={Math.round(Number(average))} /> {average} · {reviews.length} opiniones</p>}
        </div>
        <p>Si ya compartiste un momento con Rocío, contanos cómo fue tu experiencia.</p>
      </div>

      <div className="review-layout">
        <form className="review-form" onSubmit={submitReview}>
          <h3>Dejá tu opinión</h3>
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
          <label>
            Tu nombre <span className="optional">(opcional)</span>
            <input maxLength="80" onChange={(event) => setDisplayName(event.target.value)} placeholder="Podés dejarlo en blanco" value={displayName} />
          </label>
          <label>
            Tu comentario
            <textarea maxLength="1200" minLength="4" onChange={(event) => setComment(event.target.value)} required rows="4" value={comment} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status">{notice}</p>}
          <button className="button button-primary" disabled={sending} type="submit">
            {sending ? 'Enviando…' : 'Publicar opinión'} <span aria-hidden="true">↗</span>
          </button>
          <small>La opinión se publica al enviarla. El nombre es opcional y el comentario será público; Rocío puede ocultar contenido inapropiado.</small>
        </form>

        <div aria-live="polite" className="review-list">
          {loading && <p className="content-state">Cargando opiniones…</p>}
          {!loading && error && <p className="content-state content-error">No se pudieron cargar las opiniones.</p>}
          {!loading && !error && reviews.length === 0 && (
            <p className="content-state">Todavía no hay opiniones publicadas. Si querés, podés ser la primera.</p>
          )}
          {reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <StarRating rating={review.rating} />
              <p>{review.comment}</p>
              <div className="review-byline">
                <strong>{review.displayName || 'Anónimo'}</strong>
                <time dateTime={review.createdAt}>
                  {new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(review.createdAt))}
                </time>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
