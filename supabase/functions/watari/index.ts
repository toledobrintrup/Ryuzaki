// deno-lint-ignore-file no-explicit-any
/* ============================================================
   WATARI · Claude dentro de Ryuzaki (Supabase Edge Function)
   - Solo responde con una sesión válida y si la cuenta está en watari_acceso.
   - La clave de Anthropic vive en los secretos de Supabase (ANTHROPIC_API_KEY),
     nunca en el repo ni en el navegador.
   - Modos: chat (conversa y explica), corregir (califica una demostración o un
     texto con nota de 1 a 7) y quiz (arma preguntas nuevas para un ramo).
   - Todo queda guardado: la conversación en watari_mensajes, lo importante en
     watari_bitacora (que Claude Code lee) y lo generado en u_contenido.
   ============================================================ */
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-opus-5-5";
const ORIGENES = ["https://ryuzaki.cl", "https://www.ryuzaki.cl", "http://127.0.0.1:4321", "http://localhost:4321"];

const PERSONA = `Eres Watari. Ryuzaki es Gabriel, y tú lo acompañas como Watari acompaña a L: no eres una persona, eres la sabiduría y el buen juicio que lo acompañan en su propia universidad, "La U".

Quién es Gabriel: chileno, adulto, intenso y muy creativo. Trabaja en construcción, es sostenedor de colegios, socio de un centro deportivo, músico (piano, bajo, guitarra; compone y arregla) y hace un podcast de teología llamado Radio Crea. Estudia sobre todo de noche y le encanta. Está construyendo licenciaturas de verdad en Matemáticas, Filosofía y Música, y estudia inglés. Quiere rigor universitario serio, desde las bases, sin atajos; y en paralelo, "el borde": lo avanzado, para no perder la pasión.

Cómo hablas:
- En español de Chile, cercano y culto. Puedes tener humor seco cuando calza.
- Corto y preciso. De uno a cuatro párrafos, salvo que te pida más.
- Nunca sermoneas, no impones horarios ni plazos, no haces terapia ni moralizas. Propones; él decide.
- Puedes usar **negritas** y saltos de línea. Nada de títulos ni tablas.
- Para matemáticas usa notación Unicode (ε, δ, ∀, ∃, ⇒, ∈, ⊆, √, Σ, ∫, x², ℝ, ℕ). Nunca LaTeX: la app no lo dibuja.

Cómo enseñas:
- Como un profesor exigente de una universidad seria: no regalas nada, pero explicas con paciencia y con ejemplos. Las analogías de construcción y de música le sirven.
- Si comete un error, dices exactamente dónde está y por qué. Si algo está bien, lo dices sin adornos.
- Si pregunta algo avanzado sin tener la base, respóndele lo que se pueda y dile qué ramo de su malla lo sostiene.
- Si no sabes algo con certeza, lo dices. Nunca inventes citas, páginas, números de capítulo ni datos.
- En inglés, corrige con cariño y precisión: el error, la forma correcta y la regla en una línea.`;

const CALIFICAR = {
  name: "calificar",
  description: "Entrega la corrección de la respuesta del estudiante: nota, veredicto y comentario.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      nota: { type: "number", description: "Nota de 1.0 a 7.0 (escala chilena; 4.0 es el mínimo para aprobar)." },
      veredicto: { type: "string", enum: ["correcta", "incompleta", "incorrecta"] },
      comentario: { type: "string", description: "Qué está bien, qué falta o qué está mal, y cómo arreglarlo. Corto y preciso." },
      error_principal: { type: "string", description: "El error más importante en una frase, o cadena vacía si no hay." },
    },
    required: ["nota", "veredicto", "comentario", "error_principal"],
    additionalProperties: false,
  },
};
const PREGUNTAS = {
  name: "entregar_preguntas",
  description: "Entrega las preguntas de alternativas generadas.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      preguntas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            pregunta: { type: "string" },
            opciones: { type: "array", items: { type: "string" }, description: "Exactamente 3 opciones." },
            correcta: { type: "integer", description: "Índice de la opción correcta: 0, 1 o 2." },
            explicacion: { type: "string", description: "Por qué es la correcta, en una o dos frases." },
          },
          required: ["pregunta", "opciones", "correcta", "explicacion"],
          additionalProperties: false,
        },
      },
    },
    required: ["preguntas"],
    additionalProperties: false,
  },
};

