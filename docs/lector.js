/* ============================================================
   RYUZAKI — lector.js · Leer con Watari
   La Biblioteca de la Guarida es la sala de lectura. Cada sesión tiene
   siempre la misma forma, y cada paso se puede saltar:
     ¿dónde quedamos? → plano y apuesta → lectura con el margen →
     cierre con el libro cerrado → cotejo → tutoría → tarjetas.
   Watari no lee por ti: el contexto lo explica directo; el sentido,
   primero te pregunta y te da pistas ("Dígamelo directo" siempre a mano).
   Lo de Watari va al margen y nunca interrumpe. "Me fui" no castiga.
   El texto de los libros vive solo en tu cuenta (tablas lector_*,
   migración 009). Al repo solo van textos de dominio público.
   ============================================================ */
const LEC = { estado:(typeof RYU_DEMO!=='undefined' && RYU_DEMO)?'demo':'sin-cargar', err:'', libros:[], tramos:[], sesiones:[], tarjetas:[], leidos:new Set() };
const LEC_INCLUIDOS = [   // textos de dominio público que trae la app (preview/lector-textos)
  { id:'apologia-azcarate', ramo:'FIL001', carrera:'fil' },
];
const LEC_FRIO = ['frio-1','frio-2'];
const LEC_PASOS = [['recuerdo','¿Dónde quedamos?'],['plano','Plano'],['lectura','Lectura'],['cierre','Cierre'],['cotejo','Cotejo'],['tutoria','Tutoría'],['tarjetas','Tarjetas']];
let LEC_SES = null;      // la sesión en curso
let LEC_VER = null;      // el libro abierto
let LEC_SEL = null;      // { cita, ref } lo seleccionado
let LEC_ESCRIBE = null;  // { tipo, sel } cuando escribe un comentario o una chispa en la barra
let LEC_REP = null;      // el repaso de tarjetas en curso
const lecCache = {};
const lecDemo = () => LEC.estado==='demo';

/* ---------- datos ---------- */
async function lecTexto(id){
  if(!lecCache[id]){
    const r=await fetch('lector-textos/'+encodeURIComponent(id)+'.json',{ cache:'no-cache' });
    if(!r.ok) throw new Error('No se pudo abrir el texto '+id);
    lecCache[id]=await r.json();
  }
  return lecCache[id];
}
async function lectorLoad(){
  if(lecDemo()) return {};
  const db=getDb(); if(!db){ LEC.estado='error'; LEC.err='La librería de Supabase no cargó'; return { error:LEC.err }; }
  const [l,t,s,k]=await Promise.all([
    db.from('lector_libros').select('*').order('created_at'),
    db.from('lector_tramos').select('id,libro_id,orden,titulo,desde,hasta,origen,plano,ramo,unidad,pdf_desde,pdf_hasta,hojas,created_at').order('orden'),
    db.from('lector_sesiones').select('*').order('created_at',{ ascending:false }).limit(500),
    db.from('lector_tarjetas').select('*').order('proxima'),
  ]);
  const e=l.error||t.error||s.error||k.error;
  if(e){ console.error('lectorLoad:',e); LEC.estado=esSinTabla(e)?'sin-tabla':'error'; LEC.err=e.message; return { error:e.message }; }
  /* qué tramos están leídos: todas las sesiones terminadas, no solo las 500 últimas */
  const leidos=new Set();
  for(let desde=0;;desde+=1000){
    const { data, error }=await db.from('lector_sesiones').select('id,tramo_id').not('fin','is',null).not('tramo_id','is',null).order('id').range(desde, desde+999);
    if(error){ console.error('lectorLoad, leídos:',error); break; }
    (data||[]).forEach(x=>leidos.add(x.tramo_id));
    if(!data || data.length<1000) break;
  }
  LEC.libros=l.data||[]; LEC.tramos=t.data||[]; LEC.sesiones=s.data||[]; LEC.tarjetas=k.data||[]; LEC.leidos=leidos; LEC.estado='ok';
  /* red de seguridad del PDF, sin esperar ni frenar el arranque: hojas de libros quitados y PDF del equipo sin libro */
  setTimeout(()=>{ if(typeof lecPdfBarrer==='function') lecPdfBarrer(); },5000);
  return {};
}
function lecPuede(){
  if(LEC.estado==='ok' || lecDemo()) return true;
  showToast(LEC.estado==='sin-tabla' ? 'Faltan las tablas del lector en Supabase (migración 009)' : 'El lector no cargó: '+(LEC.err||LEC.estado));
  return false;
}
async function lecIns(tabla, row){
  if(lecDemo()) return { ...row, id:'demo-'+Math.random().toString(36).slice(2), created_at:new Date().toISOString() };
  const { data, error }=await getDb().from(tabla).insert(row).select('*').single();
  if(error){ console.error(tabla,error); showToast('No se guardó: '+error.message); return null; }
  return data;
}
async function lecUpd(tabla, id, cambios){
  if(lecDemo() || String(id).startsWith('demo-')) return true;
  const { error }=await getDb().from(tabla).update(cambios).eq('id',id);
  if(error){ console.error(tabla,error); showToast('No se guardó: '+error.message); return false; }
  return true;
}
const lecLibro = id => LEC.libros.find(b=>b.id===id);
const lecTramosDe = id => LEC.tramos.filter(t=>t.libro_id===id).sort((a,b)=>a.orden-b.orden);
const lecSesionesDe = id => LEC.sesiones.filter(s=>s.libro_id===id);
const lecLeido = tramoId => LEC.leidos.has(tramoId) || LEC.sesiones.some(s=>s.tramo_id===tramoId && s.fin);
const lecRango = t => t ? [t.desde,t.hasta].filter(Boolean).join('–') : '';
/* cada párrafo con una referencia única: si se repite (pasa en los diálogos, o en Stephanus aproximado), lleva sufijo: 25a, 25a·2, 25a·3 */
function lecRefsUnicos(parrafos, previos=[]){
  const vistos={}; previos.forEach(p=>{ const b=String(p.ref||'').split('·')[0]; vistos[b]=(vistos[b]||0)+1; });
  return parrafos.map(p=>{ const b=String(p.ref||'').trim()||'¶'; vistos[b]=(vistos[b]||0)+1; const out={ ref:vistos[b]>1?`${b}·${vistos[b]}`:b, texto:p.texto }; if(p.acotacion) out.acot=true; return out; });
}

/* ---------- Watari ---------- */
async function lecLlamar(body){
  if(typeof LEC_MOCK==='function') return LEC_MOCK(body);
  if(lecDemo()) return { error:'En el modo demo, Watari no habla.' };
  const db=getDb(); if(!db) return { error:'La librería de Supabase no cargó' };
  const { data, error }=await db.functions.invoke('lector',{ body });
  if(error){
    let msg=error.message||'No se pudo hablar con Watari';
    try{ const j=await error.context?.json?.(); if(j?.error) msg=j.error; }catch(e){}
    console.error('lector:',error); return { error:msg };
  }
  if(data?.error) return { error:data.error };
  return { data };
}
/* explicar llega en streaming: el texto va apareciendo mientras Watari escribe */
async function lecStream(body, alLlegar){
  if(typeof LEC_MOCK_STREAM==='function') return LEC_MOCK_STREAM(body, alLlegar);
  if(lecDemo()) return { error:'En el modo demo, Watari no habla.' };
  const db=getDb(); if(!db) return { error:'La librería de Supabase no cargó' };
  let session=null; try{ ({ data:{ session } }=await db.auth.getSession()); }catch(e){}
  if(!session) return { error:'Sin sesión' };
  let r;
  try{ r=await fetch(SUPA_URL+'/functions/v1/lector',{ method:'POST', headers:{ Authorization:'Bearer '+session.access_token, apikey:SUPA_KEY, 'Content-Type':'application/json' }, body:JSON.stringify(body) }); }
  catch(e){ return { error:'Sin conexión con Watari' }; }
  if(!r.ok){ let m=`Watari no respondió (${r.status})`; try{ const j=await r.json(); if(j.error) m=j.error; }catch(e){} return { error:m }; }
  const rd=r.body.getReader(), dec=new TextDecoder(); let txt='';
  const limpio = t => t.replace(/(?:^|\n)\[error\][^\n]*\n?$/,'');
  try{
    for(;;){ const { value, done }=await rd.read(); if(done) break; txt+=dec.decode(value,{ stream:true }); alLlegar(limpio(txt)); }
    txt+=dec.decode();
  }catch(e){ return { error:'Se cortó la conexión con Watari', texto:limpio(txt) }; }
  const m=txt.match(/(?:^|\n)\[error\] ([^\n]*)\s*$/);
  if(m) return { error:m[1], texto:txt.slice(0,m.index) };
  return { texto:txt };
}
/* "[contexto]" o "[sentido]" en la primera línea */
function lecClase(txt){ const m=String(txt||'').match(/^\s*\[(contexto|sentido)\]\s*\n?/); return m ? { clase:m[1], texto:txt.slice(m[0].length) } : { clase:null, texto:txt }; }
function lecCtx(s=LEC_SES){
  const b=s.libro||{};
  const out={ libro:{ titulo:b.titulo, autor:b.autor||'', traduccion:b.traduccion||'', ramo:s.tramo?.ramo||b.ramo||'', carrera:b.carrera||'', ref_sistema:b.ref_sistema||'' },
           tramo:{ titulo:s.tramo?.titulo||'', desde:s.tramo?.desde||'', hasta:s.tramo?.hasta||'', parrafos:s.parrafos?.length ? s.parrafos : null } };
  if(b.id) out.libro.id=b.id;
  if(s.tramo?.hojas?.length) out.tramo.hojas=s.tramo.hojas.map(h=>({ i:h.i, etq:h.etq }));   // Watari mira las hojas del PDF (las baja la función)
  return out;
}
/* lo que se manda cuando lo marcado no es texto: una zona o una hoja entera del PDF */
const lecSelTexto = g => g.zona ? `La zona que marcó en ${g.ref} (va como imagen).` : g.mini ? `Una zona que marcó en ${g.ref}.` : g.hoja ? (/^hoja/i.test(g.ref||'') ? `La ${g.ref} entera.` : `La hoja ${g.ref} entera.`) : '';
/* lo marcado en el PDF que va a Watari: la zona (imagen) o la hoja entera por su índice (sirve aunque no traiga página impresa) */
const lecMarcado = g => g.zona ? { zona:g.zona } : Number.isInteger(g.hoja?.i) ? { hoja:{ i:g.hoja.i } } : {};
/* "p. 93" → "Hoja p. 93 entera"; "hoja 4" (sin página impresa) → "Hoja 4 entera" */
const lecHojaEntera = ref => /^hoja\s/i.test(ref||'') ? `Hoja ${String(ref).replace(/^hoja\s+/i,'')} entera` : `Hoja ${ref} entera`;
/* una referencia que es solo una página ("p. 93", "hoja 4"), sin párrafo */
const lecSoloPagina = ref => !!lecPagDe(ref) && !/¶/.test(String(ref||''));
/* "p. 93", "p. 93 ¶2" → "93"; "hoja 94" → "hoja 94": para ubicar una referencia en las hojas del PDF */
function lecPagDe(ref){
  const r=String(ref||'').trim(), m=r.match(/^p(?:[aá]g)?\.?\s*([0-9]+|[ivxlcdm]+)\b/i); if(m) return m[1].toLowerCase();
  const h=r.match(/^hoja\s+(\d+)/i); return h ? 'hoja '+h[1] : null;
}
const lecPdfHay = () => typeof lecPdfRango==='function';
/* las vistas de la lectura: Página (las hojas del PDF), Texto (los párrafos) y Papel (su libro). null: sin PDF, como siempre */
function lecVistas(s){
  if(!s || s.tipo==='frio' || !lecPdfHay()) return null;
  const hojas=!!s.tramo?.hojas?.length;
  if(!s.libro?.pdf && !hojas) return null;
  return [hojas&&'pagina', (s.parrafos.length||hojas)&&'texto', 'papel'].filter(Boolean);
}
/* la vista de partida: Matemáticas y Música, Página en pantallas anchas y Papel en el teléfono; Filosofía, Texto si hay texto */
function lecVistaInicial(s){
  const vs=lecVistas(s); if(!vs) return s.parrafos.length?'texto':'papel';
  if(s.libro?.vista && vs.includes(s.libro.vista)) return s.libro.vista;
  const c=s.libro?.carrera||'', ancho=!lecAngosto();
  if(c==='fil') return s.parrafos.length ? 'texto' : 'papel';
  if(c==='mat' || c==='mus') return ancho && vs.includes('pagina') ? 'pagina' : ancho && s.parrafos.length ? 'texto' : 'papel';
  return ancho && vs.includes('pagina') ? 'pagina' : s.parrafos.length ? 'texto' : 'papel';
}
function lecVistaDe(s){ const vs=lecVistas(s); if(!vs) return s.parrafos.length?'texto':'papel'; return vs.includes(s.vista) ? s.vista : lecVistaInicial(s); }
function lecCambiarVista(v){
  const s=LEC_SES; if(!s || lecVistaDe(s)===v || !lecVistas(s)?.includes(v)) return;
  s.vista=v; LEC_SEL=null; LEC_ESCRIBE=null;
  if(s.libro?.id){ s.libro.vista=v; lecUpd('lector_libros',s.libro.id,{ vista:v }); }
  lecGuardarLocal(); go('lectura',{ quieto:true });
  const a=document.getElementById('lec-texto'), view=document.getElementById('view');
  if(a && view && a.getBoundingClientRect().top<0) a.scrollIntoView({ block:'start' });
}

/* ---------- la Biblioteca ---------- */
function lecAviso(){
  if(LEC.estado==='sin-tabla') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Falta un paso para guardar tus lecturas: crear las tablas del lector en Supabase (<b>supabase/migrations/009_lector.sql</b>).</span></div>`;
  if(LEC.estado==='error') return `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>No se pudo leer tu biblioteca: ${esc(LEC.err)}</span></div>`;
  if(lecDemo()) return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Modo demo: lo que hagas queda solo en esta pestaña, y Watari no habla.</span></div>`;
  return '';
}
function lecMetricas(){
  const ses=LEC.sesiones.filter(s=>s.fin && s.tipo==='tramo'), frio=LEC.sesiones.filter(s=>s.fin && s.tipo==='frio');
  const min=ses.reduce((a,s)=>a+(+s.minutos_lectura||0),0);
  const rec=ses.map(s=>s.recuerdo).filter(r=>r && (r.recuperado||r.falto)).map(r=>{ const a=(r.recuperado||[]).length, b=(r.falto||[]).length; return a+b ? a/(a+b) : null; }).filter(x=>x!==null);
  const cal=ses.filter(s=>s.confianza && s.cotejo).map(s=>{ const c=s.cotejo, q=(c.quedo||[]).length, f=(c.falto||[]).length+(c.torcido||[]).length; if(!(q+f)) return null; const logro=1+4*q/(q+f); return Math.abs(s.confianza-logro); }).filter(x=>x!==null);
  const fui=ses.reduce((a,s)=>a+(+s.me_fui||0),0);
  const pocos=ses.length<10;
  const ult=frio[0];
  return `<div class="ry-minis">${ryMini('Sesiones',String(ses.length))}${ryMini('Minutos leyendo',String(min))}${ryMini('Recuerdo a los días',rec.length?Math.round(rec.reduce((a,b)=>a+b,0)/rec.length*100)+' %':'—')}${ryMini('Calibración',cal.length?'± '+(Math.round(cal.reduce((a,b)=>a+b,0)/cal.length*10)/10).toString().replace('.',','):'—')}</div>
    <p class="ry-small ry-muted" style="margin:10px 0 0">${pocos?`Pocos datos todavía: las cifras dicen algo desde unas 10 sesiones. `:''}Recuerdo: lo que recuperas del tramo anterior sin mirar. Calibración: la distancia entre cuánto crees haber entendido (1 a 5) y lo que mostró el cotejo; mientras más cerca de 0, mejor te conoces leyendo.${fui?` "Me fui": ${fui} veces en ${min} minutos.`:''}${ult?.cotejo?.nivel?` Última lectura en frío: comprensión ${ult.cotejo.nivel.comprension}/5 (medida de la casa).`:''}</p>`;
}
function lecLibroCard(b){
  const tr=lecTramosDe(b.id), hechos=tr.filter(t=>lecLeido(t.id)).length, ult=lecSesionesDe(b.id).find(s=>s.fin);
  return `<a class="card stack lec-libro" href="#" onclick="lecAbrirLibro('${b.id}');return false">
    <div class="ry-head"><span class="ry-lgrupo">${esc(lecRamosDe(b).join(' · ')||'Libro')}${b.fuente==='papel'?' · papel':b.fuente==='dominio-publico'?' · en la app':b.fuente==='digital'?' · PDF':''}</span>${tr.length?ryStatus(`${hechos}/${tr.length} tramos`,hechos===tr.length&&tr.length?'ok':'neutral'):''}</div>
    <div class="ry-fac-n">${esc(b.titulo)}</div>
    <div class="ry-small ry-muted">${esc([b.autor,b.traduccion].filter(Boolean).join(' · '))}</div>
    ${tr.length?ryDotProgress(Math.round(hechos/tr.length*100),Math.min(16,Math.max(4,tr.length))):''}
    <div class="ry-lfoot"><span>${ult?'Última vez: '+fechaCorta(ult.fin):'Sin sesiones todavía'}</span><span class="arr">→</span></div></a>`;
}
function lecBibliotecaPagina(){
  const hoy=inDia(), due=LEC.tarjetas.filter(k=>k.proxima<=hoy);
  const incluidos=LEC_INCLUIDOS.filter(x=>!LEC.libros.some(b=>b.texto_id===x.id));
  const ramos=typeof U_IDX!=='undefined' ? Object.values(U_IDX).filter(r=>r.textos?.length) : [];
  return `
  ${head('Guarida','Biblioteca','Tus libros y la lectura con Watari: por tramos, con el margen, el cierre con el libro cerrado y el repaso.',[`<button class="btn" onclick="lecFrio()">Lectura en frío</button>`])}
  ${lecAviso()}
  ${lecRetomarHtml()}
  ${LEC_REP && LEC_REP.pagina!=='ramo'?lecRepasoHtml():due.length?`<section class="card featured lec-rep-cta" style="margin-bottom:var(--gap)"><div class="ry-head">${ryLabel('Repaso de hoy','guarida')}${ryStatus(`${due.length} ${due.length===1?'tarjeta':'tarjetas'}`,'vivo')}</div><p class="ry-small ry-soft" style="margin:0">Las tarjetas que escribiste al cerrar tus tramos. Recordar sin mirar es lo que más fija lo leído.</p><button class="btn accent" style="align-self:flex-start" onclick="lecRepasar()">Repasar</button></section>`:''}
  ${rySec('Leyendo',['guarida'])}
  ${LEC.libros.length?`<section class="ry-grid-3">${LEC.libros.map(lecLibroCard).join('')}</section>`:`<section class="card stack">${emptyState('Su primer libro','Parta con la Apología, que viene incluida, o agregue uno de sus ramos.')}</section>`}
  ${rySec('Agregar un libro',['guarida'])}
  <section class="ry-row">
    <article class="card stack" style="flex:1 1 300px">${ryLabel('Incluido en la app','guarida')}
      ${incluidos.length?incluidos.map(x=>`<p class="ry-small ry-soft" style="margin:0">Platón, <b>Apología de Sócrates</b>, trad. de Patricio de Azcárate (1871). Dominio público: el texto viene completo y por tramos. Para FIL001, mientras consigue la de Vigo.</p><button class="btn accent" style="align-self:flex-start" onclick="lecAgregarIncluido('${x.id}',this)">Agregar la Apología</button>`).join(''):`<p class="ry-small ry-muted" style="margin:0">Ya los tiene todos.</p>`}
    </article>
    <article class="card stack" style="flex:1 1 300px">${ryLabel('De sus ramos','guarida')}
      <select id="lec-ramo-libro" class="form-input" aria-label="Libro de un ramo">${ramos.length?ramos.map(r=>`<optgroup label="${esc(r.cod+' '+r.nom)}">${r.textos.map((t,i)=>`<option value="${r.cod}|${i}">${esc(recorte(t.obra,90))}</option>`).join('')}</optgroup>`).join(''):'<option value="">La U no cargó</option>'}</select>
      <button class="btn" style="align-self:flex-start" onclick="lecAgregarDeRamo()">Agregar (en papel)</button>
    </article>
    <article class="card stack" style="flex:1 1 300px">${ryLabel('Otro libro','guarida')}
      <input id="lec-n-titulo" class="form-input" placeholder="Título" aria-label="Título">
      <input id="lec-n-autor" class="form-input" placeholder="Autor y traducción" aria-label="Autor y traducción">
      <button class="btn" style="align-self:flex-start" onclick="lecAgregarManual()">Agregar</button>
    </article>
  </section>
  ${rySec('Su lectura',['guarida'])}
  <section class="card">${lecMetricas()}</section>
  <div class="ry-quiet">${sq('guarida')}<span class="k">Cómo funciona</span><span class="t">Watari le explica el contexto al tiro; con el sentido, primero le pregunta y le da pistas, porque así se aprende a leer. "Dígamelo directo" está siempre a mano. Los libros quedan solo en su cuenta.</span></div>`;
}

