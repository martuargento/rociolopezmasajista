import { useEffect, useState } from 'react'
import { solicitarApi } from '../api/client'
import { supabase } from '../api/auth'

const correoContacto = 'martinalejandronuniez@gmail.com'
const versionTerminosOpiniones = '2026-12-03-2'

function DisposicionLegal({ title: titulo, children }) {
  return (
    <main className="legal-page">
      <a className="legal-back" href="/">← Volver a Rocío López Masajes</a>
      <span className="eyebrow">ROCÍO LÓPEZ · MASAJES & BIENESTAR</span>
      <h1>{titulo}</h1>
      <p className="legal-updated">Actualizado el 3 de diciembre de 2026</p>
      <div className="legal-content">{children}</div>
      <a className="legal-contact" href={`mailto:${correoContacto}`}>Consultas de privacidad: {correoContacto}</a>
    </main>
  )
}

export function PaginaPrivacidad() {
  return (
    <DisposicionLegal title="Privacidad">
      <p>Rocío López gestiona el servicio de masajes en Felipe Lavallol 375, Grand Bourg, Malvinas Argentinas. Para consultas sobre privacidad, derechos de acceso, rectificación o eliminación, escribí a <a href={`mailto:${correoContacto}`}>{correoContacto}</a>.</p>

      <h2>Datos que usamos</h2>
      <ul>
        <li>Las opiniones de invitados incluyen calificación, comentario y nombre y apellido, que son públicos. Si iniciás sesión con Google o Facebook, se muestra junto a la opinión el nombre y la foto de perfil obtenidos del proveedor. Supabase Auth procesa y puede conservar el correo como parte de la cuenta; el correo no se incluye en la opinión ni se muestra públicamente. Se conserva un identificador de cuenta para vincular opiniones, bloqueos y solicitudes de eliminación.</li>
        <li>Al publicar una opinión, su calificación, nombre visible y comentario se envían por correo a Rocío y a quienes administran el sitio para avisarles de la nueva publicación. No se incluye el correo de tu cuenta ni credenciales.</li>
        <li>Si pedís un turno, el servicio y el horario elegido, y los datos opcionales que completás, se incorporan a un mensaje de WhatsApp cuando elegís abrirlo. La app no guarda la solicitud ni reserva el turno; WhatsApp recibe los datos cuando decidís enviarlos y Rocío debe confirmar la disponibilidad.</li>
        <li>La aplicación registra el tipo y el día de eventos de uso (visita, consulta de turno y opinión), sin asociarlos a una cuenta. Se agrupan para mostrar métricas y los registros con más de 90 días se purgan cuando llega un nuevo evento.</li>
        <li>Las denuncias guardan el motivo, el identificador de la opinión y el detalle opcional que escribas; si iniciás sesión, se vincula el identificador de tu cuenta y, si denunciás a un autor, el identificador de su cuenta. Los bloqueos guardan la cuenta o la opinión que elegiste bloquear para personalizar el contenido que ves.</li>
      </ul>

      <h2>Proveedores y divulgación</h2>
      <p>Supabase procesa la autenticación, la base de datos y el almacenamiento de imágenes. La web se aloja en Netlify y la API en Vercel. Resend procesa el envío de avisos de opiniones por correo en nombre del servicio. Google y Meta/Facebook procesan el inicio de sesión; WhatsApp recibe los datos que decidís enviar al solicitar un turno. Estos proveedores también pueden tratar datos técnicos de conexión para prestar y proteger sus servicios, según sus propias políticas.</p>
      <p>No vendemos datos personales ni incorporamos publicidad o SDKs de publicidad en la app.</p>

      <h2>Conservación y eliminación</h2>
      <p>Las opiniones permanecen visibles hasta que se eliminan por solicitud de su autor o por moderación. Si tenés una cuenta, podés iniciar su eliminación desde la app o desde <a href="/eliminar-cuenta">la página de eliminación de cuenta</a>; se eliminarán la cuenta y las opiniones vinculadas a ella. Las opiniones antiguas creadas antes de asociar el identificador de cuenta pueden requerir una solicitud manual. Para eliminar una opinión de invitado, escribí al correo de contacto e indicá cómo identificarla.</p>
      <p>Las denuncias se conservan asociadas a la opinión que motivó el reporte y se eliminan cuando se elimina esa opinión o la cuenta relacionada. Los bloqueos asociados a una cuenta se eliminan cuando se elimina dicha cuenta.</p>
      <p>Las imágenes de clientes o testimonios solo deben publicarse con autorización. No incluyas información médica o sensible en opiniones públicas ni en mensajes de turno.</p>

      <h2>Derechos y cambios</h2>
      <p>Podés pedir acceso, corrección o eliminación escribiendo al contacto indicado. La solicitud se atenderá conforme a la normativa aplicable en Argentina, incluida la Ley 25.326. La Agencia de Acceso a la Información Pública es la autoridad de control en materia de datos personales.</p>
      <p>Esta política puede actualizarse si cambian las funciones, los proveedores o las obligaciones aplicables. La versión vigente se publica en esta página.</p>
    </DisposicionLegal>
  )
}

