/** Reduce la foto a un máximo de 1600 px y la recomprime en JPEG.
 *  1600 px conserva el detalle para reconocer un objeto (marcas, costuras, llaveros)
 *  y suele dejar la foto entre 150 y 400 KB. */
export async function comprimirFoto(archivo: File, maxLado = 1600, calidad = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * escala);
  const h = Math.round(bitmap.height * escala);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', calidad));
  if (!blob) throw new Error('No se pudo procesar la foto.');
  // Si la original ya era más liviana y es JPEG, la conservamos.
  if (archivo.type === 'image/jpeg' && archivo.size <= blob.size) return archivo;
  return blob;
}
