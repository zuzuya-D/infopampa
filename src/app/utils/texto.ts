export function contarPalabras(texto: string | null | undefined): number {
  return (texto ?? '').trim().split(/\s+/).filter(Boolean).length;
}

export const MAX_PALABRAS_TITULO = 9;
/** Orientación (no obligatoria) para la descripción. */
export const PALABRAS_DESCRIPCION_SUGERIDAS = 40;
/** Límite técnico de caracteres para que la tarjeta y la cartilla se lean bien. */
export const MAX_CARACTERES_DESCRIPCION = 600;

export function normalizar(texto: string): string {
  return texto.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function celularValido(celular: string): boolean {
  return /^9\d{8}$/.test(celular.replace(/\s+/g, ''));
}

export function formatoSoles(precio: number | null | undefined): string {
  if (precio === null || precio === undefined) return '';
  return `S/ ${precio.toLocaleString('es-PE', { minimumFractionDigits: precio % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}