function lecRetomarHtml(){
  if(LEC_SES) return `<section class="card featured stack" style="margin-bottom:var(--gap)"><div class="ry-head">${ryLabel('Sesión abierta','guarida')}</div><p class="ry-small ry-soft" style="margin:0">${esc(LEC_SES.libro?.titulo||'')}${LEC_SES.tramo?.titulo?' · '+esc(LEC_SES.tramo.titulo):''}</p><button class="btn accent" style="align-self:flex-start" onclick="go('lectura')">Volver a la sesión</button></section>`;
  const x=lecSnapshot(); if(!x || x.paso==='fin') return '';
  const nom={ recuerdo:'¿dónde quedamos?', plano:'el plano', lectura:'la lectura', cierre:'el cierre', cotejo:'el cotejo', tutoria:'la tutoría', tarjetas:'las tarjetas' }[x.paso]||x.paso;
  return `<section class="card featured stack" style="margin-bottom:var(--gap)"><div class="ry-head">${ryLabel('Retomar donde quedó','guarida')}${ryStatus(x.dia===inDia()?'Hoy':'Pendiente','vivo')}</div><p class="ry-small ry-soft" style="margin:0">${esc(x.titulo)}${x.tramoTitulo?' · '+esc(x.tramoTitulo):''}. Iba en ${nom}${x.msLectura?`, con ${Math.round(x.msLectura/60000)} min leyendo`:''}.</p><div class="ry-row" style="gap:8px"><button class="btn accent" onclick="lecRetomar()">Retomar</button><button class="btn ghost" onclick="lecDescartarSnapshot()">Dejarla</button></div></section>`;
}

/* ---------- agregar libros ---------- */
/* de la ficha de un ramo: "Autor — Título. Editorial (nota)" → autor y título */
function lecDeObra(obra){
  let o=String(obra||'').replace(/^(Texto de trabajo[^:]*|Fijo[^:]*|Libro base[^:]*|Selección[^:]*|Para [^:]*|Manuales):\s*/i,'').split(' (')[0].trim();
  let autor=null;
  const m=o.match(/^(.{2,80}?) — (.+)$/); if(m){ autor=m[1].trim(); o=m[2].trim(); }
  return { titulo:recorte(o.replace(/\.\s*$/,''),160), autor:autor?recorte(autor,120):null };
}
async function lecAgregarIncluido(id, b){
  if(!lecPuede()) return;
  if(b){ b.disabled=true; b.textContent='Agregando…'; }
  try{
    const t=await lecTexto(id), meta=LEC_INCLUIDOS.find(x=>x.id===id)||{};
    const libro=await lecIns('lector_libros',{ titulo:t.titulo, autor:t.autor, traduccion:t.traduccion, ramo:meta.ramo||null, carrera:meta.carrera||null, fuente:'dominio-publico', ref_sistema:t.ref_sistema==='stephanus'?'stephanus':'parrafo', texto_id:id });
    if(!libro){ if(b){ b.disabled=false; b.textContent='Agregar la Apología'; } return; }
    LEC.libros.push(libro);
    const todos=lecRefsUnicos(t.parrafos), nIdx=t.parrafos.map(p=>p.n);
    for(const [i,tr] of (t.tramos||[]).entries()){
      const a=tr.n_desde!=null ? nIdx.indexOf(tr.n_desde) : todos.findIndex(p=>p.ref===tr.desde), z=tr.n_hasta!=null ? nIdx.indexOf(tr.n_hasta) : todos.map(p=>p.ref).lastIndexOf(tr.hasta);
      const parrafos=a>=0 && z>=a ? todos.slice(a,z+1) : null;
      const row=await lecIns('lector_tramos',{ libro_id:libro.id, orden:i, titulo:tr.titulo, desde:tr.desde, hasta:tr.hasta, parrafos, origen:parrafos?'dominio-publico':'sin-texto' });
      if(row){ const { parrafos:_, ...liviano }=row; LEC.tramos.push(lecDemo()?row:liviano); }
    }
    showToast('Agregado: '+t.titulo); if(currentPage==='ramo') rerender(); else lecAbrirLibro(libro.id);
  }catch(e){ console.error(e); showToast(e.message); if(b){ b.disabled=false; b.textContent='Agregar la Apología'; } }
}
async function lecAgregarDeRamo(){
  if(!lecPuede()) return;
  const v=document.getElementById('lec-ramo-libro')?.value||''; const [cod,i]=v.split('|'); const r=U_IDX?.[cod], t=r?.textos?.[+i];
  if(!t){ showToast('Elija un libro'); return; }
  if(lecAgregarDeRamo._ya) return; lecAgregarDeRamo._ya=true;
  try{
    const fx=lecFichaDeTexto(cod, +i), ya=lecBuscarLibro(fx); if(ya){ lecAbrirLibro(ya.id); return; }
    const libro=await lecIns('lector_libros', lecFilaLibro(fx, cod, r.cid, 'papel'));
    if(libro){ LEC.libros.push(libro); lecAbrirLibro(libro.id); }
  } finally { lecAgregarDeRamo._ya=false; }
}
async function lecAgregarManual(){
  if(!lecPuede()) return;
  const titulo=(document.getElementById('lec-n-titulo')?.value||'').trim(), autor=(document.getElementById('lec-n-autor')?.value||'').trim();
  if(!titulo){ showToast('Escriba el título'); return; }
  const libro=await lecIns('lector_libros',{ titulo:recorte(titulo,160), autor:recorte(autor,160)||null, fuente:'papel', ref_sistema:'pagina' });
  if(libro){ LEC.libros.push(libro); lecAbrirLibro(libro.id); }
}
async function lecLibroBorrar(id, b){
  if(b.dataset.ok!=='1'){ b.dataset.ok='1'; b.textContent='¿Seguro? Se borran sus tramos y su margen'; setTimeout(()=>{ if(b.isConnected){ b.dataset.ok=''; b.textContent='Quitar libro'; } },4000); return; }
  if(lecLibroBorrar._ya) return; lecLibroBorrar._ya=true;
  try{
    /* primero se para lo que se esté preparando de este libro, para que ninguna hoja caiga en su carpeta después */
    if(lecPdfHay()){ b.disabled=true; b.textContent='Quitando…'; await lecPdfDetenerLibro(id); }
    if(!lecDemo()){ const { error }=await getDb().from('lector_libros').delete().eq('id',id); if(error){ showToast('No se pudo: '+error.message); if(b.isConnected){ b.disabled=false; b.dataset.ok=''; b.textContent='Quitar libro'; } return; } }
    const huella=lecLibro(id)?.pdf?.huella||null;
    LEC.libros=LEC.libros.filter(x=>x.id!==id); LEC.tramos=LEC.tramos.filter(x=>x.libro_id!==id);
    if(lecPdfHay()) lecPdfBorrarLibro(id, huella).then(ok=>{ if(!ok) showToast('El libro se quitó, pero sus hojas no se borraron del todo: se vuelve a intentar la próxima vez que abra la app'); });   // sus hojas del bucket (si falla, las barre lecPdfBarrer al cargar)
    LEC.sesiones=LEC.sesiones.filter(x=>x.libro_id!==id); LEC.tarjetas=LEC.tarjetas.filter(x=>x.libro_id!==id);
    if(LEC_REP) LEC_REP.cola=LEC_REP.cola.filter(x=>x.libro_id!==id);
    if(lecSnapshot()?.libroId===id){ try{ localStorage.removeItem('ryu-lector-ses'); }catch(e){} }
    lecVolver();
  } finally { lecLibroBorrar._ya=false; }
}

/* ---------- un libro: sus tramos ---------- */
function lecAbrirLibro(id, desde=null){ LEC_VER=id; LEC_DESDE=desde; const m=lecNav(desde,'libro'); NAV_META.libro.crumb=m+' · '+recorte(lecLibro(id)?.titulo||'Libro',40); go('libro'); }
function lecLibroPagina(){
  const b=lecLibro(LEC_VER); if(!b) return emptyState('Elija un libro','Ábralo desde la Biblioteca.');
  const tr=lecTramosDe(b.id);
  const d=LEC_DESDE, area=d?'u':'guarida';
  return `<a class="ry-link in-volver" href="#" onclick="lecVolver();return false">← ${d?esc(d.r+' · '+(U_IDX?.[d.r]?.nom||''))+(d.u!=null?' · Unidad '+(d.u+1):''):'Biblioteca'}</a>
  ${head(esc([lecRamosDe(b).join(' · '), b.fuente==='papel'?'En papel':b.fuente==='dominio-publico'?'Texto en la app':'En PDF'].filter(Boolean).join(' · ')), esc(b.titulo), esc([b.autor,b.traduccion].filter(Boolean).join(' · '))||'—', [])}
  ${lecAviso()}
  ${b.fuente==='digital' && lecPdfHay()?`<section class="card stack lec-pdf-card">${ryLabel('El PDF',area)}${lecPdfLibroHtml(b,false)}</section>`:''}
  ${tr.length?`<section class="card in-temario">${tr.map((t,i)=>{ const hecho=lecLeido(t.id);
    return `<div class="in-tema lec-tramo"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${esc(t.titulo||'Tramo '+(i+1))}</b><span>${t.ramo?esc(t.ramo)+(t.unidad!=null?' · unidad '+(t.unidad+1):'')+' · ':''}${esc(lecRango(t))} · ${t.origen==='sin-texto'?'en su libro':t.origen==='foto'?'texto de sus fotos':t.origen==='pdf'?'texto del PDF':'texto en la app'}</span></span>${hecho?ryStatus('Leído','ok'):''}<span class="lec-tr-acc">${lecPdfHay()?lecPdfTramoEstado(t):''}<button class="btn sm accent" onclick="lecIniciar('${t.id}','completa')">Leer</button><button class="btn sm ghost" onclick="lecIniciar('${t.id}','corta')" title="Sin recuerdo ni tutoría">Corta</button><button class="btn sm ghost" onclick="lecIniciar('${t.id}','solo')" title="Solo leer y anotar">Solo leer</button></span></div>`; }).join('')}</section>`
    :`<section class="card stack">${emptyState('Sin tramos todavía','Agregue el primero: un capítulo o un rango de páginas, de 15 a 25 minutos de lectura.')}</section>`}
  ${rySec('Agregar un tramo',[area])}
  <section class="card stack">${lecDestinoTramoHtml(d)}
    <div class="lec-form"><input id="lec-t-titulo" class="form-input" placeholder="Título del tramo" aria-label="Título del tramo"><input id="lec-t-desde" class="form-input" placeholder="Desde (p. 12)" aria-label="Desde"><input id="lec-t-hasta" class="form-input" placeholder="Hasta (p. 24)" aria-label="Hasta"><button class="btn" onclick="lecTramoNuevo()">Agregar</button></div>
    <span class="ry-small ry-muted">Si el libro es de papel, puede leer sin pasar el texto a la app; Watari compara de memoria y se lo dice. Para tener el texto en pantalla, agregue fotos de las páginas al empezar la sesión.</span>
  </section>
  <div class="ry-quiet">${sq(area)}<span class="k">Libro</span><span class="t">${lecSesionesDe(b.id).filter(s=>s.fin).length} sesiones terminadas.</span><button class="btn sm ghost" onclick="lecLibroBorrar('${b.id}',this)">Quitar libro</button></div>`;
}
async function lecTramoNuevo(){
  if(!lecPuede()) return;
  const g=id=>(document.getElementById(id)?.value||'').trim();
  const titulo=g('lec-t-titulo'), desde=g('lec-t-desde'), hasta=g('lec-t-hasta');
  if(!titulo && !desde){ showToast('Ponga al menos el título o desde dónde'); return; }
  const orden=lecTramosDe(LEC_VER).length, sel=document.getElementById('lec-t-unidad');
  const unidad = LEC_DESDE?.u!=null ? LEC_DESDE.u : sel && sel.value!=='' ? +sel.value : null;
  if(lecTramoNuevo._ya) return; lecTramoNuevo._ya=true;
  try{
    const row=await lecIns('lector_tramos',{ libro_id:LEC_VER, orden, titulo:recorte(titulo,120)||null, desde:recorte(desde,20)||null, hasta:recorte(hasta,20)||null, origen:'sin-texto', ramo:LEC_DESDE?.r||null, unidad });
    if(row){ LEC.tramos.push(row); rerender(); }
  } finally { lecTramoNuevo._ya=false; }
}

/* ---------- la sesión ---------- */
async function lecIniciar(tramoId, formato='completa', desde, op={}){
  if(!lecPuede() || lecIniciar._ya) return;
  if(LEC_SES && LEC_SES.paso!=='fin'){ showToast('Hay una sesión abierta: termínela o sálgase primero'); go('lectura'); return; }
  if(LEC_TRANSCRIBIENDO.has(tramoId)){ showToast('Watari todavía está pasando a texto las fotos de este tramo: un momento'); return; }
  lecIniciar._ya=true;
  try{ await lecIniciarYa(tramoId, formato, desde, op); } finally { lecIniciar._ya=false; }
}
async function lecIniciarYa(tramoId, formato, desde, op={}){
  if(desde===undefined) desde = currentPage==='ramo' ? lecDesdeVer() : currentPage==='libro' ? LEC_DESDE : currentPage==='lectura' ? (LEC_SES?.desde||null) : null;
  LEC_SEL=null; LEC_ESCRIBE=null;
  const tramo=LEC.tramos.find(t=>t.id===tramoId); if(!tramo) return;
  const libro=lecLibro(tramo.libro_id);
  /* un libro con PDF y un tramo sin hojas: si el PDF está en este equipo, se confirma el rango y se preparan; si no, Papel */
  let sinPdf=false;
  if(libro?.pdf && !tramo.hojas?.length && !op.sinHojas && lecPdfHay()){
    const r=await lecPdfAntesDeLeer(tramo, libro, formato, desde);
    if(r==='capa') return;
    sinPdf = r==='papel';
  }
  let parrafos=tramo.parrafos||null;
  if(!parrafos && tramo.origen!=='sin-texto' && !lecDemo()){
    const { data, error }=await getDb().from('lector_tramos').select('parrafos').eq('id',tramoId).single();
    if(error){ showToast('No se pudo abrir el texto: '+error.message); return; }
    parrafos=data?.parrafos||null;
  }
  const previa=lecSesionesDe(libro.id).find(s=>s.fin && s.tramo_id!==tramoId && s.resumen);
  const row=await lecIns('lector_sesiones',{ libro_id:libro.id, tramo_id:tramoId, tipo:'tramo', formato, dia:inDia(), inicio:new Date().toISOString() });
  if(!row) return;
  LEC.sesiones.unshift(row);
  LEC_SES={ id:row.id, tipo:'tramo', formato, libro, tramo, parrafos:parrafos||[], previa,
    paso: formato==='solo' ? 'lectura' : (previa && formato==='completa' ? 'recuerdo' : 'plano'),
    t0:Date.now(), msLectura:0, tLect:null, oculto:0, meFui:0, margen:[], paradasVistas:{}, plano:tramo.plano||null,
    apuesta:'', confianza:null, resumen:'', cotejo:null, recuerdo:null, tut:{ i:0, items:[] }, tarjetas:[], foco:false, desde, vista:null };
  /* la vista no se congela al empezar: lecVistaDe la calcula cada vez (pasa a Texto cuando llegan párrafos de fotos, y sin
     hojas ni texto queda en Papel sola). Solo se fija cuando él la elige con el selector */
  if(sinPdf) showToast(lecAngosto() ? 'Prepare este tramo en el Mac para que Watari vea las hojas' : 'Prepare las hojas de este tramo para que Watari las vea');
  LEC_FOTO=null;
  const miga=lecNav(desde,'lectura'); NAV_META.lectura.crumb=miga+' · '+recorte(libro.titulo,30);
  if(LEC_SES.paso==='lectura') lecEmpezarLectura(); else go('lectura');
  if(LEC_SES.paso==='plano') lecPlano();
}
function lecPasosDe(s){
  if(s.tipo==='frio') return [['lectura','Lectura'],['cierre','Cierre'],['cotejo','Resultado']];
  return LEC_PASOS.filter(([p])=>!(s.formato==='solo' && ['recuerdo','plano','cotejo','tutoria'].includes(p)) && !(s.formato==='corta' && ['recuerdo','tutoria'].includes(p)) && !(p==='recuerdo' && !s.previa));
}
function lecPaso(p){
  const s=LEC_SES; if(!s) return;
  if(s.paso==='lectura' && p!=='lectura'){ lecPausarReloj(); LEC_SEL=null; LEC_ESCRIBE=null; }
  if(lecRec){ try{ lecRec.stop(); }catch(e){} }
  s.mirando=null; s.paso=p;
  if(p==='lectura'){ lecEmpezarLectura(); } else go('lectura');
  document.getElementById('view')?.scrollTo?.(0,0); window.scrollTo(0,0);
  if(p==='plano' && !s.plano) lecPlano();
  lecGuardarLocal();
}
function lecSaltar(){
  const s=LEC_SES; if(!s) return;
  const pasos=lecPasosDe(s).map(([p])=>p), i=pasos.indexOf(s.paso);
  if(i<0 || i+1>=pasos.length){ lecTerminar(); return; }
  lecPaso(pasos[i+1]);
}
/* reloj honesto: solo cuenta mientras lees con la pestaña a la vista */
function lecEmpezarLectura(){ const s=LEC_SES; s.paso='lectura'; s.tLect=Date.now(); go('lectura'); lecObservarParadas(); }
function lecPausarReloj(){ const s=LEC_SES; if(s?.tLect){ s.msLectura+=Date.now()-s.tLect; s.tLect=null; } }
document.addEventListener('visibilitychange',()=>{
  const s=LEC_SES; if(!s) return;
  if(document.hidden){ lecGuardarLocal(); lecGuardarParcial(); }
  if(s.paso!=='lectura' || lecVistaDe(s)==='papel') return;   // en papel se lee con la pantalla apagada: el reloj sigue
  if(document.hidden) lecPausarReloj(); else if(!s.tLect) s.tLect=Date.now();
});
window.addEventListener('pagehide',()=>{ if(LEC_SES){ lecGuardarLocal(); lecGuardarParcial(); } });
const lecMinLectura = () => { const s=LEC_SES; return Math.round((s.msLectura+(s.tLect?Date.now()-s.tLect:0))/60000); };

