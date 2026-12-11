/** Traduce los códigos de error de Firebase a mensajes claros en español. */
export function mensajeError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const mapa: Record<string, string> = {
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Ingresa con tu contraseña o usa «Olvidé mi contraseña».',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'Correo o contraseña incorrectos.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a intentar.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
    'auth/missing-email': 'Escribe tu correo.',
    'permission-denied': 'No tienes permiso para realizar esta acción.',
    'unavailable': 'Sin conexión con el servidor. Inténtalo de nuevo.',
    'not-found': 'La publicación ya no existe.',
  };
  if (mapa[code]) return mapa[code];
  const msg = (e as { message?: string })?.message;
  return msg && !msg.startsWith('Firebase') ? msg : 'Ocurrió un problema. Inténtalo de nuevo.';
}
