-- 011 · Los PDF de los libros, en el lector (opción 1: tres mesas, Papel · Texto · Página)
-- El PDF completo se queda en el equipo (Mac o iPad). Solo suben las hojas que se van a leer,
-- como JPEG, a una carpeta privada por cuenta en el bucket "hojas": <id de la cuenta>/<id del libro>/<hoja>.jpg.
-- Nadie más las ve, tampoco la demo. Nada de esto va al repo, que es público.
ALTER TABLE lector_libros ADD COLUMN IF NOT EXISTS pdf jsonb;      -- { nombre, bytes, paginas, huella, etiquetas, indice, desfase }
ALTER TABLE lector_libros ADD COLUMN IF NOT EXISTS vista text;     -- papel · texto · pagina (null: según la carrera y el equipo)
ALTER TABLE lector_libros DROP CONSTRAINT IF EXISTS lector_libros_vista_check;
ALTER TABLE lector_libros ADD CONSTRAINT lector_libros_vista_check CHECK (vista IS NULL OR vista IN ('papel','texto','pagina'));
ALTER TABLE lector_tramos ADD COLUMN IF NOT EXISTS pdf_desde integer;   -- primera hoja del PDF (desde 0)
ALTER TABLE lector_tramos ADD COLUMN IF NOT EXISTS pdf_hasta integer;   -- última hoja del PDF (incluida)
ALTER TABLE lector_tramos ADD COLUMN IF NOT EXISTS hojas jsonb;         -- [{ i, etq, w, h }] las hojas ya subidas
ALTER TABLE lector_tramos DROP CONSTRAINT IF EXISTS lector_tramos_origen_check;
ALTER TABLE lector_tramos ADD CONSTRAINT lector_tramos_origen_check CHECK (origen IN ('dominio-publico','foto','sin-texto','pdf'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('hojas', 'hojas', false, 5242880, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg'];

-- solo el dueño: la primera carpeta de la ruta es el id de su cuenta
DROP POLICY IF EXISTS "hojas_ver" ON storage.objects;
DROP POLICY IF EXISTS "hojas_subir" ON storage.objects;
DROP POLICY IF EXISTS "hojas_cambiar" ON storage.objects;
DROP POLICY IF EXISTS "hojas_borrar" ON storage.objects;
CREATE POLICY "hojas_ver" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hojas' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "hojas_subir" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hojas' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "hojas_cambiar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'hojas' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'hojas' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "hojas_borrar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'hojas' AND (storage.foldername(name))[1] = (select auth.uid())::text);
