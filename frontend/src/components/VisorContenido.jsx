import { useEffect, useState } from 'react'
import { urlImagenApi } from '../api/client'
import { obtenerTextoAlternativo } from '../utils/contenido'

export default function VisorContenido({ elementos, indiceInicial, onCerrar }) {
  const [indice, setIndice] = useState(indiceInicial)
  const elementoSeleccionado = elementos[indice]

  useEffect(() => {
    const desbordamientoAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function manejarTecla(evento) {
      if (evento.key === 'Escape') onCerrar()
      if (elementos.length < 2) return
      if (evento.key === 'ArrowLeft') {
        setIndice((actual) => (actual - 1 + elementos.length) % elementos.length)
      }
      if (evento.key === 'ArrowRight') {
        setIndice((actual) => (actual + 1) % elementos.length)
      }
    }

    window.addEventListener('keydown', manejarTecla)
    return () => {
      document.body.style.overflow = desbordamientoAnterior
      window.removeEventListener('keydown', manejarTecla)
    }
  }, [elementos.length, onCerrar])

  return (
    <div
      aria-label="Imagen ampliada"
      aria-modal="true"
      className="image-viewer"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar()
      }}
      role="dialog"
    >
      <button className="image-viewer-back" onClick={onCerrar} type="button">
        ← Volver
      </button>
      <span aria-live="polite" className="image-viewer-count">
        {indice + 1} / {elementos.length}
      </span>
      {elementos.length > 1 && (
        <>
          <button
            aria-label="Imagen anterior"
            className="image-viewer-arrow image-viewer-previous"
            onClick={() => setIndice((actual) => (actual - 1 + elementos.length) % elementos.length)}
            type="button"
          >
            ‹
          </button>
          <button
            aria-label="Imagen siguiente"
            className="image-viewer-arrow image-viewer-next"
            onClick={() => setIndice((actual) => (actual + 1) % elementos.length)}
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
  )
}
