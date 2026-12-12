import useContenido from '../hooks/useContenido'
import { obtenerTextoAlternativo } from '../utils/contenido'
import { urlImagenApi } from '../api/client'

export default function SeccionTestimonios({ onAbrirVisor }) {
  const { elementos, cargando, error } = useContenido('testimonio')

  if (cargando) return <p className="content-state">Cargando contenido…</p>
  if (error) return <p className="content-state content-error">No se pudo cargar este contenido.</p>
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
