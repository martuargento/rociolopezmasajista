# Rocío López Masajes

Proyecto multiplataforma organizado en `frontend/` (React/Vite), `mobile/`
(Expo/React Native) y `backend/` (Express/Prisma). La API usa PostgreSQL en
Supabase y Supabase Storage para las imágenes en producción.

## Organización del código

- `backend/src/`: `config`, `controllers`, `lib`, `middleware` y `routes`.
  Los controladores y rutas de servicios, opiniones, contenido y analíticas se
  organizan por responsabilidad; `backend/prisma/` contiene el esquema, las
  migraciones y el seed.
- `frontend/src/api/`: cliente HTTP y configuración de Supabase Auth.
- `frontend/src/components/`: componentes reutilizables, como galería,
  opiniones y solicitud de turno.
- `frontend/src/pages/`: inicio, administración y páginas legales.
- `frontend/src/utils/`: presentación de servicios y enlaces de WhatsApp.
- `mobile/src/api/`: cliente HTTP y configuración de autenticación.
- `mobile/src/components/`: iconos sociales y avatar de opinión.
- `mobile/src/context/`: estado y acciones de autenticación compartidos.
- `mobile/src/screens/`: pantalla principal de la app.
- `mobile/src/utils/`: presentación, etiquetas y configuración de la app.

La app móvil es una experiencia de una sola pantalla, por eso no necesita una
carpeta de navegación. Los nombres de campos y rutas de la API se mantienen para
no cambiar el contrato compartido entre web, app y backend.

En el código propio, los nombres de dominio y las funciones de negocio se
escriben en español, siguiendo el patrón de los controladores de los proyectos
modelo. Se conservan los términos habituales del ecosistema y los nombres
exigidos por contratos externos (Express, Prisma, Supabase, API y JSON); en esos
límites se usan alias locales en español sin cambiar las claves externas.

## Funcionalidad implementada

- Web y app Android consultan los mismos servicios, precios, fotos, testimonios
  antiguos y opiniones.
- La solicitud de turno abre WhatsApp con el servicio, precio publicado (si lo
  hay), fecha y horario elegidos. Es una consulta: Rocío confirma disponibilidad
  por WhatsApp.
- Las opiniones aceptan estrellas y comentario, permiten publicar como anónimo
  y aparecen inmediatamente. El admin puede ocultarlas o borrarlas.
- El admin puede cambiar precios, cargar fotos del gabinete/formación/sesiones y
  cargar capturas antiguas de WhatsApp o Facebook por lotes y ordenar las imágenes.
- En cada foto de la galería, el admin puede asignar una imagen destacada para la
  portada, cada duración de masaje o el gabinete. La imagen también permanece en
  la galería; al quitarla o esconderla, vuelve la ilustración original.
- Los visitantes pueden ampliar las fotos a pantalla completa y recorrerlas en el
  orden que eligió el admin.
- Las métricas cuentan eventos agregados por día. No guardan IP, identidad ni
  datos personales de visitantes.
- La cuenta de administración se crea con variables de entorno. No hay
  credenciales precargadas ni escritas en el código.

## Requisitos

Node.js 22 y npm. Necesitás un proyecto Supabase para la base PostgreSQL y el
almacenamiento de imágenes. Las capturas o fotos deben ser JPG, PNG o WebP y
pesar hasta 4 MB, límite ajustado para las funciones serverless de Vercel.

## Iniciar en Windows

### 1. Preparar Supabase

1. Creá un proyecto Supabase.
2. En **Connect**, copiá la URI del **Transaction pooler** (puerto 6543) para
   `DATABASE_URL`, y la URI del **Session pooler** (puerto 5432) para
   `DIRECT_URL`. Codificá los caracteres especiales de la contraseña para URL.
3. En **Storage**, creá un bucket público llamado `rocio-media`.
4. Guardá la URL del proyecto y la clave `service_role` para el backend.
   Nunca las incluyas en el frontend, la app ni en GitHub.

La aplicación inicia con una base Supabase nueva: las migraciones crean las
tablas y el seed carga los servicios y la cuenta admin. La base SQLite y las
imágenes locales existentes se conservan en tu computadora; no se migran ni se
publican automáticamente.

En Supabase, los modelos, tablas y columnas de la aplicación usan nombres en
español: `administradores`, `servicios`, `opiniones`, `imagenes` y
`analiticas`. Las columnas usan `snake_case`; la tabla interna
`_prisma_migrations` conserva su nombre estándar.
Los serializadores del backend mantienen el contrato JSON existente para no
romper la web ni la app móvil.

### 2. API y base de datos

Desde `backend`, copiá la plantilla y completá las variables privadas de
Supabase y administración en `.env`:

```powershell
Copy-Item .env.example .env
```

