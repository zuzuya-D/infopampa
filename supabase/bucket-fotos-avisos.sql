-- InfoPampa · bucket privado para fotos de avisos.
-- Ejecutar una vez en Supabase > SQL Editor.
-- Sin políticas para anon/authenticated: nadie lee ni escribe directamente.
-- Solo la función de confianza (clave de servicio) emite URLs firmadas tras validar el permiso.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-avisos', 'fotos-avisos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Comprobación: debe devolver public = false
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'fotos-avisos';
