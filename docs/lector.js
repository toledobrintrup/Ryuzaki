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
const LEC = { estado:(typeof RYU_DEMO!=='undefined' && RYU_DEMO)?'demo':'sin-cargar', err:'', libros:[], tramos:[], sesiones:[], tarjetas:[] };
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
    db.from('lector_tramos').select('id,libro_id,orden,titulo,desde,hasta,origen,plano,created_at').order('orden'),
    db.from('lector_sesiones').select('*').order('created_at',{ ascending:false }).limit(500),
    db.from('lector_tarjetas').select('*').order('proxima'),
  ]);
  const e=l.error||t.error||s.error||k.error;
  if(e){ console.error('lectorLoad:',e); LEC.estado=esSinTabla(e)?'sin-tabla':'error'; LEC.err=e.message; return { error:e.message }; }
  LEC.libros=l.data||[]; LEC.tramos=t.data||[]; LEC.sesiones=s.data||[]; LEC.tarjetas=k.data||[]; LEC.estado='ok'; return {};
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
const lecLeido = tramoId => LEC.sesiones.some(s=>s.tramo_id===tramoId && s.fin);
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
  return { libro:{ titulo:b.titulo, autor:b.autor||'', traduccion:b.traduccion||'', ramo:b.ramo||'', carrera:b.carrera||'', ref_sistema:b.ref_sistema||'' },
           tramo:{ titulo:s.tramo?.titulo||'', desde:s.tramo?.desde||'', hasta:s.tramo?.hasta||'', parrafos:s.parrafos?.length ? s.parrafos : null } };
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
    <div class="ry-head"><span class="ry-lgrupo">${esc(b.ramo||'Libro')}${b.fuente==='papel'?' · papel':b.fuente==='dominio-publico'?' · en la app':''}</span>${tr.length?ryStatus(`${hechos}/${tr.length} tramos`,hechos===tr.length&&tr.length?'ok':'neutral'):''}</div>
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
  ${LEC_REP?lecRepasoHtml():due.length?`<section class="card featured lec-rep-cta" style="margin-bottom:var(--gap)"><div class="ry-head">${ryLabel('Repaso de hoy','guarida')}${ryStatus(`${due.length} ${due.length===1?'tarjeta':'tarjetas'}`,'vivo')}</div><p class="ry-small ry-soft" style="margin:0">Las tarjetas que escribiste al cerrar tus tramos. Recordar sin mirar es lo que más fija lo leído.</p><button class="btn accent" style="align-self:flex-start" onclick="lecRepasar()">Repasar</button></section>`:''}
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
    showToast('Agregado: '+t.titulo); lecAbrirLibro(libro.id);
  }catch(e){ console.error(e); showToast(e.message); if(b){ b.disabled=false; b.textContent='Agregar la Apología'; } }
}
async function lecAgregarDeRamo(){
  if(!lecPuede()) return;
  const v=document.getElementById('lec-ramo-libro')?.value||''; const [cod,i]=v.split('|'); const r=U_IDX?.[cod], t=r?.textos?.[+i];
  if(!t){ showToast('Elija un libro'); return; }
  const { titulo, autor }=lecDeObra(t.obra);
  const ya=LEC.libros.find(b=>b.ramo===cod && b.titulo===titulo); if(ya){ lecAbrirLibro(ya.id); return; }
  const libro=await lecIns('lector_libros',{ titulo, autor, ramo:cod, carrera:r.cid, fuente:'papel', ref_sistema:'pagina' });
  if(libro){ LEC.libros.push(libro); lecAbrirLibro(libro.id); }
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
  if(!lecDemo()){ const { error }=await getDb().from('lector_libros').delete().eq('id',id); if(error){ showToast('No se pudo: '+error.message); return; } }
  LEC.libros=LEC.libros.filter(x=>x.id!==id); LEC.tramos=LEC.tramos.filter(x=>x.libro_id!==id);
  LEC.sesiones=LEC.sesiones.filter(x=>x.libro_id!==id); LEC.tarjetas=LEC.tarjetas.filter(x=>x.libro_id!==id);
  if(LEC_REP) LEC_REP.cola=LEC_REP.cola.filter(x=>x.libro_id!==id);
  if(lecSnapshot()?.libroId===id){ try{ localStorage.removeItem('ryu-lector-ses'); }catch(e){} }
  go('biblioteca');
}

