const numeroWhatsApp = '5491166571262'

export function crearEnlaceWhatsApp(mensaje) {
  return `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensaje)}`
}
