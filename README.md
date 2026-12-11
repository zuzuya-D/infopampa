# InfoPampa · Comunidad de Pampamarca

Web en español para la comunidad de Pampamarca (Talavera, Andahuaylas). Está pensada sobre todo para el celular. Usa Angular 20, Firebase Authentication, Cloud Firestore y Supabase Storage. Todo funciona dentro de las cuotas gratuitas, **sin plan Blaze**.

## Estructura

```
infopampa/
├─ src/app/
│  ├─ models/        usuario, aviso, comunicado, notificación, comunidad
│  ├─ services/      auth, perfil, avisos, comunicados, fotos, cartilla (WhatsApp), push, usuarios…
│  ├─ guards/        sesión, cargo (rol), invitado, perfil faltante
│  ├─ components/    encabezado común (foto del colegio o panorámica), calendario, tarjetas, diálogos
│  ├─ pages/         una carpeta por pantalla
│  └─ app.routes.ts  rutas protegidas por cargo
├─ src/environments/ configuración pública (Firebase, Supabase, VAPID)
├─ public/img/       Portada_Colegio_Pampamarca.jpg, Portada_Panoramica_Pampamarca.jpg, logotipo
├─ public/firebase-messaging-sw.js   notificaciones push
├─ firebase/         firestore.rules + firestore.indexes.json
├─ supabase/         función de confianza (Edge Function) y SQL del bucket privado
└─ pruebas/          pruebas automáticas de las reglas con el emulador
```

## Cómo funciona la seguridad

* **Cargos.** Se guardan en `usuarios/{uid}.rol`. El superadministrador se identifica por `config/sistema.superadminUid`. Ese documento solo se crea desde la consola de Firebase. Las reglas de Firestore impiden que alguien:
  * se asigne un cargo a sí mismo;
  * cambie el autor o la aprobación de un aviso;
  * cambie el estado de su propia cuenta;
  * modifique la cuenta del superadministrador.

  Solo el superadministrador designa administradores. El administrador solo designa o retira autoridades.
* **Avisos.** Los pendientes y los rechazados solo los leen su autor y quienes revisan. Una transacción y las reglas garantizan una sola decisión por aviso.
* **Fotos.** Se guardan en el bucket privado `fotos-avisos`, que no tiene políticas públicas. La función `infopampa-api` verifica el token de Firebase y comprueba en Firestore quién puede subir, ver o borrar cada foto. Luego emite URLs firmadas de corta duración.
* **Notificaciones push.** La misma función las envía con FCM HTTP v1. Usa un candado para que cada comunicado y cada destinatario reciban una sola notificación, aunque se reintente la publicación. La cuenta de servicio de Firebase se guarda **solo** como secreto de Supabase.

---

## 1. Instalar y ejecutar en Windows 11 (terminal de VS Code)

Requisitos: Node.js 20 o superior y Google Chrome. Para probar con emuladores también hacen falta Java y la Firebase CLI (`npm i -g firebase-tools`).

