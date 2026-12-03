import { useCallback, useEffect, useRef, useState } from 'react'
import { solicitarApi, urlImagenApi } from '../api/client'
import './administracion.css'

const pestanas = [
  { id: 'services', label: 'Precios' },
  { id: 'reviews', label: 'Opiniones' },
  { id: 'reports', label: 'Denuncias' },
  { id: 'galeria', label: 'Fotos' },
  { id: 'testimonios', label: 'Testimonios' },
  { id: 'analytics', label: 'Métricas' },
]

const ubicacionesDestacadas = [
  { value: 'featured-hero', label: 'Portada principal' },
  { value: 'featured-service-30', label: 'Servicio de 30 minutos' },
  { value: 'featured-service-60', label: 'Servicio de 60 minutos' },
  { value: 'featured-space', label: 'Foto del gabinete' },
]

const etiquetasCategorias = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
  'featured-hero': 'Portada principal',
  'featured-service-30': 'Servicio de 30 minutos',
  'featured-service-60': 'Servicio de 60 minutos',
  'featured-space': 'Foto del gabinete',
}

function InicioSesionAdmin({ onLogin }) {
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [errorSolicitud, setErrorSolicitud] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setErrorSolicitud('')
    setCargando(true)
    try {
      const sesion = await solicitarApi('/api/auth/login', {
        method: 'POST',
        body: { username: nombreUsuario, password: contrasena },
      })
      onLogin(sesion)
    } catch (errorSolicitud) {
      setErrorSolicitud(errorSolicitud.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="admin-login-page">
      <a className="admin-back-link" href="/">← Volver a la página</a>
      <form className="admin-login-card" onSubmit={enviarFormulario}>
        <span className="admin-kicker">ROCÍO LÓPEZ · ADMINISTRACIÓN</span>
        <h1>Hola, Rocío.</h1>
        <p>Ingresá con tu cuenta administrativa para gestionar precios y contenido.</p>
        <label>
          Usuario
          <input autoComplete="username" onChange={(evento) => setNombreUsuario(evento.target.value)} required value={nombreUsuario} />
        </label>
        <label htmlFor="admin-password">
          Contraseña
        </label>
        <div className="admin-password-control">
          <input
            autoComplete="current-password"
            id="admin-password"
            onChange={(evento) => setContrasena(evento.target.value)}
            required
            type={mostrarContrasena ? 'text' : 'password'}
            value={contrasena}
          />
          <button
            aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={mostrarContrasena}
            className="admin-password-toggle"
            onClick={() => setMostrarContrasena((visible) => !visible)}
            type="button"
          >
            {mostrarContrasena ? 'Ocultar' : 'Ver'}
          </button>
        </div>
        {errorSolicitud && <p className="admin-error" role="alert">{errorSolicitud}</p>}
        <button className="admin-button admin-button-primary" disabled={cargando} type="submit">
          {cargando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
  )
}

function PanelPrecios({ token, onError, onNotice }) {
  const [servicios, setServicios] = useState([])
  const [precios, setPrecios] = useState({})
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    solicitarApi('/api/admin/services', { token })
      .then((elementos) => {
        setServicios(elementos)
        setPrecios(Object.fromEntries(elementos.map((elemento) => [elemento.id, String(elemento.priceArs)])))
      })
      .catch((errorSolicitud) => onError(errorSolicitud.message))
      .finally(() => setCargando(false))
  }, [token, onError])

  async function guardarPrecio(servicio) {
    const priceArs = Number(precios[servicio.id])
    if (!Number.isInteger(priceArs) || priceArs < 0) {
      onError('Ingresá un precio entero igual o mayor que cero.')
      return
    }
    try {
      const actualizado = await solicitarApi(`/api/admin/services/${servicio.id}`, {
        method: 'PATCH',
        token,
        body: { priceArs },
      })
      setServicios((actuales) => actuales.map((elemento) => elemento.id === actualizado.id ? actualizado : elemento))
      onNotice('Precio actualizado. Ya se refleja en la web y la solicitud de turno.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  if (cargando) return <p className="admin-muted">Cargando servicios…</p>
  if (!servicios.length) return <p className="admin-muted">No hay servicios cargados. Volvé a ejecutar el seed de la base de datos.</p>

  return (
    <section className="admin-panel">
      <h2>Precios de los servicios</h2>
      <p className="admin-muted">Los importes se expresan en pesos argentinos. Usá 0 para mostrar “Consultar precio”.</p>
      <div className="admin-service-list">
        {servicios.map((servicio) => (
          <article className="admin-service-row" key={servicio.id}>
            <div>
              <strong>{servicio.name}</strong>
              <span>{servicio.durationMinutes} minutos · {servicio.description}</span>
            </div>
            <label>
              <span className="sr-only">Precio para {servicio.name}</span>
              <span className="currency-prefix">$</span>
              <input
                inputMode="numeric"
                min="0"
                onChange={(evento) => setPrecios((actuales) => ({ ...actuales, [servicio.id]: evento.target.value }))}
                type="number"
                value={precios[servicio.id] ?? ''}
              />
            </label>
            <button className="admin-button" onClick={() => guardarPrecio(servicio)} type="button">Guardar</button>
          </article>
        ))}
      </div>
    </section>
  )
}

function PanelOpiniones({ token, onError, onNotice }) {
  const [opiniones, setOpiniones] = useState([])
  const [cargando, setCargando] = useState(true)

  async function recargar() {
    setCargando(true)
    try {
      setOpiniones(await solicitarApi('/api/admin/opiniones', { token }))
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { recargar() }, [token])

  async function cambiarVisibilidad(opinion, oculta) {
    try {
      const actualizado = await solicitarApi(`/api/admin/opiniones/${opinion.id}`, {
        method: 'PATCH',
        token,
        body: { hidden: oculta },
      })
      setOpiniones((actuales) => actuales.map((elemento) => elemento.id === actualizado.id ? actualizado : elemento))
      onNotice(oculta ? 'La opinión quedó oculta.' : 'La opinión volvió a publicarse.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  async function eliminar(opinion) {
    if (!window.confirm('¿Borrar esta opinión de forma permanente?')) return
    try {
      await solicitarApi(`/api/admin/opiniones/${opinion.id}`, { method: 'DELETE', token })
      setOpiniones((actuales) => actuales.filter((elemento) => elemento.id !== opinion.id))
      onNotice('Opinión borrada.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  if (cargando) return <p className="admin-muted">Cargando opiniones…</p>
  return (
    <section className="admin-panel">
      <h2>Opiniones con estrellas</h2>
      <p className="admin-muted">Las reseñas nuevas se publican inmediatamente; podés ocultarlas o borrarlas.</p>
      {!opiniones.length && <p className="admin-empty">Todavía no hay opiniones.</p>}
      <div className="admin-review-list">
        {opiniones.map((opinion) => (
          <article className={opinion.hidden ? 'admin-review is-hidden' : 'admin-review'} key={opinion.id}>
            <div className="admin-review-top">
              <strong>{'★'.repeat(opinion.rating)}{'☆'.repeat(5 - opinion.rating)}</strong>
              <span>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(opinion.createdAt))}</span>
            </div>
            <p>{opinion.comment}</p>
            <div className="admin-review-bottom">
              <span>{opinion.displayName || 'Anónimo'}{opinion.hidden ? ' · Oculta' : ''}</span>
              <div>
                <button className="admin-button admin-button-quiet" onClick={() => cambiarVisibilidad(opinion, !opinion.hidden)} type="button">
                  {opinion.hidden ? 'Publicar' : 'Ocultar'}
                </button>
                <button className="admin-button admin-button-danger" onClick={() => eliminar(opinion)} type="button">Borrar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function PanelDenuncias({ token, onError, onNotice }) {
  const [denuncias, setDenuncias] = useState([])
  const [cargando, setCargando] = useState(true)

  async function recargar() {
    setCargando(true)
    try {
      setDenuncias(await solicitarApi('/api/admin/denuncias-opiniones', { token }))
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { recargar() }, [token])

  async function actualizarEstado(denuncia, estado) {
    try {
      await solicitarApi(`/api/admin/denuncias-opiniones/${denuncia.id}`, {
        method: 'PATCH',
        token,
        body: { status: estado },
      })
      setDenuncias((actuales) => actuales.filter((elemento) => elemento.id !== denuncia.id))
      onNotice(estado === 'resolved' ? 'Denuncia marcada como revisada.' : 'Denuncia descartada.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  async function ocultarYResolver(denuncia) {
    try {
      await solicitarApi(`/api/admin/opiniones/${denuncia.review.id}`, {
        method: 'PATCH',
        token,
        body: { hidden: true },
      })
      await solicitarApi(`/api/admin/denuncias-opiniones/${denuncia.id}`, {
        method: 'PATCH',
        token,
        body: { status: 'resolved' },
      })
      setDenuncias((actuales) => actuales.filter((elemento) => elemento.id !== denuncia.id))
      onNotice('Opinión oculta y denuncia revisada.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  if (cargando) return <p className="admin-muted">Cargando denuncias…</p>
  return (
    <section className="admin-panel">
      <h2>Denuncias de opiniones</h2>
      <p className="admin-muted">Revisá cada reporte y resolvelo, descartalo o escondé la opinión. Las denuncias abiertas se conservan hasta que se atienden.</p>
      {!denuncias.length && <p className="admin-empty">No hay denuncias pendientes.</p>}
      <div className="admin-review-list">
        {denuncias.map((denuncia) => (
          <article className="admin-review" key={denuncia.id}>
            <div className="admin-review-top">
              <strong>{denuncia.target === 'user' ? 'Denuncia de autor · ' : ''}{({
                harassment: 'Acoso u ofensa',
                privacy: 'Datos personales',
                spam: 'Spam',
                other: 'Otro motivo',
              })[denuncia.reason] || 'Otro motivo'}</strong>
              <span>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(denuncia.createdAt))}</span>
            </div>
            <p><strong>{denuncia.review.displayName || 'Anónimo'}:</strong> {denuncia.review.comment}</p>
            {denuncia.details && <p className="admin-muted">Detalle: {denuncia.details}</p>}
            <div className="admin-review-bottom">
              <span>Opinión #{denuncia.review.id}</span>
              <div>
                <button className="admin-button admin-button-danger" onClick={() => ocultarYResolver(denuncia)} type="button">Ocultar y resolver</button>
                <button className="admin-button admin-button-quiet" onClick={() => actualizarEstado(denuncia, 'resolved')} type="button">Marcar revisada</button>
                <button className="admin-button admin-button-quiet" onClick={() => actualizarEstado(denuncia, 'dismissed')} type="button">Descartar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function PanelContenido({ tipo, token, onError, onNotice }) {
  const esTestimonio = tipo === 'testimonio'
  const [elementos, setElementos] = useState([])
  const [archivos, setArchivos] = useState([])
  const [descripcion, setDescripcion] = useState('')
  const [origen, setOrigen] = useState(esTestimonio ? 'WhatsApp' : '')
  const [categoria, setCategoria] = useState('cabinet')
  const [cargando, setCargando] = useState(true)
  const [cargandoImagenes, setCargandoImagenes] = useState(false)
  const [reordenando, setReordenando] = useState(false)
  const [actualizandoDestacada, setActualizandoDestacada] = useState(false)
  const [progresoCarga, setProgresoCarga] = useState(null)
  const [fallosCarga, setFallosCarga] = useState([])
  const referenciaEntradaArchivo = useRef(null)

  async function recargar() {
    setCargando(true)
    try {
      setElementos(await solicitarApi(`/api/admin/contenido?type=${tipo}`, { token }))
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { recargar() }, [token, tipo])

  async function enviarFormulario(evento) {
    evento.preventDefault()
    if (!archivos.length) {
      onError('Elegí al menos una imagen antes de cargar.')
      return
    }

    const archivosSeleccionados = archivos
    const descripcionLote = descripcion
    const origenLote = origen
    const categoriaLote = categoria
    const elementosCreados = []
    const fallos = []
    setCargandoImagenes(true)
    setFallosCarga([])

    try {
      for (let indice = 0; indice < archivosSeleccionados.length; indice += 1) {
        const archivo = archivosSeleccionados[indice]
        setProgresoCarga({ current: indice + 1, total: archivosSeleccionados.length, fileName: archivo.name })
        const datos = new FormData()
        datos.set('image', archivo)
        datos.set('type', tipo)
        datos.set('category', esTestimonio ? 'general' : categoriaLote)
        datos.set('caption', descripcionLote)
        datos.set('source', esTestimonio ? origenLote : '')

        try {
          const creado = await solicitarApi('/api/admin/contenido', { method: 'POST', token, body: datos })
          elementosCreados.push(creado)
        } catch (errorSolicitud) {
          fallos.push({ fileName: archivo.name, message: errorSolicitud.message })
        }
      }

      if (elementosCreados.length) {
        setElementos((actuales) => [...elementosCreados.reverse(), ...actuales])
      }
      setFallosCarga(fallos)
      setArchivos([])
      if (referenciaEntradaArchivo.current) referenciaEntradaArchivo.current.value = ''

      if (fallos.length) {
        onError(`Se cargaron ${elementosCreados.length} de ${archivosSeleccionados.length}; revisá los archivos que fallaron.`)
      } else {
        setDescripcion('')
        const cantidad = elementosCreados.length
        onNotice(esTestimonio
          ? cantidad === 1 ? 'Se cargó 1 testimonio.' : `Se cargaron ${cantidad} testimonios.`
          : cantidad === 1 ? 'Se cargó 1 foto.' : `Se cargaron ${cantidad} fotos.`)
      }
    } finally {
      setCargandoImagenes(false)
      setProgresoCarga(null)
    }
  }

  async function alternarVisibilidad(elemento) {
    try {
      const actualizado = await solicitarApi(`/api/admin/contenido/${elemento.id}`, {
        method: 'PATCH',
        token,
        body: { visible: !elemento.visible },
      })
      setElementos((actuales) => actuales.map((elemento) => elemento.id === actualizado.id ? actualizado : elemento))
      onNotice(actualizado.visible ? 'El contenido quedó publicado.' : 'El contenido quedó oculto.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  async function asignarUbicacionDestacada(elemento, categoria) {
    if (actualizandoDestacada) return
    setActualizandoDestacada(true)
    try {
      const actualizado = await solicitarApi(`/api/admin/contenido/${elemento.id}`, {
        method: 'PATCH',
        token,
        body: { category: categoria || 'general' },
      })
      setElementos((actuales) => actuales.map((elemento) => {
        if (elemento.id === actualizado.id) return actualizado
        if (categoria && elemento.category === categoria) return { ...elemento, category: 'general' }
        return elemento
      }))
      onNotice(categoria
        ? `La foto se mostrará en “${etiquetasCategorias[categoria]}”.`
        : 'La foto quedó solo en la galería.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    } finally {
      setActualizandoDestacada(false)
    }
  }

  async function eliminar(elemento) {
    if (!window.confirm('¿Borrar esta imagen y quitarla de la página?')) return
    try {
      await solicitarApi(`/api/admin/contenido/${elemento.id}`, { method: 'DELETE', token })
      setElementos((actuales) => actuales.filter((elementoActual) => elementoActual.id !== elemento.id))
      onNotice('Imagen borrada.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    }
  }

  async function moverElemento(indice, direccion) {
    const indiceDestino = indice + direccion
    if (reordenando || indiceDestino < 0 || indiceDestino >= elementos.length) return

    const elementosOrdenados = [...elementos]
    const [elementoMovido] = elementosOrdenados.splice(indice, 1)
    elementosOrdenados.splice(indiceDestino, 0, elementoMovido)
    setReordenando(true)
    try {
      const elementosActualizados = await solicitarApi('/api/admin/contenido/orden', {
        method: 'PATCH',
        token,
        body: { type: tipo, orderedIds: elementosOrdenados.map((elemento) => elemento.id) },
      })
      setElementos(elementosActualizados)
      onNotice('Orden actualizado; ya se refleja en la página.')
    } catch (errorSolicitud) {
      onError(errorSolicitud.message)
    } finally {
      setReordenando(false)
    }
  }

  return (
    <section className="admin-panel">
      <h2>{esTestimonio ? 'Mensajes anteriores' : 'Galería del espacio'}</h2>
      <p className="admin-muted">
        {esTestimonio
          ? 'Seleccioná varias capturas de WhatsApp o Facebook para subirlas juntas. El origen y la descripción se aplican a todo el lote. Usá Subir/Bajar para ordenar cómo aparecen. Pedí permiso y tapá datos personales antes de publicar.'
          : 'Cargá fotos del gabinete, las sesiones o los diplomas. Usá Subir/Bajar para ordenar cómo aparecen. En cada foto podés elegir una ubicación destacada de la portada; esa foto también seguirá en la galería. No publiques imágenes de clientes sin su permiso.'}
      </p>
      <form className="admin-upload-form" onSubmit={enviarFormulario}>
        <label>
          {esTestimonio ? 'Imágenes de mensajes' : 'Imágenes'} (JPG, PNG o WebP; hasta 4 MB c/u)
          <input
            accept="image/jpeg,image/png,image/webp"
            disabled={cargandoImagenes}
            multiple
            onChange={(evento) => {
              setArchivos(Array.from(evento.target.files || []))
              setFallosCarga([])
            }}
            ref={referenciaEntradaArchivo}
            required
            type="file"
          />
          {archivos.length > 0 && <span className="admin-file-count">{archivos.length} imágenes seleccionadas</span>}
        </label>
        {esTestimonio ? (
          <label>
            Origen del mensaje
            <select disabled={cargandoImagenes} onChange={(evento) => setOrigen(evento.target.value)} value={origen}>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Facebook">Facebook</option>
            </select>
          </label>
        ) : (
          <label>
            Categoría
            <select disabled={cargandoImagenes} onChange={(evento) => setCategoria(evento.target.value)} value={categoria}>
              <option value="cabinet">Gabinete</option>
              <option value="massage">Masaje</option>
              <option value="certificate">Diploma / formación</option>
              <option value="general">Otra</option>
            </select>
          </label>
        )}
        <label>
          Descripción <span className="optional">(opcional)</span>
          <input disabled={cargandoImagenes} maxLength="240" onChange={(evento) => setDescripcion(evento.target.value)} value={descripcion} />
        </label>
        <button className="admin-button admin-button-primary" disabled={cargandoImagenes} type="submit">
          {cargandoImagenes
            ? `Subiendo ${progresoCarga?.current || 0} de ${progresoCarga?.total || archivos.length}…`
            : archivos.length > 1
              ? `Cargar ${archivos.length} imágenes`
              : esTestimonio ? 'Cargar testimonio' : 'Cargar imagen'}
        </button>
      </form>

      {cargandoImagenes && progresoCarga && (
        <p aria-live="polite" className="admin-upload-progress" role="status">
          Subiendo {progresoCarga.current} de {progresoCarga.total}: {progresoCarga.fileName}
        </p>
      )}
      {fallosCarga.length > 0 && (
        <div className="admin-upload-failures" role="alert">
          <strong>No se pudieron cargar estos archivos:</strong>
          <ul>
            {fallosCarga.map((fallo, indice) => (
              <li key={`${fallo.fileName}-${indice}`}>
                {fallo.fileName}: {fallo.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      {cargando && <p className="admin-muted">Cargando imágenes…</p>}
      {!cargando && !elementos.length && <p className="admin-empty">Todavía no hay contenido cargado.</p>}
      <div className="admin-media-grid">
        {elementos.map((elemento, indice) => (
          <article className={elemento.visible ? 'admin-media-card' : 'admin-media-card is-hidden'} key={elemento.id}>
            <img alt={elemento.caption || (esTestimonio ? 'Captura de un mensaje de experiencia' : 'Foto de la galería')} src={urlImagenApi(elemento.imageUrl)} />
            <div className="admin-media-info">
              <strong>{elemento.caption || (esTestimonio ? `Mensaje de ${elemento.source || 'una clienta'}` : etiquetasCategorias[elemento.category] || elemento.category)}</strong>
              <span>{elemento.visible ? 'Visible en la página' : 'Oculta'}</span>
              {!esTestimonio && (
                <label className="admin-featured-select">
                  Mostrar también en
                  <select
                    disabled={actualizandoDestacada || !elemento.visible}
                    onChange={(evento) => asignarUbicacionDestacada(elemento, evento.target.value)}
                    value={ubicacionesDestacadas.some((ubicacion) => ubicacion.value === elemento.category) ? elemento.category : ''}
                  >
                    <option value="">Solo en la galería</option>
                    {ubicacionesDestacadas.map((ubicacion) => (
                      <option key={ubicacion.value} value={ubicacion.value}>{ubicacion.label}</option>
                    ))}
                  </select>
                </label>
              )}
              <div>
                <button
                  aria-label={`Subir imagen ${indice + 1}`}
                  className="admin-button admin-button-quiet"
                  disabled={reordenando || indice === 0}
                  onClick={() => moverElemento(indice, -1)}
                  title="Subir"
                  type="button"
                >
                  ↑ Subir
                </button>
                <button
                  aria-label={`Bajar imagen ${indice + 1}`}
                  className="admin-button admin-button-quiet"
                  disabled={reordenando || indice === elementos.length - 1}
                  onClick={() => moverElemento(indice, 1)}
                  title="Bajar"
                  type="button"
                >
                  ↓ Bajar
                </button>
                <button className="admin-button admin-button-quiet" onClick={() => alternarVisibilidad(elemento)} type="button">
                  {elemento.visible ? 'Ocultar' : 'Publicar'}
                </button>
                <button className="admin-button admin-button-danger" onClick={() => eliminar(elemento)} type="button">Borrar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function PanelMetricas({ token, onError }) {
  const [metricas, setMetricas] = useState(null)

  useEffect(() => {
    solicitarApi('/api/admin/analytics', { token })
      .then(setMetricas)
      .catch((errorSolicitud) => onError(errorSolicitud.message))
  }, [token, onError])

  if (!metricas) return <p className="admin-muted">Cargando métricas…</p>
  const etiquetas = {
    page_view: 'Visitas a la página',
    booking_click: 'Consultas de turno',
    review_submitted: 'Opiniones enviadas',
  }
  return (
    <section className="admin-panel">
      <h2>Actividad de los últimos 30 días</h2>
      <p className="admin-muted">Conteos agregados propios; no se guardan IP, identidad ni datos personales de visitantes.</p>
      <div className="metric-summary">
        <div><strong>{metricas.reviewsCount}</strong><span>Opiniones recibidas</span></div>
        <div><strong>{metricas.visibleContentCount}</strong><span>Imágenes visibles</span></div>
        <div><strong>{metricas.events.reduce((acumulado, elemento) => acumulado + elemento.count, 0)}</strong><span>Eventos registrados</span></div>
      </div>
      {!metricas.events.length && <p className="admin-empty">Todavía no hay actividad registrada.</p>}
      <div className="metric-table-wrap">
        <table className="metric-table">
          <thead><tr><th>Día</th><th>Actividad</th><th>Cantidad</th></tr></thead>
          <tbody>
            {metricas.events.map((evento) => (
              <tr key={`${evento.day}-${evento.name}`}>
                <td>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${evento.day}T12:00:00Z`))}</td>
                <td>{etiquetas[evento.name] || evento.name}</td>
                <td>{evento.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Administracion() {
  const [sesion, setSesion] = useState(null)
  const [pestana, setPestana] = useState('services')
  const [errorSolicitud, setErrorSolicitud] = useState('')
  const [aviso, setAviso] = useState('')
  const [verificando, setVerificando] = useState(true)

  useEffect(() => {
    const token = sessionStorage.getItem('rocio-admin-token')
    if (!token) {
      setVerificando(false)
      return
    }
    solicitarApi('/api/admin/me', { token })
      .then((administrador) => setSesion({ token, username: administrador.username }))
      .catch(() => sessionStorage.removeItem('rocio-admin-token'))
      .finally(() => setVerificando(false))
  }, [])

  function iniciarSesion(datos) {
    sessionStorage.setItem('rocio-admin-token', datos.token)
    setSesion(datos)
  }

  function cerrarSesion() {
    sessionStorage.removeItem('rocio-admin-token')
    setSesion(null)
    setPestana('services')
  }

  const mostrarError = useCallback((mensaje) => {
    setAviso('')
    setErrorSolicitud(mensaje)
  }, [])

  const mostrarAviso = useCallback((mensaje) => {
    setErrorSolicitud('')
    setAviso(mensaje)
  }, [])

  if (verificando) return <main className="admin-login-page"><p className="admin-muted">Verificando sesión…</p></main>
  if (!sesion) return <InicioSesionAdmin onLogin={iniciarSesion} />

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a className="admin-brand" href="/">Rocío López <span>· ADMIN</span></a>
        <div><span>{sesion.username}</span><button className="admin-button admin-button-quiet" onClick={cerrarSesion} type="button">Cerrar sesión</button></div>
      </header>
      <div className="admin-container">
        <div className="admin-heading">
          <span className="admin-kicker">PANEL DE CONTROL</span>
          <h1>Administración</h1>
        </div>
        <nav aria-label="Secciones de administración" className="admin-tabs">
          {pestanas.map((elemento) => (
            <button aria-current={pestana === elemento.id ? 'page' : undefined} className={pestana === elemento.id ? 'is-active' : ''} key={elemento.id} onClick={() => { setPestana(elemento.id); setErrorSolicitud(''); setAviso('') }} type="button">
              {elemento.label}
            </button>
          ))}
        </nav>
        {errorSolicitud && <p className="admin-alert admin-error" role="alert">{errorSolicitud}</p>}
        {aviso && <p className="admin-alert admin-success" role="status">{aviso}</p>}
        {pestana === 'services' && <PanelPrecios onError={mostrarError} onNotice={mostrarAviso} token={sesion.token} />}
        {pestana === 'reviews' && <PanelOpiniones onError={mostrarError} onNotice={mostrarAviso} token={sesion.token} />}
        {pestana === 'reports' && <PanelDenuncias onError={mostrarError} onNotice={mostrarAviso} token={sesion.token} />}
        {pestana === 'galeria' && <PanelContenido onError={mostrarError} onNotice={mostrarAviso} token={sesion.token} tipo="galeria" />}
        {pestana === 'testimonios' && <PanelContenido onError={mostrarError} onNotice={mostrarAviso} token={sesion.token} tipo="testimonio" />}
        {pestana === 'analytics' && <PanelMetricas onError={mostrarError} token={sesion.token} />}
      </div>
    </main>
  )
}
