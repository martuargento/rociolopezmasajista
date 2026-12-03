import { useEffect, useState } from 'react'
import { apiImageUrl, apiRequest } from '../api'

const categoryLabels = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
  'featured-hero': 'Destacada: portada',
  'featured-service-30': 'Destacada: masaje de 30 minutos',
  'featured-service-60': 'Destacada: masaje de 60 minutos',
  'featured-space': 'Destacada: gabinete',
}

export default function ContentGallery({ type }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(null)

  useEffect(() => {
    apiRequest(`/api/content?type=${encodeURIComponent(type)}`)
      .then(setItems)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [type])

  useEffect(() => {
    if (selectedIndex === null) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedIndex(null)
      if (items.length < 2) return
      if (event.key === 'ArrowLeft') {
        setSelectedIndex((current) => current === null ? null : (current - 1 + items.length) % items.length)
      }
      if (event.key === 'ArrowRight') {
        setSelectedIndex((current) => current === null ? null : (current + 1) % items.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [items.length, selectedIndex])

  if (loading) return <p className="content-state">Cargando contenido…</p>
  if (error) return <p className="content-state content-error">No se pudo cargar este contenido.</p>
  if (!items.length) {
    return (
      <p className="content-state">
        {type === 'testimonial'
          ? 'Los testimonios de WhatsApp y Facebook aparecerán acá cuando se carguen desde administración.'
          : 'Las fotos del gabinete, las sesiones y la formación profesional aparecerán acá.'}
      </p>
    )
  }

  const selectedItem = selectedIndex === null ? null : items[selectedIndex]
  const selectedAlt = (item) => item.caption || categoryLabels[item.category] || 'Imagen de Rocío López Masajes'

  return (
    <>
      <div aria-label={type === 'testimonial' ? 'Testimonios anteriores' : 'Galería de fotos'} className="content-strip">
        {items.map((item, index) => (
          <article className={type === 'testimonial' ? 'content-card testimonial-card' : 'content-card gallery-card'} key={item.id}>
            <button
              aria-label={`Ampliar imagen ${index + 1}`}
              className="content-image-button"
              onClick={() => setSelectedIndex(index)}
              type="button"
            >
              <img alt={selectedAlt(item)} loading="lazy" src={apiImageUrl(item.imageUrl)} />
            </button>
            {item.caption && <p>{item.caption}</p>}
            {type === 'testimonial' && item.source && <small>Mensaje compartido por {item.source}</small>}
            {type === 'gallery' && <small>{categoryLabels[item.category] || categoryLabels.general}</small>}
          </article>
        ))}
      </div>
      {selectedItem && (
        <div
          aria-label="Imagen ampliada"
          aria-modal="true"
          className="image-viewer"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedIndex(null)
          }}
          role="dialog"
        >
          <button className="image-viewer-back" onClick={() => setSelectedIndex(null)} type="button">
            ← Volver
          </button>
          <span aria-live="polite" className="image-viewer-count">
            {selectedIndex + 1} / {items.length}
          </span>
          {items.length > 1 && (
            <>
              <button
                aria-label="Imagen anterior"
                className="image-viewer-arrow image-viewer-previous"
                onClick={() => setSelectedIndex((selectedIndex - 1 + items.length) % items.length)}
                type="button"
              >
                ‹
              </button>
              <button
                aria-label="Imagen siguiente"
                className="image-viewer-arrow image-viewer-next"
                onClick={() => setSelectedIndex((selectedIndex + 1) % items.length)}
                type="button"
              >
                ›
              </button>
            </>
          )}
          <figure className="image-viewer-content">
            <img alt={selectedAlt(selectedItem)} src={apiImageUrl(selectedItem.imageUrl)} />
            {(selectedItem.caption || selectedItem.source) && (
              <figcaption>
                {selectedItem.caption}
                {selectedItem.caption && selectedItem.source ? ' · ' : ''}
                {selectedItem.source}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </>
  )
}
