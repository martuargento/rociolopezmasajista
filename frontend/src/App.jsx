import { useEffect, useState } from 'react'
import { apiImageUrl, apiRequest, trackEvent } from './api'
import ContentGallery from './components/ContentGallery'
import Reviews from './components/Reviews'

const whatsappNumber = '5491166571262'
const bookingTimes = Array.from({ length: 27 }, (_, index) => {
  const minutes = 8 * 60 + index * 30
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
})
const servicePresentationByDuration = {
  60: {
    name: 'Masajes con piedras calientes',
    sessionType: 'SESIÓN / HORA COMPLETA',
    summary: 'Una experiencia completa para aflojar tensiones y recuperar el bienestar de pies a cabeza.',
    detail: 'Masaje completo con piedras calientes',
  },
  30: {
    name: 'Alivio en la espalda',
    sessionType: 'SESIÓN / MEDIA HORA',
    summary: 'Media hora enfocada únicamente en la espalda para soltar contracturas.',
    detail: '30 minutos · Únicamente espalda',
  },
}

function getServicePresentation(service) {
  return servicePresentationByDuration[service.durationMinutes] || {
    name: service.name,
    sessionType: `SESIÓN / ${service.durationMinutes} MIN`,
    summary: service.description,
    detail: service.description,
  }
}

function whatsappLink(message) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
}

