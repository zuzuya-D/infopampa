// Supabase Storage (solo almacenamiento de archivos). Firebase sigue con Auth y Firestore.
// La clave publicable no es secreta; nunca poner aquí service_role ni sb_secret_.
export const supabaseConfig = {
  url: 'https://fushipcqyunbfawjjxhj.supabase.co',
  publishableKey: 'sb_publishable_qW4sBYY5L6N8cwCtUU3EeA_XEom00JL',
  bucket: 'almacenamiento',
};
