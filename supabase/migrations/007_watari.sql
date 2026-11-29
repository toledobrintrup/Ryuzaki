-- 007 · Watari: Claude dentro de Ryuzaki
-- La conversación, sus correcciones, lo que genera y su bitácora.
-- Claude Code lee la bitácora para decidir qué construir: la retroalimentación va en las dos direcciones.
-- Aplicada el 28-nov-2026 con el conector de Supabase (sin pegar SQL).

-- Quién puede hablar con Watari (cada mensaje gasta crédito de la API).
-- Una cuenta nueva no tendría fila aquí y la función la rechaza.
CREATE TABLE IF NOT EXISTS watari_acceso (
  user_id uuid PRIMARY KEY,
  created_at timestamptz DEFAULT now()
);

-- Las conversaciones, por hilo (un ramo, una unidad, una pieza de Inglés o "general")
CREATE TABLE IF NOT EXISTS watari_mensajes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  hilo text NOT NULL,
  rol text NOT NULL CHECK (rol IN ('user','assistant')),
  texto text NOT NULL,
  modo text,                          -- chat · corregir · quiz
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS watari_mensajes_hilo ON watari_mensajes (hilo, created_at);

-- La bitácora: lo que Watari observa de ti y lo que pide construir
CREATE TABLE IF NOT EXISTS watari_bitacora (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tipo text NOT NULL,                 -- correccion · quiz · observacion · pedido
  carrera text,
  ramo text,
  unidad integer,
  texto text NOT NULL,
  datos jsonb,
  created_at timestamptz DEFAULT now()
);

-- Contenido generado por Watari (preguntas, pruebas), para reusarlo
CREATE TABLE IF NOT EXISTS u_contenido (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  carrera text,
  ramo text,
  unidad integer,
  tipo text NOT NULL,                 -- quiz · prueba
  datos jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE watari_acceso   ENABLE ROW LEVEL SECURITY;
ALTER TABLE watari_mensajes ENABLE ROW LEVEL SECURITY;
ALTER TABLE watari_bitacora ENABLE ROW LEVEL SECURITY;
ALTER TABLE u_contenido      ENABLE ROW LEVEL SECURITY;

-- Cada usuario solo ve si él mismo tiene acceso
CREATE POLICY "self" ON watari_acceso FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "auth_all" ON watari_mensajes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON watari_bitacora FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON u_contenido      FOR ALL TO authenticated USING (true) WITH CHECK (true);

REVOKE ALL ON watari_acceso   FROM anon;
REVOKE ALL ON watari_mensajes FROM anon;
REVOKE ALL ON watari_bitacora FROM anon;
REVOKE ALL ON u_contenido      FROM anon;
GRANT SELECT ON watari_acceso TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON watari_mensajes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON watari_bitacora TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON u_contenido      TO authenticated;

-- El acceso se da aparte, con el id de la cuenta de Gabriel (no va en el repo público):
-- INSERT INTO watari_acceso (user_id) VALUES ('<uuid>');