1. Abre la carpeta `infopampa` en VS Code (Archivo › Abrir carpeta).
2. Abre la terminal con <kbd>Ctrl</kbd>+<kbd>ñ</kbd>, o en Terminal › Nueva terminal.
3. Si PowerShell bloquea `npm` por la política de ejecución, ejecuta una vez:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```
4. Instala las dependencias:
   ```powershell
   npm install
   ```
5. Inicia la app:
   ```powershell
   npm start
   ```
6. Abre Chrome en **http://localhost:4200**.

### Probar en local con emuladores (sin tocar el proyecto real)

Abre dos terminales en VS Code:

```powershell
# Terminal 1
npm run emuladores
# Terminal 2
npm start
```

Abre **http://localhost:4200/?emulador=1**. La pestaña queda conectada a los emuladores hasta que la cierres. Para crear el superadministrador en el emulador, abre http://127.0.0.1:4000 › Firestore y crea el documento `config/sistema` con el campo `superadminUid`.

Pruebas automáticas de las reglas:

```powershell
npm --prefix pruebas install
npm run test:reglas
```

---

## 2. Ajustes en Firebase (consola, proyecto `infopampa-d8e18`)

1. **Authentication** › Método de acceso › habilita **Correo electrónico/contraseña**.
   * En Plantillas, elige el idioma **español** para el correo de restablecimiento de contraseña.
   * En Configuración › Dominios autorizados ya figura `localhost`. Agrega también tu dominio cuando publiques la app.
2. **Firestore Database** › Crear base de datos en modo producción. Elige la región `southamerica-east1`, la más cercana disponible.
3. Publica las reglas y los índices desde la terminal:
   ```powershell
   firebase login
   firebase deploy --only firestore --project infopampa-d8e18
   ```
4. **Superadministrador (una sola vez).**
   1. El responsable del proyecto se registra en la app.
   2. En Authentication › Usuarios, copia su **UID**.
   3. En Firestore, crea la colección `config` con el documento `sistema` y el campo `superadminUid` (tipo *string*) con ese UID.
   4. Al volver a entrar, se abrirá el panel «Control general».
5. **Cloud Messaging** (Configuración del proyecto › Cloud Messaging):
   * En «Certificados push web», pulsa **Generar par de claves**. Copia la clave pública en `vapidKey` de `src/environments/environment.ts` y de `environment.development.ts`.
6. **Cuenta de servicio** (Configuración del proyecto › Cuentas de servicio › Generar nueva clave privada).
   * Guarda el archivo JSON fuera de la carpeta del proyecto.
   * No lo subas a Git ni lo compartas.
   * Solo se usa en el paso 3.4.

## 3. Ajustes en Supabase (plan gratuito)

1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor**, pega y ejecuta el contenido de `supabase/bucket-fotos-avisos.sql`. Crea el bucket **privado** `fotos-avisos`.
3. En **Project Settings › API**, copia la **Project URL** y la **Publishable key** en los dos archivos de `src/environments`:
   ```ts
   supabase: { url: 'https://XXXX.supabase.co', publishableKey: 'sb_publishable_…', bucket: 'fotos-avisos' },
   apiUrl: 'https://XXXX.supabase.co/functions/v1/infopampa-api',
   ```
4. Publica la función de confianza. `XXXX` es el *project ref* que aparece en la URL:
   ```powershell
   npx supabase login
   npx supabase link --project-ref XXXX
   npx supabase secrets set FIREBASE_PROJECT_ID=infopampa-d8e18 APP_URL=http://localhost:4200 ORIGENES_PERMITIDOS=http://localhost:4200
   npx supabase secrets set FIREBASE_SERVICE_ACCOUNT="$(Get-Content -Raw C:\ruta\a\clave-servicio.json)"
   npx supabase functions deploy infopampa-api --no-verify-jwt
   ```
   * `--no-verify-jwt` es necesario porque la función verifica el token de **Firebase**, no el de Supabase.
   * Cuando publiques la app, agrega su dirección a `APP_URL` y a `ORIGENES_PERMITIDOS`, separadas por comas.

---

## 4. Estado de las pruebas

| Recorrido | Probado en local (emuladores + Chrome) | Requiere el proyecto real |
|---|---|---|
| Registro, ingreso, cierre de sesión, apertura del panel según el cargo | ✔ | — |
| Envío del correo «Olvidé mi contraseña» | Pantalla ✔ | El correo real lo envía Firebase |
| Aviso «Perdí un objeto» → pendiente → otro vecino no lo ve → la autoridad aprueba → aparece en Objetos → la autora lo retira | ✔ (sin foto) | **Foto**: requiere Supabase y la función |
| Servicio sin tarifa ni foto, rechazo con motivo obligatorio y visible para el autor | ✔ | — |
| Campos de venta, alquiler, hallazgo y otro anuncio | ✔ (reglas) | — |
| Tres actividades a la misma hora: sombreado, agenda, notificaciones dentro de la app, cartilla, retiro de una sola | ✔ | **Push** al celular: requiere VAPID y la función |
| Superadministrador → administrador → autoridad; retiro de cargos; un habitante no entra a la gestión por URL | ✔ | — |
| Reglas de Firestore (6 grupos de pruebas automáticas) | ✔ `npm run test:reglas` | — |