/* ---------- un libro: sus tramos ---------- */
function lecAbrirLibro(id){ LEC_VER=id; NAV_META.libro.crumb=NAV_META.biblioteca.crumb+' · '+recorte(lecLibro(id)?.titulo||'Libro',40); go('libro'); }
function lecLibroPagina(){
  const b=lecLibro(LEC_VER); if(!b) return emptyState('Elija un libro','Ábralo desde la Biblioteca.');
  const tr=lecTramosDe(b.id);
  return `<a class="ry-link in-volver" href="#" onclick="go('biblioteca');return false">← Biblioteca</a>
  ${head(esc([b.ramo, b.fuente==='papel'?'En papel':b.fuente==='dominio-publico'?'Texto en la app':'Digital'].filter(Boolean).join(' · ')), esc(b.titulo), esc([b.autor,b.traduccion].filter(Boolean).join(' · '))||'—', [])}
  ${lecAviso()}
  ${tr.length?`<section class="card in-temario">${tr.map((t,i)=>{ const hecho=lecLeido(t.id);
    return `<div class="in-tema lec-tramo"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${esc(t.titulo||'Tramo '+(i+1))}</b><span>${esc(lecRango(t))} · ${t.origen==='sin-texto'?'en su libro':t.origen==='foto'?'texto de sus fotos':'texto en la app'}</span></span>${hecho?ryStatus('Leído','ok'):''}<span class="lec-tr-acc"><button class="btn sm accent" onclick="lecIniciar('${t.id}','completa')">Leer</button><button class="btn sm ghost" onclick="lecIniciar('${t.id}','corta')" title="Sin recuerdo ni tutoría">Corta</button><button class="btn sm ghost" onclick="lecIniciar('${t.id}','solo')" title="Solo leer y anotar">Solo leer</button></span></div>`; }).join('')}</section>`
    :`<section class="card stack">${emptyState('Sin tramos todavía','Agregue el primero: un capítulo o un rango de páginas, de 15 a 25 minutos de lectura.')}</section>`}
  ${rySec('Agregar un tramo',['guarida'])}
  <section class="card stack">
    <div class="lec-form"><input id="lec-t-titulo" class="form-input" placeholder="Título del tramo" aria-label="Título del tramo"><input id="lec-t-desde" class="form-input" placeholder="Desde (p. 12)" aria-label="Desde"><input id="lec-t-hasta" class="form-input" placeholder="Hasta (p. 24)" aria-label="Hasta"><button class="btn" onclick="lecTramoNuevo()">Agregar</button></div>
    <span class="ry-small ry-muted">Si el libro es de papel, puede leer sin pasar el texto a la app; Watari compara de memoria y se lo dice. Para tener el texto en pantalla, agregue fotos de las páginas al empezar la sesión.</span>
  </section>
  <div class="ry-quiet">${sq('guarida')}<span class="k">Libro</span><span class="t">${lecSesionesDe(b.id).filter(s=>s.fin).length} sesiones terminadas.</span><button class="btn sm ghost" onclick="lecLibroBorrar('${b.id}',this)">Quitar libro</button></div>`;
}
async function lecTramoNuevo(){
  if(!lecPuede()) return;
  const g=id=>(document.getElementById(id)?.value||'').trim();
  const titulo=g('lec-t-titulo'), desde=g('lec-t-desde'), hasta=g('lec-t-hasta');
  if(!titulo && !desde){ showToast('Ponga al menos el título o desde dónde'); return; }
  const orden=lecTramosDe(LEC_VER).length;
  const row=await lecIns('lector_tramos',{ libro_id:LEC_VER, orden, titulo:recorte(titulo,120)||null, desde:recorte(desde,20)||null, hasta:recorte(hasta,20)||null, origen:'sin-texto' });
  if(row){ LEC.tramos.push(row); rerender(); }
}

