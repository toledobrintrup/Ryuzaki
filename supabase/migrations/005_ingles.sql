-- 005 · Inglés: tu progreso en la escuela de inglés
-- El contenido (teoría, ejercicios, mazos, lecturas) vive en ingles.js.
-- Aquí solo queda lo tuyo: lo que estudiaste, cómo te fue y tus tarjetas.
-- Sin correr todavía: pegar en el SQL Editor de Supabase y darle Run.

-- Cada bloque de estudio terminado: de aquí salen las rachas, los minutos y la precisión
CREATE TABLE IF NOT EXISTS ingles_sesiones (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  dia date NOT NULL,                 -- día de estudio (cambia a las 05:00, hora de Chile)
  modulo text NOT NULL,              -- gramatica, vocabulario, lectura, pronunciacion, escucha, escritura, inmersion
  tema text,                         -- el tema o el texto practicado
  minutos integer DEFAULT 0,
  aciertos integer DEFAULT 0,
  total integer DEFAULT 0,
  detalle text,                      -- lo que escribiste, o lo que viste y escuchaste en inglés
  created_at timestamptz DEFAULT now()
);

-- Repetición espaciada: en qué caja está cada tarjeta y cuándo vuelve
CREATE TABLE IF NOT EXISTS ingles_tarjetas (
  id text PRIMARY KEY,               -- clave de la tarjeta (p. ej. 'mus-counterpoint' o 'mia-<uuid>')
  caja integer NOT NULL DEFAULT 1,   -- caja de Leitner, de 1 a 6
  proxima date NOT NULL,             -- el día en que vuelve a aparecer
  vistas integer DEFAULT 0,
  aciertos integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

-- Tus propias palabras, para estudiarlas con el mismo sistema
CREATE TABLE IF NOT EXISTS ingles_palabras (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  palabra text NOT NULL,
  significado text,
  ejemplo text,
  created_at timestamptz DEFAULT now()
);

-- Canciones: cada una es un proyecto (letra → inglés → armonía → historia → guion → cover).
-- La letra la pegas tú y queda solo aquí: tiene derechos de autor y el repo es público.
CREATE TABLE IF NOT EXISTS ingles_canciones (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo text NOT NULL,
  artista text,
  letra text,
  tonalidad text,                    -- p. ej. 'E' o 'F#m'
  tempo text,
  compas text,
  acordes text,                      -- tu transcripción, una sección por línea
  analisis text,                     -- tus notas de armonía
  historia text,
  fuentes text,
  guion jsonb DEFAULT '{}'::jsonb,   -- las partes del guion del video
  cover jsonb DEFAULT '{}'::jsonb,   -- el avance del cover
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ingles_sesiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingles_tarjetas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingles_palabras ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingles_canciones ENABLE ROW LEVEL SECURITY;

-- Igual que el resto: solo con sesión iniciada, nada para anon
CREATE POLICY "auth_all" ON ingles_sesiones FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON ingles_tarjetas FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON ingles_palabras FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON ingles_canciones FOR ALL TO authenticated USING (true) WITH CHECK (true);
REVOKE ALL ON ingles_sesiones FROM anon;
REVOKE ALL ON ingles_tarjetas FROM anon;
REVOKE ALL ON ingles_palabras FROM anon;
REVOKE ALL ON ingles_canciones FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ingles_sesiones TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ingles_tarjetas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ingles_palabras TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ingles_canciones TO authenticated;