/* ¿dónde quedamos? */
async function lecRecordar(b){
  const s=LEC_SES, dictado=(document.getElementById('lec-recuerdo')?.value||'').trim();
  if(!dictado){ showToast('Cuente lo que recuerda, aunque sea poco'); return; }
  b.disabled=true; b.textContent='Watari está comparando…';
  const p=s.previa, tp=LEC.tramos.find(t=>t.id===p.tramo_id);
  let antParrafos=tp?.parrafos||null;
  if(!antParrafos && tp && tp.origen!=='sin-texto' && !lecDemo()){ const { data }=await getDb().from('lector_tramos').select('parrafos').eq('id',tp.id).single(); antParrafos=data?.parrafos||null; }
  const { data, error }=await lecLlamar({ modo:'recordar', ...lecCtx(s), anterior:{ titulo:tp?.titulo||'', resumen:p.resumen||'', parrafos:antParrafos }, dictado });
  if(LEC_SES!==s) return;
  if(error){ if(b.isConnected){ b.disabled=false; b.textContent='Comparar'; } showToast(error); return; }
  s.recuerdo={ dictado, recuperado:data.recuperado||[], falto:data.falto||[], comentario:data.comentario||'' };
  await lecUpd('lector_sesiones',s.id,{ recuerdo:s.recuerdo }); lecGuardarLocal();
  if(currentPage==='lectura') go('lectura'); else showToast('Watari ya comparó su recuerdo: vuelva a la sesión');
}
/* el plano: contexto, la pregunta y las paradas; se guarda en el tramo para no pedirlo dos veces */
async function lecPlano(){
  const s=LEC_SES; if(!s || s.plano || s._planeando) return;
  s._planeando=true; lecPintar();
  const p=s.previa;
  const { data, error }=await lecLlamar({ modo:'preparar', ...lecCtx(), anterior:p ? { titulo:LEC.tramos.find(t=>t.id===p.tramo_id)?.titulo||'', resumen:p.resumen||'' } : null });
  s._planeando=false;
  if(LEC_SES!==s) return;
  if(error){ s.planoError=error; lecPintar(); return; }
  s.plano=data.plano||data; s.tramo.plano=s.plano;
  lecUpd('lector_tramos',s.tramo.id,{ plano:s.plano });
  lecPintar();
}
function lecPintar(){ if(currentPage==='lectura' && LEC_SES && LEC_SES.paso!=='lectura') go('lectura'); }

/* ---------- la página de la sesión ---------- */
function lecLecturaPagina(){
  const s=LEC_SES; if(!s) return emptyState('Sin sesión abierta','Elija un libro y un tramo en la Biblioteca.');
  const titulo = s.tipo==='frio' ? 'Lectura en frío' : esc(s.libro.titulo);
  const pasos = lecPasosDe(s);
  const iAct=pasos.findIndex(([p])=>p===s.paso);
  const barra=`<div class="lec-pasos">${pasos.map(([p,t],i)=>`<span class="lec-paso${p===s.paso?' on':i<iAct?' ok':''}">${String(i+1).padStart(2,'0')} ${t}</span>`).join('')}${s.paso!=='fin'?`<button class="btn sm ghost" onclick="lecSaltar()">Saltar →</button>`:''}</div>`;
  const cab=`<div class="lec-cab"><a class="ry-link" href="#" onclick="lecSalir();return false">← ${s.tipo==='frio'?'Biblioteca':s.desde?esc(s.desde.r):'El libro'}</a><span class="lec-cab-t">${titulo}${s.tramo?` · ${esc(s.tramo.titulo||'')} <span class="ry-muted">${esc(lecRango(s.tramo))}</span>`:''}</span></div>`;
  const vista = s.mirando ? 'lectura' : s.paso;
  if(vista==='lectura' && !s.mirando) setTimeout(lecObservarParadas,60);
  if(vista==='lectura' && lecPdfHay()) setTimeout(lecPdfObservarHojas,30);
  return cab+barra+(({ recuerdo:lecRecuerdoHtml, plano:lecPlanoHtml, lectura:lecLecturaHtml, cierre:lecCierreHtml, cotejo:lecCotejoHtml, tutoria:lecTutoriaHtml, tarjetas:lecTarjetasHtml, fin:lecFinHtml })[vista]||lecFinHtml)();
}
function lecSalir(){
  const s=LEC_SES; if(!s){ if(LEC_DESDE) lecVolverRamo(LEC_DESDE); else go('biblioteca'); return; }
  if(s._terminando && s.paso!=='fin'){ showToast('Guardando el cierre: un momento'); return; }
  if(s._siguiendo){ showToast('Abriendo lo que sigue: un momento'); return; }
  const terminada=s.paso==='fin';
  if(!terminada){ lecPausarReloj(); lecGuardarLocal(); lecGuardarParcial(); }
  if(lecRec){ try{ lecRec.stop(); }catch(e){} }
  const libro=s.libro?.id; LEC_SES=null; LEC_SEL=null; LEC_ESCRIBE=null; lecObs?.disconnect();
  LEC_FOTO=null;
  if(lecPdfHay()){ lecPdfSoltar(); if(LEC_PDF.capa?.tipo==='ver') lecPdfCapaCerrar(); }
  if(s.desde) lecVolverRamo(s.desde); else if(libro && s.tipo!=='frio') lecAbrirLibro(libro); else go('biblioteca');
  if(!terminada) showToast(s.desde?'Quedó guardado: la retomas desde el ramo':'Quedó guardado: la retoma desde la Biblioteca');
}
/* la sesión en curso, en el navegador: si se corta (una llamada, el teléfono bloqueado, un corte de luz), se retoma */
function lecGuardarLocal(){
  const s=LEC_SES; if(!s) return;
  if(s.paso==='fin'){ try{ localStorage.removeItem('ryu-lector-ses'); }catch(e){} return; }
  const snap={ v:1, dia:inDia(), id:s.id, tipo:s.tipo, formato:s.formato, libroId:s.libro?.id||null, tramoId:s.tramo?.id||null, frioId:s.frioId||null,
    paso:s.paso, apuesta:s.apuesta, confianza:s.confianza, resumen:s.resumen, meFui:s.meFui, msLectura:s.msLectura+(s.tLect?Date.now()-s.tLect:0),
    recuerdo:s.recuerdo, cotejo:s.cotejo, tut:s.tut, tarjetas:s.tarjetas, plano:s.plano, previaId:s.previa?.id||null, paradasVistas:s.paradasVistas,
    margen:s.margen.map(({ pensando, reintento, error, zona, ...m })=>m), titulo:s.libro?.titulo||'', tramoTitulo:s.tramo?.titulo||'', desde:s.desde||null, vista:s.vista||null };
  try{ localStorage.setItem('ryu-lector-ses', JSON.stringify(snap)); }catch(e){}
}
function lecSnapshot(){ try{ const x=JSON.parse(localStorage.getItem('ryu-lector-ses')||'null'); return x && x.v===1 && x.id ? x : null; }catch(e){ return null; } }
function lecDescartarSnapshot(){ try{ localStorage.removeItem('ryu-lector-ses'); }catch(e){} rerender(); }
async function lecRetomar(){
  const x=lecSnapshot(); if(!x || !lecPuede()) return;
  let parrafos=[], libro, tramo=null, pauta=[];
  if(x.tipo==='frio'){
    try{ const t=await lecTexto(x.frioId); parrafos=lecRefsUnicos(t.parrafos); pauta=t.pauta||[]; libro={ titulo:t.titulo, autor:t.autor, traduccion:t.traduccion||'' }; tramo={ titulo:t.titulo, desde:'', hasta:'' }; }
    catch(e){ showToast(e.message); return; }
  } else {
    libro=lecLibro(x.libroId); tramo=LEC.tramos.find(t=>t.id===x.tramoId);
    if(!libro || !tramo){ showToast('Ese libro o tramo ya no está'); lecDescartarSnapshot(); return; }
    parrafos=tramo.parrafos||[];
    if(!parrafos.length && tramo.origen!=='sin-texto' && !lecDemo()){ const { data, error }=await getDb().from('lector_tramos').select('parrafos').eq('id',tramo.id).single(); if(error){ showToast('No se pudo abrir el texto: '+error.message); return; } parrafos=data?.parrafos||[]; }
  }
  LEC_SEL=null; LEC_ESCRIBE=null;
  LEC_SES={ id:x.id, tipo:x.tipo, formato:x.formato, libro, tramo, parrafos, pauta, frioId:x.frioId, previa:LEC.sesiones.find(z=>z.id===x.previaId)||null,
    paso:x.paso, t0:Date.now(), msLectura:x.msLectura||0, tLect:null, meFui:x.meFui||0, margen:x.margen||[], paradasVistas:x.paradasVistas||{}, plano:x.plano||tramo?.plano||null,
    apuesta:x.apuesta||'', confianza:x.confianza||null, resumen:x.resumen||'', cotejo:x.cotejo||null, recuerdo:x.recuerdo||null, tut:x.tut||{ i:0, items:[] }, tarjetas:x.tarjetas||[], foco:false, desde:x.desde||null, vista:x.vista||null };   // la que él eligió, o null
  lecUid=Math.max(lecUid, ...LEC_SES.margen.map(m=>parseInt(String(m.uid||'').slice(1))||0));
  const miga=lecNav(LEC_SES.desde,'lectura'); NAV_META.lectura.crumb=miga+' · '+recorte(libro.titulo,30);
  if(LEC_SES.paso==='lectura') lecEmpezarLectura(); else go('lectura');
}
async function lecGuardarParcial(){
  const s=LEC_SES; if(!s) return;
  await lecUpd('lector_sesiones',s.id,{ minutos_lectura:lecMinLectura(), minutos_total:Math.round((Date.now()-s.t0)/60000), me_fui:s.meFui, apuesta:s.apuesta||null, resumen:s.resumen||null, confianza:s.confianza });
}
function lecRecuerdoHtml(){
  const s=LEC_SES, r=s.recuerdo, tp=LEC.tramos.find(t=>t.id===s.previa?.tramo_id);
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('¿Dónde quedamos?','guarida')}<span class="ry-small ry-muted">${esc(tp?.titulo||'El tramo anterior')}</span></div>
    ${r?`<div class="lec-cot"><div><span class="k">Recuperó</span>${(r.recuperado||[]).map(x=>`<p>${esc(x)}</p>`).join('')||'<p>—</p>'}</div><div><span class="k">Le faltó</span>${(r.falto||[]).map(x=>`<p>${esc(x)}</p>`).join('')||'<p>Nada importante.</p>'}</div></div>${r.comentario?`<p class="lec-watari">${RY_LED}${watariMd(r.comentario)}</p>`:''}<button class="btn accent" style="align-self:flex-start" onclick="lecPaso('plano')">Seguir al plano →</button>`
    :`<p class="ry-body" style="margin:0">Sin mirar: ¿qué recuerda del tramo anterior? Lo central y por qué importaba. Recordar antes de seguir es lo que más fija lo leído.</p>
      <textarea id="lec-recuerdo" class="form-input form-textarea" rows="4" placeholder="Escriba o dicte"></textarea>
      <div class="ry-row" style="gap:8px">${lecBotonDictar('lec-recuerdo')}<button class="btn accent" onclick="lecRecordar(this)">Comparar</button></div>`}
  </section>`;
}
function lecPlanoHtml(){
  const s=LEC_SES, p=s.plano;
  if(!p) return `<section class="card stack lec-centro">${s.planoError?`<p class="ry-body" style="margin:0">Watari no pudo preparar el tramo: ${esc(s.planoError)}</p><div class="ry-row" style="gap:8px"><button class="btn" onclick="LEC_SES.planoError=null;lecPlano()">Intentar de nuevo</button><button class="btn accent" onclick="lecPaso('lectura')">Leer sin plano</button></div>`:`<p class="ry-body" style="margin:0">${RY_LED}Watari está preparando el tramo…</p>`}</section>`;
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('Plano de obra','guarida')}${p.aviso?`<span class="ry-small ry-muted">${esc(p.aviso)}</span>`:''}</div>
    ${(p.contexto||[]).length?`<div class="lec-ctx">${p.contexto.map(c=>`<div><b>${esc(c.termino)}</b><span>${esc(c.nota)}</span></div>`).join('')}</div>`:''}
    <div class="lec-preg"><span class="k">La pregunta del tramo</span><p>${esc(p.pregunta||'')}</p></div>
    <label class="ry-small ry-muted" for="lec-apuesta">Su apuesta, en una línea, antes de leer. No importa si después cambia: es para leer buscando.</label>
    <input id="lec-apuesta" class="form-input" value="${esc(s.apuesta)}" placeholder="Creo que…" oninput="LEC_SES.apuesta=this.value">
    <button class="btn accent" style="align-self:flex-start" onclick="lecPaso('lectura')">Empezar a leer →</button>
  </section>`;
}
function lecLecturaHtml(){
  const s=LEC_SES, frio=s.tipo==='frio', p=s.plano, vista=lecVistaDe(s), vistas=lecVistas(s);
  const pdfSinHojas = !!s.libro?.pdf && !s.tramo?.hojas?.length;
  const nomVista={ pagina:'Página', texto:'Texto', papel:'Papel' };
  const selector = vistas && vistas.length>1 ? `<div class="lec-vistas" role="group" aria-label="Cómo leer">${vistas.map(v=>`<button type="button" class="${v===vista?'on':''}" aria-pressed="${v===vista}" onclick="lecCambiarVista('${v}')">${nomVista[v]}</button>`).join('')}</div>` : '';
  const texto = vista==='pagina' ? lecPdfPaginaHtml(s)
    : vista==='texto' && !s.parrafos.length && lecPdfHay() ? lecPdfTextoHtml(s)
    : vista==='texto' && s.parrafos.length
    ? s.parrafos.map(x=>`<p class="lec-p${x.acot?' acot':''}" data-ref="${esc(x.ref)}"><a class="lec-ref" href="#" data-ref="${esc(x.ref)}" onclick="lecSelParrafo(this.dataset.ref);return false" title="Seleccionar el párrafo">${esc(x.ref)}</a>${esc(x.texto)}</p>${frio?'':`<div class="lec-inline" data-ref="${esc(x.ref)}">${lecGlosasDe(x.ref)}</div>`}`).join('')
    : `<div class="lec-papel"><span class="k">En su libro</span><div class="lec-papel-r">${esc(lecRango(s.tramo)||s.tramo?.titulo||'')}</div>${s.tramo?.hojas?.length?`<p class="ry-small ry-soft">Lea en papel. Cuando algo le haga ruido, toque su página abajo y marque la zona, o escríbalo y pídale a Watari.</p>${lecPdfTiraHtml(s)}`:`<p class="ry-small ry-soft">Lea en papel. Cuando algo le haga ruido, escríbalo abajo y pídale a Watari; o agregue fotos de las páginas para tener el texto aquí.</p>
       ${pdfSinHojas?`<div class="lec-pdf-falta"><span class="ry-small">${lecAngosto()?'Prepare este tramo en el Mac para que Watari vea las hojas.':'Prepare las hojas de este tramo para que Watari las vea.'}</span>${lecAngosto()?'':`<button class="btn sm" onclick="lecPdfConfirmar('${s.tramo.id}')">Preparar las hojas</button>`}</div>`:''}
       ${s.parrafos.length?'':lecBotonFotos()}`}
       <div class="lec-pregunta-libre"><textarea id="lec-libre" class="form-input form-textarea" rows="2" placeholder="Copie la frase o escriba su duda, con su página"></textarea><div class="ry-row" style="gap:6px"><button class="btn sm" onclick="lecLibre('explicar')">Explicar</button><button class="btn sm ghost" onclick="lecLibre('comentario')">Comentar</button></div></div>
       <div id="lec-glosas-papel" class="lec-inline">${lecGlosasPapel()}</div></div>`;
  const mapa = frio ? '' : `<aside class="lec-mapa">
      ${p?.pregunta?`<div class="lec-preg sm"><span class="k">Pregunta</span><p>${esc(p.pregunta)}</p>${s.apuesta?`<span class="ry-small ry-muted">Su apuesta: ${esc(s.apuesta)}</span>`:''}</div>`:''}
      ${(p?.contexto||[]).length?`<div class="lec-ctx sm">${p.contexto.map(c=>`<div><b>${esc(c.termino)}</b></div>`).join('')}</div>`:''}
      ${vista==='texto' && s.parrafos.length?`<div class="lec-refs">${s.parrafos.map(x=>`<a href="#" data-ref="${esc(x.ref)}" onclick="lecIr(this.dataset.ref);return false">${esc(x.ref)}</a>`).join('')}</div>`
        :vista!=='texto' && s.tramo?.hojas?.length?`<div class="lec-refs">${s.tramo.hojas.map(h=>{ const r=h.etq?'p. '+h.etq:'hoja '+(h.i+1); return `<a href="#" data-ref="${esc(r)}" onclick="lecIr(this.dataset.ref);return false">${esc(r)}</a>`; }).join('')}</div>`:''}
    </aside>`;
  return `<div class="lec-mesa${s.foco?' foco':''}${frio?' frio':''}">
    ${mapa}
    <article class="lec-texto${vista==='pagina'?' pagina':''}" id="lec-texto">${selector}${texto}
      ${vista==='texto' && s.parrafos.length && s.tramo?.origen==='foto' && !s.mirando ? `<div class="lec-mas">${lecBotonFotos('Agregar las páginas que siguen')}</div>` : ''}
      ${vista==='texto' && s.parrafos.length && s.tramo?.hojas?.length && !s.mirando && lecPdfHay() ? lecPdfTextoHtml(s) : ''}
      <div class="lec-barra" id="lec-barra">${lecBarraHtml()}</div>
    </article>
    ${frio?'':`<aside class="lec-margen" id="lec-margen">${lecMargenHtml()}</aside>`}
  </div>`;
}
function lecBarraHtml(){
  const s=LEC_SES, frio=s.tipo==='frio';
  if(s.mirando) return `<span class="ry-small ry-muted lec-reloj">Mirando ${esc(s.mirando)}, sin volver a la lectura.</span><button class="btn sm accent" onclick="lecDejarDeMirar()">Volver al ${s.paso==='cotejo'?'cotejo':'paso donde iba'}</button>`;
  if(LEC_ESCRIBE) return `<span class="lec-sel">${LEC_ESCRIBE.tipo==='chispa'?'Chispa':'Comentario'} sobre ${LEC_ESCRIBE.sel.cita?`«${esc(recorte(LEC_ESCRIBE.sel.cita,50))}»`:(LEC_ESCRIBE.sel.zona?'la zona de ':'')+esc(LEC_ESCRIBE.sel.ref||'')}</span>
    <input id="lec-escribe" class="form-input lec-escribe" placeholder="${LEC_ESCRIBE.tipo==='chispa'?'La idea que le voló la cabeza':'Lo que piensa, en una o dos frases'}" onkeydown="if(event.key==='Enter'){event.preventDefault();lecEscribeGuardar();}">
    <button class="btn sm accent" onclick="lecEscribeGuardar()">Guardar</button><button class="btn sm ghost" onclick="LEC_ESCRIBE=null;lecBarra()" aria-label="Cancelar">✕</button>`;
  if(LEC_SEL && !frio && (LEC_SEL.zona || LEC_SEL.hoja)) return `<span class="lec-sel">${LEC_SEL.mini?`<img class="lec-sel-mini" src="${esc(LEC_SEL.mini)}" alt="">`:''}${LEC_SEL.zona?'Zona de '+esc(LEC_SEL.ref):esc(lecHojaEntera(LEC_SEL.ref))}</span>
    <button class="btn sm accent" onclick="lecAccion('explicar')">Explicar</button><button class="btn sm" onclick="lecAccion('comentario')">Comentar</button>${LEC_SEL.hoja?`<button class="btn sm" onclick="lecAccion('chispa')">Chispa</button>`:''}<button class="btn sm" onclick="lecAccion('tarjeta')">Tarjeta</button><button class="btn sm ghost" onclick="LEC_SEL=null;lecBarra()" aria-label="Quitar la selección">✕</button>`;
  if(LEC_SEL && !frio) return `<span class="lec-sel">«${esc(recorte(LEC_SEL.cita,70))}» <span class="ry-muted">${esc(LEC_SEL.ref||'')}</span></span>
    <button class="btn sm accent" onclick="lecAccion('explicar')">Explicar</button><button class="btn sm" onclick="lecAccion('comentario')">Comentar</button><button class="btn sm" onclick="lecAccion('chispa')">Chispa</button><button class="btn sm" onclick="lecAccion('tarjeta')">Tarjeta</button><button class="btn sm ghost" onclick="LEC_SEL=null;lecBarra()" aria-label="Quitar la selección">✕</button>`;
  const v=lecVistaDe(s);
  return `<span class="ry-small ry-muted lec-reloj">${frio?'Sin ayuda: lea como leería solo.':v==='pagina'?'Toque el número de una hoja, o marque una zona.':v==='texto' && s.parrafos.length?'Seleccione una frase, o toque el número de un párrafo.':v==='texto'?'Watari puede pasar las hojas a texto.':'Lea en su libro. Al terminar el tramo, ciérrelo.'}</span>
    <button class="btn sm ghost" onclick="lecMeFui()" title="Si leyó sin leer. No castiga: sirve para ajustar el ritmo">Me fui</button>
    ${frio?'':`<button class="btn sm ghost" onclick="LEC_SES.foco=!LEC_SES.foco;document.querySelector('.lec-mesa')?.classList.toggle('foco',LEC_SES.foco)">Foco</button>`}
    <button class="btn sm accent" onclick="lecPaso('cierre')">Terminé el tramo</button>`;
}
function lecBarra(){
  const b=document.getElementById('lec-barra'); if(b){ b.innerHTML=lecBarraHtml(); if(LEC_ESCRIBE) setTimeout(()=>document.getElementById('lec-escribe')?.focus(),30); }
  if(!LEC_SEL?.zona) document.querySelectorAll('#lec-texto .lec-zona').forEach(x=>x.remove());   // sin zona elegida, no queda el rectángulo
}
function lecEscribeGuardar(){
  const e=LEC_ESCRIBE, v=(document.getElementById('lec-escribe')?.value||'').trim(); if(!e) return;
  if(!v){ showToast('Escriba algo, o cancele'); return; }
  LEC_ESCRIBE=null; lecBarra();
  if(e.tipo==='chispa'){ lecChispa(e.sel, v); return; }
  const g=lecMargenAgregar({ tipo:'comentario', ref:e.sel.ref, cita:e.sel.cita, texto:v, turnos:[{ rol:'yo', texto:v }], ...(e.sel.zona?{ zona:e.sel.zona }:{}), ...(e.sel.mini?{ mini:e.sel.mini }:{}), ...(e.sel.hoja?{ hoja:e.sel.hoja }:{}) }); lecComentar(g);
}

