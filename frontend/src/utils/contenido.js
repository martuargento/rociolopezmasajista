export const etiquetasCategorias = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
  'featured-hero': 'Destacada: portada',
  'featured-service-30': 'Destacada: masaje de 30 minutos',
  'featured-service-60': 'Destacada: masaje de 60 minutos',
  'featured-space': 'Destacada: gabinete',
}

export function obtenerTextoAlternativo(elemento) {
  return elemento.caption
    || etiquetasCategorias[elemento.category]
    || 'Imagen de Rocío López Masajes'
}
