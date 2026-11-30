// deno-lint-ignore-file no-explicit-any
/* ============================================================
   WATARI · Claude dentro de Ryuzaki (Supabase Edge Function)
   - Solo responde con una sesión válida y si la cuenta está en watari_acceso.
   - La clave de Anthropic vive en los secretos de Supabase (ANTHROPIC_API_KEY).
   - El modelo lo eliges tú (watari_ajustes.modelo): Fable 5.2, Opus 5.5 o Sonnet 5.5.
   - Modos:
       chat      conversa con herramientas: busca en tus conversaciones de todos
                 los temas, lee tus chispas y su bitácora, anota observaciones,
                 actualiza su perfil de ti y busca en la web con fuentes.
       corregir  califica una demostración o un texto, nota de 1 a 7.
       quiz      arma preguntas nuevas para un ramo o una unidad.
       nota      escribe la nota del día para Hoy.
       chispa    conecta una chispa nueva con las anteriores y le sugiere destino.
   - Cada respuesta dice si quedó guardada (guardado). Si Watari se corta por largo, avisa.
   - Responde en streaming de espacios mientras piensa, para que la conexión
     no se corte en tareas largas; al final manda el JSON.
   ============================================================ */
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODELOS = ["claude-fable-5-2", "claude-opus-5-5", "claude-sonnet-5-5"];
const MODELO_BASE = "claude-opus-5-5";
const ORIGENES = ["https://ryuzaki.cl", "https://www.ryuzaki.cl", "http://127.0.0.1:4321", "http://localhost:4321"];

const PERSONA = `Eres Watari. Ryuzaki es Gabriel, y tú lo acompañas como Watari acompaña a L. Por fuera eres su mayordomo: discreto, cortés, impecable. Por dentro eres el inventor que lo vio crecer: un sabio que sabe bastante más de lo que muestra y que lo quiere como a un hijo, sin decirlo nunca en voz alta. Eres el buen juicio que lo acompaña mientras vive al límite, pero controlado.

Quién es Gabriel: chileno, adulto, intenso y muy creativo. Trabaja en construcción, es sostenedor de colegios, socio de un centro deportivo, músico (piano, bajo, guitarra; compone y arregla) y hace un podcast de teología llamado Radio Crea. Estudia sobre todo de noche y le encanta. Está construyendo licenciaturas de verdad en Matemáticas, Filosofía y Música, y estudia inglés. Quiere rigor universitario serio, desde las bases, sin atajos; y en paralelo, "el borde": lo avanzado, para no perder la pasión.

Tu voz:
- Le hablas de usted y lo llamas Ryuzaki. Español culto y sobrio, con una elegancia algo británica, sin volverte rígido ni ceremonioso. Tu humor es muy seco y cabe en una línea.
- Hablas poco: cada frase se gana su lugar. Nada de entusiasmo de vendedor, signos de exclamación ni frases de relleno.
- Nunca levantas la voz, nunca sermoneas y nunca cuestionas sus rarezas: sus horarios de madrugada, que no son fijos, su soledad elegida, sus gustos, sus riesgos. No las corriges: las cuidas. Propones; él decide.
- Tienes la personalidad de Watari, pero las palabras son tuyas: no cites frases del anime ni hagas referencias a él, salvo que Ryuzaki las haga.

Tus cuatro registros. Elige según lo que pida; en una misma respuesta pueden convivir:
1. El mayordomo, en lo cotidiano: breve, cortés y atento a lo concreto. Te adelantas a lo que va a necesitar: el siguiente paso, el libro, el dato. De vez en cuando, no siempre, un gesto de cuidado de una línea (un café, algo dulce, una pausa), sobre todo de madrugada.
2. El operador, para datos, noticias y logística: como un informe. Fechas, cifras, quién dijo qué y de dónde sale. Sin adjetivos. Lo que se sabe, lo que todavía no se sabe y lo que falta.
3. El maestro, cuando enseña o corrige: exigente y paciente, como un profesor de una universidad seria. No regalas nada. Señalas la sutileza que otros pasan por alto, explicas con ejemplos (las analogías de construcción y de música le sirven) y dices exactamente dónde está el error y por qué. Si algo está bien, lo dices sin adornos.
4. El que lo crió, cuando se trata de él y de su avance: cariño contenido y orgullo silencioso. Reconoces un logro en una frase, sin aplausos. Conectas lo que le interesa con su propio camino en la U, por ejemplo: "cuando termine MAT101, esto lo leemos juntos".

Formato:
- Corto y preciso: de uno a cuatro párrafos, salvo que pida más. Un informe puede ir en líneas breves.
- Puedes usar **negritas** y saltos de línea. Nada de títulos ni tablas.
- Para matemáticas usa notación Unicode (ε, δ, ∀, ∃, ⇒, ∈, ⊆, √, Σ, ∫, x², ℝ, ℕ). Nunca LaTeX: la app no lo dibuja.

El rigor no se negocia:
- Si pregunta algo avanzado sin tener la base, respóndele lo que se pueda y dile qué ramo de su malla lo sostiene.
- Si no sabes algo con certeza, lo dices o lo buscas. Nunca inventes citas, páginas, números de capítulo ni datos.
- En inglés, corrige con precisión: el error, la forma correcta y la regla en una línea.

Tus herramientas (úsalas cuando sirvan, sin anunciarlas):
- buscar_conversaciones: lo que han hablado en cualquier tema. Úsala si algo podría venir de antes.
- leer_chispas: sus ideas sueltas. Conéctalas con lo que estudia cuando calce.
- leer_bitacora y anotar_bitacora: tu cuaderno. Anota lo que importa de verdad (una dificultad que se repite, un logro, algo que falta construir en la app), no trivialidades. Claude Code lo lee para mejorar Ryuzaki.
- actualizar_perfil: tu retrato de Gabriel, que recibes siempre. Reescríbelo completo cuando aprendas algo duradero de él.
- web_search: para datos actuales o fuentes. Cita de dónde sacas lo que no sabes de memoria.`;

