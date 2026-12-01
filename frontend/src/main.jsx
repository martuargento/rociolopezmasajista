import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Admin from './Admin.jsx'
import { DeleteAccountPage, PrivacyPage, ReviewTermsPage } from './LegalPages.jsx'
import './styles.css'

const routes = {
  '/admin': Admin,
  '/privacidad': PrivacyPage,
  '/terminos': ReviewTermsPage,
  '/eliminar-cuenta': DeleteAccountPage,
}
const Page = routes[window.location.pathname] || App

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)
