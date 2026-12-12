import { useEffect, useState } from 'react'
import { solicitarApi, urlImagenApi } from '../api/client'

const etiquetasCategorias = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
  'featured-hero': 'Destacada: portada',
  'featured-service-30': 'Destacada: masaje de 30 minutos',
  'featured-service-60': 'Destacada: masaje de 60 minutos',
  'featured-space': 'Destacada: gabinete',
}

export default function SeccionesContenido({ tipo }) {
  const [elementos, setElementos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [indiceSeleccionado, setIndiceSeleccionado] = useState(null)

  useEffect(() => {
    solicitarApi(`/api/contenido?type=${encodeURIComponent(tipo)}`)
      .then(setElementos)
      .catch((errorSolicitud) => setErrorCarga(errorSolicitud.message))
      .finally(() => setCargando(false))
  }, [tipo])

  useEffect(() => {
    if (indiceSeleccionado === null) return undefined

    const desbordamientoAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function manejarTecla(evento) {
      if (evento.key === 'Escape') setIndiceSeleccionado(null)
      if (elementos.length < 2) return
      if (evento.key === 'ArrowLeft') {
        setIndiceSeleccionado((actual) => actual === null ? null : (actual - 1 + elementos.length) % elementos.length)
      }
      if (evento.key === 'ArrowRight') {
        setIndiceSeleccionado((actual) => actual === null ? null : (actual + 1) % elementos.length)
      }
    }

    window.addEventListener('keydown', manejarTecla)
    return () => {
      document.body.style.overflow = desbordamientoAnterior
      window.removeEventListener('keydown', manejarTecla)
    }
  }, [elementos.length, indiceSeleccionado])

  if (cargando) return <p className="content-state">Cargando contenido…</p>
  if (errorCarga) return <p className="content-state content-error">No se pudo cargar este contenido.</p>
  if (!elementos.length) {
    return (
      <p className="content-state">
        {tipo === 'testimonio'
          ? 'Los testimonios de WhatsApp y Facebook aparecerán acá cuando se carguen desde administración.'
          : 'Las fotos del gabinete, las sesiones y la formación profesional aparecerán acá.'}
      </p>
    )
  }

  const elementoSeleccionado = indiceSeleccionado === null ? null : elementos[indiceSeleccionado]
  const obtenerTextoAlternativo = (elemento) => elemento.caption || etiquetasCategorias[elemento.category] || 'Imagen de Rocío López Masajes'

  return (
    <>
      <div aria-label={tipo === 'testimonio' ? 'Testimonios anteriores' : 'Galería de fotos'} className="content-strip">
        {elementos.map((elemento, indice) => (
          <article className={tipo === 'testimonio' ? 'content-card tarjeta-testimonio' : 'content-card tarjeta-galeria'} key={elemento.id}>
            <button
              aria-label={`Ampliar imagen ${indice + 1}`}
              className="content-image-button"
              onClick={() => setIndiceSeleccionado(indice)}
              type="button"
            >
              <img alt={obtenerTextoAlternativo(elemento)} loading="lazy" src={urlImagenApi(elemento.imageUrl)} />
            </button>
            {elemento.caption && <p>{elemento.caption}</p>}
            {tipo === 'testimonio' && elemento.source && <small>Mensaje compartido por {elemento.source}</small>}
            {tipo === 'galeria' && <small>{etiquetasCategorias[elemento.category] || etiquetasCategorias.general}</small>}
          </article>
        ))}
      </div>
      {elementoSeleccionado && (
        <div
          aria-label="Imagen ampliada"
          aria-modal="true"
          className="image-viewer"
          onClick={(evento) => {
            if (evento.target === evento.currentTarget) setIndiceSeleccionado(null)
          }}
          role="dialog"
        >
          <button className="image-viewer-back" onClick={() => setIndiceSeleccionado(null)} type="button">
            ← Volver
          </button>
          <span aria-live="polite" className="image-viewer-count">
            {indiceSeleccionado + 1} / {elementos.length}
          </span>
          {elementos.length > 1 && (
            <>
              <button
                aria-label="Imagen anterior"
                className="image-viewer-arrow image-viewer-previous"
                onClick={() => setIndiceSeleccionado((indiceSeleccionado - 1 + elementos.length) % elementos.length)}
                type="button"
              >
                ‹
              </button>
              <button
                aria-label="Imagen siguiente"
                className="image-viewer-arrow image-viewer-next"
                onClick={() => setIndiceSeleccionado((indiceSeleccionado + 1) % elementos.length)}
                type="button"
              >
                ›
              </button>
            </>
          )}
          <figure className="image-viewer-content">
            <img alt={obtenerTextoAlternativo(elementoSeleccionado)} src={urlImagenApi(elementoSeleccionado.imageUrl)} />
            {(elementoSeleccionado.caption || elementoSeleccionado.source) && (
              <figcaption>
                {elementoSeleccionado.caption}
                {elementoSeleccionado.caption && elementoSeleccionado.source ? ' · ' : ''}
                {elementoSeleccionado.source}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </>
  )
}
