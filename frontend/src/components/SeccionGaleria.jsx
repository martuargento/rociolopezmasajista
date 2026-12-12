import useContenido from '../hooks/useContenido'
import { etiquetasCategorias } from '../utils/contenido'
import { urlImagenApi } from '../api/client'

export default function SeccionGaleria({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('galeria')

  if (cargando) return <p className="content-state">Cargando contenido…</p>
  if (error) return <p className="content-state content-error">No se pudo cargar este contenido.</p>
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
            <img alt={elemento.caption || etiquetasCategorias[elemento.category] || 'Imagen de Rocío López Masajes'} loading="lazy" src={urlImagenApi(elemento.imageUrl)} />
          </button>
          {elemento.caption && <p>{elemento.caption}</p>}
          <small>{etiquetasCategorias[elemento.category] || etiquetasCategorias.general}</small>
        </article>
      ))}
    </div>
  )
}