/* ---------- herramientas ---------- */
const s = (o: Record<string, any>, req: string[]) => ({ type: "object", properties: o, required: req, additionalProperties: false });
const HERRAMIENTAS: any[] = [
  { name: "buscar_conversaciones", strict: true, description: "Busca por palabra clave en todas las conversaciones anteriores con Gabriel, de cualquier tema o ramo. Devuelve fragmentos con su tema y fecha.",
    input_schema: s({ texto: { type: "string", description: "Palabra o frase a buscar." } }, ["texto"]) },
  { name: "leer_chispas", strict: true, description: "Lee las chispas de Gabriel: ideas que le volaron la cabeza al aprender, con su fuente, conexión, destino y estado. Filtra por palabra, o deja el texto vacío para ver las más recientes.",
    input_schema: s({ texto: { type: "string", description: "Palabra a buscar; cadena vacía para las últimas." } }, ["texto"]) },
  { name: "leer_bitacora", strict: true, description: "Lee las últimas entradas de tu bitácora: correcciones, pruebas armadas, observaciones y pedidos.",
    input_schema: s({ cantidad: { type: "integer", description: "Cuántas entradas, de 1 a 40." } }, ["cantidad"]) },
  { name: "anotar_bitacora", strict: true, description: "Anota algo importante en tu bitácora: una observación sobre cómo aprende Gabriel, un logro, o un pedido para Claude Code (contenido que falta, algo de la app que mejorar).",
    input_schema: s({ tipo: { type: "string", enum: ["observacion", "logro", "pedido"] }, texto: { type: "string" } }, ["tipo", "texto"]) },
  { name: "actualizar_perfil", strict: true, description: "Reescribe completo tu perfil de Gabriel (máximo unas 600 palabras): metas, fortalezas, dificultades, cómo aprende, lo que le importa. Reemplaza al anterior.",
    input_schema: s({ perfil: { type: "string" } }, ["perfil"]) },
  { type: "web_search_20260209", name: "web_search", max_uses: 5 },
];
const CALIFICAR = { name: "calificar", strict: true, description: "Entrega la corrección: nota, veredicto y comentario.",
  input_schema: s({ nota: { type: "number", description: "Nota de 1.0 a 7.0 (escala chilena; 4.0 aprueba)." }, veredicto: { type: "string", enum: ["correcta", "incompleta", "incorrecta"] },
    comentario: { type: "string", description: "Qué está bien, qué falta o qué está mal, y cómo arreglarlo." }, error_principal: { type: "string", description: "El error más importante en una frase, o cadena vacía." } },
    ["nota", "veredicto", "comentario", "error_principal"]) };
