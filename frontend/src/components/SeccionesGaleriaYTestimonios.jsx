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

function useContenido(tipo) {
  const [elementos, setElementos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    solicitarApi(`/api/contenido?type=${encodeURIComponent(tipo)}`)
      .then((resultado) => { if (activo) setElementos(resultado) })
      .catch((errorSolicitud) => { if (activo) setError(errorSolicitud.message) })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [tipo])

  return { elementos, cargando, error }
}

function obtenerTextoAlternativo(elemento) {
  return elemento.caption
    || etiquetasCategorias[elemento.category]
    || 'Imagen de Rocío López Masajes'
}

function SeccionGaleria({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('galeria')

  if (cargando) return <p className="content-state">Cargando contenido…</p>
  if (error) return <p className="content-state content-error">No se pudo cargar la galería.</p>
  if (!elementos.length) {
    return <p className="content-state">Las fotos del gabinete, las sesiones y la formación profesional aparecerán acá.</p>
  }

  return (
    <div aria-label="Galería de fotos" className="content-strip">
      {elementos.map((elemento, indice) => (
        <article className="content-card tarjeta-galeria" key={elemento.id}>
          <button
            aria-label={`Ampliar imagen ${indice + 1}`}
            className="content-image-button"
            onClick={() => onAbrirVisor(elementos, indice)}
            type="button"
          >
            <img alt={obtenerTextoAlternativo(elemento)} loading="lazy" src={urlImagenApi(elemento.imageUrl)} />
          </button>
          {elemento.caption && <p>{elemento.caption}</p>}
          <small>{etiquetasCategorias[elemento.category] || etiquetasCategorias.general}</small>
        </article>
      ))}
    </div>
  )
}

function SeccionTestimonios({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('testimonio')

  if (cargando) return <p className="content-state">Cargando contenido…</p>
  if (error) return <p className="content-state content-error">No se pudieron cargar los testimonios.</p>
  if (!elementos.length) {
    return <p className="content-state">Los testimonios de WhatsApp y Facebook aparecerán acá cuando se carguen desde administración.</p>
  }

  return (
    <div aria-label="Testimonios anteriores" className="content-strip">
      {elementos.map((elemento, indice) => (
        <article className="content-card tarjeta-testimonio" key={elemento.id}>
          <button
            aria-label={`Ampliar imagen ${indice + 1}`}
            className="content-image-button"
            onClick={() => onAbrirVisor(elementos, indice)}
            type="button"
          >
            <img alt={obtenerTextoAlternativo(elemento)} loading="lazy" src={urlImagenApi(elemento.imageUrl)} />
          </button>
          {elemento.caption && <p>{elemento.caption}</p>}
          {elemento.source && <small>Mensaje compartido por {elemento.source}</small>}
        </article>
      ))}
    </div>
  )
}

function VisorContenido({ elementos, indiceInicial, onCerrar }) {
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

export default function SeccionesGaleriaYTestimonios() {
  const [visor, setVisor] = useState(null)

  function abrirVisor(elementos, indice) {
    setVisor({ elementos, indice })
  }

  function cerrarVisor() {
    setVisor(null)
  }

  return (
    <>
      <section className="seccion-galeria section-wrap" id="galeria">
        <div className="section-label"><span>04</span> EL ESPACIO Y SU HISTORIA</div>
        <div className="encabezado-galeria">
          <h2>Un poquito <em>de este lugar.</em></h2>
          <p>El gabinete, las sesiones y la formación profesional, en imágenes.</p>
        </div>
        <SeccionGaleria onAbrirVisor={abrirVisor} />
      </section>

      <section className="legacy-section" id="testimonios">
        <div className="section-wrap legacy-inner">
          <span className="legacy-flower" aria-hidden="true">✳</span>
          <div className="section-label"><span>05</span> PALABRAS QUE ACOMPAÑAN</div>
          <h2>Las experiencias de quienes<br /><em>ya pasaron por acá.</em></h2>
          <p>
            Mensajes antiguos de WhatsApp y Facebook, presentados como testimonios y separados de las nuevas opiniones con estrellas.
          </p>
          <SeccionTestimonios onAbrirVisor={abrirVisor} />
        </div>
      </section>

      {visor && (
        <VisorContenido
          elementos={visor.elementos}
          indiceInicial={visor.indice}
          onCerrar={cerrarVisor}
        />
      )}
    </>
  )
}
