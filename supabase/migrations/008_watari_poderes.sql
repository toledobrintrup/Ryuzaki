-- 008 · Watari con superpoderes
-- watari_ajustes: el modelo elegido, su perfil de Gabriel (memoria entre temas)
-- y la nota del día para Hoy. chispas.watari: la conexión que propone Watari.
-- Aplicada el 28-nov-2026

CREATE TABLE IF NOT EXISTS watari_ajustes (
  clave text PRIMARY KEY,             -- modelo · perfil · nota_hoy
  valor text,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE watari_ajustes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all" ON watari_ajustes FOR ALL TO authenticated USING (true) WITH CHECK (true);
REVOKE ALL ON watari_ajustes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON watari_ajustes TO authenticated;

INSERT INTO watari_ajustes (clave, valor) VALUES ('modelo', 'claude-opus-5-5') ON CONFLICT (clave) DO NOTHING;

ALTER TABLE chispas ADD COLUMN IF NOT EXISTS watari text;
