-- 010 · El libro dentro de cada ramo
-- Cada tramo sabe de qué ramo y de qué unidad es. Así un mismo libro (Spivak, Aldwell, Karpinski…)
-- es una sola fila aunque sirva a varios ramos, y al terminar un tramo la unidad queda leída.
-- Solo agrega columnas: no toca datos ni permisos (las tablas lector_* siguen solo del dueño).
ALTER TABLE lector_tramos ADD COLUMN IF NOT EXISTS ramo text;      -- p. ej. MAT104
ALTER TABLE lector_tramos ADD COLUMN IF NOT EXISTS unidad integer; -- 0, 1, 2… o null si el ramo no tiene unidades escritas
CREATE INDEX IF NOT EXISTS lector_tramos_ramo ON lector_tramos (user_id, ramo, unidad);
-- Cada libro guarda la ficha de la malla de la que salió (p. ej. 'spivak'), para reconocerlo
-- aunque sirva a varios ramos o se agregue desde la lista de textos de otro ramo.
ALTER TABLE lector_libros ADD COLUMN IF NOT EXISTS ficha text;