/* seleccionar: el texto exacto y su párrafo */
let lecSelTimer=null;
document.addEventListener('selectionchange',()=>{
  if(currentPage!=='lectura' || LEC_SES?.paso!=='lectura' || LEC_ESCRIBE) return;
  clearTimeout(lecSelTimer);
  lecSelTimer=setTimeout(()=>{
    const sel=window.getSelection(); const t=(sel?.toString()||'').replace(/\s+/g,' ').trim();
    if(!t || t.length<2) return;
    const nodo=sel.anchorNode && (sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement);
    const p=nodo?.closest?.('.lec-p'); if(!p || !p.closest('#lec-texto')) return;
    LEC_SEL={ cita:t.slice(0,4000), ref:p.dataset.ref }; lecBarra();
  },250);
});
function lecSelParrafo(ref){
  const x=LEC_SES?.parrafos.find(p=>p.ref===ref); if(!x) return;
  LEC_SEL={ cita:x.texto.slice(0,4000), ref }; lecBarra();
  document.querySelector(`.lec-p[data-ref="${CSS.escape(ref)}"]`)?.classList.add('sel');
  setTimeout(()=>document.querySelector(`.lec-p.sel`)?.classList.remove('sel'),900);
}
function lecIr(ref){
  let el=document.querySelector(`#lec-texto .lec-p[data-ref="${CSS.escape(ref||'')}"]`);
  if(!el){   // por página: la hoja, o el primer párrafo de esa página; en Papel se abre la hoja
    const k=lecPagDe(ref);
    if(k){
      el=[...document.querySelectorAll('#lec-texto .lec-hoja[data-ref]')].find(h=>lecPagDe(h.dataset.ref)===k) || [...document.querySelectorAll('#lec-texto .lec-p[data-ref]')].find(p=>lecPagDe(p.dataset.ref)===k);
      if(!el && LEC_SES && lecVistaDe(LEC_SES)==='papel' && lecPdfHay() && lecPdfVerRef(ref)) return;
    }
  }
  if(!el) return;
  el.scrollIntoView({ behavior:'smooth', block:'center' }); el.classList.add('sel'); setTimeout(()=>el.classList.remove('sel'),1400);
}
function lecRefVisible(){
  const ps=[...document.querySelectorAll('#lec-texto .lec-p, #lec-texto .lec-hoja[data-ref]')]; const mitad=window.innerHeight*0.35;
  let ult=ps[0]; for(const p of ps){ if(p.getBoundingClientRect().top<=mitad) ult=p; else break; }
  return ult?.dataset.ref||null;
}
async function lecMeFui(){
  const s=LEC_SES; if(!s || s.mirando) return; s.meFui++; const ref=lecRefVisible();
  lecMargenAgregar({ tipo:'me-fui', ref, texto:'' }, true);
  showToast(ref?`Anotado. Retome en ${ref}: lea el párrafo de nuevo, despacio.`:'Anotado. Retome donde se fue.');
  if(ref) lecIr(ref);
}

/* el margen: lo suyo y lo de Watari */
const lecAngosto = () => window.matchMedia('(max-width:820px)').matches;
/* en el teléfono las glosas van bajo su párrafo; en pantallas anchas, en la columna del margen (nunca en los dos: así no hay campos repetidos) */
/* las glosas que van bajo un párrafo o una hoja. Entre vistas se conservan por página: en Página, bajo su hoja van
   también las de sus párrafos; en Texto, bajo el primer párrafo de una página van también las de la hoja entera */
function lecGlosaVa(ref, m){
  if(m.ref===ref) return true;
  const s=LEC_SES, k=lecPagDe(ref); if(!s || !k || lecPagDe(m.ref)!==k) return false;
  if(typeof lecVistaDe==='function' && lecVistaDe(s)==='pagina') return lecSoloPagina(ref);
  return lecSoloPagina(m.ref) && s.parrafos.find(p=>lecPagDe(p.ref)===k)?.ref===ref;
}
/* en el visor de una hoja: todas las glosas de esa página, en cualquier equipo (el visor tapa el margen) */
function lecGlosasVer(ref){ const k=lecPagDe(ref); return (LEC_SES?.margen||[]).filter(m=>m.tipo!=='me-fui' && (m.ref===ref || (k && lecPagDe(m.ref)===k))).map(lecGlosaHtml).join(''); }
function lecGlosasDe(ref){ if(!lecAngosto()) return ''; return (LEC_SES?.margen||[]).filter(m=>m.tipo!=='me-fui' && lecGlosaVa(ref,m)).map(lecGlosaHtml).join(''); }
function lecGlosasPapel(){ if(!lecAngosto()) return ''; return (LEC_SES?.margen||[]).filter(m=>m.tipo!=='me-fui').map(lecGlosaHtml).join(''); }
function lecMargenHtml(){
  const s=LEC_SES, m=lecAngosto() ? [] : s.margen.filter(x=>x.tipo!=='me-fui');
  return `<div class="ry-head" style="margin-bottom:8px">${ryLabel('Margen','guarida')}<span class="ry-small ry-muted">${m.length||''}</span></div>${m.length?m.map(lecGlosaHtml).join(''):`<p class="ry-small ry-muted" style="margin:0">Aquí aparecen sus notas, las explicaciones de Watari y alguna pregunta suya al pasar por ciertos párrafos. Nada lo interrumpe.</p>`}`;
}
function lecGlosaHtml(m){
  const tit={ explicar:'Explicar', comentario:'Comentario', chispa:'Chispa', parada:'Parada', tarjeta:'Tarjeta' }[m.tipo]||m.tipo;
  const turnos=(m.turnos||[]).map(t=>`<div class="lec-turno ${t.rol}">${t.rol==='watari'?`<span class="anc-quien">${RY_LED}Watari${t.clase?' · '+t.clase:''}</span>`:''}${watariMd(t.texto||'')}</div>`).join('');
  const abierto = m.tipo==='explicar' && m.clase==='sentido' && !m.cerrado;
  return `<div class="lec-glosa ${m.tipo}" data-id="${m.uid}">
    <div class="lec-glosa-h"><a href="#" class="lec-glosa-ref" data-ref="${esc(m.ref||'')}" onclick="lecIr(this.dataset.ref);return false">${esc(m.ref||'')}</a><span>${tit}</span></div>
    ${m.cita?`<div class="lec-cita">«${esc(recorte(m.cita,160))}»</div>`:''}
    ${m.mini?`<img class="lec-glosa-mini" src="${esc(m.mini)}" alt="Zona marcada en ${esc(m.ref||'')}">`:m.hoja?`<div class="lec-cita">La hoja entera</div>`:''}
    ${turnos}${m.pensando?`<div class="lec-turno watari"><span class="anc-quien">${RY_LED}Watari</span><p>…</p></div>`:''}
    ${m.tipo==='parada' && !m.respondida?`<div class="lec-glosa-f"><input class="form-input" placeholder="Una frase (opcional)" onkeydown="if(event.key==='Enter'){event.preventDefault();lecParadaResponder('${m.uid}',this);}"><button class="btn sm" onclick="lecParadaResponder('${m.uid}',this)">Anotar</button></div>`:''}
    ${abierto && !m.pensando?`<div class="lec-glosa-f"><input class="form-input" placeholder="Su respuesta" onkeydown="if(event.key==='Enter'){event.preventDefault();lecResponder('${m.uid}',this);}"><div class="ry-row" style="gap:6px"><button class="btn sm" onclick="lecResponder('${m.uid}',this)">Responder</button>${(m.nivel||0)<2?`<button class="btn sm ghost" onclick="lecPista('${m.uid}')">Otra pista</button>`:''}<button class="btn sm ghost" onclick="lecDirecto('${m.uid}')">Dígamelo directo</button></div></div>`:''}
    ${m.error?`<div class="ry-small" style="color:var(--rojo)">${esc(m.error)} <a href="#" class="ry-link" onclick="lecReintentar('${m.uid}');return false">Intentar de nuevo</a></div>`:''}
  </div>`;
}
/* redibuja solo la glosa que cambió; si es nueva, la agrega y la deja a la vista. Lo escrito en las demás no se pierde */
function lecPintarMargen(m){
  const s=LEC_SES; if(!s) return;
  if(m){
    const viejos=document.querySelectorAll(`.lec-glosa[data-id="${m.uid}"]`);   // puede estar en la lista y en el visor de la hoja
    if(viejos.length){ viejos.forEach(v=>{ const tmp=document.createElement('div'); tmp.innerHTML=lecGlosaHtml(m); v.replaceWith(tmp.firstElementChild); }); return; }
  }
  const papel=document.getElementById('lec-glosas-papel'); if(papel) papel.innerHTML=lecGlosasPapel();
  const mg=document.getElementById('lec-margen');
  if(mg){ mg.innerHTML=lecMargenHtml(); if(m){ const el=mg.querySelector(`.lec-glosa[data-id="${m.uid}"]`); if(el) mg.scrollTop=el.offsetTop-8; } }
  document.querySelectorAll('.lec-inline[data-ref]').forEach(el=>{ const ref=el.dataset.ref;
    if(el.dataset.ver){ if(!m || lecPagDe(m.ref)===lecPagDe(ref)) el.innerHTML=lecGlosasVer(ref); return; }
    if(!m || lecGlosaVa(ref,m)) el.innerHTML=lecGlosasDe(ref); });
}
window.matchMedia('(max-width:820px)').addEventListener?.('change',()=>{ if(currentPage==='lectura' && LEC_SES?.paso==='lectura') lecPintarMargen(); });
let lecUid=0;
function lecMargenAgregar(m, silencioso){
  const s=LEC_SES; const g={ uid:'g'+(++lecUid), turnos:[], ...m }; s.margen.push(g);
  if(!silencioso) lecPintarMargen(g);
  lecGuardarLocal();
  lecIns('lector_margen',{ libro_id:s.libro?.id||null, tramo_id:s.tramo?.id||null, sesion_id:s.id, ref:g.ref||null, cita:g.cita?recorte(g.cita,600):null, tipo:g.tipo==='tarjeta'?'comentario':g.tipo, texto:g.texto||null, respuesta:null, clase:null }).then(r=>{ if(r) g.dbId=r.id; });
  return g;
}
function lecMargenGuardar(g){
  lecGuardarLocal();
  if(!g.dbId) return;
  const watari=g.turnos.filter(t=>t.rol==='watari').map(t=>t.texto).join('\n\n'), suyo=g.turnos.filter(t=>t.rol==='yo').map(t=>t.texto).join('\n\n');
  lecUpd('lector_margen',g.dbId,{ respuesta:watari||null, texto:suyo||g.texto||null, clase:g.clase||null });
}
async function lecAccion(tipo){
  const s=LEC_SES, sel=LEC_SEL; if(!sel) return;
  LEC_SEL=null; lecBarra(); window.getSelection()?.removeAllRanges();
  if(typeof LEC_PDF!=='undefined' && LEC_PDF.capa?.tipo==='ver') lecPdfVerPie();   // en el visor de la hoja, el pie vuelve a "Marcar" 
  const extra={ ...(sel.zona?{ zona:sel.zona }:{}), ...(sel.mini?{ mini:sel.mini }:{}), ...(sel.hoja?{ hoja:sel.hoja }:{}) };
  if(tipo==='explicar'){ const g=lecMargenAgregar({ tipo:'explicar', ref:sel.ref, cita:sel.cita, nivel:0, ...extra }); lecExplicar(g); return; }
  if(tipo==='comentario' || tipo==='chispa'){ LEC_ESCRIBE={ tipo, sel }; lecBarra(); return; }
  if(tipo==='tarjeta'){ s.tarjetas.push({ ref:sel.ref, frente:'', dorso:sel.cita.slice(0,300) }); showToast(sel.cita?'Tarjeta guardada para el cierre: ahí escribe la pregunta':`Tarjeta de ${sel.ref} guardada para el cierre: ahí escribe la pregunta y la respuesta`); return; }
}
async function lecLibre(tipo){
  const t=(document.getElementById('lec-libre')?.value||'').trim(); if(!t){ showToast('Escriba la frase o la duda'); return; }
  document.getElementById('lec-libre').value='';
  LEC_SEL={ cita:t.slice(0,4000), ref:'' }; lecAccion(tipo);
}
async function lecExplicar(g, intento){
  const s=LEC_SES; g.pensando=true; g.error=null; lecPintarMargen(g);
  const previos = intento && g.turnos.at(-1)?.rol==='yo' ? g.turnos.slice(0,-1) : g.turnos;   // la respuesta va en "intento", no dos veces
  const historia=previos.map(t=>({ rol:t.rol==='watari'?'assistant':'user', texto:t.texto }));
  const turno={ rol:'watari', texto:'' }; let empezado=false, r;
  try{
    r=await lecStream({ modo:'explicar', ...lecCtx(s), ref:g.ref, seleccion:g.cita||((g.zona||g.hoja)?'':lecSelTexto(g)), nivel:g.nivel||0, directo:!!g.directo, intento:intento||'', historia, ...lecMarcado(g) },
      txt=>{ const c=lecClase(txt); if(!c.texto.trim()) return; if(!empezado){ empezado=true; g.pensando=false; g.turnos.push(turno); } if(c.clase) g.clase=g.clase||c.clase; turno.clase=c.clase||turno.clase; turno.texto=c.texto; lecPintarMargen(g); });
  }catch(e){ r={ error:'Se cortó la conexión con Watari' }; }
  finally{ g.pensando=false; }
  if(r.error){ g.turnos=g.turnos.filter(t=>t!==turno); g.error=r.error; g.reintento=()=>lecExplicar(g,intento); lecPintarMargen(g); return; }
  const c=lecClase(r.texto); turno.texto=c.texto; if(c.clase){ g.clase=g.clase||c.clase; turno.clase=c.clase; }
  if(!empezado) g.turnos.push(turno);
  if(g.clase==='contexto' || g.directo || (g.nivel||0)>=3) g.cerrado=true;
  lecPintarMargen(g); lecMargenGuardar(g);
}
function lecBuscar(uid){ return LEC_SES?.margen.find(m=>m.uid===uid); }
const lecInputDe = b => b?.closest?.('.lec-glosa')?.querySelector('input');
function lecResponder(uid, b){ const g=lecBuscar(uid), v=(lecInputDe(b)?.value||'').trim(); if(!g) return; if(!v){ showToast('Escriba su respuesta, o pida otra pista'); return; } g.turnos.push({ rol:'yo', texto:v }); g.nivel=(g.nivel||0)+1; lecExplicar(g, v); }
function lecPista(uid){ const g=lecBuscar(uid); if(!g) return; g.nivel=(g.nivel||0)+1; lecExplicar(g); }
function lecDirecto(uid){ const g=lecBuscar(uid); if(!g) return; g.directo=true; lecExplicar(g); }
function lecReintentar(uid){ const g=lecBuscar(uid); if(g?.reintento){ g.error=null; g.reintento(); } }
async function lecComentar(g){
  const s=LEC_SES; g.pensando=true; g.error=null; lecPintarMargen(g);
  let data, error;
  try{ ({ data, error }=await lecLlamar({ modo:'comentar', ...lecCtx(s), ref:g.ref, seleccion:g.cita||'', comentario:g.texto, ...lecMarcado(g) })); }
  catch(e){ error='Se cortó la conexión con Watari'; }
  finally{ g.pensando=false; }
  if(LEC_SES!==s) return;
  if(error){ g.error=error; g.reintento=()=>lecComentar(g); lecPintarMargen(g); return; }
  g.turnos.push({ rol:'watari', texto:data.respuesta||'' }); lecPintarMargen(g); lecMargenGuardar(g);
}
async function lecChispa(sel, texto){
  const s=LEC_SES;
  const fuente=`${s.libro?.titulo||''}${sel.ref?', '+sel.ref:''}`;
  texto=texto.trim();
  lecMargenAgregar({ tipo:'chispa', ref:sel.ref, cita:sel.cita, texto, turnos:[{ rol:'yo', texto }] });
  if(typeof CHISPAS==='undefined') return;
  const row={ texto, fuente:recorte(fuente,200), conexion:null, destino:null, facultad:null, l_id:null, estado:'viva' };
  if(CHISPAS_ESTADO==='demo'){ CHISPAS.unshift({ ...row, id:'demo-'+Date.now(), created_at:new Date().toISOString() }); showToast('Chispa guardada (demo)'); return; }
  const { data, error }=await getDb().from('chispas').insert(row).select('*').single();
  if(error){ showToast('La chispa no se guardó: '+error.message); return; }
  CHISPAS.unshift(data); showToast('Chispa guardada; Watari la conecta después');
  if(typeof watariConectarChispa==='function') watariConectarChispa(data.id);
}
/* paradas: preguntas cortas al pasar por ciertos párrafos, al margen, sin interrumpir */
let lecObs=null;
function lecObservarParadas(){
  lecObs?.disconnect(); const s=LEC_SES; if(!s) return;   // se salió de la sesión antes de que corriera
  const pars=(s.plano?.paradas||[]); if(!pars.length || !('IntersectionObserver' in window)) return;
  setTimeout(()=>{
    if(LEC_SES!==s) return;
    lecObs=new IntersectionObserver(es=>es.forEach(e=>{
      if(!e.isIntersecting || LEC_SES!==s || s.paso!=='lectura') return;
      const ref=e.target.dataset.ref;
      if(e.target.classList.contains('lec-hoja')){ const k=lecPagDe(ref); pars.filter(x=>lecPagDe(x.ref)===k).forEach(p=>lecParadaVer(s,p,ref)); return; }   // en Página, las paradas van por hoja
      const p=pars.find(x=>x.ref===ref); if(p) lecParadaVer(s,p,ref);
      if(primeros.has(ref)){ const k=lecPagDe(ref); pars.filter(x=>lecSoloPagina(x.ref) && lecPagDe(x.ref)===k).forEach(x=>lecParadaVer(s,x,ref)); }   // en Texto, una parada de página va en su primer párrafo
    }),{ rootMargin:'0px 0px -55% 0px' });
    const primeros=new Set(), vistas=new Set();
    document.querySelectorAll('#lec-texto .lec-p').forEach(p=>{ const k=lecPagDe(p.dataset.ref); if(k && !vistas.has(k)){ vistas.add(k); if(pars.some(x=>lecSoloPagina(x.ref) && lecPagDe(x.ref)===k)) primeros.add(p.dataset.ref); } });
    document.querySelectorAll('#lec-texto .lec-p').forEach(p=>{ if(pars.some(x=>x.ref===p.dataset.ref) || primeros.has(p.dataset.ref)) lecObs.observe(p); });
    document.querySelectorAll('#lec-texto .lec-hoja[data-ref]').forEach(h=>{ const k=lecPagDe(h.dataset.ref); if(k && pars.some(x=>lecPagDe(x.ref)===k)) lecObs.observe(h); });
  },400);
}
/* una parada aparece al margen una sola vez; glosa: la referencia donde se muestra (el párrafo o la hoja) */
function lecParadaVer(s, p, glosa){
  if(!s || s.paradasVistas[p.ref]) return;
  s.paradasVistas[p.ref]=true; lecMargenAgregar({ tipo:'parada', ref:glosa||p.ref, turnos:[{ rol:'watari', texto:p.pregunta }] });
}
function lecParadaResponder(uid, b){ const g=lecBuscar(uid), v=(lecInputDe(b)?.value||'').trim(); if(!g) return; g.respondida=true; if(v){ g.turnos.push({ rol:'yo', texto:v }); g.texto=v; } lecPintarMargen(g); lecMargenGuardar(g); }

