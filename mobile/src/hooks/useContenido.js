import { useEffect, useState } from 'react'
import { solicitarApi } from '../api/client'

export default function useContenido(tipo) {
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
