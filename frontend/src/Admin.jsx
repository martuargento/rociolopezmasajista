import { useCallback, useEffect, useRef, useState } from 'react'
import { apiImageUrl, apiRequest } from './api'
import './admin.css'

const tabs = [
  { id: 'services', label: 'Precios' },
  { id: 'reviews', label: 'Opiniones' },
  { id: 'reports', label: 'Denuncias' },
  { id: 'gallery', label: 'Fotos' },
  { id: 'testimonials', label: 'Testimonios' },
  { id: 'analytics', label: 'Métricas' },
]

const featuredLocations = [
  { value: 'featured-hero', label: 'Portada principal' },
  { value: 'featured-service-30', label: 'Servicio de 30 minutos' },
  { value: 'featured-service-60', label: 'Servicio de 60 minutos' },
  { value: 'featured-space', label: 'Foto del gabinete' },
]

const categoryLabels = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
  'featured-hero': 'Portada principal',
  'featured-service-30': 'Servicio de 30 minutos',
  'featured-service-60': 'Servicio de 60 minutos',
  'featured-space': 'Foto del gabinete',
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { username, password },
      })
      onLogin(session)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-page">
      <a className="admin-back-link" href="/">← Volver a la página</a>
      <form className="admin-login-card" onSubmit={submit}>
        <span className="admin-kicker">ROCÍO LÓPEZ · ADMINISTRACIÓN</span>
        <h1>Hola, Rocío.</h1>
        <p>Ingresá con tu cuenta administrativa para gestionar precios y contenido.</p>
        <label>
          Usuario
          <input autoComplete="username" onChange={(event) => setUsername(event.target.value)} required value={username} />
        </label>
        <label htmlFor="admin-password">
          Contraseña
        </label>
        <div className="admin-password-control">
          <input
            autoComplete="current-password"
            id="admin-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type={passwordVisible ? 'text' : 'password'}
            value={password}
          />
          <button
            aria-label={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={passwordVisible}
            className="admin-password-toggle"
            onClick={() => setPasswordVisible((visible) => !visible)}
            type="button"
          >
            {passwordVisible ? 'Ocultar' : 'Ver'}
          </button>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="admin-button admin-button-primary" disabled={loading} type="submit">
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
  )
}

function PricesPanel({ token, onError, onNotice }) {
  const [services, setServices] = useState([])
  const [prices, setPrices] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/api/admin/services', { token })
      .then((items) => {
        setServices(items)
        setPrices(Object.fromEntries(items.map((item) => [item.id, String(item.priceArs)])))
      })
      .catch((error) => onError(error.message))
      .finally(() => setLoading(false))
  }, [token, onError])

  async function savePrice(service) {
    const priceArs = Number(prices[service.id])
    if (!Number.isInteger(priceArs) || priceArs < 0) {
      onError('Ingresá un precio entero igual o mayor que cero.')
      return
    }
    try {
      const updated = await apiRequest(`/api/admin/services/${service.id}`, {
        method: 'PATCH',
        token,
        body: { priceArs },
      })
      setServices((current) => current.map((item) => item.id === updated.id ? updated : item))
      onNotice('Precio actualizado. Ya se refleja en la web y la solicitud de turno.')
    } catch (error) {
      onError(error.message)
    }
  }

  if (loading) return <p className="admin-muted">Cargando servicios…</p>
  if (!services.length) return <p className="admin-muted">No hay servicios cargados. Volvé a ejecutar el seed de la base de datos.</p>

  return (
    <section className="admin-panel">
      <h2>Precios de los servicios</h2>
      <p className="admin-muted">Los importes se expresan en pesos argentinos. Usá 0 para mostrar “Consultar precio”.</p>
      <div className="admin-service-list">
        {services.map((service) => (
          <article className="admin-service-row" key={service.id}>
            <div>
              <strong>{service.name}</strong>
              <span>{service.durationMinutes} minutos · {service.description}</span>
            </div>
            <label>
              <span className="sr-only">Precio para {service.name}</span>
              <span className="currency-prefix">$</span>
              <input
                inputMode="numeric"
                min="0"
                onChange={(event) => setPrices((current) => ({ ...current, [service.id]: event.target.value }))}
                type="number"
                value={prices[service.id] ?? ''}
              />
            </label>
            <button className="admin-button" onClick={() => savePrice(service)} type="button">Guardar</button>
          </article>
        ))}
      </div>
    </section>
  )
}