/* ---------- el cierre: el libro se cierra ---------- */
function lecCierreHtml(){
  const s=LEC_SES;
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('Cierre el libro','guarida')}<span class="ry-small ry-muted">${lecMinLectura()} min leyendo</span></div>
    <p class="ry-body" style="margin:0">Sin mirar el texto. Primero, ¿cuánto cree haber entendido?</p>
    <div class="lec-conf">${[1,2,3,4,5].map(n=>`<button class="btn sm${s.confianza===n?' accent':''}" onclick="lecConfianza(${n},this)">${n}</button>`).join('')}<span class="ry-small ry-muted">1 casi nada · 5 todo</span></div>
    <label class="ry-small ry-muted" for="lec-resumen">Ahora, con sus palabras: qué dice, cómo lo argumenta, qué le parece y qué queda abierto. No tiene que ser bonito.</label>
    <textarea id="lec-resumen" class="form-input form-textarea" rows="7" oninput="LEC_SES.resumen=this.value" placeholder="Escriba o dicte">${esc(s.resumen)}</textarea>
    <div class="ry-row" style="gap:8px">${lecBotonDictar('lec-resumen')}${s.formato==='solo'?`<button class="btn accent" onclick="lecPaso('tarjetas')">Guardar y seguir →</button>`:`<button class="btn accent" onclick="lecCotejar(this)">Cotejar con Watari</button>`}</div>
  </section>`;
}
function lecConfianza(n, b){ const s=LEC_SES; if(!s) return; s.confianza=n; b.parentElement.querySelectorAll('.btn').forEach(x=>x.classList.toggle('accent', x===b)); lecGuardarLocal(); }
async function lecCotejar(b){
  const s=LEC_SES; s.resumen=(document.getElementById('lec-resumen')?.value||s.resumen||'').trim();
  if(!s.confianza){ showToast('Primero marque del 1 al 5 cuánto cree haber entendido'); return; }
  if(s.resumen.length<20){ showToast('Escriba un poco más de lo que sacó en limpio'); return; }
  b.disabled=true; b.textContent='Watari está cotejando…';
  await lecGuardarParcial(); lecGuardarLocal();
  const body={ modo:s.tipo==='frio'?'frio':'cotejar', ...lecCtx(), pregunta:s.plano?.pregunta||'', apuesta:s.apuesta||'', confianza:s.confianza, resumen:s.resumen };
  if(s.tipo==='frio') body.pauta=s.pauta||[];
  const { data, error }=await lecLlamar(body);
  if(error){ if(b.isConnected){ b.disabled=false; b.textContent='Cotejar con Watari'; } showToast(error); return; }
  s.cotejo=data; s.tut={ i:0, items:(data.tutoria||[]).map(q=>({ pregunta:q, respuesta:'', devolucion:'' })) };
  await lecUpd('lector_sesiones',s.id,{ cotejo:data, resumen:s.resumen, confianza:s.confianza });
  if(LEC_SES!==s){ return; }
  if(currentPage!=='lectura'){ s.paso='cotejo'; lecGuardarLocal(); showToast('El cotejo de Watari está listo: vuelva a la sesión'); return; }
  lecPaso('cotejo');
}
function lecCotejoHtml(){
  const s=LEC_SES, c=s.cotejo||{};
  const lista=(arr,k)=>(arr||[]).map(x=>`<p>${esc(x.punto||x)}${x.correccion?` <span class="ry-muted">→ ${esc(x.correccion)}</span>`:''}${x.ref?` <a class="lec-glosa-ref" href="#" data-ref="${esc(x.ref)}" onclick="lecVolverA(this.dataset.ref);return false">${esc(x.ref)}</a>`:''}</p>`).join('')||'<p class="ry-muted">—</p>';
  if(s.tipo==='frio') return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('Resultado de la lectura en frío','guarida')}<span class="ry-small ry-muted">Medida de la casa, no un test oficial</span></div>
    ${c.nivel?`<div class="ry-minis">${ryMini('Comprensión',c.nivel.comprension+'/5')}${ryMini('Estructura',c.nivel.estructura+'/5')}${ryMini('Precisión',c.nivel.precision+'/5')}${ryMini('Su confianza',(s.confianza||'—')+'/5')}</div>`:''}
    <div class="lec-cot"><div><span class="k">Quedó</span>${lista(c.quedo)}</div><div><span class="k">Faltó</span>${lista(c.falto)}</div><div><span class="k">Torcido</span>${lista(c.torcido)}</div></div>
    ${c.nota?`<p class="lec-watari">${RY_LED}${watariMd(c.nota)}</p>`:''}${c.calibracion?`<p class="ry-small ry-soft">${esc(c.calibracion)}</p>`:''}
    <button class="btn accent" style="align-self:flex-start" onclick="lecTerminar(this)">Guardar y terminar</button></section>`;
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('Cotejo con el texto','guarida')}${c.aviso?`<span class="ry-small ry-muted">${esc(c.aviso)}</span>`:''}</div>
    <div class="lec-cot"><div><span class="k">Quedó</span>${lista(c.quedo)}</div><div><span class="k">Faltó</span>${lista(c.falto)}</div><div><span class="k">Torcido</span>${lista(c.torcido)}</div></div>
    ${c.calibracion?`<p class="lec-watari">${RY_LED}${watariMd(c.calibracion)}</p>`:''}
    <div class="ry-row" style="gap:8px">${s.tut.items.length && s.formato==='completa'?`<button class="btn accent" onclick="lecPaso('tutoria')">Tutoría →</button>`:''}<button class="btn${s.tut.items.length && s.formato==='completa'?'':' accent'}" onclick="lecPaso('tarjetas')">Tarjetas →</button></div>
  </section>`;
}
function lecVolverA(ref){ const s=LEC_SES; if(!s) return; s.mirando=ref; go('lectura'); setTimeout(()=>lecIr(ref),80); }
function lecDejarDeMirar(){ const s=LEC_SES; if(!s) return; s.mirando=null; go('lectura'); }

/* ---------- tutoría: una pregunta a la vez ---------- */
function lecTutoriaHtml(){
  const s=LEC_SES, t=s.tut, it=t.items[t.i];
  if(!it) return `<section class="card stack lec-centro">${ryLabel('Tutoría','guarida')}<p class="ry-body" style="margin:0">Terminada.</p><button class="btn accent" style="align-self:flex-start" onclick="lecPaso('tarjetas')">Tarjetas →</button></section>`;
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel(`Tutoría · ${t.i+1} de ${t.items.length}`,'guarida')}</div>
    <p class="lec-watari big">${RY_LED}${watariMd(it.pregunta)}</p>
    ${(it.hist||[]).map(h=>h.rol==='user'?`<div class="lec-turno yo">${watariMd(h.texto)}</div>`:`<p class="lec-watari">${RY_LED}${watariMd(h.texto)}</p>`).join('')}
    ${it.cerrada?`<button class="btn accent" style="align-self:flex-start" onclick="LEC_SES.tut.i++;go('lectura')">${t.i+1<t.items.length?'Siguiente pregunta →':'Terminar la tutoría →'}</button>`
    :`<textarea id="lec-tut" class="form-input form-textarea" rows="5" placeholder="${(it.hist||[]).length?'Su respuesta a la repregunta':'Su respuesta: cite el texto si puede'}"></textarea>
      <div class="ry-row" style="gap:8px">${lecBotonDictar('lec-tut')}<button class="btn accent" onclick="lecTutoriaResponder(this)">Responder</button><button class="btn ghost" onclick="LEC_SES.tut.i++;go('lectura')">${(it.hist||[]).length?'Seguir':'Pasar'}</button></div>`}
  </section>`;
}
async function lecTutoriaResponder(b){
  const s=LEC_SES, it=s.tut.items[s.tut.i], v=(document.getElementById('lec-tut')?.value||'').trim(); if(!v){ showToast('Escriba su respuesta'); return; }
  b.disabled=true; b.textContent='Watari está leyendo…';
  const historia=(it.hist||[]).map(h=>({ rol:h.rol, texto:h.texto }));
  const { data, error }=await lecLlamar({ modo:'tutoria', ...lecCtx(s), pregunta:it.pregunta, respuesta:v, historia });
  if(error){ if(b.isConnected){ b.disabled=false; b.textContent='Responder'; } showToast(error); return; }
  it.hist=[...(it.hist||[]), { rol:'user', texto:v }, { rol:'assistant', texto:data.devolucion||'' }];
  it.respuesta=v; it.devolucion=data.devolucion||''; it.cerrada=data.sigue!==true;
  lecUpd('lector_sesiones',s.id,{ tutoria:s.tut.items }); lecGuardarLocal();
  if(LEC_SES===s && currentPage==='lectura') go('lectura'); else if(LEC_SES===s) showToast('Watari ya revisó su respuesta: vuelva a la sesión');
}

/* ---------- tarjetas: las escribe usted ---------- */
function lecTarjetasHtml(){
  const s=LEC_SES; while(s.tarjetas.length<3) s.tarjetas.push({ ref:'', frente:'', dorso:'' });
  return `<section class="card stack lec-centro">
    <div class="ry-head">${ryLabel('Tres tarjetas','guarida')}<span class="ry-small ry-muted">Vuelven en 1 a 4 días</span></div>
    <p class="ry-small ry-soft" style="margin:0">Una pregunta por tarjeta, de lo que vale la pena recordar. Escribirlas usted es parte del ejercicio.</p>
    ${s.tarjetas.map((k,i)=>`<div class="lec-tarj"><input class="form-input" placeholder="Pregunta" value="${esc(k.frente)}" oninput="LEC_SES.tarjetas[${i}].frente=this.value"><input class="form-input" placeholder="Respuesta" value="${esc(k.dorso)}" oninput="LEC_SES.tarjetas[${i}].dorso=this.value"></div>`).join('')}
    <button class="btn accent" style="align-self:flex-start" onclick="lecTerminar(this)">Guardar y terminar</button>
  </section>`;
}
async function lecTerminar(b){
  const s=LEC_SES; if(!s || s._terminando) return; s._terminando=true;
  if(b){ b.disabled=true; b.textContent='Guardando…'; }
  lecPausarReloj();
  const minL=lecMinLectura(), minT=Math.max(minL, Math.min(Math.round((Date.now()-s.t0)/60000), minL+45));   // tiempo de la sesión, sin contar una pestaña olvidada
  for(const k of s.tarjetas.filter(k=>k.frente.trim() && k.dorso.trim())){
    const row=await lecIns('lector_tarjetas',{ libro_id:s.libro?.id||null, ref:k.ref||null, frente:recorte(k.frente.trim(),300), dorso:recorte(k.dorso.trim(),600), caja:1, proxima:inDia(1) });
    if(row) LEC.tarjetas.push(row);
  }
  s.tarjetas=s.tarjetas.filter(k=>!(k.frente.trim() && k.dorso.trim()));   // las ya guardadas no se repiten si hay que reintentar
  const fin=new Date().toISOString();
  const ok=await lecUpd('lector_sesiones',s.id,{ fin, minutos_lectura:minL, minutos_total:minT, me_fui:s.meFui, apuesta:s.apuesta||null, resumen:s.resumen||null, confianza:s.confianza, cotejo:s.cotejo, recuerdo:s.recuerdo, tutoria:s.tut.items.length?s.tut.items:null, paradas:s.tipo==='frio'?{ texto:s.frioId }:s.paradasVistas });
  if(!ok){ s._terminando=false; if(b?.isConnected){ b.disabled=false; b.textContent='Guardar y terminar'; } showToast('No se pudo cerrar la sesión: revise la señal e intente de nuevo'); return; }
  if(s.tramo?.id) LEC.leidos.add(s.tramo.id);
  s.paso='fin'; s.minL=minL; s.minT=minT; lecGuardarLocal();   // el cierre ya está guardado: el respaldo local se borra
  const ses=LEC.sesiones.find(x=>x.id===s.id); if(ses) Object.assign(ses,{ fin, minutos_lectura:minL, minutos_total:minT, me_fui:s.meFui, resumen:s.resumen, confianza:s.confianza, cotejo:s.cotejo, recuerdo:s.recuerdo });
  /* las horas van al ramo de La U, con su unidad; la unidad queda leída cuando se leyeron todas sus partes */
  const rc=s.tramo?.ramo || s.libro?.ramo, ru=rc && typeof U_IDX!=='undefined' ? U_IDX[rc] : null, un=s.tramo?.unidad ?? null;
  if(ru && typeof uGuardar==='function'){
    if(minT>0) s.minGuardados=await uGuardar({ carrera:ru.cid, ramo:rc, unidad:un, tipo:'estudio', minutos:Math.min(720,minT), detalle:recorte(`Lectura con Watari: ${s.libro.titulo}${s.tramo?' · '+(s.tramo.titulo||lecRango(s.tramo)):''}`,300) });
    if(un!==null && ru.uni?.[un] && typeof uUnidad==='function' && !uUnidad(ru.cid,rc,un).lectura){
      const partes=LEC.tramos.filter(t=>t.libro_id===s.libro.id && t.ramo===rc && t.unidad===un);
      if(partes.length && partes.every(t=>lecLeido(t.id)) && await uGuardar({ carrera:ru.cid, ramo:rc, unidad:un, tipo:'lectura', detalle:'Con Watari' })) s.unidadLeida=un;
    }
  }
  lecObs?.disconnect();
  if(LEC_SES===s && currentPage==='lectura') go('lectura');
}
function lecFinHtml(){
  const s=LEC_SES, d=s.desde, rc=s.tramo?.ramo||s.libro?.ramo, sig=d && U_IDX?.[d.r] ? lecSigueDe(U_IDX[d.r].cid, d.r) : null;
  if(s.tipo==='frio') return `<section class="card stack lec-centro">${ryLabel('Lectura en frío terminada','guarida')}<p class="ry-small ry-soft" style="margin:0">Quedó registrada para comparar la próxima, en 6 a 8 semanas, con otro pasaje.</p><button class="btn accent" style="align-self:flex-start" onclick="LEC_SES=null;go('biblioteca')">Biblioteca</button></section>`;
  return `<section class="card stack lec-centro">
    ${ryLabel('Tramo terminado','guarida')}
    <div class="ry-minis">${ryMini('Leyendo',(s.minL??lecMinLectura())+' min')}${ryMini('Sesión',(s.minT??0)+' min')}${ryMini('Me fui',String(s.meFui))}${ryMini('Margen',String(s.margen.filter(m=>m.tipo!=='me-fui').length))}</div>
    <p class="ry-small ry-soft" style="margin:0">${rc&&s.minGuardados?`Los minutos quedaron en ${esc(rc)}${s.tramo?.unidad!=null?', unidad '+(s.tramo.unidad+1):''}. `:''}${s.unidadLeida!=null?'La unidad quedó leída. ':''}Sus tarjetas vuelven a partir de mañana.</p>
    ${d ? `<div class="ry-row" style="gap:8px">${lecSigueListo(sig)?`${s._siguiendo?`<span class="ry-small">${RY_LED}Abriendo lo que sigue…</span>`:LEC_FOTO?._transcribiendo?`<button class="btn accent" disabled>Seguir: esperando las fotos</button>`:`<button class="btn accent" onclick="lecSeguir()">Seguir: ${esc(lecSigueTitulo(sig))}</button>`}${sig.libro.fuente==='dominio-publico'||s._siguiendo?'':LEC_FOTO?._transcribiendo?`<span class="ry-small">${RY_LED}Watari está pasando ${LEC_FOTO._transcribiendo} ${LEC_FOTO._transcribiendo===1?'página':'páginas'} a texto…</span>`:`<label class="btn"><input type="file" accept="image/*" multiple hidden onchange="lecFotosSiguiente(this.files);this.value=''">Fotografiar lo que sigue</label>`}`:''}<button class="btn" onclick="lecSalir()">Volver al ramo</button></div>`
      : `<div class="ry-row" style="gap:8px">${s.libro?`<button class="btn accent" onclick="lecSalir()">Volver al libro</button>`:''}<button class="btn" onclick="if(lecPdfHay())lecPdfSoltar();LEC_SES=null;go('biblioteca')">Biblioteca</button></div>`}
  </section>`;
}

/* ---------- dictar (castellano de Chile) ---------- */
const LEC_SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
let lecRec=null;
function lecBotonDictar(id){ return LEC_SR ? `<button class="btn sm ghost" id="dic-${id}" onclick="lecDictar('${id}',this)">Dictar</button>` : ''; }
function lecDictar(id, b){
  if(lecRec){ lecRec.stop(); return; }
  const ta=document.getElementById(id); if(!ta || !LEC_SR) return;
  const r=new LEC_SR(); r.lang='es-CL'; r.continuous=true; r.interimResults=false;
  const base=ta.value; let dicho='';
  r.onresult=e=>{ for(let i=e.resultIndex;i<e.results.length;i++) if(e.results[i].isFinal) dicho+=(dicho?' ':'')+e.results[i][0].transcript.trim(); const t=document.getElementById(id); if(!t){ try{ r.stop(); }catch(x){} return; } t.value=(base?base.trimEnd()+' ':'')+dicho; t.dispatchEvent(new Event('input')); };
  r.onerror=e=>{ if(e.error==='not-allowed'||e.error==='service-not-allowed') showToast('Safari no dio permiso para el micrófono'); };
  r.onend=()=>{ lecRec=null; if(b?.isConnected){ b.textContent='Dictar'; b.classList.remove('accent'); } };
  try{ r.start(); lecRec=r; b.textContent='Detener'; b.classList.add('accent'); }catch(e){ showToast('No se pudo dictar'); }
}

/* ---------- fotos de páginas: el texto del libro de papel ---------- */
async function lecFotoBase64(file){
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error('No se pudo leer la foto')); i.src=url; });
    const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',0.85).split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}