Antes de continuar, abrí `.env` y completá `DATABASE_URL`, `DIRECT_URL`,
`JWT_SECRET_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SUPABASE_URL` y
`SUPABASE_SERVICE_ROLE_KEY`. Luego:

```powershell
npm install
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Usá una contraseña nueva, única y de al menos 12 caracteres. Generá
`JWT_SECRET_KEY` con:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Durante el desarrollo local se permiten hasta 100 intentos fallidos de inicio de
sesión cada 15 minutos; en producción el límite es de 10. Los inicios de sesión
correctos no cuentan contra ese límite.

API: `http://localhost:8000`; salud: `http://localhost:8000/api/health`.

### 3. Web

En otra terminal, desde `frontend`:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Web: `http://localhost:5173`; administración: `http://localhost:5173/admin`.
En desarrollo, Vite redirige `/api` al backend local. `VITE_API_URL` solo hace
falta si la API está en otro host.

### 4. Android

Desde `mobile`:

```powershell
Copy-Item .env.example .env
```

Editá `EXPO_PUBLIC_API_URL` en `mobile/.env`: en un teléfono físico reemplazá
`192.168.1.10` por la IP local de la computadora y permití conexiones al puerto
8000 en la red local. Luego:

```powershell
npm install
npm start
```

Escaneá el QR con Expo Go. La app obtiene los precios, fotos y opiniones de la
misma API que la web.

Para generar un APK de prueba, iniciá sesión con tu cuenta de Expo y ejecutá
desde `mobile`:

```powershell
npx eas-cli build --platform android --profile preview
```

El perfil `preview` genera un APK instalable configurado para la API de
producción. Para Google Play, el perfil `production` genera un Android App
Bundle (AAB). La app y la web comparten servicios, precios, fotos y opiniones;
la administración de precios e imágenes se realiza desde el panel web.

## Publicar la API en Vercel

1. Importá el repositorio en Vercel y elegí `backend` como **Root Directory**.
   El `server.js` exporta Express para Vercel y sigue sirviendo la API local con
   `npm run dev`.
2. Configurá estas variables en Vercel, sin agregarlas al repositorio:
   `DATABASE_URL` (Transaction pooler), `DIRECT_URL` (Session pooler),
   `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` y
   `CORS_ORIGINS`. Generá un `JWT_SECRET_KEY` nuevo y aleatorio.
   Para avisos de nuevas opiniones, configurá también `RESEND_API_KEY`,
   `REVIEW_NOTIFICATION_FROM` (un remitente de un dominio verificado en Resend)
   y `REVIEW_NOTIFICATION_TO` (las dos direcciones separadas por coma). No
   guardes estos valores privados en Git; sin ellos la opinión se publica, pero
   el backend informa que no pudo enviar el aviso.
3. Antes de usar la API, desde `backend` ejecutá una vez
   `npm run db:migrate:deploy` y `npm run db:seed` con `.env` configurado. La
   compilación de Vercel genera Prisma Client, pero no modifica la base.

Vercel usa el límite de 4.5 MB por solicitud; por eso el panel acepta imágenes
de hasta 4 MB. Las fotos se optimizan y se guardan en el bucket público
`rocio-media` usando la clave de servicio solo desde el backend.

## Publicar la web en Netlify

1. Importá el mismo repositorio en Netlify y elegí `frontend` como directorio
   base. `netlify.toml` define el build y la redirección de rutas de la SPA.
2. En las variables de entorno de Netlify, definí `VITE_API_URL` con la URL
   base del backend de Vercel, sin agregar `/api`, además de
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (la clave pública/anon).
3. En Vercel, actualizá `CORS_ORIGINS` con el dominio exacto asignado a la web
   (por ejemplo `https://<sitio>.netlify.app`); admite una lista separada por
   comas, no patrones comodín.

La app Android usa esa misma API: antes de compilar el lanzamiento, configurá
`EXPO_PUBLIC_API_URL` en `mobile/.env` con la URL base de Vercel. Para el acceso
social, configurá también `EXPO_PUBLIC_SUPABASE_URL` y
`EXPO_PUBLIC_SUPABASE_ANON_KEY` (la clave pública/anon, nunca la service role).
En EAS, agregá esas dos variables al entorno `preview` y `production`.

Google se autentica mediante Supabase Auth. Facebook no se ofrece actualmente
como opción de inicio de sesión hasta que la app pueda completar los requisitos
de Meta. Habilitá Google en **Authentication → Sign In / Providers** e ingresá
allí sus credenciales OAuth; no las guardes en el repositorio ni en la app. En
**Authentication → URL Configuration**, permití
`rocio-masajes://auth/callback`, la URL local `http://localhost:5173/**` y el
dominio de Netlify (por ejemplo `https://<sitio>.netlify.app/**`). En la consola
de Google, configurá como URI de redirección OAuth de Supabase:
`https://<PROJECT_REF>.supabase.co/auth/v1/callback`. La app conserva la sesión
en el dispositivo; al volver, muestra la cuenta activa y permite cerrar sesión.
En Google Auth Platform → Branding, configurá el nombre y el logo como
“Rocío López Masajista” y completá la verificación de marca si Google la solicita.
Para reemplazar el dominio de Supabase que aparece durante la autorización hace
falta un dominio propio configurado como dominio personalizado de Auth. Google
controla sus avisos de seguridad por email y la app no puede desactivarlos ni
modificar su texto; la autenticación de Supabase requiere los permisos de perfil
y email, pero el email no se guarda en las opiniones ni se muestra públicamente.