function ReviewsPanel({ token, onError, onNotice }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  async function reload() {
    setLoading(true)
    try {
      setReviews(await apiRequest('/api/admin/reviews', { token }))
    } catch (error) {
      onError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [token])

  async function setHidden(review, hidden) {
    try {
      const updated = await apiRequest(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        token,
        body: { hidden },
      })
      setReviews((current) => current.map((item) => item.id === updated.id ? updated : item))
      onNotice(hidden ? 'La opinión quedó oculta.' : 'La opinión volvió a publicarse.')
    } catch (error) {
      onError(error.message)
    }
  }

  async function remove(review) {
    if (!window.confirm('¿Borrar esta opinión de forma permanente?')) return
    try {
      await apiRequest(`/api/admin/reviews/${review.id}`, { method: 'DELETE', token })
      setReviews((current) => current.filter((item) => item.id !== review.id))
      onNotice('Opinión borrada.')
    } catch (error) {
      onError(error.message)
    }
  }

  if (loading) return <p className="admin-muted">Cargando opiniones…</p>
  return (
    <section className="admin-panel">
      <h2>Opiniones con estrellas</h2>
      <p className="admin-muted">Las reseñas nuevas se publican inmediatamente; podés ocultarlas o borrarlas.</p>
      {!reviews.length && <p className="admin-empty">Todavía no hay opiniones.</p>}
      <div className="admin-review-list">
        {reviews.map((review) => (
          <article className={review.hidden ? 'admin-review is-hidden' : 'admin-review'} key={review.id}>
            <div className="admin-review-top">
              <strong>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</strong>
              <span>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(review.createdAt))}</span>
            </div>
            <p>{review.comment}</p>
            <div className="admin-review-bottom">
              <span>{review.displayName || 'Anónimo'}{review.hidden ? ' · Oculta' : ''}</span>
              <div>
                <button className="admin-button admin-button-quiet" onClick={() => setHidden(review, !review.hidden)} type="button">
                  {review.hidden ? 'Publicar' : 'Ocultar'}
                </button>
                <button className="admin-button admin-button-danger" onClick={() => remove(review)} type="button">Borrar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ReviewReportsPanel({ token, onError, onNotice }) {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)

  async function reload() {
    setLoading(true)
    try {
      setReports(await apiRequest('/api/admin/review-reports', { token }))
    } catch (error) {
      onError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [token])

  async function updateStatus(report, status) {
    try {
      await apiRequest(`/api/admin/review-reports/${report.id}`, {
        method: 'PATCH',
        token,
        body: { status },
      })
      setReports((current) => current.filter((item) => item.id !== report.id))
      onNotice(status === 'resolved' ? 'Denuncia marcada como revisada.' : 'Denuncia descartada.')
    } catch (error) {
      onError(error.message)
    }
  }

  async function hideAndResolve(report) {
    try {
      await apiRequest(`/api/admin/reviews/${report.review.id}`, {
        method: 'PATCH',
        token,
        body: { hidden: true },
      })
      await apiRequest(`/api/admin/review-reports/${report.id}`, {
        method: 'PATCH',
        token,
        body: { status: 'resolved' },
      })
      setReports((current) => current.filter((item) => item.id !== report.id))
      onNotice('Opinión oculta y denuncia revisada.')
    } catch (error) {
      onError(error.message)
    }
  }

  if (loading) return <p className="admin-muted">Cargando denuncias…</p>
  return (
    <section className="admin-panel">
      <h2>Denuncias de opiniones</h2>
      <p className="admin-muted">Revisá cada reporte y resolvelo, descartalo o escondé la opinión. Las denuncias abiertas se conservan hasta que se atienden.</p>
      {!reports.length && <p className="admin-empty">No hay denuncias pendientes.</p>}
      <div className="admin-review-list">
        {reports.map((report) => (
          <article className="admin-review" key={report.id}>
            <div className="admin-review-top">
              <strong>{report.target === 'user' ? 'Denuncia de autor · ' : ''}{({
                harassment: 'Acoso u ofensa',
                privacy: 'Datos personales',
                spam: 'Spam',
                other: 'Otro motivo',
              })[report.reason] || 'Otro motivo'}</strong>
              <span>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' }).format(new Date(report.createdAt))}</span>
            </div>
            <p><strong>{report.review.displayName || 'Anónimo'}:</strong> {report.review.comment}</p>
            {report.details && <p className="admin-muted">Detalle: {report.details}</p>}
            <div className="admin-review-bottom">
              <span>Opinión #{report.review.id}</span>
              <div>
                <button className="admin-button admin-button-danger" onClick={() => hideAndResolve(report)} type="button">Ocultar y resolver</button>
                <button className="admin-button admin-button-quiet" onClick={() => updateStatus(report, 'resolved')} type="button">Marcar revisada</button>
                <button className="admin-button admin-button-quiet" onClick={() => updateStatus(report, 'dismissed')} type="button">Descartar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ContentPanel({ type, token, onError, onNotice }) {
  const isTestimonial = type === 'testimonial'
  const [items, setItems] = useState([])
  const [files, setFiles] = useState([])
  const [caption, setCaption] = useState('')
  const [source, setSource] = useState(isTestimonial ? 'WhatsApp' : '')
  const [category, setCategory] = useState('cabinet')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [updatingFeatured, setUpdatingFeatured] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(null)
  const [uploadFailures, setUploadFailures] = useState([])
  const fileInputRef = useRef(null)

  async function reload() {
    setLoading(true)
    try {
      setItems(await apiRequest(`/api/admin/content?type=${type}`, { token }))
    } catch (error) {
      onError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { reload() }, [token, type])

  async function submit(event) {
    event.preventDefault()
    if (!files.length) {
      onError('Elegí al menos una imagen antes de cargar.')
      return
    }

    const selectedFiles = files
    const batchCaption = caption
    const batchSource = source
    const batchCategory = category
    const createdItems = []
    const failures = []
    setUploading(true)
    setUploadFailures([])

    try {
      for (let index = 0; index < selectedFiles.length; index += 1) {
        const file = selectedFiles[index]
        setUploadProgress({ current: index + 1, total: selectedFiles.length, fileName: file.name })
        const data = new FormData()
        data.set('image', file)
        data.set('type', type)
        data.set('category', isTestimonial ? 'general' : batchCategory)
        data.set('caption', batchCaption)
        data.set('source', isTestimonial ? batchSource : '')

        try {
          const created = await apiRequest('/api/admin/content', { method: 'POST', token, body: data })
          createdItems.push(created)
        } catch (error) {
          failures.push({ fileName: file.name, message: error.message })
        }
      }

      if (createdItems.length) {
        setItems((current) => [...createdItems.reverse(), ...current])
      }
      setUploadFailures(failures)
      setFiles([])
      if (fileInputRef.current) fileInputRef.current.value = ''

      if (failures.length) {
        onError(`Se cargaron ${createdItems.length} de ${selectedFiles.length}; revisá los archivos que fallaron.`)
      } else {
        setCaption('')
        const count = createdItems.length
        onNotice(isTestimonial
          ? count === 1 ? 'Se cargó 1 testimonio.' : `Se cargaron ${count} testimonios.`
          : count === 1 ? 'Se cargó 1 foto.' : `Se cargaron ${count} fotos.`)
      }
    } finally {
      setUploading(false)
      setUploadProgress(null)
    }
  }

  async function toggle(item) {
    try {
      const updated = await apiRequest(`/api/admin/content/${item.id}`, {
        method: 'PATCH',
        token,
        body: { visible: !item.visible },
      })
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry))
      onNotice(updated.visible ? 'El contenido quedó publicado.' : 'El contenido quedó oculto.')
    } catch (error) {
      onError(error.message)
    }
  }

  async function assignFeaturedLocation(item, category) {
    if (updatingFeatured) return
    setUpdatingFeatured(true)
    try {
      const updated = await apiRequest(`/api/admin/content/${item.id}`, {
        method: 'PATCH',
        token,
        body: { category: category || 'general' },
      })
      setItems((current) => current.map((entry) => {
        if (entry.id === updated.id) return updated
        if (category && entry.category === category) return { ...entry, category: 'general' }
        return entry
      }))
      onNotice(category
        ? `La foto se mostrará en “${categoryLabels[category]}”.`
        : 'La foto quedó solo en la galería.')
    } catch (error) {
      onError(error.message)
    } finally {
      setUpdatingFeatured(false)
    }
  }

  async function remove(item) {
    if (!window.confirm('¿Borrar esta imagen y quitarla de la página?')) return
    try {
      await apiRequest(`/api/admin/content/${item.id}`, { method: 'DELETE', token })
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      onNotice('Imagen borrada.')
    } catch (error) {
      onError(error.message)
    }
  }

  async function moveItem(index, direction) {
    const targetIndex = index + direction
    if (ordering || targetIndex < 0 || targetIndex >= items.length) return

    const orderedItems = [...items]
    const [movedItem] = orderedItems.splice(index, 1)
    orderedItems.splice(targetIndex, 0, movedItem)
    setOrdering(true)
    try {
      const updatedItems = await apiRequest('/api/admin/content/order', {
        method: 'PATCH',
        token,
        body: { type, orderedIds: orderedItems.map((item) => item.id) },
      })
      setItems(updatedItems)
      onNotice('Orden actualizado; ya se refleja en la página.')
    } catch (error) {
      onError(error.message)
    } finally {
      setOrdering(false)
    }
  }

  return (
    <section className="admin-panel">
      <h2>{isTestimonial ? 'Mensajes anteriores' : 'Galería del espacio'}</h2>
      <p className="admin-muted">
        {isTestimonial
          ? 'Seleccioná varias capturas de WhatsApp o Facebook para subirlas juntas. El origen y la descripción se aplican a todo el lote. Usá Subir/Bajar para ordenar cómo aparecen. Pedí permiso y tapá datos personales antes de publicar.'
          : 'Cargá fotos del gabinete, las sesiones o los diplomas. Usá Subir/Bajar para ordenar cómo aparecen. En cada foto podés elegir una ubicación destacada de la portada; esa foto también seguirá en la galería. No publiques imágenes de clientes sin su permiso.'}
      </p>
      <form className="admin-upload-form" onSubmit={submit}>
        <label>
          {isTestimonial ? 'Imágenes de mensajes' : 'Imágenes'} (JPG, PNG o WebP; hasta 4 MB c/u)
          <input
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            multiple
            onChange={(event) => {
              setFiles(Array.from(event.target.files || []))
              setUploadFailures([])
            }}
            ref={fileInputRef}
            required
            type="file"
          />
          {files.length > 0 && <span className="admin-file-count">{files.length} imágenes seleccionadas</span>}
        </label>
        {isTestimonial ? (
          <label>
            Origen del mensaje
            <select disabled={uploading} onChange={(event) => setSource(event.target.value)} value={source}>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Facebook">Facebook</option>
            </select>
          </label>
        ) : (
          <label>
            Categoría
            <select disabled={uploading} onChange={(event) => setCategory(event.target.value)} value={category}>
              <option value="cabinet">Gabinete</option>
              <option value="massage">Masaje</option>
              <option value="certificate">Diploma / formación</option>
              <option value="general">Otra</option>
            </select>
          </label>
        )}
        <label>
          Descripción <span className="optional">(opcional)</span>
          <input disabled={uploading} maxLength="240" onChange={(event) => setCaption(event.target.value)} value={caption} />
        </label>
        <button className="admin-button admin-button-primary" disabled={uploading} type="submit">
          {uploading
            ? `Subiendo ${uploadProgress?.current || 0} de ${uploadProgress?.total || files.length}…`
            : files.length > 1
              ? `Cargar ${files.length} imágenes`
              : isTestimonial ? 'Cargar testimonio' : 'Cargar imagen'}
        </button>
      </form>

      {uploading && uploadProgress && (
        <p aria-live="polite" className="admin-upload-progress" role="status">
          Subiendo {uploadProgress.current} de {uploadProgress.total}: {uploadProgress.fileName}
        </p>
      )}
      {uploadFailures.length > 0 && (
        <div className="admin-upload-failures" role="alert">
          <strong>No se pudieron cargar estos archivos:</strong>
          <ul>
            {uploadFailures.map((failure, index) => (
              <li key={`${failure.fileName}-${index}`}>
                {failure.fileName}: {failure.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      {loading && <p className="admin-muted">Cargando imágenes…</p>}
      {!loading && !items.length && <p className="admin-empty">Todavía no hay contenido cargado.</p>}
      <div className="admin-media-grid">
        {items.map((item, index) => (
          <article className={item.visible ? 'admin-media-card' : 'admin-media-card is-hidden'} key={item.id}>
            <img alt={item.caption || (isTestimonial ? 'Captura de un mensaje de experiencia' : 'Foto de la galería')} src={apiImageUrl(item.imageUrl)} />
            <div className="admin-media-info">
              <strong>{item.caption || (isTestimonial ? `Mensaje de ${item.source || 'una clienta'}` : categoryLabels[item.category] || item.category)}</strong>
              <span>{item.visible ? 'Visible en la página' : 'Oculta'}</span>
              {!isTestimonial && (
                <label className="admin-featured-select">
                  Mostrar también en
                  <select
                    disabled={updatingFeatured || !item.visible}
                    onChange={(event) => assignFeaturedLocation(item, event.target.value)}
                    value={featuredLocations.some((location) => location.value === item.category) ? item.category : ''}
                  >
                    <option value="">Solo en la galería</option>
                    {featuredLocations.map((location) => (
                      <option key={location.value} value={location.value}>{location.label}</option>
                    ))}
                  </select>
                </label>
              )}
              <div>
                <button
                  aria-label={`Subir imagen ${index + 1}`}
                  className="admin-button admin-button-quiet"
                  disabled={ordering || index === 0}
                  onClick={() => moveItem(index, -1)}
                  title="Subir"
                  type="button"
                >
                  ↑ Subir
                </button>
                <button
                  aria-label={`Bajar imagen ${index + 1}`}
                  className="admin-button admin-button-quiet"
                  disabled={ordering || index === items.length - 1}
                  onClick={() => moveItem(index, 1)}
                  title="Bajar"
                  type="button"
                >
                  ↓ Bajar
                </button>
                <button className="admin-button admin-button-quiet" onClick={() => toggle(item)} type="button">
                  {item.visible ? 'Ocultar' : 'Publicar'}
                </button>
                <button className="admin-button admin-button-danger" onClick={() => remove(item)} type="button">Borrar</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function MetricsPanel({ token, onError }) {
  const [metrics, setMetrics] = useState(null)

  useEffect(() => {
    apiRequest('/api/admin/analytics', { token })
      .then(setMetrics)
      .catch((error) => onError(error.message))
  }, [token, onError])

  if (!metrics) return <p className="admin-muted">Cargando métricas…</p>
  const labels = {
    page_view: 'Visitas a la página',
    booking_click: 'Consultas de turno',
    review_submitted: 'Opiniones enviadas',
  }
  return (
    <section className="admin-panel">
      <h2>Actividad de los últimos 30 días</h2>
      <p className="admin-muted">Conteos agregados propios; no se guardan IP, identidad ni datos personales de visitantes.</p>
      <div className="metric-summary">
        <div><strong>{metrics.reviewsCount}</strong><span>Opiniones recibidas</span></div>
        <div><strong>{metrics.visibleContentCount}</strong><span>Imágenes visibles</span></div>
        <div><strong>{metrics.events.reduce((sum, item) => sum + item.count, 0)}</strong><span>Eventos registrados</span></div>
      </div>
      {!metrics.events.length && <p className="admin-empty">Todavía no hay actividad registrada.</p>}
      <div className="metric-table-wrap">
        <table className="metric-table">
          <thead><tr><th>Día</th><th>Actividad</th><th>Cantidad</th></tr></thead>
          <tbody>
            {metrics.events.map((event) => (
              <tr key={`${event.day}-${event.name}`}>
                <td>{new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${event.day}T12:00:00Z`))}</td>
                <td>{labels[event.name] || event.name}</td>
                <td>{event.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [tab, setTab] = useState('services')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const token = sessionStorage.getItem('rocio-admin-token')
    if (!token) {
      setChecking(false)
      return
    }
    apiRequest('/api/admin/me', { token })
      .then((admin) => setSession({ token, username: admin.username }))
      .catch(() => sessionStorage.removeItem('rocio-admin-token'))
      .finally(() => setChecking(false))
  }, [])

  function login(data) {
    sessionStorage.setItem('rocio-admin-token', data.token)
    setSession(data)
  }

  function logout() {
    sessionStorage.removeItem('rocio-admin-token')
    setSession(null)
    setTab('services')
  }

  const showError = useCallback((message) => {
    setNotice('')
    setError(message)
  }, [])

  const showNotice = useCallback((message) => {
    setError('')
    setNotice(message)
  }, [])

  if (checking) return <main className="admin-login-page"><p className="admin-muted">Verificando sesión…</p></main>
  if (!session) return <Login onLogin={login} />

  return (
    <main className="admin-page">
      <header className="admin-header">
        <a className="admin-brand" href="/">Rocío López <span>· ADMIN</span></a>
        <div><span>{session.username}</span><button className="admin-button admin-button-quiet" onClick={logout} type="button">Cerrar sesión</button></div>
      </header>
      <div className="admin-container">
        <div className="admin-heading">
          <span className="admin-kicker">PANEL DE CONTROL</span>
          <h1>Administración</h1>
        </div>
        <nav aria-label="Secciones de administración" className="admin-tabs">
          {tabs.map((item) => (
            <button aria-current={tab === item.id ? 'page' : undefined} className={tab === item.id ? 'is-active' : ''} key={item.id} onClick={() => { setTab(item.id); setError(''); setNotice('') }} type="button">
              {item.label}
            </button>
          ))}
        </nav>
        {error && <p className="admin-alert admin-error" role="alert">{error}</p>}
        {notice && <p className="admin-alert admin-success" role="status">{notice}</p>}
        {tab === 'services' && <PricesPanel onError={showError} onNotice={showNotice} token={session.token} />}
        {tab === 'reviews' && <ReviewsPanel onError={showError} onNotice={showNotice} token={session.token} />}
        {tab === 'reports' && <ReviewReportsPanel onError={showError} onNotice={showNotice} token={session.token} />}
        {tab === 'gallery' && <ContentPanel onError={showError} onNotice={showNotice} token={session.token} type="gallery" />}
        {tab === 'testimonials' && <ContentPanel onError={showError} onNotice={showNotice} token={session.token} type="testimonial" />}
        {tab === 'analytics' && <MetricsPanel onError={showError} token={session.token} />}
      </div>
    </main>
  )
}
