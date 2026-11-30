/* ============================================================
   UF · el valor oficial del SII para la cinta de Ryuzaki (Supabase Edge Function)
   - El SII publica la UF de cada día en www.sii.cl/valores_y_fechas/uf/uf<año>.htm.
     Su página no deja que un navegador la lea desde otro sitio (no trae CORS),
     así que esta función la lee y devuelve el valor de hoy y el de ayer.
   - No guarda nada ni recibe datos tuyos: solo lee una página pública.
   - Guarda la tabla en memoria una hora, para no pedirle al SII en cada carga.
   ============================================================ */
const ORIGENES = ["https://ryuzaki.cl", "https://www.ryuzaki.cl", "http://127.0.0.1:4321", "http://localhost:4321"];
const CACHE: Record<number, { t: number; tabla: Map<string, number> }> = {};

const hoyChile = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" });
const diaAntes = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

/* la tabla "Exportar a Excel" del SII: una fila por día, una columna por mes (Ene a Dic) */
async function tabla(anio: number): Promise<Map<string, number>> {
  const c = CACHE[anio];
  if (c && Date.now() - c.t < 60 * 60 * 1000) return c.tabla;
  const r = await fetch(`https://www.sii.cl/valores_y_fechas/uf/uf${anio}.htm`, { headers: { "User-Agent": "Mozilla/5.0 (Ryuzaki; cinta de indicadores)" }, signal: AbortSignal.timeout(10000) });
  if (r.status === 404) {   // a comienzos de año la página nueva todavía no existe
    const vacia = new Map<string, number>(); CACHE[anio] = { t: Date.now() - 50 * 60 * 1000, tabla: vacia }; return vacia;
  }
  if (!r.ok) throw new Error(`El SII respondió ${r.status}`);
  const h = await r.text();
  const i = h.indexOf('id="table_export"');
  if (i < 0) throw new Error("El SII cambió su página: no está la tabla de la UF");
  const cuerpo = h.slice(i, h.indexOf("</table>", i));
  const out = new Map<string, number>();
  for (const fila of cuerpo.split(/<tr[\s>]/).slice(1)) {
    const dia = fila.match(/<th[^>]*>\s*(\d{1,2})\s*<\/th>/);
    if (!dia) continue;
    [...fila.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].forEach((m, mes) => {
      const v = Number(m[1].trim().replace(/\./g, "").replace(",", "."));
      if (m[1].trim() && Number.isFinite(v) && v > 1000) out.set(`${anio}-${String(mes + 1).padStart(2, "0")}-${String(+dia[1]).padStart(2, "0")}`, v);
    });
  }
  // en enero la tabla nueva trae pocos días: vale igual (si falta el día, se busca en el año anterior)
  CACHE[anio] = { t: Date.now(), tabla: out };
  return out;
}
async function valor(iso: string): Promise<number | null> {
  try { return (await tabla(+iso.slice(0, 4))).get(iso) ?? null; }
  catch (e) { console.error("uf " + iso + ":", e); return null; }
}

Deno.serve(async (req) => {
  const o = req.headers.get("Origin") || "";
  const h = { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  try {
    const hoy = hoyChile();
    let fecha = hoy, v = await valor(hoy);
    for (let k = 0; v === null && k < 10; k++) { fecha = diaAntes(fecha); v = await valor(fecha); }   // por si hoy aún no está publicado
    if (v === null) throw new Error("No encontré la UF de estos días en el SII");
    const anterior = await valor(diaAntes(fecha));
    return new Response(JSON.stringify({ fecha, valor: v, anterior, fuente: "SII" }), { status: 200, headers: { ...h, "Cache-Control": "public, max-age=1800" } });
  } catch (e) {
    console.error("uf:", e);
    return new Response(JSON.stringify({ error: String((e as Error)?.message || e) }), { status: 502, headers: h });
  }
});
