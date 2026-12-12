import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AdministracionScreen from '../screens/AdministracionScreen'
import InicioScreen from '../screens/InicioScreen'
import { colores } from '../theme/colores'

const Stack = createNativeStackNavigator()

export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Stack.Screen name="Inicio" component={InicioScreen} />
      <Stack.Screen
        name="Administracion"
        component={AdministracionScreen}
        options={{ presentation: 'modal' }}
      />
    </Stack.Navigator>
  )
}