Cuando compres el dominio en Cloudflare, agregalo primero como dominio
personalizado en Netlify y seguí las instrucciones de DNS de Netlify en
Cloudflare. Después sumá el dominio y su variante `www` a `CORS_ORIGINS` en
Vercel.

## Privacidad y publicación

Antes de publicar capturas antiguas, obtené permiso y ocultá nombres, teléfonos,
fotos de perfil u otros datos personales. Publicá imágenes de clientes solo con
su autorización. No se suben las fotos ni la base local a GitHub. Revisá las
imágenes antes de volver a cargarlas a Supabase Storage. La app ofrece acceso
social con Google; Facebook se retiró temporalmente de la interfaz hasta
completar los requisitos de Meta. Las sesiones de Facebook ya iniciadas pueden
seguir usándose hasta cerrarlas o revocarlas. Las opiniones siguen pudiéndose
publicar sin cuenta. Cuando una persona publica con Google o con una sesión de
Facebook previa, la API valida la sesión con Supabase y usa el nombre, la foto y
el proveedor verificados; el correo no se guarda ni se muestra. Para aplicar el
nuevo esquema de opiniones
y el orden de servicios en producción, ejecutá `npm run db:migrate:deploy` desde
`backend` con las variables de producción antes de habilitar la función.

### Controles de opiniones y eliminación

- La publicación requiere aceptar la versión vigente de los términos de opiniones.
- Cada opinión se puede denunciar; el panel de administración incluye una bandeja
  de denuncias pendientes. Las cuentas autenticadas pueden bloquear autores; las
  personas sin cuenta pueden ocultar opiniones en su dispositivo.
- La eliminación está disponible en la app mediante el enlace web y en
  `/eliminar-cuenta`. El borrado elimina la cuenta social y las opiniones nuevas
  vinculadas a ella. Las opiniones antiguas sin identificador de cuenta se
  atienden manualmente mediante el contacto público.
- Las métricas propias almacenan tipo de evento y fecha; los registros con más
  de 90 días se purgan cuando llega una nueva medición.

### Lista pendiente antes de enviar a Google Play

1. Revisá la política publicada en `/privacidad` y los términos en `/terminos`
   con un profesional legal en Argentina. Confirmá que describen la configuración
   real de Supabase, Vercel, Netlify, WhatsApp y el proveedor de imágenes usado.
2. Aplicá la migración en la base de producción antes de desplegar el backend:
   desde `backend`, ejecutá `npm run db:migrate:deploy` con las variables de
   producción. No ejecutes una migración de producción sin confirmar la base
   destino y contar con una copia de seguridad.
3. En Play Console, usá
   `https://rociolopezmasajista.netlify.app/privacidad` como política de
   privacidad y `https://rociolopezmasajista.netlify.app/eliminar-cuenta` como
   recurso web para solicitar eliminación.
4. Completá la sección **Seguridad de los datos** según los datos realmente
   procesados: autenticación e identificador de cuenta, nombre/foto social,
   opiniones, actividad agregada y transferencia voluntaria de datos a WhatsApp.
   Las opiniones se notifican a administradores por Resend, que actúa como
   proveedor de servicio. Revisá las declaraciones con la configuración real;
   Google excluye de “compartir” las transferencias a proveedores que procesan
   datos por instrucciones del desarrollador, pero la declaración debe reflejar
   todos los datos recopilados y sus usos.
5. En EAS, configurá `EXPO_PUBLIC_SUPABASE_URL` y
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` en el entorno `production`. Verificá en
   `eas credentials --platform android` que el proyecto tiene una clave de carga
   de producción válida y habilitá Play App Signing. La clave no debe guardarse
   en Git ni compartirse por chat. El perfil `production` de `mobile/eas.json`
   genera un Android App Bundle.
6. La app apunta a Android API 36. Completá también la clasificación de contenido,
   audiencia, declaración de anuncios (no se integran anuncios), acceso para
   revisión y los recursos de ficha que solicite Play Console.
7. Conservá autorización verificable para todas las fotos y capturas que muestren
   clientes o mensajes de terceros. La aplicación no puede validar esos permisos.

La política y los términos implementados son una base operativa, no una garantía
legal ni de aprobación de Google. Google revisa cada envío y puede pedir cambios.
