import InicioScreen from './src/screens/InicioScreen'
import { AuthProvider } from './src/context/AuthContext'

export default function App() {
  return (
    <AuthProvider>
      <InicioScreen />
    </AuthProvider>
  )
}
