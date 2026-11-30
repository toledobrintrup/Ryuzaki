-- 009 · El lector: leer con Watari
-- Tus libros, sus tramos, cada sesión de lectura, tu margen (lo tuyo y lo de Watari) y tus tarjetas.
-- A diferencia del resto de la base, aquí cada fila es SOLO de su dueño (user_id = auth.uid()):
-- el texto de un libro comprado no se comparte con ninguna otra cuenta, tampoco con la demo.
-- El texto de los libros nunca va al repo (que es público); solo vive aquí.

CREATE TABLE IF NOT EXISTS lector_libros (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  titulo text NOT NULL,
  autor text,
  traduccion text,
  ramo text,                          -- p. ej. FIL001
  carrera text,                       -- mat · fil · mus
  fuente text NOT NULL DEFAULT 'papel' CHECK (fuente IN ('papel','dominio-publico','digital')),
  ref_sistema text NOT NULL DEFAULT 'pagina' CHECK (ref_sistema IN ('stephanus','pagina','parrafo','seccion')),
  texto_id text,                      -- un texto de dominio público incluido en la app (preview/lector-textos)
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lector_tramos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  libro_id uuid NOT NULL REFERENCES lector_libros(id) ON DELETE CASCADE,
  orden integer NOT NULL DEFAULT 0,
  titulo text,
  desde text,
  hasta text,
  parrafos jsonb,                     -- [{ref, texto}] o null si lees solo en papel
  origen text NOT NULL DEFAULT 'sin-texto' CHECK (origen IN ('dominio-publico','foto','sin-texto')),
  plano jsonb,                        -- lo que Watari preparó: contexto, pregunta y paradas
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lector_sesiones (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  libro_id uuid REFERENCES lector_libros(id) ON DELETE CASCADE,
  tramo_id uuid REFERENCES lector_tramos(id) ON DELETE SET NULL,
  tipo text NOT NULL DEFAULT 'tramo' CHECK (tipo IN ('tramo','frio')),
  formato text NOT NULL DEFAULT 'completa' CHECK (formato IN ('completa','corta','solo')),
  dia date NOT NULL,                  -- día de estudio (cambia a las 05:00, hora de Chile)
  inicio timestamptz,
  fin timestamptz,
  minutos_lectura integer DEFAULT 0,
  minutos_total integer DEFAULT 0,
  apuesta text,                       -- tu respuesta a la pregunta, antes de leer
  confianza integer CHECK (confianza BETWEEN 1 AND 5),
  resumen text,                       -- lo que sacaste en limpio, con tus palabras
  cotejo jsonb,                       -- quedó · faltó · torcido, con su referencia
  recuerdo jsonb,                     -- "¿dónde quedamos?": lo recuperado y lo que faltó
  me_fui integer DEFAULT 0,
  paradas jsonb,
  tutoria jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lector_margen (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  libro_id uuid REFERENCES lector_libros(id) ON DELETE CASCADE,
  tramo_id uuid REFERENCES lector_tramos(id) ON DELETE SET NULL,
  sesion_id uuid REFERENCES lector_sesiones(id) ON DELETE SET NULL,
  ref text,
  cita text,                          -- lo que seleccionaste (corto)
  tipo text NOT NULL CHECK (tipo IN ('explicar','comentario','chispa','parada','me-fui')),
  texto text,                         -- lo tuyo
  respuesta text,                     -- lo de Watari
  clase text,                         -- contexto · sentido
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lector_tarjetas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  libro_id uuid REFERENCES lector_libros(id) ON DELETE CASCADE,
  ref text,
  frente text NOT NULL,
  dorso text NOT NULL,
  caja integer NOT NULL DEFAULT 1,    -- cajas de Leitner, de 1 a 6, como en Inglés
  proxima date NOT NULL,
  vistas integer DEFAULT 0,
  aciertos integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lector_tramos_libro ON lector_tramos (libro_id, orden);
CREATE INDEX IF NOT EXISTS lector_sesiones_libro ON lector_sesiones (libro_id, created_at);
CREATE INDEX IF NOT EXISTS lector_margen_tramo ON lector_margen (tramo_id, created_at);
CREATE INDEX IF NOT EXISTS lector_tarjetas_proxima ON lector_tarjetas (user_id, proxima);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['lector_libros','lector_tramos','lector_sesiones','lector_margen','lector_tarjetas'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "solo_dueno" ON %I', t);
    EXECUTE format('CREATE POLICY "solo_dueno" ON %I FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()))', t);
    EXECUTE format('REVOKE ALL ON %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
  END LOOP;
END $$;