export function PaginaTerminosOpiniones() {
  return (
    <DisposicionLegal title="Términos para publicar opiniones">
      <p>Versión {versionTerminosOpiniones}. Al enviar una calificación o comentario, aceptás estas condiciones.</p>
      <ol>
        <li>Publicá solo una experiencia real relacionada con los servicios de Rocío. Tu calificación y comentario serán visibles públicamente.</li>
        <li>Si publicás como invitado, tenés que escribir tu nombre y apellido en un solo campo. Ese nombre será visible junto a tu opinión.</li>
        <li>Si usás Google o Facebook, autorizás que se muestre junto a la opinión el nombre y la foto pública obtenidos del proveedor. El correo no se muestra.</li>
        <li>Al publicar, autorizás que la calificación, el nombre visible y el comentario (si escribís uno) se envíen por correo a Rocío y a quienes administran el sitio para avisarles de la nueva opinión. No se envían el correo de tu cuenta ni credenciales.</li>
        <li>No publiques amenazas, acoso, discriminación, contenido sexual, spam, suplantaciones ni datos personales propios o de terceros. No subas información médica o sensible.</li>
        <li>Podés denunciar una opinión o, cuando tenga una cuenta vinculada, a su autor desde la propia publicación. Rocío revisará los reportes y podrá ocultar o eliminar contenido que infrinja estos términos o la ley.</li>
        <li>Podés ocultar publicaciones en tu dispositivo o bloquear a un autor con una cuenta autenticada. El bloqueo afecta el contenido que ves desde tu cuenta.</li>
        <li>Podés solicitar la eliminación de tus opiniones escribiendo a <a href="mailto:martinalejandronuniez@gmail.com">martinalejandronuniez@gmail.com</a>. La eliminación de una cuenta autenticada también borra las opiniones asociadas.</li>
      </ol>
      <p>Los comentarios reflejan la experiencia de quien los publica y no constituyen una promesa de resultados ni asesoramiento médico. Rocío puede moderar las opiniones para proteger a las personas y mantener el espacio seguro.</p>
      <p>Para consultas, reportes o solicitudes de eliminación: <a href="mailto:martinalejandronuniez@gmail.com">martinalejandronuniez@gmail.com</a>.</p>
    </DisposicionLegal>
  )
}