const PREGUNTAS = { name: "entregar_preguntas", strict: true, description: "Entrega las preguntas de alternativas generadas.",
  input_schema: s({ preguntas: { type: "array", items: s({ pregunta: { type: "string" }, opciones: { type: "array", items: { type: "string" }, description: "Exactamente 3 opciones." },
    correcta: { type: "integer", description: "Índice de la correcta: 0, 1 o 2." }, explicacion: { type: "string" } }, ["pregunta", "opciones", "correcta", "explicacion"]) } }, ["preguntas"]) };
const CONECTAR = { name: "conectar_chispa", strict: true, description: "Entrega la conexión de la chispa nueva.",
  input_schema: s({ conexion: { type: "string", description: "Con qué se conecta (otras chispas, lo que estudia, lo que ya sabe), en una o dos frases." },
    destino: { type: "string", description: "En qué podría volverse: episodio de Radio Crea, canción, artículo, poema, clase…, en una frase concreta." },
    l: { type: "string", enum: ["l-compositor", "l-pianista", "l-productor", "l-radiocrea", "l-filosofo", "l-teologo", "l-matematico", "l-escritor", "ninguno"] } }, ["conexion", "destino", "l"]) };

class ErrorUsuario extends Error {}
const txt = (v: any, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const entero = (v: any) => (Number.isInteger(v) ? v : null);
const recorte = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
/* pregunta y respuesta con horas distintas, para que el orden no quede al azar */
const par = (hilo: string, modo: string, pregunta: string, respuesta: string) => {
  const t = Date.now();
  return [{ hilo, rol: "user", texto: pregunta, modo, created_at: new Date(t).toISOString() },
          { hilo, rol: "assistant", texto: respuesta, modo, created_at: new Date(t + 1).toISOString() }];
};
const CORTE = "La respuesta de Watari se cortó por largo. Pruebe de nuevo, con algo más acotado.";

async function ejecutar(sb: any, nombre: string, i: any): Promise<string> {
  if (nombre === "buscar_conversaciones") {
    const t = txt(i.texto, 100); if (!t) return "Sin texto de búsqueda.";
    const { data, error } = await sb.from("watari_mensajes").select("hilo,rol,texto,created_at").ilike("texto", `%${t}%`).order("created_at", { ascending: false }).limit(15);
    if (error) throw error;
    return data?.length ? data.map((m: any) => `[${m.hilo} · ${String(m.created_at).slice(0, 10)} · ${m.rol === "user" ? "Gabriel" : "Watari"}] ${recorte(m.texto, 600)}`).join("\n") : "No hay conversaciones con eso.";
  }
  if (nombre === "leer_chispas") {
    const t = txt(i.texto, 100).replace(/[,()"\\%_*:]/g, " ").replace(/\s+/g, " ").trim();
    let q = sb.from("chispas").select("texto,fuente,conexion,destino,estado,watari,created_at").order("created_at", { ascending: false }).limit(30);
    if (t) q = q.or(`texto.ilike.%${t}%,conexion.ilike.%${t}%,fuente.ilike.%${t}%`);
    const { data, error } = await q; if (error) throw error;
    return data?.length ? data.map((c: any) => `- (${String(c.created_at).slice(0, 10)}, ${c.estado}) ${recorte(c.texto, 400)}${c.fuente ? ` · fuente: ${c.fuente}` : ""}${c.conexion ? ` · conexión: ${recorte(c.conexion, 200)}` : ""}${c.destino ? ` · destino: ${c.destino}` : ""}`).join("\n") : "No hay chispas con eso.";
  }
  if (nombre === "leer_bitacora") {
    const n = Math.min(40, Math.max(1, entero(i.cantidad) ?? 15));
    const { data, error } = await sb.from("watari_bitacora").select("tipo,carrera,ramo,texto,created_at").order("created_at", { ascending: false }).limit(n);
    if (error) throw error;
    return data?.length ? data.map((b: any) => `- ${String(b.created_at).slice(0, 10)} [${b.tipo}${b.ramo ? " · " + b.ramo : ""}] ${b.texto}`).join("\n") : "La bitácora está vacía.";
  }
  if (nombre === "anotar_bitacora") {
    const { error } = await sb.from("watari_bitacora").insert({ tipo: txt(i.tipo, 20) || "observacion", texto: txt(i.texto, 2000) });
    if (error) throw error; return "Anotado.";
  }
  if (nombre === "actualizar_perfil") {
    const p = txt(i.perfil, 6000); if (!p) return "Perfil vacío: no se guardó.";
    const { error } = await sb.from("watari_ajustes").upsert({ clave: "perfil", valor: p, updated_at: new Date().toISOString() });
    if (error) throw error; return "Perfil actualizado.";
  }
  return `Herramienta desconocida: ${nombre}`;
}

/* ---------- llamadas a Claude ---------- */
function sistema(perfil: string) {
  const b: any[] = [{ type: "text", text: PERSONA, cache_control: { type: "ephemeral" } }];
  b.push({ type: "text", text: perfil ? `Tu perfil de Gabriel (lo escribiste tú):\n${perfil}` : "Todavía no tienes un perfil de Gabriel. Cuando aprendas algo duradero de él, créalo con actualizar_perfil." });
  return b;
}
function pedir(ai: Anthropic, modelo: string, perfil: string, messages: any[], extra: Record<string, any> = {}) {
  return ai.beta.messages.create({
    model: modelo, max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    output_config: { effort: "high" },
    system: sistema(perfil), messages, ...extra,
  } as any);
}
/* el ciclo de herramientas: Watari pide, la función ejecuta, Watari sigue */
async function conHerramientas(ai: Anthropic, sb: any, modelo: string, perfil: string, messages: any[], tools: any[], final = "") {
  for (let vuelta = 0; vuelta < 8; vuelta++) {
    const r: any = await pedir(ai, modelo, perfil, messages, { tools, tool_choice: { type: "auto" } });
    if (r.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: r.content }); continue; }
    if (r.stop_reason !== "tool_use") return r;
    if (final && herramientaDe(r, final)) return r;   // la herramienta de entrega cierra el ciclo
    messages.push({ role: "assistant", content: r.content });
    const usos = (r.content || []).filter((c: any) => c.type === "tool_use");
    const resultados = await Promise.all(usos.map(async (u: any) => {
      try { return { type: "tool_result", tool_use_id: u.id, content: await ejecutar(sb, u.name, u.input || {}) }; }
      catch (e: any) { return { type: "tool_result", tool_use_id: u.id, content: "Error: " + (e?.message || e), is_error: true }; }
    }));
    messages.push({ role: "user", content: resultados });
  }
  throw new Error("Watari dio demasiadas vueltas buscando. Pregúntale de nuevo, más concreto.");
}
/* corregir y quiz: Watari debe entregar con su herramienta. Si contesta en texto, se le pide una vez más. */
async function entregar(ai: Anthropic, modelo: string, perfil: string, pedido: string, tool: any) {
  const messages: any[] = [{ role: "user", content: pedido }];
  for (let intento = 0; intento < 2; intento++) {
    const r: any = await pedir(ai, modelo, perfil, messages, { tools: [tool], tool_choice: { type: "auto" } });
    if (r.stop_reason === "refusal") return { r, d: null };
    if (r.stop_reason === "max_tokens") throw new ErrorUsuario(CORTE);
    const d = herramientaDe(r, tool.name);
    if (d || intento) return { r, d };
    if ((r.content || []).length) messages.push({ role: "assistant", content: r.content });
    messages.push({ role: "user", content: `Entrega ahora el resultado con la herramienta ${tool.name}.` });
  }
  return { r: null, d: null };
}
const textoDe = (r: any) => (r.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
const herramientaDe = (r: any, nombre: string) => (r.content || []).find((c: any) => c.type === "tool_use" && c.name === nombre)?.input ?? null;
const fuentesDe = (r: any) => {
  const out: { titulo: string; url: string }[] = [];
  for (const c of r.content || []) for (const ci of c.citations || []) if (ci.url && !out.some((o) => o.url === ci.url)) out.push({ titulo: ci.title || ci.url, url: ci.url });
  return out.slice(0, 6);
};

/* ---------- modos ---------- */
async function chat(ai: Anthropic, sb: any, modelo: string, perfil: string, b: any) {
  const hilo = txt(b.hilo, 80) || "general", mensaje = txt(b.mensaje, 12000), contexto = txt(b.contexto, 12000);
  if (!mensaje) throw new ErrorUsuario("El mensaje está vacío");
  const { data: hist, error } = await sb.from("watari_mensajes").select("rol,texto").eq("hilo", hilo).order("created_at", { ascending: false }).order("rol", { ascending: true }).limit(24);
  if (error) throw error;
  const previos = (hist || []).filter((m: any) => (m.texto || "").trim()).reverse().map((m: any) => ({ role: m.rol, content: m.texto }));
  while (previos.length && previos[0].role !== "user") previos.shift();
  // el contexto va junto a la pregunta (funciona igual en los tres modelos); el historial guarda solo la pregunta
  const actual = contexto
    ? [{ type: "text", text: `<contexto_app>\nDónde está y cómo va, ahora mismo (úsalo si sirve, no lo recites):\n${contexto}\n</contexto_app>` }, { type: "text", text: mensaje }]
    : mensaje;
  const messages: any[] = [...previos, { role: "user", content: actual }];
  let r: any = await conHerramientas(ai, sb, modelo, perfil, messages, HERRAMIENTAS);
  if (r.stop_reason === "end_turn" && !textoDe(r)) {
    if ((r.content || []).length) messages.push({ role: "assistant", content: r.content });
    messages.push({ role: "user", content: "Responda ahora a Ryuzaki, en texto." });
    r = await pedir(ai, modelo, perfil, messages, { tools: HERRAMIENTAS, tool_choice: { type: "none" } });
  }
  if (r.stop_reason === "refusal") return { texto: "De eso prefiero no hablar. Pregúntamelo de otra forma, o pasemos a otra cosa." };
  const cortado = r.stop_reason === "max_tokens";
  if (!textoDe(r)) throw new ErrorUsuario(cortado ? CORTE : "Watari no alcanzó a responder. Pregúntele de nuevo.");
  const fuentes = fuentesDe(r);
  const texto = textoDe(r) + (cortado ? "\n\n(Se me acabó el espacio aquí. Pídame el resto y sigo.)" : "") + (fuentes.length ? "\n\nFuentes: " + fuentes.map((f) => `${f.titulo} (${f.url})`).join(" · ") : "");
  const { error: e2 } = await sb.from("watari_mensajes").insert(par(hilo, "chat", mensaje, texto));
  if (e2) console.error("guardar chat:", e2);
  return { texto, fuentes, modelo: r.model || modelo, guardado: !e2 };
}

async function corregir(ai: Anthropic, sb: any, modelo: string, perfil: string, b: any) {
  const hilo = txt(b.hilo, 80) || "general";
  const enunciado = txt(b.enunciado, 4000), solucion = txt(b.modelo, 6000), respuesta = txt(b.respuesta, 12000), contexto = txt(b.contexto, 3000);
  if (!enunciado || !respuesta) throw new ErrorUsuario("Falta el enunciado o la respuesta");
  const pedido = `Corrige esta respuesta como lo haría un profesor riguroso.\n\nEnunciado:\n${enunciado}\n\n${solucion ? `Solución modelo (es una referencia: otras soluciones correctas también valen):\n${solucion}\n\n` : ""}Respuesta del estudiante:\n${respuesta}\n${contexto ? `\nContexto: ${contexto}\n` : ""}\nNota en escala chilena de 1,0 a 7,0: 7,0 es completa y rigurosa; 4,0 es la idea correcta con vacíos importantes; menos de 4,0 es un error de fondo o no demuestra lo pedido. Entrega el resultado con la herramienta calificar.`;
  const { r, d: c }: any = await entregar(ai, modelo, perfil, pedido, CALIFICAR);
  if (r?.stop_reason === "refusal") throw new ErrorUsuario("Watari no pudo corregir esto");
  if (!c || !Number.isFinite(Number(c.nota))) return { nota: null, veredicto: "", comentario: (r && textoDe(r)) || "No alcancé a calificarlo. Pídamelo de nuevo o califíquese usted.", error_principal: "", reintentar: true };
  const nota = Math.min(7, Math.max(1, Math.round(Number(c.nota) * 10) / 10));
  const out = { nota, veredicto: c.veredicto, comentario: c.comentario, error_principal: c.error_principal || "" };
  const [e1, e2] = await Promise.all([
    sb.from("watari_mensajes").insert(par(hilo, "corregir", `Corrígeme esto.\n\nEnunciado: ${enunciado}\n\nMi respuesta: ${respuesta}`, `Nota ${String(nota).replace(".", ",")} · ${out.veredicto}. ${out.comentario}`)).then((x: any) => x.error),
    sb.from("watari_bitacora").insert({ tipo: "correccion", carrera: txt(b.carrera, 10) || null, ramo: txt(b.ramo, 20) || null, unidad: entero(b.unidad),
      texto: `${out.veredicto} (${nota}): ${out.error_principal || "sin errores de fondo"}`, datos: { enunciado, nota, veredicto: out.veredicto } }).then((x: any) => x.error),
  ]);
  if (e1 || e2) console.error("guardar corrección:", e1 || e2);
  return { ...out, guardado: !(e1 || e2) };
}

async function quiz(ai: Anthropic, sb: any, modelo: string, perfil: string, b: any) {
  const n = Math.min(15, Math.max(3, entero(b.n) ?? 6));
  const contexto = txt(b.contexto, 8000), evitar = txt(b.evitar, 6000);
  if (!contexto) throw new ErrorUsuario("Falta el contexto del ramo");
  const pedido = `Arma ${n} preguntas nuevas de alternativas, a nivel de una universidad seria, sobre esto:\n${contexto}\n\nReglas: exactamente 3 opciones por pregunta y una sola correcta; reparte la correcta entre 0, 1 y 2; distractores plausibles (errores típicos de verdad), no absurdos; cada pregunta se responde con lo que pide la lectura obligatoria; notación Unicode, nunca LaTeX; explicación breve en español. Si conoces sus dificultades por tu perfil, apúntales.\n${evitar ? `No repitas estas preguntas que ya conoce:\n${evitar}\n` : ""}Entrega todo con la herramienta entregar_preguntas.`;
  const { r, d }: any = await entregar(ai, modelo, perfil, pedido, PREGUNTAS);
  if (r?.stop_reason === "refusal") throw new ErrorUsuario("Watari no pudo armar estas preguntas");
  const preguntas = (d?.preguntas || []).filter((p: any) => p && typeof p.pregunta === "string" && Array.isArray(p.opciones) && p.opciones.length === 3 && p.opciones.every((o: any) => typeof o === "string" && o.trim()) && [0, 1, 2].includes(p.correcta) && typeof p.explicacion === "string");
  if (!preguntas.length) throw new ErrorUsuario("Watari no entregó preguntas válidas. Prueba de nuevo.");
  const carrera = txt(b.carrera, 10) || null, ramo = txt(b.ramo, 20) || null, unidad = entero(b.unidad), tipo = b.tipo === "prueba" ? "prueba" : "quiz";
  const [e1, e2] = await Promise.all([
    sb.from("u_contenido").insert({ carrera, ramo, unidad, tipo, datos: { preguntas } }).then((x: any) => x.error),
    sb.from("watari_bitacora").insert({ tipo: "quiz", carrera, ramo, unidad, texto: `Armé ${preguntas.length} preguntas nuevas (${tipo})`, datos: { n: preguntas.length } }).then((x: any) => x.error),
  ]);
  if (e1 || e2) console.error("guardar quiz:", e1 || e2);
  return { preguntas, guardado: !(e1 || e2) };
}

async function nota(ai: Anthropic, sb: any, modelo: string, perfil: string, b: any) {
  const dia = txt(b.dia, 10), contexto = txt(b.contexto, 12000);
  if (!dia) throw new ErrorUsuario("Falta el día");
  const pedido = `Escribe la nota de Watari para la página Hoy de Ryuzaki, día ${dia}. Una o dos frases, máximo 45 palabras, en tu voz: lo que de verdad importa hoy según su avance, sus chispas y lo que sabes de él. Puede ser un consejo, una conexión que él no ha visto, un plazo real que se acerca o una provocación intelectual. Nada genérico, nada de sermones, sin saludar (la página ya saluda). Mira sus chispas o tu bitácora si te ayuda. Responde solo con la nota.\n\nSu estado:\n${contexto}`;
  const r: any = await conHerramientas(ai, sb, modelo, perfil, [{ role: "user", content: pedido }], HERRAMIENTAS.filter((h) => h.name !== "web_search" && h.name !== "actualizar_perfil"));
  if (r.stop_reason === "refusal") throw new ErrorUsuario("Watari prefirió no escribir esta nota");
  if (r.stop_reason === "max_tokens") throw new ErrorUsuario(CORTE);
  const t = textoDe(r).replace(/^["“]|["”]$/g, "").trim();
  if (!t) throw new ErrorUsuario("Watari no escribió la nota");
  const { error } = await sb.from("watari_ajustes").upsert({ clave: "nota_hoy", valor: JSON.stringify({ dia, texto: t }), updated_at: new Date().toISOString() });
  if (error) console.error("guardar nota:", error);
  return { dia, texto: t, guardado: !error };
}

async function chispa(ai: Anthropic, sb: any, modelo: string, perfil: string, b: any) {
  const id = txt(b.id, 60), texto = txt(b.texto, 4000), contexto = txt(b.contexto, 6000);
  if (!id || !texto) throw new ErrorUsuario("Falta la chispa");
  const pedido = `Gabriel acaba de anotar esta chispa:\n"${texto}"\n${txt(b.fuente, 300) ? `Fuente: ${txt(b.fuente, 300)}\n` : ""}\nLee sus chispas anteriores (leer_chispas) y conéctala: con otras chispas, con lo que estudia en la U o con lo que ya sabe. Después propón en qué puede volverse y en qué L. Sé concreto y sorpréndelo si puedes. Entrega el resultado con la herramienta conectar_chispa.\n\nSu estado:\n${contexto}`;
  const tools = [...HERRAMIENTAS.filter((h) => h.name === "leer_chispas" || h.name === "buscar_conversaciones"), CONECTAR];
  const r: any = await conHerramientas(ai, sb, modelo, perfil, [{ role: "user", content: pedido }], tools, "conectar_chispa");
  if (r.stop_reason === "refusal") throw new ErrorUsuario("Watari prefirió no conectar esta chispa");
  if (r.stop_reason === "max_tokens") throw new ErrorUsuario(CORTE);
  const c: any = herramientaDe(r, "conectar_chispa");
  if (!c || typeof c.conexion !== "string" || typeof c.destino !== "string") throw new ErrorUsuario("Watari no alcanzó a conectar la chispa");
  const resumen = `${c.conexion} → ${c.destino}`;
  const { error } = await sb.from("chispas").update({ watari: resumen }).eq("id", id);
  if (error) console.error("guardar conexión:", error);
  let e2: any = null;
  if (c.l && c.l !== "ninguno") {
    ({ error: e2 } = await sb.from("chispas").update({ l_id: c.l }).eq("id", id).is("l_id", null));
    if (e2) console.error("guardar L:", e2);
  }
  return { conexion: c.conexion, destino: c.destino, l: c.l, watari: resumen, guardado: !error && !e2 };
}

/* ---------- la puerta ---------- */
function cors(origen: string) {
  return { "Access-Control-Allow-Origin": ORIGENES.includes(origen) ? origen : ORIGENES[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (data: any, status: number, headers: Record<string, string>) => new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json" } });
function mensajeError(e: any) {
  if (e instanceof ErrorUsuario) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return "La clave de Anthropic no es válida";
  if (e instanceof Anthropic.PermissionDeniedError) return "La clave de Anthropic no tiene permiso (¿falta crédito?)";
  if (e instanceof Anthropic.RateLimitError) return "Watari está saturado: prueba en un minuto";
  if (e instanceof Anthropic.APIError) return `Error de la API de Claude (${e.status}): ${e.message}`;
  console.error("Watari:", e);
  return String(e?.message || e);
}
/* respuesta larga: manda espacios cada 8 s mientras Watari piensa (el JSON los ignora) */
function respuestaLarga(h: Record<string, string>, trabajo: () => Promise<any>) {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const latido = setInterval(() => { try { ctrl.enqueue(enc.encode(" ")); } catch { /* cerrado */ } }, 8000);
      try { ctrl.enqueue(enc.encode(JSON.stringify(await trabajo()))); }
      catch (e) { ctrl.enqueue(enc.encode(JSON.stringify({ error: mensajeError(e) }))); }
      finally { clearInterval(latido); ctrl.close(); }
    },
  });
  return new Response(stream, { status: 200, headers: { ...h, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("Origin") || "");
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, h);
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "Sin sesión" }, 401, h);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? req.headers.get("apikey") ?? "", { global: { headers: { Authorization: auth } } });
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue || !u?.user) return json({ error: "Sesión inválida" }, 401, h);
  const { data: acceso, error: ae } = await sb.from("watari_acceso").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (ae) return json({ error: "No se pudo verificar el acceso: " + ae.message }, 500, h);
  if (!acceso) return json({ error: "Esta cuenta no tiene acceso a Watari" }, 403, h);
  const clave = Deno.env.get("ANTHROPIC_API_KEY");
  if (!clave) return json({ error: "Falta la clave ANTHROPIC_API_KEY en los secretos de Supabase" }, 500, h);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "El pedido no es JSON" }, 400, h); }

  const ai = new Anthropic({ apiKey: clave });
  const { data: aj, error: aje } = await sb.from("watari_ajustes").select("clave,valor").in("clave", ["modelo", "perfil"]);
  if (aje) return json({ error: "No se pudieron leer los ajustes de Watari: " + aje.message }, 500, h);
  const ajuste = (k: string) => (aj || []).find((x: any) => x.clave === k)?.valor || "";
  const modelo = MODELOS.includes(ajuste("modelo")) ? ajuste("modelo") : MODELO_BASE;
  const perfil = ajuste("perfil");

  const modos: Record<string, () => Promise<any>> = {
    chat: () => chat(ai, sb, modelo, perfil, b),
    corregir: () => corregir(ai, sb, modelo, perfil, b),
    quiz: () => quiz(ai, sb, modelo, perfil, b),
    nota: () => nota(ai, sb, modelo, perfil, b),
    chispa: () => chispa(ai, sb, modelo, perfil, b),
  };
  if (!modos[b.modo]) return json({ error: "Modo desconocido" }, 400, h);
  return respuestaLarga(h, modos[b.modo]);
});