function BookingDialog({ selectedService, services, onSelectService, onClose }) {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const today = new Date()
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  function submitRequest(event) {
    event.preventDefault()
    if (!date || !time) {
      setError('Elegí el día y el horario que preferís.')
      return
    }
    if (!bookingTimes.includes(time)) {
      setError('Elegí un horario entre las 08:00 y las 21:00, en intervalos de 30 minutos.')
      return
    }

    const formattedDate = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(`${date}T12:00:00Z`))
    const servicePresentation = getServicePresentation(selectedService)
    const lines = [
      'Hola Rocío, quisiera consultar por un turno:',
      `• Servicio: ${servicePresentation.name} (${selectedService.durationMinutes} min)`,
      selectedService.priceArs > 0
        ? `• Precio publicado: ${new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(selectedService.priceArs)}`
        : '• Precio: a confirmar',
      `• Día: ${formattedDate}`,
      `• Horario preferido: ${time}`,
      name.trim() ? `• Mi nombre: ${name.trim()}` : '',
      note.trim() ? `• Comentario: ${note.trim()}` : '',
      '',
      'Entiendo que el turno queda sujeto a confirmación.',
    ].filter(Boolean)

    window.open(whatsappLink(lines.join('\n')), '_blank', 'noopener,noreferrer')
    void trackEvent('booking_click')
    onClose()
  }

  if (!selectedService) return null

  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="booking-title"
        aria-modal="true"
        className="booking-dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Cerrar" className="dialog-close" onClick={onClose} type="button">
          ×
        </button>
        <span className="eyebrow">Tu momento empieza acá</span>
        <h2 id="booking-title">Pedí tu turno</h2>
        <p className="dialog-intro">
          Elegí una fecha y un horario tentativos. Rocío te responderá por WhatsApp para confirmar.
        </p>
        <form className="booking-form" onSubmit={submitRequest}>
          <label>
            Servicio
            <select
              onChange={(event) => {
                const service = services.find((item) => String(item.id) === event.target.value)
                if (service) onSelectService(service)
              }}
              value={selectedService.id}
            >
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {getServicePresentation(service).name} · {service.durationMinutes} min
                </option>
              ))}
            </select>
          </label>
          <div className="form-row">
            <label>
              Día que preferís
              <input min={minDate} onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
            </label>
            <label>
              Horario
              <select onChange={(event) => setTime(event.target.value)} required value={time}>
                <option disabled value="">Seleccioná un horario</option>
                {bookingTimes.map((bookingTime) => (
                  <option key={bookingTime} value={bookingTime}>{bookingTime}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Tu nombre <span className="optional">(opcional)</span>
            <input autoComplete="name" onChange={(event) => setName(event.target.value)} placeholder="¿Cómo te llamás?" value={name} />
          </label>
          <label>
            ¿Querés contarme algo? <span className="optional">(opcional)</span>
            <textarea onChange={(event) => setNote(event.target.value)} placeholder="Por ejemplo, qué zona te gustaría trabajar" rows="3" value={note} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary form-submit" type="submit">
            Pedir turno por WhatsApp <span aria-hidden="true">↗</span>
          </button>
          <p className="form-footnote">Enviar la consulta no confirma una reserva ni tiene costo.</p>
        </form>
      </section>
    </div>
  )
}

function App() {
  const [selectedService, setSelectedService] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [services, setServices] = useState([])
  const [featuredImages, setFeaturedImages] = useState([])
  const [servicesError, setServicesError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/services')
      .then((items) => {
        if (active) setServices(items)
      })
      .catch((error) => {
        if (active) setServicesError(error.message)
      })
    apiRequest('/api/content/featured')
      .then((items) => {
        if (active) setFeaturedImages(items)
      })
      .catch((error) => {
        console.error('No se pudieron cargar las imágenes destacadas:', error)
      })
    void trackEvent('page_view')
    return () => { active = false }
  }, [])

  const featuredByCategory = Object.fromEntries(
    featuredImages.map((item) => [item.category, item]),
  )

  function openBooking(service) {
    const selected = service || services[0]
    if (!selected) {
      setServicesError('No pudimos cargar los servicios. Probá de nuevo más tarde.')
      return
    }
    setSelectedService(selected)
    setMenuOpen(false)
  }

  return (
    <>
      <header className="site-header">
        <a aria-label="Rocío López Masajes, inicio" className="brand" href="#inicio">
          <img alt="" className="brand-mark" src="/rocio-emblem.png" />
          <span className="brand-copy">
            <strong>Rocío López</strong>
            <small>MASAJES & BIENESTAR</small>
          </span>
        </a>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          type="button"
        >
          {menuOpen ? '×' : '☰'}
        </button>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'}>
          <a href="#testimonios" onClick={() => setMenuOpen(false)}>La experiencia</a>
          <a href="#masajes" onClick={() => setMenuOpen(false)}>Masajes</a>
          <a href="#galeria" onClick={() => setMenuOpen(false)}>Fotos</a>
          <a href="#espacio" onClick={() => setMenuOpen(false)}>El espacio</a>
          <a href="#opiniones" onClick={() => setMenuOpen(false)}>Opiniones</a>
          <a className="mobile-nav-only" href="#turnos" onClick={() => setMenuOpen(false)}>Teléfono</a>
          <a className="nav-cta" href="#turnos" onClick={(event) => { event.preventDefault(); openBooking() }}>
            Pedir un turno <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> GRAND BOURG · BUENOS AIRES</span>
            <h1>Un espacio para<br /><em>volver a vos.</em></h1>
            <p className="hero-description">
              Aflojá las tensiones, bajá el ritmo y regalate un momento de cuidado. Un masaje pensado para cómo te sentís hoy.
            </p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={() => openBooking()} type="button">
                Pedir turno <span aria-hidden="true">↗</span>
              </button>
              <a className="text-link" href="#testimonios">Conocé la experiencia <span aria-hidden="true">↓</span></a>
            </div>
            <div className="hero-note">
              <span className="note-line" />
              <span>Un trato cercano, en un espacio tranquilo y cuidado.</span>
            </div>
          </div>
          {featuredByCategory['featured-hero'] ? (
            <div className="hero-art hero-art-photo">
              <img alt={featuredByCategory['featured-hero'].caption || 'Foto destacada de Rocío López Masajes'} src={apiImageUrl(featuredByCategory['featured-hero'].imageUrl)} />
            </div>
          ) : (
            <div aria-label="Ilustración abstracta de piedras calientes y hojas" className="hero-art" role="img">
              <div className="art-sun" />
              <div className="art-leaf leaf-one" />
              <div className="art-leaf leaf-two" />
              <div className="art-stone stone-back" />
              <div className="art-stone stone-mid" />
              <div className="art-stone stone-front" />
              <span className="art-caption">RESPIRÁ · SOLTÁ · DESCANSÁ</span>
              <span className="art-vertical">PIEDRAS CALIENTES</span>
            </div>
          )}
          <a className="scroll-cue" href="#experiencia"><span /> Deslizá para descubrir</a>
        </section>

        <section className="intro-section section-wrap" id="experiencia">
          <div className="section-label"><span>01</span> UNA PAUSA CON INTENCIÓN</div>
          <div className="intro-content">
            <h2>Tu cuerpo también<br />necesita <em>que lo escuches.</em></h2>
            <div className="intro-text">
              <p>
                Un espacio tranquilo donde te sentís escuchado y cuidado desde el primer momento. Rocío combina escucha atenta, manos expertas y serenidad para soltar tensiones a tu propio ritmo.
              </p>
              <a className="text-link" href="#masajes">Descubrí los masajes <span aria-hidden="true">→</span></a>
            </div>
          </div>
          <div className="values-row">
            <div><span className="value-icon">✳</span><strong>Atención personal</strong><small>Cada cuerpo es distinto.</small></div>
            <div><span className="value-icon">◌</span><strong>Un espacio tranquilo</strong><small>Un momento solo para vos.</small></div>
            <div><span className="value-icon">⌁</span><strong>Calor que acompaña</strong><small>Piedras calientes en tu sesión.</small></div>
          </div>
        </section>

        <section className="services-section" id="masajes">
          <div className="section-wrap">
            <div className="services-heading">
              <div>
                <div className="section-label section-label-light"><span>02</span> ELEGÍ TU PAUSA</div>
                <h2>Un masaje, <em>a tu manera.</em></h2>
              </div>
              <p>Dos duraciones para que encuentres la que mejor acompaña tu día.</p>
            </div>
            <div className="service-grid">
              {services.map((service) => {
                const presentation = getServicePresentation(service)
                return (
                  <article className="service-card" key={service.id}>
                    <div className="service-topline"><span>{presentation.sessionType}</span><span>{service.durationMinutes} min</span></div>
                    {featuredByCategory[`featured-service-${service.durationMinutes}`] ? (
                      <div className="service-illustration service-illustration-photo">
                        <img
                          alt={featuredByCategory[`featured-service-${service.durationMinutes}`].caption || `Foto del masaje de ${service.durationMinutes} minutos`}
                          loading="lazy"
                          src={apiImageUrl(featuredByCategory[`featured-service-${service.durationMinutes}`].imageUrl)}
                        />
                      </div>
                    ) : (
                      <div className="service-illustration" aria-hidden="true">
                        <span className="service-orbit orbit-a" />
                        <span className="service-orbit orbit-b" />
                        <span className="service-sun" />
                      </div>
                    )}
                    <h3>{presentation.name}</h3>
                    <p>{presentation.summary}</p>
                    <span className="service-detail">{presentation.detail}</span>
                    <div className="service-bottom">
                      <span>{service.priceArs > 0
                        ? new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(service.priceArs)
                        : 'Precio a consultar'}</span>
                      <button aria-label={`Elegir ${presentation.name} y pedir turno`} onClick={() => openBooking(service)} type="button">
                        Elegir este masaje <span aria-hidden="true">↗</span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
            {servicesError && <p className="price-note price-error" role="alert">{servicesError}</p>}
          </div>
        </section>

        <section className="story-section section-wrap" id="espacio">
          {featuredByCategory['featured-space'] ? (
            <div className="story-art story-art-photo">
              <img alt={featuredByCategory['featured-space'].caption || 'Foto del gabinete de masajes'} loading="lazy" src={apiImageUrl(featuredByCategory['featured-space'].imageUrl)} />
            </div>
          ) : (
            <div className="story-art">
              <div className="story-art-inner">
                <span className="story-plant plant-a" />
                <span className="story-plant plant-b" />
                <span className="story-window" />
                <span className="story-table" />
                <span className="story-art-label">UN RINCÓN PARA PAUSAR</span>
              </div>
            </div>
          )}
          <div className="story-copy">
            <div className="section-label"><span>03</span> EL ESPACIO</div>
            <h2>Un lugar cálido.<br /><em>Tu momento.</em></h2>
            <p>
              Un gabinete preparado con dedicación para que te sientas a gusto desde que llegás. Estamos en Grand Bourg, Malvinas Argentinas.
            </p>
            <a
              className="text-link"
              href="https://maps.google.com/?q=Felipe+Lavallol+375+Grand+Bourg+Buenos+Aires"
              rel="noreferrer"
              target="_blank"
            >
              Cómo llegar <span aria-hidden="true">↗</span>
            </a>
            <div className="address-card">
              <span aria-hidden="true" className="address-pin">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7">
                  <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
              </span>
              <span><strong>Felipe Lavallol 375</strong><small>Grand Bourg · Malvinas Argentinas</small></span>
            </div>
          </div>
        </section>

        <section className="gallery-section section-wrap" id="galeria">
          <div className="section-label"><span>04</span> EL ESPACIO Y SU HISTORIA</div>
          <div className="gallery-heading">
            <h2>Un poquito <em>de este lugar.</em></h2>
            <p>El gabinete, las sesiones y la formación profesional, en imágenes.</p>
          </div>
          <ContentGallery type="gallery" />
        </section>

        <section className="legacy-section" id="testimonios">
          <div className="section-wrap legacy-inner">
            <span className="legacy-flower" aria-hidden="true">✳</span>
            <div className="section-label"><span>05</span> PALABRAS QUE ACOMPAÑAN</div>
            <h2>Las experiencias de quienes<br /><em>ya pasaron por acá.</em></h2>
            <p>
              Mensajes antiguos de WhatsApp y Facebook, presentados como testimonios y separados de las nuevas opiniones con estrellas.
            </p>
            <ContentGallery type="testimonial" />
          </div>
        </section>

        <Reviews />

        <section className="closing-cta" id="turnos">
          <div className="closing-orb orb-one" />
          <div className="closing-orb orb-two" />
          <div className="section-label section-label-light"><span>UN MOMENTO PARA VOS</span></div>
          <h2>¿Tu cuerpo te está<br /><em>pidiendo una pausa?</em></h2>
          <p>Contame qué necesitás y buscamos un horario que te quede bien.</p>
          <a
            className="button button-cream"
            href={whatsappLink('Hola Rocío, quería hacerte una consulta.')}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span className="closing-cta-button-content">
              <svg aria-hidden="true" className="closing-whatsapp-icon" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
              <span>Consultar por WhatsApp</span>
            </span>
            <span aria-hidden="true">↗</span>
          </a>
          <small>Se abrirá un chat directo con Rocío por WhatsApp.</small>
        </section>
      </main>

      <footer className="site-footer">
        <a aria-label="Rocío López, inicio" className="brand footer-brand" href="#inicio">
          <img alt="" className="brand-mark" src="/rocio-emblem.png" />
          <span className="brand-copy">
            <strong>Rocío López</strong>
            <small>MASAJES & BIENESTAR</small>
          </span>
        </a>
        <span className="footer-address">Felipe Lavallol 375 · Grand Bourg</span>
        <a className="footer-whatsapp" href={whatsappLink('Hola Rocío, quería hacerte una consulta.')} rel="noreferrer" target="_blank">
          Escribime por WhatsApp ↗
        </a>
        <nav aria-label="Información legal" className="footer-legal">
          <a href="/privacidad">Privacidad</a>
          <a href="/terminos">Términos</a>
          <a href="/eliminar-cuenta">Cómo eliminar tu cuenta</a>
        </nav>
        <a className="footer-admin-link" href="/admin">Administración</a>
        <span className="copyright">© {new Date().getFullYear()} Rocío López</span>
        <span className="footer-disclosure">Métricas propias: eventos agregados por 90 días. Consultá la política de privacidad.</span>
      </footer>

      <BookingDialog
        onClose={() => setSelectedService(null)}
        onSelectService={setSelectedService}
        selectedService={selectedService}
        services={services}
      />
    </>
  )
}

export default App
