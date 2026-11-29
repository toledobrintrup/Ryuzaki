-- 006 · La U: licenciaturas
-- El contenido (mallas, ramos, unidades, quizzes, problemas) vive en licenciaturas.js.
-- Aquí queda tu historia académica: lo que leíste, lo que hiciste y tus notas.
-- Sin correr todavía: pegar en el SQL Editor de Supabase y darle Run.

CREATE TABLE IF NOT EXISTS u_registro (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  carrera text NOT NULL,             -- mat · fil · mus
  ramo text NOT NULL,                -- p. ej. MAT102
  unidad integer,                    -- 0, 1, 2… (vacío para la prueba del ramo)
  tipo text NOT NULL,                -- lectura · guia · quiz · problemas · prueba
  aciertos integer DEFAULT 0,
  total integer DEFAULT 0,
  nota numeric(2,1),                 -- de 1,0 a 7,0 con 60 % de exigencia
  minutos integer DEFAULT 0,
  dia date NOT NULL,                 -- día de estudio (cambia a las 05:00, hora de Chile)
  detalle text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE u_registro ENABLE ROW LEVEL SECURITY;

-- Igual que el resto: solo con sesión iniciada, nada para anon
CREATE POLICY "auth_all" ON u_registro FOR ALL TO authenticated USING (true) WITH CHECK (true);
REVOKE ALL ON u_registro FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON u_registro TO authenticated;