function lecBotonFotos(txt='Agregar fotos de páginas'){
  const s=LEC_SES;
  return s?._transcribiendo ? `<span class="ry-small">${RY_LED}Watari está pasando ${s._transcribiendo} ${s._transcribiendo===1?'página':'páginas'} a texto…</span>`
    : `<label class="btn sm"><input type="file" accept="image/*" multiple hidden onchange="lecFotos(this.files);this.value=''">${txt}</label>`;
}
async function lecFotos(files, dest){
  const s=dest||LEC_SES; if(!s || !files?.length || s._transcribiendo || (s.tramo && LEC_TRANSCRIBIENDO.has(s.tramo.id))) return;
  const pintar = dest ? ()=>{ if(currentPage==='lectura' || currentPage==='ramo') rerender(); } : ()=>{ if(LEC_SES===s && currentPage==='lectura') go('lectura'); };
  const lista=[...files].slice(0,6); if(files.length>6) showToast('Van las primeras 6 fotos; después agregue las que siguen');
  if(!s.parrafos.length && s.tramo?.id && s.tramo.origen!=='sin-texto' && !lecDemo()){   // el tramo ya tiene texto guardado: se parte de ahí
    const { data, error }=await getDb().from('lector_tramos').select('parrafos').eq('id',s.tramo.id).single();
    if(error){ showToast('No se pudo leer el texto ya guardado: '+error.message); return; }
    s.parrafos=data?.parrafos||[];
  }
  const ult=s.parrafos.at(-1)?.ref ? String(s.parrafos.at(-1).ref).split('·')[0] : '';
  s._transcribiendo=lista.length; if(s.tramo?.id) LEC_TRANSCRIBIENDO.add(s.tramo.id); pintar();
  try{ await lecFotosYa(s, lista, ult, pintar); } finally { s._transcribiendo=0; if(s.tramo?.id) LEC_TRANSCRIBIENDO.delete(s.tramo.id); pintar(); }
}
async function lecFotosYa(s, lista, ult, pintar){
  const dest = s!==LEC_SES;
  let imagenes; try{ imagenes=await Promise.all(lista.map(async f=>({ media_type:'image/jpeg', data:await lecFotoBase64(f) }))); }catch(e){ showToast(e.message); return; }
  const { data, error }=await lecLlamar({ modo:'transcribir', ...lecCtx(s), imagenes, ref_sistema:s.libro?.ref_sistema||'pagina', pista_ref:ult||s.tramo?.desde||'', continua:!!ult });
  if(error){ showToast(error); return; }
  const nuevos=lecRefsUnicos((data.parrafos||[]).filter(p=>p && typeof p.texto==='string' && p.texto.trim()).map(p=>({ ref:recorte(String(p.ref||'').replace(/·/g,''),20), texto:p.texto.trim() })), s.parrafos);
  if(!nuevos.length){ showToast('Watari no encontró texto en las fotos'); return; }
  const todos=[...s.parrafos, ...nuevos], largo=todos.reduce((a,p)=>a+p.texto.length,0);
  if(todos.length>200 || largo>150000){ showToast('El tramo quedaría demasiado largo para Watari: haga un tramo nuevo para estas páginas'); return; }
  if(!await lecUpd('lector_tramos',s.tramo.id,{ parrafos:todos, origen:'foto' })){ showToast('El texto de las fotos no se guardó: intente de nuevo'); return; }
  s.parrafos=todos; s.tramo.origen='foto'; if(dest && lecDemo()) s.tramo.parrafos=todos;
  if(!dest && lecVistaDe(s)==='papel' && lecVistas(s)?.includes('texto')) s.vista='texto';   // pidió el texto: que se vea (aunque el libro recuerde Papel)
  const dudas=(data.dudas||[]).length;
  showToast(`${nuevos.length} párrafos ${dest?'listos para la próxima lectura':'en pantalla'}${dudas?` · ${dudas} palabras dudosas marcadas`:''}. Las fotos no se guardaron.`);
}

/* ---------- lectura en frío ---------- */
async function lecFrio(){
  if(!lecPuede()) return;
  const hechas=LEC.sesiones.filter(s=>s.tipo==='frio' && s.fin).length, id=LEC_FRIO[hechas % LEC_FRIO.length];
  if(LEC_SES){ showToast('Hay una sesión abierta: termínela o sálgase primero'); go('lectura'); return; }
  let t; try{ t=await lecTexto(id); }catch(e){ showToast(e.message); return; }
  LEC_SEL=null; LEC_ESCRIBE=null;
  const row=await lecIns('lector_sesiones',{ libro_id:null, tramo_id:null, tipo:'frio', formato:'solo', dia:inDia(), inicio:new Date().toISOString(), paradas:{ texto:id } });
  if(!row) return; LEC.sesiones.unshift(row);
  LEC_SES={ id:row.id, tipo:'frio', formato:'completa', frioId:id, libro:{ titulo:t.titulo, autor:t.autor, traduccion:t.traduccion||'' }, tramo:{ titulo:t.titulo, desde:'', hasta:'' }, parrafos:lecRefsUnicos(t.parrafos), pauta:t.pauta||[],
    paso:'lectura', t0:Date.now(), msLectura:0, tLect:null, meFui:0, margen:[], paradasVistas:{}, plano:null, apuesta:'', confianza:null, resumen:'', cotejo:null, recuerdo:null, tut:{ i:0, items:[] }, tarjetas:[], desde:null };
  const miga=lecNav(null,'lectura'); NAV_META.lectura.crumb=miga+' · Lectura en frío';
  showToast('Lea como leería solo, sin ayuda. Al terminar, cierre y cuente lo que entendió.');
  lecEmpezarLectura();
}

/* ---------- repaso de tarjetas ---------- */
function lecRepasar(libroId=null){ const hoy=inDia(); LEC_REP={ pagina:currentPage, libro:libroId, cola:LEC.tarjetas.filter(k=>k.proxima<=hoy && (!libroId || k.libro_id===libroId)).sort((a,b)=>a.proxima<b.proxima?-1:1), i:0, ver:false }; rerender(); }
function lecRepasoHtml(){
  const R=LEC_REP, k=R.cola[R.i];
  const area=R.pagina==='ramo'?'u':'guarida';
  if(!k) return `<section class="card stack" style="margin-bottom:var(--gap)">${ryLabel('Repaso de hoy',area)}<p class="ry-body" style="margin:0">Listo por hoy.</p><button class="btn" style="align-self:flex-start" onclick="LEC_REP=null;rerender()">Cerrar</button></section>`;
  const b=lecLibro(k.libro_id);
  return `<section class="card featured stack lec-rep" style="margin-bottom:var(--gap)">
    <div class="ry-head">${ryLabel(`Repaso · ${R.i+1} de ${R.cola.length}`,area)}<span class="ry-small ry-muted">${esc([b?.titulo,k.ref].filter(Boolean).join(' · '))}</span></div>
    <p class="ry-headline ry-ink" style="margin:0">${esc(k.frente)}</p>
    ${R.ver?`<p class="ry-body" style="margin:0">${esc(k.dorso)}</p><div class="ry-row" style="gap:8px"><button class="btn sm" onclick="lecTarjetaNota(0)">Otra vez</button><button class="btn sm" onclick="lecTarjetaNota(1)">Difícil</button><button class="btn sm accent" onclick="lecTarjetaNota(2)">Bien</button><button class="btn sm" onclick="lecTarjetaNota(3)">Fácil</button></div>`
      :`<div class="ry-row" style="gap:8px"><button class="btn accent" onclick="LEC_REP.ver=true;rerender()">Ver la respuesta</button><button class="btn ghost" onclick="LEC_REP=null;rerender()">Después</button></div>`}
  </section>`;
}
async function lecTarjetaNota(nota){
  const R=LEC_REP, k=R.cola[R.i]; if(!k) return;
  const IV=[0,1,2,4,8,16,32];
  const caja = nota===0 ? 1 : nota===1 ? Math.max(1,k.caja||1) : Math.min(6,(k.caja||1)+(nota===3?2:1));
  const cambios={ caja, proxima:inDia(nota===0?0:nota===1?1:IV[caja]), vistas:(k.vistas||0)+1, aciertos:(k.aciertos||0)+(nota>=2?1:0), updated_at:new Date().toISOString() };
  Object.assign(k,cambios); lecUpd('lector_tarjetas',k.id,cambios);
  if(nota===0) R.cola.push(k);
  R.i++; R.ver=false; rerender();
}

/* ---------- La U: el libro dentro de cada ramo ----------
   Cada ramo muestra su libro de la malla y lo que sigue, y se lee sin salir del ramo.
   Un libro es una sola fila aunque sirva a varios ramos (Spivak, Aldwell, Karpinski…);
   cada tramo sabe de qué ramo y de qué unidad es (migración 010). Al terminar, los minutos
   van al ramo con su unidad, y la unidad queda leída cuando se leyeron todos sus tramos. */
const LEC_FICHAS = {   // la edición exacta que pide la malla, para que el PDF y el papel calcen
  hebborn:       { titulo:'Mechanics 1, 2 y 3', autor:'J. Hebborn y J. Littlewood', ed:'Heinemann, 2000' },
  'attwood-pure':{ titulo:'Pure Mathematics Year 1/AS y Year 2', autor:'G. Attwood y otros', ed:'Pearson Edexcel, 2017' },
  'attwood-core':{ titulo:'Core Pure Mathematics Book 1/AS', autor:'G. Attwood y otros', ed:'Pearson Edexcel Further Mathematics, 2017' },
  'tong-dyn':    { titulo:'Lectures on Dynamics and Relativity', autor:'David Tong', ed:'apuntes de Cambridge, davidtong.org' },
  velleman:      { titulo:'How to Prove It', autor:'Daniel J. Velleman', ed:'Cambridge University Press, 3.ª ed., 2019' },
  beardon:       { titulo:'Algebra and Geometry', autor:'Alan F. Beardon', ed:'Cambridge University Press, 2005' },
  strang:        { titulo:'Introduction to Linear Algebra', autor:'Gilbert Strang', ed:'Wellesley-Cambridge Press, 6.ª ed., 2023' },
  spivak:        { titulo:'Calculus', autor:'Michael Spivak', ed:'Publish or Perish, 4.ª ed., 2008' },
  boyce:         { titulo:'Elementary Differential Equations and Boundary Value Problems', autor:'W. E. Boyce, R. C. DiPrima y D. B. Meade', ed:'Wiley, 12.ª ed., 2021' },
  grimmett:      { titulo:'Probability: An Introduction', autor:'G. Grimmett y D. Welsh', ed:'Oxford University Press, 2.ª ed., 2014' },
  'tong-vc':     { titulo:'Lectures on Vector Calculus', autor:'David Tong', ed:'apuntes de Cambridge, davidtong.org' },
  axler:         { titulo:'Linear Algebra Done Right', autor:'Sheldon Axler', ed:'Springer, 4.ª ed., 2024' },
  blitzstein:    { titulo:'Introduction to Probability', autor:'Joseph K. Blitzstein y Jessica Hwang', ed:'CRC Press, 2.ª ed., 2019' },
  'platon-eu':   { titulo:'Apología, Critón, Eutifrón y Menón', autor:'Platón', trad:'Alejandro G. Vigo y Alfonso Gómez-Lobo', ed:'Editorial Universitaria, Los Clásicos', ref:'stephanus' },
  russell:       { titulo:'Los problemas de la filosofía', autor:'Bertrand Russell', trad:'Joaquín Xirau', ed:'Labor' },
  forallx:       { titulo:'forallx: Cambridge', autor:'Tim Button', ed:'CC BY 4.0, con cuadernillo de soluciones' },
  hume:          { titulo:'Investigación sobre el conocimiento humano', autor:'David Hume', trad:'Jaime de Salas Ortueta', ed:'Alianza, 3.ª ed., 2015', ref:'seccion' },
  mill:          { titulo:'El utilitarismo · El sometimiento de la mujer · Sobre la libertad', autor:'J. S. Mill', ed:'Alianza' },
  republica:     { titulo:'República', autor:'Platón', trad:'Conrado Eggers Lan', ed:'Biblioteca Clásica Gredos, Diálogos IV', ref:'stephanus' },
  analectas:     { titulo:'Analects', autor:'Confucio', trad:'Edward Slingerland', ed:'Hackett, 2003' },
  upanisads:     { titulo:'Upaniṣads', autor:'Patrick Olivelle', ed:"Oxford World's Classics, 1996" },
  karpinski:     { titulo:'Manual for Ear Training and Sight Singing', autor:'Gary S. Karpinski', ed:'W. W. Norton, 2.ª ed., 2017, con la Anthology for Sight Singing' },
  henle:         { titulo:'Ediciones Urtext (según la obra)', autor:'G. Henle Verlag', ed:'con el nivel de dificultad Henle' },
  'henle-rep':   { titulo:'Repertorio Urtext: Bach, Mozart, Schumann y Chopin', autor:'G. Henle Verlag', ed:'HN 589, HN 1 y 2, HN 44 y otros' },
  gould:         { titulo:'Behind Bars', autor:'Elaine Gould', ed:'Faber Music' },
  aldwell:       { titulo:'Harmony and Voice Leading', autor:'E. Aldwell, C. Schachter y A. Cadwallader', ed:'Cengage, 5.ª ed., 2019' },
  johansen:      { titulo:'Harmony at the Piano', autor:'Ken Johansen', ed:'Routledge, 2024' },
  levine:        { titulo:'The Jazz Piano Book', autor:'Mark Levine', ed:'Sher Music' },
  fux:           { titulo:'The Study of Counterpoint', autor:'J. J. Fux', trad:'Alfred Mann', ed:'W. W. Norton' },
  caplin:        { titulo:'Analyzing Classical Form', autor:'William E. Caplin', ed:'Oxford University Press, 2013' },
  berklee:       { titulo:'The Berklee Book of Jazz Harmony', autor:'J. Mulholland y T. Hojnacki', ed:'Berklee Press' },
  pattison:      { titulo:'Writing Better Lyrics', autor:'Pat Pattison', ed:"Writer's Digest Books, 2.ª ed." },
  burkholder:    { titulo:'A History of Western Music', autor:'J. P. Burkholder, D. J. Grout y C. V. Palisca', ed:'W. W. Norton, 10.ª ed., 2019' },
  cueca:         { titulo:'Chilena o cueca tradicional', autor:'S. Claro Valdés, C. Peña y M. I. Quevedo', ed:'Ediciones UC, 1994' },
  // Parte IB en adelante (2-dic-2026): solo con lo que dice la malla
  'tong-qm':     { titulo:'Quantum Mechanics', autor:'David Tong', ed:'Lectures on Theoretical Physics, vol. 3, Cambridge University Press, 2025' },
  'tong-em':     { titulo:'Electromagnetism', autor:'David Tong', ed:'Lectures on Theoretical Physics, vol. 2, Cambridge University Press, 2025' },
  burkill2:      { titulo:'A Second Course in Mathematical Analysis', autor:'J. C. Burkill y H. Burkill', ed:'Cambridge University Press, 2002' },
  artin:         { titulo:'Algebra', autor:'M. Artin', ed:'Pearson, 2.ª ed., 2010' },
  munkres:       { titulo:'Topology', autor:'J. R. Munkres', ed:'Prentice Hall, 2.ª ed., 2000' },
  priestley:     { titulo:'Introduction to Complex Analysis', autor:'H. A. Priestley', ed:'Oxford University Press, 2003' },
  wilson:        { titulo:'Curved Spaces', autor:'P. M. H. Wilson', ed:'Cambridge University Press, 2007' },
  riley:         { titulo:'Mathematical Methods for Physics and Engineering', autor:'K. F. Riley, M. P. Hobson y S. J. Bence', ed:'Cambridge University Press, 3.ª ed., 2006' },
  gelfand:       { titulo:'Calculus of Variations', autor:'I. M. Gelfand y S. V. Fomin', ed:'Dover, 2000' },
  norris:        { titulo:'Markov Chains', autor:'J. R. Norris', ed:'Cambridge University Press, 1997' },
  casella:       { titulo:'Statistical Inference', autor:'G. Casella y R. L. Berger', ed:'Duxbury, 2.ª ed., 2001 (reed. Chapman & Hall/CRC, 2024)' },
  'tong-cd':     { titulo:'Lectures on Classical Dynamics', autor:'David Tong', ed:'apuntes de Cambridge, davidtong.org' },
  stewart:       { titulo:'Galois Theory', autor:'I. Stewart', ed:'Chapman & Hall/CRC, 5.ª ed., 2022' },
  sakurai:       { titulo:'Modern Quantum Mechanics', autor:'J. J. Sakurai y J. Napolitano', ed:'Cambridge University Press, 3.ª ed., 2020' },
  bollobas:      { titulo:'Linear Analysis', autor:'B. Bollobás', ed:'Cambridge University Press, 2.ª ed., 1999' },
  zangwill:      { titulo:'Modern Electrodynamics', autor:'A. Zangwill', ed:'Cambridge University Press, 2012' },
  williams:      { titulo:'Probability with Martingales', autor:'D. Williams', ed:'Cambridge University Press, 1991' },
  'tong-ss':     { titulo:'Lectures on Solid State Physics', autor:'David Tong', ed:'apuntes de Cambridge, davidtong.org' },
  hatcher:       { titulo:'Algebraic Topology', autor:'A. Hatcher', ed:'Cambridge University Press, 2001' },
  'tong-sp':     { titulo:'Lectures on Statistical Physics', autor:'David Tong', ed:'apuntes de Cambridge, davidtong.org' },
  docarmo:       { titulo:'Differential Geometry of Curves and Surfaces', autor:'M. do Carmo', ed:'Dover, 2.ª ed. revisada, 2016' },
  rindler:       { titulo:'Relativity: Special, General and Cosmological', autor:'W. Rindler', ed:'Oxford University Press, 2.ª ed., 2006' },
  frege:         { titulo:'The Frege Reader', autor:'Gottlob Frege', ed:'ed. Michael Beaney, Blackwell, 1997' },
  descartes:     { titulo:'Meditaciones metafísicas con objeciones y respuestas', autor:'René Descartes', trad:'Vidal Peña', ed:'KRK Ediciones (antes Alfaguara, 1977)' },
  hyman:         { titulo:'Philosophy in the Middle Ages', autor:'A. Hyman, J. J. Walsh y T. Williams (eds.)', ed:'Hackett, 3.ª ed., 2010' },
  nagarjuna:     { titulo:"Nāgārjuna's Middle Way", autor:'Mark Siderits y Shōryū Katsura', ed:'Wisdom Publications, 2013 (Mūlamadhyamakakārikā)' },
  zhuxi:         { titulo:'Reflections on Things at Hand', autor:'Zhu Xi y Lü Zuqian', trad:'Wing-tsit Chan', ed:'Columbia University Press, 1967' },
  kuhn:          { titulo:'La estructura de las revoluciones científicas', autor:'Thomas S. Kuhn', trad:'Carlos Solís Santos', ed:'Fondo de Cultura Económica, Breviarios 213, 4.ª ed.' },
  kant:          { titulo:'Crítica de la razón pura', autor:'Immanuel Kant', trad:'Mario Caimi', ed:'FCE / UAM / UNAM, 2009 (2.ª reimpr. corregida, 2018)' },
  hegel:         { titulo:'Fenomenología del espíritu', autor:'G. W. F. Hegel', trad:'Antonio Gómez Ramos', ed:'Abada / UAM Ediciones, 2010, edición bilingüe' },
  leonportilla:  { titulo:'La filosofía náhuatl estudiada en sus fuentes', autor:'Miguel León-Portilla', ed:'UNAM, 11.ª ed., 2017' },
  wiredu:        { titulo:'Philosophy and an African Culture', autor:'Kwasi Wiredu', ed:'Cambridge University Press, 1980' },
  aquino:        { titulo:'Suma de teología', autor:'Tomás de Aquino', ed:'BAC Maior, 5 vols.' },
  'russell-imp': { titulo:'Introduction to Mathematical Philosophy', autor:'Bertrand Russell', ed:'Routledge Classics' },
  leibniz:       { titulo:'Correspondence', autor:'G. W. Leibniz y Samuel Clarke', ed:'ed. Roger Ariew, Hackett, 2000' },
  'hume-gusto':  { titulo:'Of the Standard of Taste', autor:'David Hume', ed:'en Essays, Moral, Political, and Literary, ed. Eugene F. Miller, Liberty Fund, 1987' },
  'sep-comp':    { titulo:'Comparative Philosophy: Chinese and Western', autor:'Stanford Encyclopedia of Philosophy', ed:'revisada el 5 de septiembre de 2024' },
  aural:         { titulo:'Aural Skills in Context', autor:'Evan Jones, Matthew Shaftel y Juan Chattah', ed:'Oxford University Press, 2014' },
  'henle-201':   { titulo:'Repertorio Urtext: Bach, Mozart, Chopin y Liszt', autor:'G. Henle Verlag', ed:'HN 589, HN 1 y 2, HN 185, HN 465' },
  fenaroli:      { titulo:'Metodo per bene accompagnare (partimenti)', autor:'Fedele Fenaroli', ed:'ed. crítica de Ewald Demeyere, Real Conservatorio de Amberes, 2021' },
  doezema:       { titulo:'Berklee Arranging 1 and 2 Workbooks', autor:'Bob Doezema', ed:'' },
  perricone:     { titulo:'Great Songwriting Techniques', autor:'Jack Perricone', ed:'Oxford University Press' },
  cardoso:       { titulo:'Ritmos y formas musicales de Argentina, Paraguay y Uruguay', autor:'Jorge Cardoso', ed:'Editorial Universitaria, Universidad Nacional de Misiones, 2006' },
  mauleon:       { titulo:'Salsa Guidebook for Piano & Ensemble', autor:'Rebeca Mauleón', ed:'Sher Music' },
  'henle-301':   { titulo:'Repertorio Urtext: Bach, Beethoven, Mozart y Schubert', autor:'G. Henle Verlag', ed:'HN 14, HN 32, HN 2, HN 4' },
  morris:        { titulo:'Preparatory Exercises in Score Reading', autor:'R. O. Morris y Howard Ferguson', ed:'' },
  olmstead:      { titulo:'Solo Jazz Piano: The Linear Approach', autor:'Neil Olmstead', ed:'Berklee Press, 2.ª ed., 2013' },
  gauldin:       { titulo:'A Practical Approach to 18th-Century Counterpoint', autor:'Robert Gauldin', ed:'Waveland Press' },
  beach:         { titulo:'Schenkerian Analysis: Perspectives on Phrase Rhythm, Motive and Form', autor:'David Beach', ed:'2.ª ed.' },
  adler:         { titulo:'The Study of Orchestration', autor:'Samuel Adler', ed:'W. W. Norton, 4.ª ed., 2016' },
  felts:         { titulo:'Reharmonization Techniques', autor:'Randy Felts', ed:'Berklee Press' },
  sharon:        { titulo:'A Cappella Arranging', autor:'Deke Sharon y Dylan Bell', ed:'Hal Leonard Books' },
  temperley:     { titulo:'The Musical Language of Rock', autor:'David Temperley', ed:'Oxford University Press' },
  cook:          { titulo:'Analysis through Composition', autor:'Nicholas Cook', ed:'Oxford University Press, 1996' },
  gioia:         { titulo:'The History of Jazz', autor:'Ted Gioia', ed:'Oxford University Press, 3.ª ed.' },
  faria:         { titulo:'Inside the Brazilian Rhythm Section', autor:'Nelson Faria y Cliff Korman', ed:'Sher Music' },
  locke:         { titulo:'Yewevu in the Metric Matrix', autor:'David Locke', ed:'Music Theory Online 16.4, 2010' },
  rogers:        { titulo:'Teaching Approaches in Music Theory', autor:'Michael R. Rogers', ed:'Southern Illinois University Press, 2.ª ed.' },
  edlund:        { titulo:'Modus Novus: Studies in Reading Atonal Melodies', autor:'Lars Edlund', ed:'Chester Music' },
  'henle-401':   { titulo:'Repertorio Urtext: Bach, Beethoven y Chopin', autor:'G. Henle Verlag', ed:'HN 14 y 16, HN 32 y 34, HN 124' },
  straus:        { titulo:'Introduction to Post-Tonal Theory', autor:'Joseph Straus', ed:'W. W. Norton, 4.ª ed., 2016' },
  sebesky:       { titulo:'The Contemporary Arranger', autor:'Don Sebesky', ed:'Alfred' },
  belkin:        { titulo:'Musical Composition: Craft and Art', autor:'Alan Belkin', ed:'Yale University Press' },
  gonzalez:      { titulo:'Historia social de la música popular en Chile, 1890-1950', autor:'Juan Pablo González y Claudio Rolle', ed:'Ediciones UC' },
  nelson:        { titulo:'Solkattu Manual', autor:'David P. Nelson', ed:'Wesleyan University Press' },
  farraj:        { titulo:'Inside Arabic Music', autor:'Johnny Farraj y Sami Abu Shumays', ed:'Oxford University Press, 2019' },
};
const LEC_RAMO_FICHA = {
  FIS001:'hebborn', MAT001:'attwood-pure', MAT002:'attwood-pure', MAT003:'attwood-core', FIS101:'tong-dyn', MAT101:'velleman', MAT102:'beardon',
  MAT103:'strang', MAT104:'spivak', MAT105:'boyce', MAT106:'grimmett', MAT107:'tong-vc', MAT201:'axler',
  FIL001:'platon-eu', FIL002:'russell', FIL101:'forallx', FIL102:'hume', FIL103:'mill', FIL104:'republica', FIL105:'analectas', FIL106:'upanisads',
  MUS001:'karpinski', MUS101:'karpinski', PNO001:'henle', PNO101:'henle-rep', MUS002:'gould', MUS003:'aldwell', MUS111:'aldwell', MUS211:'aldwell',
  MUS102:'johansen', PNO102:'levine', PNO202:'levine', PNO402:'levine', MUS112:'fux', MUS212:'fux', MUS113:'caplin',
  MUS121:'berklee', MUS122:'berklee', MUS221:'berklee', MUS222:'berklee', MUS131:'pattison', MUS141:'burkholder', MUS241:'burkholder', MUS151:'cueca',
  FIS201:'tong-qm', FIS202:'tong-em', MAT202:'burkill2', MAT203:'artin', MAT204:'munkres', MAT205:'priestley', MAT206:'wilson', MAT207:'riley', MAT208:'gelfand', MAT209:'norris', MAT210:'casella',
  FIS301:'tong-cd', MAT301:'stewart', FIS302:'sakurai', MAT302:'bollobas', FIS303:'zangwill', MAT303:'williams', FIS304:'tong-ss', MAT304:'hatcher', FIS305:'tong-sp', MAT305:'docarmo', FIS306:'rindler',
  FIL201:'frege', FIL202:'descartes', FIL305:'descartes', FIL203:'hyman', FIL204:'nagarjuna', FIL402:'nagarjuna', FIL205:'zhuxi', FIL206:'kuhn', FIL301:'kant', FIL302:'hegel', FIL401:'hegel',
  FIL303:'leonportilla', FIL304:'wiredu', FIL306:'aquino', FIL356:'russell-imp', FIL357:'leibniz', FIL358:'hume-gusto', FIL390:'sep-comp', FIL403:'sep-comp', FIL404:null,
  MUS201:'aural', MUS301:'aural', PNO201:'henle-201', MUS202:'fenaroli', MUS213:'caplin', MUS223:'doezema', MUS231:'perricone', MUS251:'cardoso', MUS252:'mauleon', PNO301:'henle-301',
  MUS302:'morris', MUS402:'morris', PNO302:'olmstead', MUS311:'gauldin', MUS312:'beach', MUS313:'adler', MUS411:'adler', MUS321:'felts', MUS322:'sharon', MUS323:'temperley', MUS331:'cook',
  MUS341:'gioia', MUS351:'faria', MUS352:'locke', MUS361:'rogers', MUS461:'rogers', MUS401:'edlund', PNO401:'henle-401', MUS412:'straus', MUS421:'sebesky', MUS431:'belkin', MUS432:'gould',
  MUS441:'gonzalez', MUS451:'nelson', MUS452:'farraj',
};
const LEC_AUTOR_FICHA = { Velleman:'velleman', Spivak:'spivak', Strang:'strang', Axler:'axler', Blitzstein:'blitzstein' };   // el libro que cita cada unidad escrita
let LEC_DESDE = null;   // el ramo desde el que se abrió el libro: { c, r, u }
let LEC_FOTO = null;    // fotos para lo que sigue, fuera de una sesión