export function PaginaEliminarCuenta() {
  const [sesion, setSesion] = useState(null)
  const [autenticacionLista, setAutenticacionLista] = useState(!supabase)
  const [procesando, setProcesando] = useState(false)
  const [errorSolicitud, setErrorSolicitud] = useState('')
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    if (!supabase) return undefined
    let activo = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, sesionSiguiente) => {
      if (!activo) return
      setSesion(sesionSiguiente)
      setAutenticacionLista(true)
      setErrorSolicitud('')
    })
    supabase.auth.getSession()
      .then(({ data, error: errorSesion }) => {
        if (!activo) return
        if (errorSesion) setErrorSolicitud(errorSesion.message)
        setSesion(data.session)
        setAutenticacionLista(true)
      })
      .catch((errorSesion) => {
        if (!activo) return
        setErrorSolicitud(errorSesion.message)
        setAutenticacionLista(true)
      })
    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  async function iniciarSesion(proveedor) {
    if (!supabase) return
    setErrorSolicitud('')
    setProcesando(true)
    try {
      const { error: errorInicioSesion } = await supabase.auth.signInWithOAuth({
        provider: proveedor,
        options: { redirectTo: `${window.location.origin}/eliminar-cuenta` },
      })
      if (errorInicioSesion) throw errorInicioSesion
    } catch (errorInicioSesion) {
      setErrorSolicitud(errorInicioSesion.message)
      setProcesando(false)
    }
  }

  async function eliminarCuenta() {
    if (!sesion?.access_token || !window.confirm('Se eliminará tu cuenta y las opiniones vinculadas. Esta acción no se puede deshacer.')) return
    setProcesando(true)
    setErrorSolicitud('')
    setMensaje('')
    try {
      await solicitarApi('/api/cuenta', { method: 'DELETE', token: sesion.access_token })
      const { error: errorCierreSesion } = await supabase.auth.signOut({ scope: 'local' })
      if (errorCierreSesion) throw errorCierreSesion
      setSesion(null)
      setMensaje('La cuenta y las opiniones asociadas se eliminaron.')
    } catch (errorSolicitud) {
      setErrorSolicitud(errorSolicitud.message)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <DisposicionLegal title="Eliminar cuenta y datos">
      <p>Esta página permite solicitar la eliminación de una cuenta usada para publicar opiniones en Rocío López Masajes.</p>
      <p>La eliminación borra la cuenta autenticada y las opiniones, denuncias y bloqueos asociados. Algunas opiniones antiguas podrían no estar vinculadas a una cuenta; escribí al correo de contacto para pedir su revisión. La solicitud se procesa después de verificar tu identidad.</p>
      <p>Los registros de analítica se guardan por tipo de evento y día, sin vincularlos a tu cuenta. No se eliminan al borrar la cuenta y se purgan cuando superan los 90 días, al procesarse una nueva medición.</p>
      {!autenticacionLista ? <p aria-live="polite">Comprobando sesión…</p> : sesion ? (
        <section className="legal-account">
          <p>Sesión identificada. Confirmá para eliminar la cuenta y sus datos asociados.</p>
          <button className="button button-primary" disabled={procesando} onClick={eliminarCuenta} type="button">
            {procesando ? 'Procesando…' : 'Eliminar mi cuenta y mis opiniones'}
          </button>
        </section>
      ) : (
        <div className="legal-actions">
          <p>Iniciá sesión con el proveedor que usaste al publicar para verificar la solicitud.</p>
          <button className="button button-primary" disabled={procesando || !supabase} onClick={() => iniciarSesion('google')} type="button">Continuar con Google</button>
          <button className="button" disabled={procesando || !supabase} onClick={() => iniciarSesion('facebook')} type="button">Continuar con Facebook</button>
        </div>
      )}
      {errorSolicitud && <p className="form-error" role="alert">{errorSolicitud}</p>}
      {mensaje && <p className="form-success" role="status">{mensaje}</p>}
      <p>Si no podés acceder a tu proveedor, solicitá ayuda en <a href={`mailto:${correoContacto}?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20cuenta`}>{correoContacto}</a>. Incluí el nombre de la cuenta y la información necesaria para localizar tus opiniones; no envíes contraseñas.</p>
    </DisposicionLegal>
  )
}