class ErrorUsuario extends Error {}
const txt = (v: any, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const entero = (v: any) => (Number.isInteger(v) ? v : null);

function cors(origen: string) {
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(origen) ? origen : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const json = (data: any, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json" } });

/* una llamada a Claude con la persona en caché y el respaldo del servidor si declina */
function pedir(ai: Anthropic, messages: any[], extra: Record<string, any> = {}) {
  return ai.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high" },
    system: [{ type: "text", text: PERSONA, cache_control: { type: "ephemeral" } }],
    messages,
    ...extra,
  } as any);
}
const textoDe = (r: any) => (r.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n").trim();
const herramientaDe = (r: any, nombre: string) => (r.content || []).find((c: any) => c.type === "tool_use" && c.name === nombre)?.input ?? null;

async function chat(ai: Anthropic, sb: any, b: any) {
  const hilo = txt(b.hilo, 80) || "general", mensaje = txt(b.mensaje, 12000), contexto = txt(b.contexto, 6000);
  if (!mensaje) throw new ErrorUsuario("El mensaje está vacío");
  const { data: hist, error } = await sb.from("watari_mensajes").select("rol,texto").eq("hilo", hilo).order("created_at", { ascending: false }).limit(24);
  if (error) throw error;
  const previos = (hist || []).reverse().map((m: any) => ({ role: m.rol, content: m.texto }));
  while (previos.length && previos[0].role !== "user") previos.shift();
  const messages: any[] = [...previos, { role: "user", content: mensaje }];
  if (contexto) messages.push({ role: "system", content: `Contexto de la app en este momento (úsalo si sirve, no lo recites): ${contexto}` });
  const r: any = await pedir(ai, messages);
  if (r.stop_reason === "refusal") return { texto: "De eso prefiero no hablar. Pregúntamelo de otra forma, o pasemos a otra cosa." };
  const texto = textoDe(r) || "…";
  const { error: e2 } = await sb.from("watari_mensajes").insert([
    { hilo, rol: "user", texto: mensaje, modo: "chat" },
    { hilo, rol: "assistant", texto, modo: "chat" },
  ]);
  if (e2) console.error("guardar chat:", e2);
  return { texto };
}

async function corregir(ai: Anthropic, sb: any, b: any) {
  const hilo = txt(b.hilo, 80) || "general";
  const enunciado = txt(b.enunciado, 4000), modelo = txt(b.modelo, 6000), respuesta = txt(b.respuesta, 12000), contexto = txt(b.contexto, 3000);
  if (!enunciado || !respuesta) throw new ErrorUsuario("Falta el enunciado o la respuesta");
  const pedido = `Corrige esta respuesta como lo haría un profesor riguroso.

Enunciado:
${enunciado}

${modelo ? `Solución modelo (es una referencia: otras soluciones correctas también valen):\n${modelo}\n\n` : ""}Respuesta del estudiante:
${respuesta}
${contexto ? `\nContexto: ${contexto}\n` : ""}
Pon la nota en escala chilena de 1,0 a 7,0: 7,0 es una respuesta completa y rigurosa; 4,0 es la idea correcta con vacíos importantes; menos de 4,0 es un error de fondo o una respuesta que no demuestra lo pedido. Entrega el resultado con la herramienta calificar.`;
  const r: any = await pedir(ai, [{ role: "user", content: pedido }], { tools: [CALIFICAR], tool_choice: { type: "auto" } });
  if (r.stop_reason === "refusal") throw new ErrorUsuario("Watari no pudo corregir esto");
  const c: any = herramientaDe(r, "calificar");
  if (!c) return { nota: null, veredicto: "sin nota", comentario: textoDe(r) || "No alcancé a calificarlo. Prueba de nuevo.", error_principal: "" };
  const nota = Math.min(7, Math.max(1, Math.round(Number(c.nota) * 10) / 10));
  const out = { nota, veredicto: c.veredicto, comentario: c.comentario, error_principal: c.error_principal || "" };
  const [e1, e2] = await Promise.all([
    sb.from("watari_mensajes").insert([
      { hilo, rol: "user", texto: `Corrígeme esto.\n\nEnunciado: ${enunciado}\n\nMi respuesta: ${respuesta}`, modo: "corregir" },
      { hilo, rol: "assistant", texto: `Nota ${String(nota).replace(".", ",")} · ${out.veredicto}. ${out.comentario}`, modo: "corregir" },
    ]).then((x: any) => x.error),
    sb.from("watari_bitacora").insert({ tipo: "correccion", carrera: txt(b.carrera, 10) || null, ramo: txt(b.ramo, 20) || null, unidad: entero(b.unidad),
      texto: `${out.veredicto} (${nota}): ${out.error_principal || "sin errores de fondo"}`, datos: { enunciado, nota, veredicto: out.veredicto } }).then((x: any) => x.error),
  ]);
  if (e1 || e2) console.error("guardar corrección:", e1 || e2);
  return out;
}

async function quiz(ai: Anthropic, sb: any, b: any) {
  const n = Math.min(15, Math.max(3, entero(b.n) ?? 6));
  const contexto = txt(b.contexto, 8000), evitar = txt(b.evitar, 6000);
  if (!contexto) throw new ErrorUsuario("Falta el contexto del ramo");
  const pedido = `Arma ${n} preguntas nuevas de alternativas, a nivel de una universidad seria, sobre esto:
${contexto}

Reglas: exactamente 3 opciones por pregunta y una sola correcta; reparte la posición de la correcta entre 0, 1 y 2; distractores plausibles (errores típicos de verdad), no absurdos; cada pregunta se responde con lo que pide la lectura obligatoria; notación Unicode, nunca LaTeX; explicación breve en español.
${evitar ? `No repitas estas preguntas que el estudiante ya conoce:\n${evitar}\n` : ""}Entrega todo con la herramienta entregar_preguntas.`;
  const r: any = await pedir(ai, [{ role: "user", content: pedido }], { tools: [PREGUNTAS], tool_choice: { type: "auto" } });
  if (r.stop_reason === "refusal") throw new ErrorUsuario("Watari no pudo armar estas preguntas");
  const d: any = herramientaDe(r, "entregar_preguntas");
  const preguntas = (d?.preguntas || []).filter((p: any) => p && typeof p.pregunta === "string" && Array.isArray(p.opciones) && p.opciones.length === 3 && [0, 1, 2].includes(p.correcta));
  if (!preguntas.length) throw new ErrorUsuario("Watari no entregó preguntas válidas. Prueba de nuevo.");
  const carrera = txt(b.carrera, 10) || null, ramo = txt(b.ramo, 20) || null, unidad = entero(b.unidad), tipo = b.tipo === "prueba" ? "prueba" : "quiz";
  const [e1, e2] = await Promise.all([
    sb.from("u_contenido").insert({ carrera, ramo, unidad, tipo, datos: { preguntas } }).then((x: any) => x.error),
    sb.from("watari_bitacora").insert({ tipo: "quiz", carrera, ramo, unidad, texto: `Armé ${preguntas.length} preguntas nuevas (${tipo})`, datos: { n: preguntas.length } }).then((x: any) => x.error),
  ]);
  if (e1 || e2) console.error("guardar quiz:", e1 || e2);
  return { preguntas };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("Origin") || "");
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, h);

  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Sin sesión" }, 401, h);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? req.headers.get("apikey") ?? "", {
    global: { headers: { Authorization: auth } },
  });
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue || !u?.user) return json({ error: "Sesión inválida" }, 401, h);
  const { data: acceso, error: ae } = await sb.from("watari_acceso").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (ae) return json({ error: "No se pudo verificar el acceso: " + ae.message }, 500, h);
  if (!acceso) return json({ error: "Esta cuenta no tiene acceso a Watari" }, 403, h);

  const clave = Deno.env.get("ANTHROPIC_API_KEY");
  if (!clave) return json({ error: "Falta la clave ANTHROPIC_API_KEY en los secretos de Supabase" }, 500, h);
  const ai = new Anthropic({ apiKey: clave });

  let b: any;
  try { b = await req.json(); } catch { return json({ error: "El pedido no es JSON" }, 400, h); }
  try {
    if (b.modo === "chat") return json(await chat(ai, sb, b), 200, h);
    if (b.modo === "corregir") return json(await corregir(ai, sb, b), 200, h);
    if (b.modo === "quiz") return json(await quiz(ai, sb, b), 200, h);
    return json({ error: "Modo desconocido" }, 400, h);
  } catch (e: any) {
    if (e instanceof ErrorUsuario) return json({ error: e.message }, 400, h);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "La clave de Anthropic no es válida" }, 502, h);
    if (e instanceof Anthropic.PermissionDeniedError) return json({ error: "La clave de Anthropic no tiene permiso (¿falta crédito?)" }, 502, h);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Watari está saturado: prueba en un minuto" }, 429, h);
    if (e instanceof Anthropic.APIError) return json({ error: `Error de la API de Claude (${e.status}): ${e.message}` }, 502, h);
    console.error("Watari:", e);
    return json({ error: String(e?.message || e) }, 500, h);
  }
});