const lecNorm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const lecApellido = a => { const p=String(a||'').replace(/\([^)]*\)/g,'').split(/,| y | and |;|\//)[0].trim().split(/\s+/); return lecNorm(p[p.length-1]||''); };
/* el mismo libro aunque se haya agregado desde otro ramo o con el título largo de antes */
const lecTituloCorto = t => String(t||'').split(/\.\s/)[0];   // "Calculus. Publish or Perish, 4.ª ed." → "Calculus"
const LEC_TRANSCRIBIENDO = new Set();   // tramos cuyas fotos Watari está pasando a texto
/* el mismo libro aunque sirva a varios ramos: por su ficha; los agregados a mano, por título y autor */
function lecMismoTitulo(b, fx){
  const a=lecNorm(lecTituloCorto(b.titulo)), c=lecNorm(lecTituloCorto(fx.titulo)); if(!a || !c) return false;
  const sa=lecApellido(b.autor), sb=lecApellido(fx.autor);
  if(sa && sb) return sa===sb && (a===c || a.startsWith(c+' ') || c.startsWith(a+' '));
  return a===c;
}
function lecBuscarLibro(fx){
  if(!fx) return null;
  if(fx.id){ const b=LEC.libros.find(b=>b.ficha===fx.id); if(b) return b; }
  return LEC.libros.find(b=>!b.texto_id && (!b.ficha || !fx.id) && lecMismoTitulo(b,fx))||null;
}
/* la ficha de cualquier texto de un ramo: la principal, una conocida (Spivak de consulta en MAT001) o la de la malla, sin la editorial */
function lecFichaDeObra(obra){
  const o=lecNorm(obra); let mejor=null;
  for(const [id,f] of Object.entries(LEC_FICHAS)){ const t=lecNorm(f.titulo), a=lecApellido(f.autor); if(t && a && o.includes(t) && o.includes(a) && (!mejor || t.length>mejor.t)) mejor={ id, t:t.length }; }
  return mejor ? { id:mejor.id, ...LEC_FICHAS[mejor.id] } : null;
}
function lecFichaDeTexto(cod, i){
  const t=U_IDX?.[cod]?.textos?.[i]; if(!t) return null;
  if(i===0 && LEC_RAMO_FICHA[cod]) return lecFichaRamo(cod);
  const fx=lecFichaDeObra(t.obra); if(fx) return { ...fx, url:t.url||'' };
  const o=lecDeObra(t.obra); return { id:null, titulo:lecTituloCorto(o.titulo), autor:o.autor, ed:'', url:t.url||'' };
}
const lecFilaLibro = (fx, cod, cid, fuente) => ({ titulo:recorte(fx.titulo,160), autor:fx.autor?recorte(fx.autor,160):null, traduccion:fx.trad?recorte(fx.trad,160):null, ramo:cod, carrera:cid, fuente, ref_sistema:fx.ref||'pagina', ficha:fx.id||null });
const lecPuente = cod => cod==='FIL001' ? LEC.libros.find(b=>b.texto_id==='apologia-azcarate')||null : null;   // la Apología de Azcárate, mientras llega la de Vigo
function lecFichaRamo(cod){
  const r=U_IDX?.[cod], t=r?.textos?.[0], id=LEC_RAMO_FICHA[cod];
  if(cod in LEC_RAMO_FICHA && !id) return null;   // sin libro fijo: la lista se arma al elegir el tema
  if(id) return { id, ...LEC_FICHAS[id], url:t?.url||'' };
  if(!t) return null;
  const { titulo, autor }=lecDeObra(t.obra); return { id:null, titulo:lecTituloCorto(titulo), autor, ed:'', url:t.url||'' };
}
function lecFichaUnidad(r, u){
  const ap=(String(r?.uni?.[u]?.lect||'').match(/^([A-ZÁÉÍÓÚ][\wáéíóúñ-]+)/)||[])[1], id=LEC_AUTOR_FICHA[ap];
  if(!id) return lecFichaRamo(r.cod);
  return { id, ...LEC_FICHAS[id], url:(r.textos.find(t=>t.obra.includes(ap))||{}).url||'' };
}
const lecRamosDe = b => [...new Set([b.ramo, ...lecTramosDe(b.id).map(t=>t.ramo)].filter(Boolean))];
const lecTramosRamo = (libroId, cod) => { const b=lecLibro(libroId); return lecTramosDe(libroId).filter(t=>t.ramo===cod || (!t.ramo && b?.ramo===cod)); };
const lecDesdeVer = () => (typeof U_VER!=='undefined' && U_VER) ? { c:U_VER.c, r:U_VER.r, u:U_VER.u } : null;
function lecDesdeActual(cod){
  if(currentPage==='ramo' && U_VER?.r===cod) return lecDesdeVer();
  if(LEC_SES?.desde?.r===cod) return LEC_SES.desde;
  return { c:U_IDX[cod].cid, r:cod, u:null };
}
/* del texto de la unidad, la referencia: "Spivak, cap. 5 (Limits)." → "cap. 5" */
const lecRefDeLect = l => recorte(String(l||'').split(/\.\s+Apoyo:/)[0].replace(/^[^,]+,\s*/,'').replace(/\s*\([^)]*\)/g,'').replace(/\.\s*$/,'').trim(), 60) || null;

/* el menú y la miga: el libro y la lectura cuelgan del ramo o de la Biblioteca, según de dónde vengas */
function lecNav(desde, cual){
  const ok = desde && typeof CARRERAS!=='undefined' && CARRERAS[desde.c] && NAV_META.ramo;
  const base = ok ? { ...NAV_META.ramo } : { ...NAV_META.biblioteca, parent:'biblioteca' };
  const miga = ok ? `La U · ${CARRERAS[desde.c].nombre} · ${desde.r}${desde.u!=null?' · Unidad '+(desde.u+1):''}` : (NAV_META.biblioteca?.crumb||'Biblioteca');
  if(cual!=='lectura') NAV_META.libro = { ...base, label:'Libro', crumb:miga+' · Libro' };
  if(cual!=='libro') NAV_META.lectura = { ...base, label:'Lectura', crumb:miga+' · Lectura' };
  return miga;
}
function lecVolverRamo(d){
  if(!d || typeof uAbrir!=='function' || !U_IDX?.[d.r]){ go('biblioteca'); return; }
  if(U_VER && U_VER.c===d.c && U_VER.r===d.r && U_VER.u===d.u) go('ramo');   // así no se pierde un quiz a medias
  else uAbrir(d.c, d.r, d.u);
}
function lecVolver(){ if(LEC_DESDE) lecVolverRamo(LEC_DESDE); else go('biblioteca'); }

/* qué toca en un ramo: la unidad que sigue (o el tramo que sigue, si el ramo no tiene unidades escritas) */
function lecSigueDe(cid, cod){
  const r=U_IDX?.[cod]; if(!r) return null;
  if(r.uni?.length){
    const u=r.uni.findIndex((_,i)=>!uUnidad(cid,cod,i).lectura);
    if(u<0){ const fx=lecFichaUnidad(r, r.uni.length-1); return { fin:true, u:null, fx, libro:lecBuscarLibro(fx) }; }
    const fx=lecFichaUnidad(r,u), libro=lecBuscarLibro(fx);
    const partes=libro ? lecTramosRamo(libro.id,cod).filter(t=>t.unidad===u) : [];
    return { u, fx, libro, partes, tramo:partes.find(t=>!lecLeido(t.id))||null };
  }
  const fx=lecFichaRamo(cod); if(!fx) return null;
  const libro=lecBuscarLibro(fx) || lecPuente(cod);
  const todos=libro ? lecTramosRamo(libro.id,cod) : [];
  return { u:null, fx, libro, todos, tramo:todos.find(t=>!lecLeido(t.id))||null };
}
const lecSigueListo = s => !!(s?.libro && (s.u!=null ? (s.tramo || !s.partes.length) : s.tramo));
const lecSigueTitulo = s => s.u!=null ? `Unidad ${s.u+1}${s.partes.length>1&&s.tramo?` · parte ${s.partes.indexOf(s.tramo)+1} de ${s.partes.length}`:''}` : (s.tramo?.titulo || lecRango(s.tramo) || 'el tramo que sigue');

/* ¿cómo tienes el libro? — la primera vez en el ramo */
async function lecTengo(cod, u, fuente){
  if(!lecPuede() || lecTengo._ya) return;
  const r=U_IDX?.[cod]; if(!r) return;
  const fx = u!=null && r.uni?.[u] ? lecFichaUnidad(r,u) : lecFichaRamo(cod); if(!fx) return;
  if(lecBuscarLibro(fx)){ rerender(); return; }
  lecTengo._ya=true;
  try{
    const libro=await lecIns('lector_libros', lecFilaLibro(fx, cod, r.cid, fuente==='digital'?'digital':'papel'));
    if(libro){ LEC.libros.push(libro); showToast(`${recorte(fx.titulo,40)}: ${fuente==='digital'?'en PDF':'en papel'}`); rerender(); }
  } finally { lecTengo._ya=false; }
}
async function lecCambiarFuente(id){
  const b=lecLibro(id); if(!b || b.fuente==='dominio-publico') return;
  const f=b.fuente==='papel'?'digital':'papel';
  if(await lecUpd('lector_libros',id,{ fuente:f })){ b.fuente=f; rerender(); }
}
/* el tramo de una unidad: se crea solo la primera vez, con la referencia que cita la unidad */
async function lecTramoUnidad(cod, u){
  const r=U_IDX?.[cod], un=r?.uni?.[u]; if(!un) return null;
  const fx=lecFichaUnidad(r,u), libro=lecBuscarLibro(fx); if(!libro) return null;
  const partes=lecTramosRamo(libro.id,cod).filter(t=>t.unidad===u);
  if(partes.length) return partes.find(t=>!lecLeido(t.id)) || partes[0];
  const row=await lecIns('lector_tramos',{ libro_id:libro.id, orden:lecTramosDe(libro.id).length, titulo:recorte(un.t,120), desde:lecRefDeLect(un.lect), hasta:null, origen:'sin-texto', ramo:cod, unidad:u });
  if(row) LEC.tramos.push(row);
  return row;
}
async function lecLeerUnidad(cod, u, formato='completa', desde){
  if(!lecPuede() || lecLeerUnidad._ya) return;
  const r=U_IDX?.[cod]; if(!r?.uni?.[u]) return;
  const fx=lecFichaUnidad(r,u);
  if(!lecBuscarLibro(fx)){ if(!(currentPage==='ramo' && U_VER?.r===cod && U_VER?.u===u)) uAbrir(r.cid,cod,u); showToast(`Primero dime cómo tienes ${fx.titulo}`); return; }
  lecLeerUnidad._ya=true;
  try{ const t=await lecTramoUnidad(cod,u); if(t) await lecIniciar(t.id, formato, desde||lecDesdeActual(cod)); }
  finally{ lecLeerUnidad._ya=false; }
}
async function lecSigue(cod, formato='completa'){
  const r=U_IDX?.[cod], s=r && lecSigueDe(r.cid,cod); if(!s) return;
  if(s.u!=null) return lecLeerUnidad(cod, s.u, formato);
  if(s.tramo) return lecIniciar(s.tramo.id, formato, lecDesdeActual(cod));
  showToast('Agrega primero el tramo que vas a leer');
}
/* el primer tramo (o el siguiente) de un ramo sin unidades escritas */
async function lecTramoRamo(cod){
  if(!lecPuede()) return;
  const r=U_IDX?.[cod], s=r && lecSigueDe(r.cid,cod); if(!s?.libro) return;
  const g=id=>(document.getElementById(id)?.value||'').trim();
  const titulo=g('lec-rt-titulo'), desde=g('lec-rt-desde'), hasta=g('lec-rt-hasta');
  if(!titulo && !desde){ showToast('Pon al menos el título o desde dónde'); return; }
  if(lecTramoRamo._ya) return; lecTramoRamo._ya=true;
  try{
    const row=await lecIns('lector_tramos',{ libro_id:s.libro.id, orden:lecTramosDe(s.libro.id).length, titulo:recorte(titulo,120)||null, desde:recorte(desde,20)||null, hasta:recorte(hasta,20)||null, origen:'sin-texto', ramo:cod, unidad:null });
    if(row){ LEC.tramos.push(row); rerender(); }
  } finally { lecTramoRamo._ya=false; }
}
/* dividir una unidad larga en partes: se abre el libro con la unidad como destino de los tramos nuevos */
function lecPartir(cod, u){
  const r=U_IDX?.[cod], fx=r && lecFichaUnidad(r,u), libro=fx && lecBuscarLibro(fx); if(!libro) return;
  lecAbrirLibro(libro.id, { c:r.cid, r:cod, u });
}
function lecAbrirUnidad(cod, u){
  const r=U_IDX?.[cod], fx=r && lecFichaUnidad(r,u), libro=fx && lecBuscarLibro(fx);
  if(!libro){ showToast(`${fx?.titulo||'El libro'} todavía no está en el ramo`); return; }
  lecAbrirLibro(libro.id, lecDesdeVer() || { c:r.cid, r:cod, u });
}

