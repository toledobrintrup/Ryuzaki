-- 004 · La U: chispas
-- Una chispa es lo que te voló la cabeza al aprender algo: un video, una lectura,
-- una conversación. Se conecta con lo que ya sabías y puede volverse obra en un L
-- (un episodio, una canción, un artículo).
-- Sin correr todavía: pegar en el SQL Editor de Supabase y darle Run.

CREATE TABLE IF NOT EXISTS chispas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  texto text NOT NULL,              -- lo que te voló la cabeza
  fuente text,                      -- de dónde salió
  conexion text,                    -- con qué se conecta de lo que ya sabías
  destino text,                     -- para qué podría servir: episodio, canción, artículo…
  facultad text,                    -- filosofia, idiomas, musica, matematicas, historia
  l_id text,                        -- el L que la podría volver obra (l-radiocrea, l-compositor…)
  estado text NOT NULL DEFAULT 'viva',  -- viva · cosechada · obra
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chispas ENABLE ROW LEVEL SECURITY;

-- Igual que vietnam y compromisos: solo con sesión iniciada, nada para anon
CREATE POLICY "auth_all" ON chispas FOR ALL TO authenticated USING (true) WITH CHECK (true);
REVOKE ALL ON chispas FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON chispas TO authenticated;
