import React from 'react'
import { createRoot } from 'react-dom/client'
import Inicio from './pages/Inicio.jsx'
import Administracion from './pages/Administracion.jsx'
import { PaginaEliminarCuenta, PaginaPrivacidad, PaginaTerminosOpiniones } from './pages/PaginasLegales.jsx'
import './styles.css'

const routes = {
  '/admin': Administracion,
  '/privacidad': PaginaPrivacidad,
  '/terminos': PaginaTerminosOpiniones,
  '/eliminar-cuenta': PaginaEliminarCuenta,
}
const Pagina = routes[window.location.pathname] || Inicio

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Pagina />
  </React.StrictMode>,
)