/* la tarjeta "Tu libro", arriba de la ficha del ramo */
function lecRamoHtml(cid, cod){
  const r=typeof U_IDX!=='undefined' && U_IDX[cod]; if(!r || LEC.estado==='sin-cargar') return '';
  if(LEC.estado==='sin-tabla' || LEC.estado==='error') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>El libro del ramo no se puede mostrar: ${LEC.estado==='sin-tabla'?'faltan las tablas del lector en Supabase':esc(LEC.err)}.</span></div>`;
  const s=lecSigueDe(cid,cod); if(!s?.fx) return '';
  const { fx, libro }=s, puente=!!libro?.texto_id, U='null';
  const principal=lecFichaRamo(cod), otro=s.u!=null && principal?.id && fx.id && fx.id!==principal.id;
  const lect=s.u!=null ? r.uni[s.u].lect : '';
  const hoy=inDia(), due=libro ? LEC.tarjetas.filter(k=>k.libro_id===libro.id && k.proxima<=hoy) : [];
  const snap=lecSnapshot(), retomar=libro && !LEC_SES && snap && snap.paso!=='fin' && snap.libroId===libro.id;
  const abierta=libro && LEC_SES && LEC_SES.libro?.id===libro.id && LEC_SES.paso!=='fin';
  const estado = !libro ? ['Sin agregar','neutral'] : libro.fuente==='dominio-publico' ? ['Texto en la app','ok'] : libro.fuente==='digital' ? ['En PDF','vivo'] : ['En papel','vivo'];
  const tengo = (txt) => `<div class="ry-row lec-ramo-acc">${txt?`<span class="ry-small ry-muted" style="flex-basis:100%">${txt}</span>`:''}<button class="btn sm" onclick="lecTengo('${cod}',${s.u??U},'papel')">Lo tengo en papel</button><button class="btn sm" onclick="lecTengo('${cod}',${s.u??U},'digital')">Tengo el PDF</button>${cod==='FIL001' && !lecPuente(cod)?`<button class="btn sm ghost" onclick="lecAgregarIncluido('apologia-azcarate',this)">Usar la Apología incluida</button>`:''}</div>`;
  const leer = abierta ? `<span class="ry-small ry-muted">Tienes una sesión abierta de este libro.</span>` : `<div class="ry-row lec-ramo-acc"><button class="btn accent" onclick="lecSigue('${cod}','completa')">Leer con Watari</button><button class="btn ghost" onclick="lecSigue('${cod}','corta')" title="Sin recuerdo ni tutoría">Corta</button><button class="btn ghost" onclick="lecSigue('${cod}','solo')" title="Solo leer y anotar">Solo leer</button></div>`;
  const formTramo = `<div class="lec-form"><input id="lec-rt-titulo" class="form-input" placeholder="Título (cap. 1)" aria-label="Título del tramo"><input id="lec-rt-desde" class="form-input" placeholder="Desde (p. 1)" aria-label="Desde"><input id="lec-rt-hasta" class="form-input" placeholder="Hasta (p. 18)" aria-label="Hasta"><button class="btn" onclick="lecTramoRamo('${cod}')">Agregar</button></div>`;
  let sigue;
  if(s.fin) sigue=`<b>Leíste las ${r.uni.length} unidades</b><span class="ry-small ry-soft">Para repasar, abre cualquiera en la lista de abajo.</span>`;
  else if(s.u!=null) sigue=`<b>Unidad ${s.u+1} · ${esc(r.uni[s.u].t)}</b><span class="ry-small ry-soft">${lect}</span>${s.partes.length>1&&s.tramo?`<span class="ry-small ry-muted">Parte ${s.partes.indexOf(s.tramo)+1} de ${s.partes.length}: ${esc(s.tramo.titulo||lecRango(s.tramo))}</span>`:''}`
    + (!libro ? `<span class="ry-small ry-muted">Dime cómo tienes el libro y queda listo para leer.</span>` : s.partes.length && !s.tramo ? `<span class="ry-small ry-soft">Ya leíste sus ${s.partes.length} partes.</span><button class="btn sm" style="align-self:flex-start" onclick="uMarcar('${cid}','${cod}',${s.u},'lectura')">Marcar la unidad como leída</button>` : leer+(s.partes.length?'':`<a class="ry-link ry-small" href="#" onclick="lecPartir('${cod}',${s.u});return false">¿Capítulo largo? Divídelo en partes →</a>`));
  else if(s.tramo) sigue=`<b>${esc(s.tramo.titulo||'Tramo '+(s.todos.indexOf(s.tramo)+1))}</b><span class="ry-small ry-soft">${esc(lecRango(s.tramo))||'&nbsp;'}</span>${leer}`;
  else sigue = !libro ? `<b>Tu primer tramo</b><span class="ry-small ry-muted">Dime cómo tienes el libro y agregas el primer tramo.</span>`
    : s.todos.length ? `<b>${s.todos.length===1?'Leíste tu tramo':`Leíste tus ${s.todos.length} tramos`}</b><span class="ry-small ry-soft">Agrega el que sigue en la lista de abajo.</span>`
    : `<b>Tu primer tramo</b><span class="ry-small ry-soft">Un capítulo o un rango de páginas de 15 a 25 minutos.</span>${formTramo}`;
  const lado = [
    abierta?`<div class="lec-ramo-caja"><span class="k">Sesión abierta</span><span class="ry-small ry-soft">${esc(LEC_SES.tramo?.titulo||'')}</span><button class="btn sm accent" onclick="go('lectura')">Volver a la sesión</button></div>`:'',
    retomar?`<div class="lec-ramo-caja"><span class="k">Sesión a medias</span><span class="ry-small ry-soft">${esc(snap.tramoTitulo||'')}</span><div class="ry-row" style="gap:6px"><button class="btn sm accent" onclick="lecRetomar()">Retomar</button><button class="btn sm ghost" onclick="lecDescartarSnapshot()">Dejarla</button></div></div>`:'',
    due.length?`<div class="lec-ramo-caja"><span class="k">Tarjetas de hoy</span><span class="ry-small ry-soft">${due.length} de este libro</span><button class="btn sm" onclick="lecRepasar('${libro.id}')">Repasar</button></div>`:'',
  ].join('');
  let lista='';
  if(r.uni?.length){
    const leidas=r.uni.filter((_,i)=>uUnidad(cid,cod,i).lectura).length;
    lista=`<details class="u-det lec-ramo-tr"><summary><span>Las ${r.uni.length} unidades · ${leidas} ${leidas===1?'leída':'leídas'}</span><i aria-hidden="true">+</i></summary><div class="lec-ramo-lista">${r.uni.map((un,i)=>`<div class="lec-ramo-fila"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${un.t}</b><span>${un.lect}</span></span><span class="acc">${uUnidad(cid,cod,i).lectura?ryStatus('Leída','ok'):''}${lecPdfHay()?lecPdfUnidadEstado(cod,i):''}${abierta?'':`<button class="btn sm ghost" onclick="lecLeerUnidad('${cod}',${i})">Leer</button>`}</span></div>`).join('')}</div></details>`;
  } else if(libro && s.todos.length){
    const hechos=s.todos.filter(t=>lecLeido(t.id)).length;
    lista=`<details class="u-det lec-ramo-tr"${s.tramo?'':' open'}><summary><span>${s.todos.length===1?'El tramo':`Los ${s.todos.length} tramos`} · ${hechos} ${hechos===1?'leído':'leídos'}</span><i aria-hidden="true">+</i></summary><div class="lec-ramo-lista">${s.todos.map((t,i)=>`<div class="lec-ramo-fila"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${esc(t.titulo||'Tramo '+(i+1))}</b><span>${esc(lecRango(t))}${lecRango(t)?' · ':''}${t.origen==='sin-texto'?'en tu libro':t.origen==='foto'?'texto de tus fotos':t.origen==='pdf'?'texto del PDF':'texto en la app'}</span></span><span class="acc">${lecLeido(t.id)?ryStatus('Leído','ok'):''}${lecPdfHay()?lecPdfTramoEstado(t):''}${abierta?'':`<button class="btn sm ghost" onclick="lecIniciar('${t.id}','completa')">Leer</button><button class="btn sm ghost" onclick="lecIniciar('${t.id}','solo')">Solo leer</button>`}</span></div>`).join('')}</div><div style="padding-top:10px">${formTramo}</div></details>`;
  }
  return `${LEC_REP && LEC_REP.pagina==='ramo' && LEC_REP.libro===libro?.id ? lecRepasoHtml() : ''}
  <section class="card featured lec-ramo">
    <div class="ry-head">${ryLabel('Tu libro','u')}${ryStatus(estado[0],estado[1])}</div>
    <div class="lec-ramo-g">
      <div class="lec-ramo-libro">
        <span class="k">${otro?'El libro de esta unidad':puente?'Mientras tanto':'Principal de la malla'}</span>
        <div class="ry-fac-n">${esc(puente?libro.titulo:fx.titulo)}</div>
        <span class="ry-small ry-soft">${esc(puente?[libro.autor,libro.traduccion?'trad. '+libro.traduccion:''].filter(Boolean).join(' · '):[fx.autor, fx.trad?'trad. '+fx.trad:'', fx.ed].filter(Boolean).join(' · '))}</span>
        ${puente?`<span class="ry-small ry-muted">Viene en la app (dominio público). No es la edición de la malla: esa es ${esc(fx.titulo)}, ${esc(fx.ed)}.</span>${tengo('Cuando tengas la de la malla:')}`:''}
        ${otro?`<span class="ry-small ry-muted">La malla pone como principal ${esc(principal.titulo)}; esta unidad se escribió con ${esc(fx.titulo)}.</span>`:''}
        ${s.u!=null && /5\.ª ed/.test(lect) && /6\.ª/.test(fx.ed||'')?`<span class="ry-small ry-muted">La unidad cita la 5.ª edición. Si tienes la 6.ª, revisa que las secciones calcen.</span>`:''}
        ${!libro ? tengo('') : puente ? '' : `<span class="ry-small ry-muted">${libro.fuente==='digital'?'Lo lees en tu PDF':'Lo lees en papel'} · <a class="ry-link" href="#" onclick="lecCambiarFuente('${libro.id}');return false">cambiar</a></span>${lecPdfHay()?lecPdfLibroHtml(libro,true):''}`}
        ${fx.url?`<a class="ry-link ry-small" href="${esc(fx.url)}" target="_blank" rel="noopener">Página oficial →</a>`:''}
      </div>
      <div class="lec-ramo-sigue"><span class="k">Sigue</span>${sigue}</div>
      ${lado?`<div class="lec-ramo-lado">${lado}</div>`:''}
    </div>
    ${lista}
  </section>`;
}

/* en la unidad: "01 · Lectura obligatoria" se lee con Watari */
function lecUnidadAccHtml(cid, cod, u, leida){
  const r=typeof U_IDX!=='undefined' && U_IDX[cod]; if(!r?.uni?.[u] || LEC.estado==='sin-cargar') return '';
  const fx=lecFichaUnidad(r,u), libro=lecBuscarLibro(fx);
  if(!libro) return `<div class="lec-uni-acc"><span class="ry-small ry-muted">${esc(fx.titulo)}${fx.ed?' · '+esc(fx.ed):''}. ¿Cómo lo tienes?</span><div class="ry-row" style="gap:8px"><button class="btn sm" onclick="lecTengo('${cod}',${u},'papel')">En papel</button><button class="btn sm" onclick="lecTengo('${cod}',${u},'digital')">En PDF</button></div></div>`;
  const partes=lecTramosRamo(libro.id,cod).filter(t=>t.unidad===u);
  const abierta=LEC_SES && LEC_SES.paso!=='fin', estaAbierta=abierta && LEC_SES.tramo?.ramo===cod && LEC_SES.tramo?.unidad===u;
  const snap=!LEC_SES && lecSnapshot(), aMedias=snap && snap.paso!=='fin' && partes.some(t=>t.id===snap.tramoId);
  return `<div class="lec-uni-acc"><div class="ry-row" style="gap:8px">${estaAbierta?`<button class="btn accent" onclick="go('lectura')">Volver a la sesión</button>`
    :abierta?`<span class="ry-small ry-muted">Hay otra sesión abierta: termínala o sal primero.</span><button class="btn sm" onclick="go('lectura')">Ir a la sesión</button>`
    :aMedias?`<button class="btn accent" onclick="lecRetomar()">Retomar la sesión a medias</button><button class="btn sm ghost" onclick="lecDescartarSnapshot()">Dejarla</button>`
    :`<button class="btn${leida?'':' accent'}" onclick="lecLeerUnidad('${cod}',${u})">${leida?'Leer de nuevo con Watari':'Leer con Watari'}</button><button class="btn sm ghost" onclick="lecLeerUnidad('${cod}',${u},'corta')">Corta</button><button class="btn sm ghost" onclick="lecLeerUnidad('${cod}',${u},'solo')">Solo leer</button>`}</div>
    ${partes.length>1?`<span class="ry-small ry-muted">${partes.filter(t=>lecLeido(t.id)).length} de ${partes.length} partes leídas</span>`:''}</div>`;
}
/* en el quiz de la unidad: el libro cerrado, a la vista que se puede abrir */
function lecLibroCerradoHtml(cod, u){
  const r=U_IDX?.[cod], fx=r?.uni?.[u] && lecFichaUnidad(r,u); if(!fx || !lecBuscarLibro(fx)) return '';
  return `<div class="ry-quiet lec-cerrado">${sq('u')}<span class="k">Libro cerrado</span><span class="t">Así se fija lo leído. Si te pierdes, ábrelo igual.</span><a href="#" onclick="lecAbrirUnidad('${cod}',${u});return false">Abrir el libro →</a></div>`;
}
function lecRepasarLibroBtn(cod, u){
  const r=U_IDX?.[cod], fx=r?.uni?.[u] && lecFichaUnidad(r,u); if(!fx || !lecBuscarLibro(fx)) return '';
  return `<button type="button" class="btn" onclick="inCerrar();lecLeerUnidad('${cod}',${u},'solo')">Repasar en el libro</button>`;
}

/* al terminar: seguir con lo que sigue, o fotografiarlo ahora que el libro está en la mano */
async function lecSeguir(){
  const s=LEC_SES, d=s?.desde; if(!d || !U_IDX?.[d.r]) return;
  const sig=lecSigueDe(U_IDX[d.r].cid, d.r); if(!lecSigueListo(sig)){ lecSalir(); return; }
  if(s._siguiendo || LEC_FOTO?._transcribiendo) return;
  const desde={ ...d, u: d.u!=null && sig.u!=null ? sig.u : d.u };
  s._siguiendo=true; if(currentPage==='lectura') go('lectura',{ quieto:true });
  try{ if(sig.u!=null) await lecLeerUnidad(d.r, sig.u, 'completa', desde); else await lecIniciar(sig.tramo.id, 'completa', desde); }
  finally{ s._siguiendo=false; }
  if(LEC_SES===s){ if(currentPage==='lectura') go('lectura',{ quieto:true }); }
  else LEC_FOTO=null;
}
async function lecFotosSiguiente(files){
  const d=LEC_SES?.desde; if(!d || !files?.length || LEC_FOTO?._transcribiendo || !U_IDX?.[d.r]) return;
  const sig=lecSigueDe(U_IDX[d.r].cid, d.r); if(!lecSigueListo(sig)) return;
  const tramo = sig.u!=null ? await lecTramoUnidad(d.r, sig.u) : sig.tramo; if(!tramo) return;
  let parrafos=tramo.parrafos||[];
  if(!parrafos.length && tramo.origen!=='sin-texto' && !lecDemo()){
    const { data, error }=await getDb().from('lector_tramos').select('parrafos').eq('id',tramo.id).single();
    if(error){ showToast('No se pudo abrir el texto: '+error.message); return; }
    parrafos=data?.parrafos||[];
  }
  LEC_FOTO={ libro:sig.libro, tramo, parrafos, _transcribiendo:0 };
  await lecFotos(files, LEC_FOTO);
}

/* "Leer con Watari →" en la lista de textos del ramo: abre ese libro sin salir del ramo */
async function lecDesdeRamo(cod, i){
  if(!lecPuede() || lecDesdeRamo._ya) return;
  const r=U_IDX?.[cod], fx=lecFichaDeTexto(cod, i); if(!r || !fx) return;
  lecDesdeRamo._ya=true;
  try{
    let libro=lecBuscarLibro(fx) || (i===0 ? lecPuente(cod) : null);
    if(!libro){ libro=await lecIns('lector_libros', lecFilaLibro(fx, cod, r.cid, 'papel')); if(!libro) return; LEC.libros.push(libro); }
    lecAbrirLibro(libro.id, lecDesdeVer() || { c:r.cid, r:cod, u:null });
  } finally { lecDesdeRamo._ya=false; }
}
/* en la página del libro: a qué ramo y unidad va el tramo nuevo */
function lecDestinoTramoHtml(d){
  if(!d) return '';
  const r=U_IDX?.[d.r];
  if(d.u!=null || !r?.uni?.length) return `<span class="ry-small ry-muted">Los tramos nuevos quedan en ${esc(d.r)}${d.u!=null?', unidad '+(d.u+1):''}.</span>`;
  const sig=lecSigueDe(r.cid, d.r), def=sig?.u ?? '';
  return `<label class="ry-small ry-muted" for="lec-t-unidad">Los tramos nuevos quedan en ${esc(d.r)}, en la unidad:</label>
    <select id="lec-t-unidad" class="form-input">${r.uni.map((un,i)=>`<option value="${i}"${i===def?' selected':''}>Unidad ${i+1} · ${esc(un.t)}</option>`).join('')}<option value=""${def===''?' selected':''}>Sin unidad</option></select>`;
}

/* ---------- páginas ---------- */
Object.assign(PAGES, { biblioteca:()=>lecBibliotecaPagina(), libro:()=>lecLibroPagina(), lectura:()=>lecLecturaPagina() });
NAV_META.libro = { ...NAV_META.biblioteca, parent:'biblioteca', label:'Libro', crumb:(NAV_META.biblioteca?.crumb||'Biblioteca')+' · Libro' };
NAV_META.lectura = { ...NAV_META.biblioteca, parent:'biblioteca', label:'Lectura', crumb:(NAV_META.biblioteca?.crumb||'Biblioteca')+' · Lectura' };
/* si la app ya dibujó la Biblioteca antes de que cargara este archivo */
if(typeof currentPage!=='undefined' && currentPage==='biblioteca') rerender();