/* ---------- la sesión ---------- */
async function lecIniciar(tramoId, formato='completa'){
  if(!lecPuede()) return;
  LEC_SEL=null; LEC_ESCRIBE=null;
  const tramo=LEC.tramos.find(t=>t.id===tramoId); if(!tramo) return;
  const libro=lecLibro(tramo.libro_id);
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
    apuesta:'', confianza:null, resumen:'', cotejo:null, recuerdo:null, tut:{ i:0, items:[] }, tarjetas:[], foco:false };
  NAV_META.lectura.crumb=NAV_META.biblioteca.crumb+' · '+recorte(libro.titulo,30);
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
  if(s.paso!=='lectura' || !s.parrafos.length) return;   // en papel se lee con la pantalla apagada: el reloj sigue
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
  const cab=`<div class="lec-cab"><a class="ry-link" href="#" onclick="lecSalir();return false">← ${s.tipo==='frio'?'Biblioteca':'El libro'}</a><span class="lec-cab-t">${titulo}${s.tramo?` · ${esc(s.tramo.titulo||'')} <span class="ry-muted">${esc(lecRango(s.tramo))}</span>`:''}</span></div>`;
  const vista = s.mirando ? 'lectura' : s.paso;
  if(vista==='lectura' && !s.mirando) setTimeout(lecObservarParadas,60);
  return cab+barra+(({ recuerdo:lecRecuerdoHtml, plano:lecPlanoHtml, lectura:lecLecturaHtml, cierre:lecCierreHtml, cotejo:lecCotejoHtml, tutoria:lecTutoriaHtml, tarjetas:lecTarjetasHtml, fin:lecFinHtml })[vista]||lecFinHtml)();
}
function lecSalir(){
  const s=LEC_SES; if(!s){ go('biblioteca'); return; }
  const terminada=s.paso==='fin';
  if(!terminada){ lecPausarReloj(); lecGuardarLocal(); lecGuardarParcial(); }
  if(lecRec){ try{ lecRec.stop(); }catch(e){} }
  const libro=s.libro?.id; LEC_SES=null; LEC_SEL=null; LEC_ESCRIBE=null; lecObs?.disconnect();
  if(libro && s.tipo!=='frio') lecAbrirLibro(libro); else go('biblioteca');
  if(!terminada) showToast('Quedó guardado: la retoma desde la Biblioteca');
}
/* la sesión en curso, en el navegador: si se corta (una llamada, el teléfono bloqueado, un corte de luz), se retoma */
function lecGuardarLocal(){
  const s=LEC_SES; if(!s) return;
  if(s.paso==='fin'){ try{ localStorage.removeItem('ryu-lector-ses'); }catch(e){} return; }
  const snap={ v:1, dia:inDia(), id:s.id, tipo:s.tipo, formato:s.formato, libroId:s.libro?.id||null, tramoId:s.tramo?.id||null, frioId:s.frioId||null,
    paso:s.paso, apuesta:s.apuesta, confianza:s.confianza, resumen:s.resumen, meFui:s.meFui, msLectura:s.msLectura+(s.tLect?Date.now()-s.tLect:0),
    recuerdo:s.recuerdo, cotejo:s.cotejo, tut:s.tut, tarjetas:s.tarjetas, plano:s.plano, previaId:s.previa?.id||null, paradasVistas:s.paradasVistas,
    margen:s.margen.map(({ pensando, reintento, error, ...m })=>m), titulo:s.libro?.titulo||'', tramoTitulo:s.tramo?.titulo||'' };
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
    apuesta:x.apuesta||'', confianza:x.confianza||null, resumen:x.resumen||'', cotejo:x.cotejo||null, recuerdo:x.recuerdo||null, tut:x.tut||{ i:0, items:[] }, tarjetas:x.tarjetas||[], foco:false };
  lecUid=Math.max(lecUid, ...LEC_SES.margen.map(m=>parseInt(String(m.uid||'').slice(1))||0));
  NAV_META.lectura.crumb=NAV_META.biblioteca.crumb+' · '+recorte(libro.titulo,30);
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
  const s=LEC_SES, frio=s.tipo==='frio', p=s.plano;
  const texto = s.parrafos.length
    ? s.parrafos.map(x=>`<p class="lec-p${x.acot?' acot':''}" data-ref="${esc(x.ref)}"><a class="lec-ref" href="#" data-ref="${esc(x.ref)}" onclick="lecSelParrafo(this.dataset.ref);return false" title="Seleccionar el párrafo">${esc(x.ref)}</a>${esc(x.texto)}</p>${frio?'':`<div class="lec-inline" data-ref="${esc(x.ref)}">${lecGlosasDe(x.ref)}</div>`}`).join('')
    : `<div class="lec-papel"><span class="k">En su libro</span><div class="lec-papel-r">${esc(lecRango(s.tramo)||s.tramo?.titulo||'')}</div><p class="ry-small ry-soft">Lea en papel. Cuando algo le haga ruido, escríbalo abajo y pídale a Watari; o agregue fotos de las páginas para tener el texto aquí.</p>
       ${lecBotonFotos()}
       <div class="lec-pregunta-libre"><textarea id="lec-libre" class="form-input form-textarea" rows="2" placeholder="Copie la frase o escriba su duda, con su página"></textarea><div class="ry-row" style="gap:6px"><button class="btn sm" onclick="lecLibre('explicar')">Explicar</button><button class="btn sm ghost" onclick="lecLibre('comentario')">Comentar</button></div></div>
       <div id="lec-glosas-papel" class="lec-inline">${lecGlosasPapel()}</div></div>`;
  const mapa = frio ? '' : `<aside class="lec-mapa">
      ${p?.pregunta?`<div class="lec-preg sm"><span class="k">Pregunta</span><p>${esc(p.pregunta)}</p>${s.apuesta?`<span class="ry-small ry-muted">Su apuesta: ${esc(s.apuesta)}</span>`:''}</div>`:''}
      ${(p?.contexto||[]).length?`<div class="lec-ctx sm">${p.contexto.map(c=>`<div><b>${esc(c.termino)}</b></div>`).join('')}</div>`:''}
      ${s.parrafos.length?`<div class="lec-refs">${s.parrafos.map(x=>`<a href="#" data-ref="${esc(x.ref)}" onclick="lecIr(this.dataset.ref);return false">${esc(x.ref)}</a>`).join('')}</div>`:''}
    </aside>`;
  return `<div class="lec-mesa${s.foco?' foco':''}${frio?' frio':''}">
    ${mapa}
    <article class="lec-texto" id="lec-texto">${texto}
      ${s.parrafos.length && s.tramo?.origen==='foto' && !s.mirando ? `<div class="lec-mas">${lecBotonFotos('Agregar las páginas que siguen')}</div>` : ''}
      <div class="lec-barra" id="lec-barra">${lecBarraHtml()}</div>
    </article>
    ${frio?'':`<aside class="lec-margen" id="lec-margen">${lecMargenHtml()}</aside>`}
  </div>`;
}
function lecBarraHtml(){
  const s=LEC_SES, frio=s.tipo==='frio';
  if(s.mirando) return `<span class="ry-small ry-muted lec-reloj">Mirando ${esc(s.mirando)}, sin volver a la lectura.</span><button class="btn sm accent" onclick="lecDejarDeMirar()">Volver al ${s.paso==='cotejo'?'cotejo':'paso donde iba'}</button>`;
  if(LEC_ESCRIBE) return `<span class="lec-sel">${LEC_ESCRIBE.tipo==='chispa'?'Chispa':'Comentario'} sobre «${esc(recorte(LEC_ESCRIBE.sel.cita,50))}»</span>
    <input id="lec-escribe" class="form-input lec-escribe" placeholder="${LEC_ESCRIBE.tipo==='chispa'?'La idea que le voló la cabeza':'Lo que piensa, en una o dos frases'}" onkeydown="if(event.key==='Enter'){event.preventDefault();lecEscribeGuardar();}">
    <button class="btn sm accent" onclick="lecEscribeGuardar()">Guardar</button><button class="btn sm ghost" onclick="LEC_ESCRIBE=null;lecBarra()" aria-label="Cancelar">✕</button>`;
  if(LEC_SEL && !frio) return `<span class="lec-sel">«${esc(recorte(LEC_SEL.cita,70))}» <span class="ry-muted">${esc(LEC_SEL.ref||'')}</span></span>
    <button class="btn sm accent" onclick="lecAccion('explicar')">Explicar</button><button class="btn sm" onclick="lecAccion('comentario')">Comentar</button><button class="btn sm" onclick="lecAccion('chispa')">Chispa</button><button class="btn sm" onclick="lecAccion('tarjeta')">Tarjeta</button><button class="btn sm ghost" onclick="LEC_SEL=null;lecBarra()" aria-label="Quitar la selección">✕</button>`;
  return `<span class="ry-small ry-muted lec-reloj">${frio?'Sin ayuda: lea como leería solo.':s.parrafos.length?'Seleccione una frase, o toque el número de un párrafo.':'Lea en su libro. Al terminar el tramo, ciérrelo.'}</span>
    <button class="btn sm ghost" onclick="lecMeFui()" title="Si leyó sin leer. No castiga: sirve para ajustar el ritmo">Me fui</button>
    ${frio?'':`<button class="btn sm ghost" onclick="LEC_SES.foco=!LEC_SES.foco;document.querySelector('.lec-mesa')?.classList.toggle('foco',LEC_SES.foco)">Foco</button>`}
    <button class="btn sm accent" onclick="lecPaso('cierre')">Terminé el tramo</button>`;
}
function lecBarra(){ const b=document.getElementById('lec-barra'); if(b){ b.innerHTML=lecBarraHtml(); if(LEC_ESCRIBE) setTimeout(()=>document.getElementById('lec-escribe')?.focus(),30); } }
function lecEscribeGuardar(){
  const e=LEC_ESCRIBE, v=(document.getElementById('lec-escribe')?.value||'').trim(); if(!e) return;
  if(!v){ showToast('Escriba algo, o cancele'); return; }
  LEC_ESCRIBE=null; lecBarra();
  if(e.tipo==='chispa'){ lecChispa(e.sel, v); return; }
  const g=lecMargenAgregar({ tipo:'comentario', ref:e.sel.ref, cita:e.sel.cita, texto:v, turnos:[{ rol:'yo', texto:v }] }); lecComentar(g);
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
  const el=document.querySelector(`.lec-p[data-ref="${CSS.escape(ref)}"]`); if(!el) return;
  el.scrollIntoView({ behavior:'smooth', block:'center' }); el.classList.add('sel'); setTimeout(()=>el.classList.remove('sel'),1400);
}
function lecRefVisible(){
  const ps=[...document.querySelectorAll('.lec-p')]; const mitad=window.innerHeight*0.35;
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
function lecGlosasDe(ref){ if(!lecAngosto()) return ''; return (LEC_SES?.margen||[]).filter(m=>m.ref===ref && m.tipo!=='me-fui').map(lecGlosaHtml).join(''); }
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
    const viejo=document.querySelector(`.lec-glosa[data-id="${m.uid}"]`);
    if(viejo){ const tmp=document.createElement('div'); tmp.innerHTML=lecGlosaHtml(m); viejo.replaceWith(tmp.firstElementChild); return; }
  }
  const papel=document.getElementById('lec-glosas-papel'); if(papel) papel.innerHTML=lecGlosasPapel();
  const mg=document.getElementById('lec-margen');
  if(mg){ mg.innerHTML=lecMargenHtml(); if(m){ const el=mg.querySelector(`.lec-glosa[data-id="${m.uid}"]`); if(el) mg.scrollTop=el.offsetTop-8; } }
  const refs=m ? [m.ref] : [...new Set(s.margen.map(x=>x.ref))];
  refs.forEach(ref=>{ const el=document.querySelector(`.lec-inline[data-ref="${CSS.escape(ref||'')}"]`); if(el) el.innerHTML=lecGlosasDe(ref); });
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
  if(tipo==='explicar'){ const g=lecMargenAgregar({ tipo:'explicar', ref:sel.ref, cita:sel.cita, nivel:0 }); lecExplicar(g); return; }
  if(tipo==='comentario' || tipo==='chispa'){ LEC_ESCRIBE={ tipo, sel }; lecBarra(); return; }
  if(tipo==='tarjeta'){ s.tarjetas.push({ ref:sel.ref, frente:'', dorso:sel.cita.slice(0,300) }); showToast('Tarjeta guardada para el cierre: ahí escribe la pregunta'); return; }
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
    r=await lecStream({ modo:'explicar', ...lecCtx(s), ref:g.ref, seleccion:g.cita, nivel:g.nivel||0, directo:!!g.directo, intento:intento||'', historia },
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
  try{ ({ data, error }=await lecLlamar({ modo:'comentar', ...lecCtx(s), ref:g.ref, seleccion:g.cita||'', comentario:g.texto })); }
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
  lecObs?.disconnect(); const s=LEC_SES; const pars=(s.plano?.paradas||[]); if(!pars.length || !('IntersectionObserver' in window)) return;
  setTimeout(()=>{
    lecObs=new IntersectionObserver(es=>es.forEach(e=>{
      if(!e.isIntersecting) return; const ref=e.target.dataset.ref; const p=pars.find(x=>x.ref===ref);
      if(!p || s.paradasVistas[ref] || LEC_SES!==s || s.paso!=='lectura') return;
      s.paradasVistas[ref]=true; lecMargenAgregar({ tipo:'parada', ref, turnos:[{ rol:'watari', texto:p.pregunta }] });
    }),{ rootMargin:'0px 0px -55% 0px' });
    document.querySelectorAll('.lec-p').forEach(p=>{ if(pars.some(x=>x.ref===p.dataset.ref)) lecObs.observe(p); });
  },400);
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
    <button class="btn accent" style="align-self:flex-start" onclick="lecTerminar()">Guardar y terminar</button></section>`;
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
    <button class="btn accent" style="align-self:flex-start" onclick="lecTerminar()">Guardar y terminar</button>
  </section>`;
}
async function lecTerminar(){
  const s=LEC_SES; if(!s || s._terminando) return; s._terminando=true;
  lecPausarReloj();
  const minL=lecMinLectura(), minT=Math.max(minL, Math.min(Math.round((Date.now()-s.t0)/60000), minL+45));   // tiempo de la sesión, sin contar una pestaña olvidada
  for(const k of s.tarjetas.filter(k=>k.frente.trim() && k.dorso.trim())){
    const row=await lecIns('lector_tarjetas',{ libro_id:s.libro?.id||null, ref:k.ref||null, frente:recorte(k.frente.trim(),300), dorso:recorte(k.dorso.trim(),600), caja:1, proxima:inDia(1) });
    if(row) LEC.tarjetas.push(row);
  }
  const fin=new Date().toISOString();
  await lecUpd('lector_sesiones',s.id,{ fin, minutos_lectura:minL, minutos_total:minT, me_fui:s.meFui, apuesta:s.apuesta||null, resumen:s.resumen||null, confianza:s.confianza, cotejo:s.cotejo, recuerdo:s.recuerdo, tutoria:s.tut.items.length?s.tut.items:null, paradas:s.tipo==='frio'?{ texto:s.frioId }:s.paradasVistas });
  const ses=LEC.sesiones.find(x=>x.id===s.id); if(ses) Object.assign(ses,{ fin, minutos_lectura:minL, minutos_total:minT, me_fui:s.meFui, resumen:s.resumen, confianza:s.confianza, cotejo:s.cotejo, recuerdo:s.recuerdo });
  /* las horas van al ramo de La U */
  if(s.libro?.ramo && typeof uGuardar==='function' && typeof U_IDX!=='undefined' && U_IDX[s.libro.ramo] && minT>0)
    uGuardar({ carrera:U_IDX[s.libro.ramo].cid, ramo:s.libro.ramo, tipo:'estudio', minutos:Math.min(720,minT), detalle:recorte(`Lectura con Watari: ${s.libro.titulo}${s.tramo?' · '+(s.tramo.titulo||lecRango(s.tramo)):''}`,300) });
  s.paso='fin'; s.minL=minL; s.minT=minT; lecGuardarLocal(); lecObs?.disconnect();
  if(currentPage==='lectura') go('lectura');
}
function lecFinHtml(){
  const s=LEC_SES;
  if(s.tipo==='frio') return `<section class="card stack lec-centro">${ryLabel('Lectura en frío terminada','guarida')}<p class="ry-small ry-soft" style="margin:0">Quedó registrada para comparar la próxima, en 6 a 8 semanas, con otro pasaje.</p><button class="btn accent" style="align-self:flex-start" onclick="LEC_SES=null;go('biblioteca')">Biblioteca</button></section>`;
  return `<section class="card stack lec-centro">
    ${ryLabel('Tramo terminado','guarida')}
    <div class="ry-minis">${ryMini('Leyendo',(s.minL??lecMinLectura())+' min')}${ryMini('Sesión',(s.minT??0)+' min')}${ryMini('Me fui',String(s.meFui))}${ryMini('Margen',String(s.margen.filter(m=>m.tipo!=='me-fui').length))}</div>
    <p class="ry-small ry-soft" style="margin:0">${s.libro?.ramo?`Los minutos quedaron en ${esc(s.libro.ramo)}. `:''}Sus tarjetas vuelven a partir de mañana.</p>
    <div class="ry-row" style="gap:8px">${s.libro?`<button class="btn accent" onclick="lecSalir()">Volver al libro</button>`:''}<button class="btn" onclick="LEC_SES=null;go('biblioteca')">Biblioteca</button></div>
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
async function lecFotos(files){
  const s=LEC_SES; if(!s || !files?.length || s._transcribiendo) return;
  const lista=[...files].slice(0,6); if(files.length>6) showToast('Van las primeras 6 fotos; después agregue las que siguen');
  const ult=s.parrafos.at(-1)?.ref ? String(s.parrafos.at(-1).ref).split('·')[0] : '';
  s._transcribiendo=lista.length; if(currentPage==='lectura') go('lectura');
  let imagenes; try{ imagenes=await Promise.all(lista.map(async f=>({ media_type:'image/jpeg', data:await lecFotoBase64(f) }))); }catch(e){ s._transcribiendo=0; showToast(e.message); if(LEC_SES===s && currentPage==='lectura') go('lectura'); return; }
  const { data, error }=await lecLlamar({ modo:'transcribir', ...lecCtx(s), imagenes, ref_sistema:s.libro?.ref_sistema||'pagina', pista_ref:ult||s.tramo?.desde||'', continua:!!ult });
  s._transcribiendo=0;
  if(error){ showToast(error); if(LEC_SES===s && currentPage==='lectura') go('lectura'); return; }
  const nuevos=lecRefsUnicos((data.parrafos||[]).filter(p=>p && typeof p.texto==='string' && p.texto.trim()).map(p=>({ ref:recorte(String(p.ref||'').replace(/·/g,''),20), texto:p.texto.trim() })), s.parrafos);
  if(!nuevos.length){ showToast('Watari no encontró texto en las fotos'); if(LEC_SES===s && currentPage==='lectura') go('lectura'); return; }
  const todos=[...s.parrafos, ...nuevos], largo=todos.reduce((a,p)=>a+p.texto.length,0);
  if(todos.length>200 || largo>150000){ showToast('El tramo quedaría demasiado largo para Watari: haga un tramo nuevo para estas páginas'); if(LEC_SES===s && currentPage==='lectura') go('lectura'); return; }
  s.parrafos=todos;
  await lecUpd('lector_tramos',s.tramo.id,{ parrafos:s.parrafos, origen:'foto' });
  s.tramo.origen='foto';
  const dudas=(data.dudas||[]).length;
  showToast(`${nuevos.length} párrafos en pantalla${dudas?` · ${dudas} palabras dudosas marcadas`:''}. Las fotos no se guardaron.`);
  if(LEC_SES===s && currentPage==='lectura') go('lectura');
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
    paso:'lectura', t0:Date.now(), msLectura:0, tLect:null, meFui:0, margen:[], paradasVistas:{}, plano:null, apuesta:'', confianza:null, resumen:'', cotejo:null, recuerdo:null, tut:{ i:0, items:[] }, tarjetas:[] };
  NAV_META.lectura.crumb=NAV_META.biblioteca.crumb+' · Lectura en frío';
  showToast('Lea como leería solo, sin ayuda. Al terminar, cierre y cuente lo que entendió.');
  lecEmpezarLectura();
}

/* ---------- repaso de tarjetas ---------- */
function lecRepasar(){ const hoy=inDia(); LEC_REP={ cola:LEC.tarjetas.filter(k=>k.proxima<=hoy).sort((a,b)=>a.proxima<b.proxima?-1:1), i:0, ver:false }; go('biblioteca'); }
function lecRepasoHtml(){
  const R=LEC_REP, k=R.cola[R.i];
  if(!k) return `<section class="card stack" style="margin-bottom:var(--gap)">${ryLabel('Repaso de hoy','guarida')}<p class="ry-body" style="margin:0">Listo por hoy.</p><button class="btn" style="align-self:flex-start" onclick="LEC_REP=null;go('biblioteca')">Cerrar</button></section>`;
  const b=lecLibro(k.libro_id);
  return `<section class="card featured stack lec-rep" style="margin-bottom:var(--gap)">
    <div class="ry-head">${ryLabel(`Repaso · ${R.i+1} de ${R.cola.length}`,'guarida')}<span class="ry-small ry-muted">${esc([b?.titulo,k.ref].filter(Boolean).join(' · '))}</span></div>
    <p class="ry-headline ry-ink" style="margin:0">${esc(k.frente)}</p>
    ${R.ver?`<p class="ry-body" style="margin:0">${esc(k.dorso)}</p><div class="ry-row" style="gap:8px"><button class="btn sm" onclick="lecTarjetaNota(0)">Otra vez</button><button class="btn sm" onclick="lecTarjetaNota(1)">Difícil</button><button class="btn sm accent" onclick="lecTarjetaNota(2)">Bien</button><button class="btn sm" onclick="lecTarjetaNota(3)">Fácil</button></div>`
      :`<div class="ry-row" style="gap:8px"><button class="btn accent" onclick="LEC_REP.ver=true;go('biblioteca')">Ver la respuesta</button><button class="btn ghost" onclick="LEC_REP=null;go('biblioteca')">Después</button></div>`}
  </section>`;
}
async function lecTarjetaNota(nota){
  const R=LEC_REP, k=R.cola[R.i]; if(!k) return;
  const IV=[0,1,2,4,8,16,32];
  const caja = nota===0 ? 1 : nota===1 ? Math.max(1,k.caja||1) : Math.min(6,(k.caja||1)+(nota===3?2:1));
  const cambios={ caja, proxima:inDia(nota===0?0:nota===1?1:IV[caja]), vistas:(k.vistas||0)+1, aciertos:(k.aciertos||0)+(nota>=2?1:0), updated_at:new Date().toISOString() };
  Object.assign(k,cambios); lecUpd('lector_tarjetas',k.id,cambios);
  if(nota===0) R.cola.push(k);
  R.i++; R.ver=false; go('biblioteca');
}

/* ---------- La U: "Leer con Watari" desde la ficha de un ramo ---------- */
async function lecDesdeRamo(cod, i){
  if(!lecPuede()) return;
  const r=U_IDX?.[cod], t=r?.textos?.[i]; if(!t) return;
  if(cod==='FIL001' && !LEC.libros.some(b=>b.texto_id==='apologia-azcarate') && /apolog/i.test(t.obra)){ go('biblioteca'); showToast('La Apología viene incluida: agréguela desde la Biblioteca'); return; }
  const { titulo, autor }=lecDeObra(t.obra);
  const ya=LEC.libros.find(b=>b.ramo===cod && b.titulo===titulo);
  if(ya){ lecAbrirLibro(ya.id); return; }
  const libro=await lecIns('lector_libros',{ titulo, autor, ramo:cod, carrera:r.cid, fuente:'papel', ref_sistema:'pagina' });
  if(libro){ LEC.libros.push(libro); lecAbrirLibro(libro.id); }
}

/* ---------- páginas ---------- */
Object.assign(PAGES, { biblioteca:()=>lecBibliotecaPagina(), libro:()=>lecLibroPagina(), lectura:()=>lecLecturaPagina() });
NAV_META.libro = { ...NAV_META.biblioteca, parent:'biblioteca', label:'Libro', crumb:(NAV_META.biblioteca?.crumb||'Biblioteca')+' · Libro' };
NAV_META.lectura = { ...NAV_META.biblioteca, parent:'biblioteca', label:'Lectura', crumb:(NAV_META.biblioteca?.crumb||'Biblioteca')+' · Lectura' };
/* si la app ya dibujó la Biblioteca antes de que cargara este archivo */
if(typeof currentPage!=='undefined' && currentPage==='biblioteca') rerender();
