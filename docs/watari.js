/* ============================================================
   RYUZAKI — watari.js
   Watari dentro de la app: un chat que sabe dónde estás
   (ramo, unidad, tema de inglés), corrige tus demostraciones y
   tus textos, y arma preguntas nuevas. Habla con la función
   `Watari` de Supabase (supabase/functions/watari), que es la
   única que tiene la clave de Claude.
   ============================================================ */
const ANC = { abierto:false, hilo:'general', etiqueta:'', contexto:'', msgs:[], cargando:false, ocupado:false, carga:0, pendiente:null };   // pendiente: la pregunta que Watari está respondiendo { hilo, etiqueta, pregunta }

/* la llamada a la función: supabase-js pone tu sesión sola */
async function watariLlamar(body){
  if(typeof RYU_DEMO!=='undefined' && RYU_DEMO) return { error:'Watari necesita tu sesión: en el modo demo no habla.' };
  const db=getDb(); if(!db) return { error:'La librería de Supabase no cargó' };
  const { data, error }=await db.functions.invoke('watari', { body });
  if(error){
    let msg=error.message||'No se pudo hablar con Watari';
    try{ const j=await error.context?.json?.(); if(j?.error) msg=j.error; }catch(e){}
    console.error('Watari:',error); return { error:msg };
  }
  if(data?.error) return { error:data.error };
  return { data };
}

/* dónde estás: el hilo de la conversación y lo que Watari debe saber */
function watariDonde(){
  const p=currentPage;
  if(p==='ramo' && typeof U_VER!=='undefined' && U_VER && typeof uH==='function' && typeof uRamo==='function' && uRamo(U_VER.c,U_VER.r)){
    const { c, r:cod, u }=U_VER, car=CARRERAS[c], r=uRamo(c,cod), e=uRamoEstado(c,r);
    const un = u!==null && r.uni ? r.uni[u] : null, st = un ? uUnidad(c,cod,u) : null;
    return { hilo: un?`${cod}-${u+1}`:cod, etiqueta: un?`${cod} · ${un.t}`:`${cod} · ${r.nom}`,
      contexto: `${car.nombre}. Ramo ${cod} ${r.nom} (${U_PARTE[r.parte]}, ${r.horas} h, espejo: ${r.espejo}): ${r.desc} Textos: ${r.textos.map(t=>t.obra).join('; ')||'por definir'}. Trabajo semanal: ${r.semanal} Práctica: ${r.practica} Examen: ${r.examen} Producto: ${r.producto}`
        + (un?` Unidad ${u+1}: ${un.t}. Lectura obligatoria: ${un.lect} Guía: ${un.guia} Estado: lectura ${st.lectura?'hecha':'pendiente'}, guía ${st.guia?'hecha':'pendiente'}, mejor quiz ${st.quiz===null?'sin rendir':st.quiz+' %'}.`:'')
        + ` Cómo va: ${uH(e.horas)} de ${r.horas} h (práctica ${uH(e.hpract)} de ${r.hpract} h), producto ${e.entrega?'entregado':'pendiente'}, examen ${e.examen?U_RES[e.examen][0]:'sin rendir'}.` };
  }
  if(/^lic-/.test(p) && typeof CARRERAS!=='undefined' && CARRERAS[p.slice(4)] && typeof uH==='function'){
    const cid=p.slice(4), car=CARRERAS[cid], s=uCarrera(cid);
    return { hilo:p, etiqueta:car.nombre, contexto:`${car.titulo}, en cinco Partes. ${car.lema} Horas anotadas ${uH(s.horas)} de ${uH(s.horasTot)}, ramos aprobados ${s.ap}/${s.n}, va en ${U_PARTE[s.parte]}${s.siguiente?`, sigue ${s.siguiente.r.cod} ${s.siguiente.r.nom}`:''}.` };
  }
  if(p==='in-grama' && typeof IN_TEMA!=='undefined' && IN_TEMA){ const t=temaById(IN_TEMA), pr=inPrecision('gramatica',3650,t.id);
    return { hilo:'in-'+t.id, etiqueta:`Inglés · ${t.titulo}`, contexto:`Habitación Inglés, gramática: ${t.titulo} (${t.en}, nivel ${t.nivel}). Su precisión en este tema: ${pr.pct===null?'sin practicar':pr.pct+' %'}.` }; }
  if(p==='in-escribe') return { hilo:'in-escribe', etiqueta:'Inglés · Escritura', contexto:'Habitación Inglés, escritura: corrige textos en inglés con precisión y cariño.' };
  if(/^in-|^ingles$/.test(p)) return { hilo:'ingles', etiqueta:'Inglés', contexto:'Habitación Inglés de Ryuzaki: gramática, vocabulario, lectura, pronunciación, escucha, escritura y canciones.' };
  if(p==='u'||p==='facultades'||p==='chispas') return { hilo:'la-u', etiqueta:'La U', contexto:'La U: su universidad personal, con licenciaturas en Matemáticas, Filosofía y Música.' };
  if(p==='lectura' && typeof LEC_SES!=='undefined' && LEC_SES && LEC_SES.tipo!=='frio'){
    const s=LEC_SES, rc=s.tramo?.ramo||s.libro?.ramo, r=rc && typeof U_IDX!=='undefined' ? U_IDX[rc] : null, un=s.tramo?.unidad;
    return { hilo:'lec-'+(s.libro?.id||'libro'), etiqueta:recorte(s.libro?.titulo||'Lectura',40),
      contexto:`Está en una sesión del lector: ${s.libro?.titulo||''}${s.libro?.autor?', de '+s.libro.autor:''}${s.tramo?.titulo?', tramo «'+s.tramo.titulo+'»':''}${s.tramo&&lecRango(s.tramo)?' ('+lecRango(s.tramo)+')':''}${r?`, para el ramo ${rc} ${r.nom}${un!=null&&r.uni?.[un]?', unidad '+(un+1)+': '+r.uni[un].t:''}`:''}. Va en el paso «${s.paso}». No le resumas el tramo antes de que lo lea.` };
  }
  return { hilo:'general', etiqueta:'Conversación general', contexto:'' };
}

/* ---------- el panel ---------- */
const ANC_MARCA = '<svg viewBox="0 0 48 48" width="18" height="18" fill="none" aria-hidden="true"><path d="M7 14V7H14 M34 7H41V14 M7 34V41H14 M41 34V41H34" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><rect x="16" y="12" width="6.2" height="22" fill="currentColor"/><rect x="16" y="27.8" width="15.5" height="6.2" fill="currentColor"/><rect x="34.5" y="26.5" width="6.2" height="7.5" fill="#ff3b3b"/></svg>';
function watariMontar(){
  if(document.getElementById('anc-boton')) return;
  document.body.insertAdjacentHTML('beforeend', `
    <button type="button" id="anc-boton" class="anc-boton" onclick="watariAbrir()" title="Hablar con Watari">${ANC_MARCA}<span>Watari</span><i class="ry-led"></i></button>
    <div class="drawer-scrim" id="anc-scrim" onclick="watariCerrar()"></div>
    <aside class="drawer anc-drawer" id="anc-drawer" aria-label="Watari" aria-hidden="true">
      <div class="drawer-head anc-head"><div><span class="ry-label">${RY_LED}Watari</span><div class="anc-donde" id="anc-donde"></div></div><button type="button" class="btn sm ghost" onclick="watariCerrar()">Cerrar</button></div>
      <div class="drawer-body anc-cuerpo" id="anc-cuerpo"></div>
      <form class="drawer-foot anc-pie" onsubmit="watariEnviar();return false">
        <textarea id="anc-texto" class="form-input anc-texto" rows="2" placeholder="Pregúntale lo que quieras. Enter envía; Shift + Enter, salto de línea." onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();watariEnviar();}"></textarea>
        <button type="submit" class="btn accent" id="anc-enviar">Enviar</button>
      </form>
    </aside>`);
}
function watariMd(t){
  return esc(t).replace(/(https?:\/\/[^\s<)]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\w*])/g,'$1<i>$2</i>')
    .split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
}
function watariPintar(){
  const c=document.getElementById('anc-cuerpo'); if(!c) return;
  document.getElementById('anc-donde').textContent = ANC.etiqueta+' · '+watariModeloNom(WATARI.modelo);
  c.innerHTML = ANC.cargando ? `<div class="anc-vacio">Abriendo la conversación…</div>`
    : (ANC.msgs.length ? ANC.msgs.map(m=>`<div class="anc-msg ${m.rol}">${m.rol==='assistant'?`<span class="anc-quien">${RY_LED}Watari</span>`:''}${watariMd(m.texto)}</div>`).join('')
      : `<div class="anc-vacio"><b>${esc(ANC.etiqueta)}</b><span>Pregúnteme lo que no entienda, pídame un ejemplo, que le explique una demostración o que lo ponga a prueba. Recuerdo lo que hemos conversado, aquí y en las otras habitaciones.</span></div>`)
    + (ANC.ocupado && ANC.pendiente?.hilo===ANC.hilo ? `<div class="anc-msg assistant pensando"><span class="anc-quien">${RY_LED}Watari</span><p>Pensando…</p></div>`
      : ANC.ocupado && ANC.pendiente ? `<div class="anc-vacio"><span>Watari está respondiendo en «${esc(ANC.pendiente.etiqueta)}». Un momento y le contesta aquí.</span></div>` : '');
  c.scrollTop=c.scrollHeight;
  const b=document.getElementById('anc-enviar'); if(b) b.disabled=ANC.ocupado||ANC.cargando;
}
async function watariAbrir(pregunta){
  watariMontar();
  const d=watariDonde(); const cambio=d.hilo!==ANC.hilo || !ANC.msgs.length;
  Object.assign(ANC,{ hilo:d.hilo, etiqueta:d.etiqueta, contexto:d.contexto, abierto:true });
  document.getElementById('anc-drawer').classList.add('open'); document.getElementById('anc-drawer').setAttribute('aria-hidden','false');
  document.getElementById('anc-scrim').classList.add('open');
  if(cambio){
    const hilo=ANC.hilo, carga=++ANC.carga;
    ANC.msgs=[]; ANC.cargando=true; watariPintar();
    const db=getDb();
    if(db && !(typeof RYU_DEMO!=='undefined' && RYU_DEMO)){
      const { data, error }=await db.from('watari_mensajes').select('rol,texto').eq('hilo',hilo).order('created_at',{ ascending:false }).order('rol',{ ascending:true }).limit(40);
      if(ANC.carga!==carga){ if(pregunta){ const t=document.getElementById('anc-texto'); if(t && !t.value) t.value=pregunta; } return; }   // llegó otra carga después
      if(error && !esSinTabla(error)) showToast('No se pudo leer la conversación: '+error.message);
      ANC.msgs=(data||[]).filter(m=>(m.texto||'').trim()).reverse();
    }
    if(ANC.pendiente?.hilo===hilo) ANC.msgs.push({ rol:'user', texto:ANC.pendiente.pregunta });   // todavía no se guarda: se muestra igual
    ANC.cargando=false;
  }
  watariPintar();
  const t=document.getElementById('anc-texto');
  if(pregunta){ t.value=pregunta; watariEnviar(); } else setTimeout(()=>t.focus(),80);
}
function watariCerrar(){
  ANC.abierto=false;
  document.getElementById('anc-drawer')?.classList.remove('open'); document.getElementById('anc-drawer')?.setAttribute('aria-hidden','true');
  document.getElementById('anc-scrim')?.classList.remove('open');
}
async function watariEnviar(){
  const t=document.getElementById('anc-texto'), mensaje=(t?.value||'').trim();
  if(!mensaje || ANC.ocupado || ANC.cargando) return;
  const hilo=ANC.hilo, etiqueta=ANC.etiqueta;
  t.value=''; ANC.msgs.push({ rol:'user', texto:mensaje }); ANC.ocupado=true; ANC.pendiente={ hilo, etiqueta, pregunta:mensaje }; watariPintar();
  const { data, error }=await watariLlamar({ modo:'chat', hilo, contexto:[ANC.contexto, 'Su estado general:\n'+watariEstado()].filter(Boolean).join('\n\n'), mensaje });
  ANC.ocupado=false; ANC.pendiente=null;
  const respuesta = error ? `No pude responder: ${error}` : data.texto + (data.guardado===false ? '\n\n*(Esta respuesta no quedó guardada en el historial.)*' : '');
  if(ANC.hilo!==hilo){   // te cambiaste de conversación mientras pensaba: allá queda guardada
    if(!error) showToast(`Watari respondió en «${etiqueta}»${data.guardado===false?', pero no quedó guardado':''}`);
    else showToast('Watari no pudo responder en «'+etiqueta+'»: '+error);
    watariPintar(); return;
  }
  ANC.msgs.push({ rol:'assistant', texto:respuesta });
  watariPintar();
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && ANC.abierto) watariCerrar(); });

/* ---------- corregir una demostración (desde el motor de ejercicios) ---------- */
async function watariCorregir(){
  const R=IN_RUN; if(!R) return; const it=R.items[R.i];
  if(!(R.tuya||'').trim()){ showToast('Escribe tu respuesta para que Watari la corrija'); return; }
  if(R.corrigiendo) return;
  const idx=R.i, tok=R.corrTok=(R.corrTok||0)+1;
  R.corrigiendo=true; R.correccionAviso=null; inPintar();
  const d=watariDonde(), V=(typeof U_VER!=='undefined'&&U_VER)||{};
  const plano = s => String(s||'').replace(/<[^>]+>/g,'');
  const { data, error }=await watariLlamar({ modo:'corregir', hilo:d.hilo, contexto:d.contexto, enunciado:plano(it.q), modelo:plano(it.sol), respuesta:R.tuya, carrera:V.c, ramo:V.r, unidad:V.u });
  if(IN_RUN!==R || R.corrTok!==tok || R.i!==idx || R.fase!=='modelo'){
    if(R.corrTok===tok) R.corrigiendo=false;
    showToast(IN_RUN!==R ? 'Cerró la serie antes de que llegara la corrección de Watari: no se anotó.' : R.fase==='fin' ? 'Terminó la serie antes de que llegara la corrección de Watari: no se anotó.' : 'La corrección de Watari llegó cuando ya estaba en otro problema: no se anotó.');
    return;
  }
  R.corrigiendo=false;
  if(error){ showToast(error); inPintar(); return; }
  if(data.nota===null){ R.correccionAviso=data; inPintar(); return; }   // sin nota: vuelve a pedirla o califíquese
  R.correccion=data;
  R.res[idx]={ ok: data.nota>=4, m:it.m, tema:it.tema };
  if(data.guardado===false) showToast('La corrección no quedó guardada en el historial de Watari');
  inPintar();
}
function watariCorreccionHtml(c){
  return `<div class="in-fb ${c.nota===null?'':c.nota>=4?'ok':'bad'} anc-correccion"><b>${c.nota===null?'Watari no alcanzó a calificar: pídaselo de nuevo o califíquese':'Watari · nota '+notaTxt(c.nota)+(c.veredicto?' · '+esc(c.veredicto):'')}</b>${c.error_principal?`<span>${esc(c.error_principal)}</span>`:''}<div class="anc-coment">${watariMd(c.comentario||'')}</div></div>`;
}

/* ---------- preguntas nuevas para un ramo o una unidad ---------- */
async function watariQuiz(cid, cod, u, tipo){
  const r=uRamo(cid,cod), b=event?.target?.closest?.('button');
  if(!r?.uni || (u!==null && !r.uni[u])) return;
  const clave=[cid,cod,u,tipo].join('|'), titulo = u!==null ? `${cod} · Unidad ${u+1} · quiz nuevo de Watari` : `${cod} · simulacro nuevo de Watari`;
  const iniciar = items => inIniciar('ramo', titulo, items, ()=>watariQuiz(cid,cod,u,tipo), uOpts(cid,cod,u,tipo==='prueba'?'prueba':'quiz'));
  if(WATARI.quizListo[clave]){ const items=WATARI.quizListo[clave]; delete WATARI.quizListo[clave]; iniciar(items); return; }
  const antes={ pag:currentPage, ver:JSON.stringify(U_VER||null), run:IN_RUN };
  const un = u!==null ? r.uni[u] : null, n = tipo==='prueba' ? 12 : 6;
  const temas = un ? `Unidad ${u+1}: ${un.t}. Lectura obligatoria: ${un.lect}` : r.uni.map((x,i)=>`Unidad ${i+1}: ${x.t} (${x.lect})`).join(' ');
  const contexto = `${CARRERAS[cid].nombre}, ramo ${cod} ${r.nom}: ${r.desc} ${temas}`;
  const conocidas = (un ? un.quiz : r.uni.flatMap(x=>x.quiz)).map(q=>'- '+String(q.q).replace(/<[^>]+>/g,'')).join('\n');
  if(b){ b.disabled=true; b.dataset.txt=b.textContent; b.textContent='Watari está armando…'; }
  const { data, error }=await watariLlamar({ modo:'quiz', n, tipo, contexto, evitar:conocidas, carrera:cid, ramo:cod, unidad:u });
  if(b && b.isConnected){ b.disabled=false; b.textContent=b.dataset.txt; }
  if(error){ showToast(error); return; }
  const items=data.preguntas.map(p=>({ t:'mc', m:'u', q:esc(p.pregunta), opts:p.opciones.map(esc), ok:p.correcta, exp:esc(p.explicacion) }));
  if(data.guardado===false) showToast('Las preguntas no quedaron guardadas en el historial de Watari');
  const seFue = currentPage!==antes.pag || JSON.stringify(U_VER||null)!==antes.ver, vivo = IN_RUN && IN_RUN.fase!=='fin';
  if(seFue || IN_RUN!==antes.run || vivo){
    WATARI.quizListo[clave]=items;
    showToast(`El ${tipo==='prueba'?'simulacro':'quiz'} nuevo de Watari para ${cod}${u!==null?', unidad '+(u+1):''} está listo: apriete el botón de nuevo ${seFue?'cuando vuelva':'cuando termine esta serie'}.`);
    return;
  }
  iniciar(items);
}

/* ---------- corregir un texto de Escritura ---------- */
function watariCorregirTexto(){
  const t=(document.getElementById('in-texto')?.value||'').trim();
  if(!t){ showToast('Escribe primero tu texto'); return; }
  const consigna=document.getElementById('in-consigna')?.textContent||'';
  watariAbrir(`Corrige mi texto en inglés. Consigna: "${consigna}"\n\nMarca cada error, dame la forma correcta y la regla en una línea. Al final, una versión pulida.\n\n${t}`);
}

/* ============================================================
   SUPERPODERES
   - watariEstado(): todo tu avance en un resumen corto (la U, Inglés,
     chispas, los L en escena y las fechas que vienen), para que Watari
     sepa dónde estás aunque le hables desde otra habitación.
   - La nota del día en Hoy, escrita por Watari (una vez al día).
   - Chispas: Watari conecta cada chispa nueva y le sugiere destino.
   - El modelo de Claude que usa Watari, elegido en Configuración.
   ============================================================ */
const WATARI = { modelo:'claude-opus-5-5', perfil:'', nota:null, notaPedida:null, notaEspera:0, quizListo:{}, cargado:false };
const WATARI_MODELOS = [
  { id:'claude-fable-5-2', nom:'Fable 5.2', d:'El más capaz de Claude. Piensa más hondo; tarda un poco más y cuesta el doble que Opus.' },
  { id:'claude-opus-5-5', nom:'Opus 5.5', d:'Muy capaz y más ágil: el equilibrio. Viene por defecto.' },
  { id:'claude-sonnet-5-5', nom:'Sonnet 5.5', d:'El más rápido; cuesta la mitad que Opus. Bueno para conversar, menos fino en demostraciones.' },
];
const watariModeloNom = id => (WATARI_MODELOS.find(m=>m.id===id)||WATARI_MODELOS[1]).nom;
const watariDemo = () => typeof RYU_DEMO!=='undefined' && RYU_DEMO;

async function watariAjustesLoad(){
  if(watariDemo()) return {};
  const db=getDb(); if(!db) return {};
  const { data, error }=await db.from('watari_ajustes').select('clave,valor');
  if(error){ if(!esSinTabla(error)) console.error('watariAjustesLoad:',error); return {}; }
  const v=k=>(data||[]).find(x=>x.clave===k)?.valor||'';
  if(WATARI_MODELOS.some(m=>m.id===v('modelo'))) WATARI.modelo=v('modelo');
  WATARI.perfil=v('perfil');
  try{ WATARI.nota=JSON.parse(v('nota_hoy')||'null'); }catch(e){ WATARI.nota=null; }
  WATARI.cargado=true; return {};
}

function watariEstado(){
  const L=[];
  L.push('Ahora: '+new Date().toLocaleString('es-CL',{ weekday:'long', day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit', timeZone:'America/Santiago' }));
  try{
    if(typeof CARRERAS!=='undefined' && typeof uCarrera==='function'){
      if(U.estado!=='ok' && U.estado!=='demo') L.push('La U: no se pudo leer el avance ('+(U.err||U.estado)+'). No asumas que va en cero.');
      else {
        Object.keys(CARRERAS).forEach(cid=>{
          const car=CARRERAS[cid], s=uCarrera(cid);
          const curso=s.est.filter(x=>x.e.estado==='curso').map(x=>`${x.r.cod} ${x.r.nom} (${uH(x.e.horas)} de ${x.r.horas} h, examen ${x.e.examen?U_RES[x.e.examen][0]:'sin rendir'}${x.e.n?`, unidades listas ${x.e.listas}/${x.e.n}`:''})`);
          L.push(`${car.titulo}: ${s.ap}/${s.n} ramos aprobados, ${uH(s.horas)} de ${uH(s.horasTot)} h anotadas, va en ${U_PARTE[s.parte]}.${curso.length?' En curso: '+curso.join('; ')+'.':''}${s.siguiente?` Lo que sigue: ${s.siguiente.r.cod} ${s.siguiente.r.nom}.`:''}`);
        });
        const ult=(U.reg||[]).slice(-10).reverse().map(x=>`${x.dia} ${x.ramo}${x.unidad!=null?' U'+(x.unidad+1):''} ${x.tipo}${x.tipo==='examen'&&U_RES[x.detalle]?' '+U_RES[x.detalle][0]:''}${x.total?` ${x.aciertos}/${x.total}`:''}${x.minutos?` ${x.minutos} min`:''}`);
        if(ult.length) L.push('Actividad reciente en la U: '+ult.join(' · ')+'.');
      }
    }
  }catch(e){ console.error('watariEstado U:',e); }
  try{
    if(typeof IN!=='undefined' && IN.estado!=='ok' && IN.estado!=='demo') L.push('Inglés: no se pudo leer el avance ('+(IN.err||IN.estado)+'). No asumas que va en cero.');
    else if(typeof IN!=='undefined' && typeof inRacha==='function'){
      const r=inRacha(), mods=['gramatica','vocabulario','lectura','pronunciacion','escucha','escritura','canciones'];
      const prec=mods.map(m=>{ const p=inPrecision(m,30); return p.tot?`${m} ${p.pct} % (${p.tot} ítems)`:null; }).filter(Boolean);
      const debiles=GRAMATICA.map(t=>({ t, p:inPrecision('gramatica',60,t.id) })).filter(x=>x.p.tot>=5).sort((a,b)=>a.p.pct-b.p.pct).slice(0,3).map(x=>`${x.t.titulo} ${x.p.pct} %`);
      L.push(`Inglés: racha de ${r.n} ${r.n===1?'día':'días'}${r.hoy?' (hoy ya estudió)':' (hoy todavía no)'}, récord ${inRecord()}, ${inMinutos(-6)} min en los últimos 7 días, ${inTarjetasPendientes()} tarjetas para hoy, ${IN.palabras.length} palabras propias.`
        +(prec.length?' Precisión en 30 días: '+prec.join(', ')+'.':' Sin ejercicios en los últimos 30 días.')
        +(debiles.length?' Temas de gramática más débiles: '+debiles.join(', ')+'.':'')
        +(IN.canciones.length?' Canciones en trabajo: '+IN.canciones.map(c=>c.titulo+(c.artista?' ('+c.artista+')':'')).join(', ')+'.':''));
    }
  }catch(e){ console.error('watariEstado Inglés:',e); }
  try{
    if(typeof CHISPAS_ESTADO!=='undefined' && CHISPAS_ESTADO!=='ok' && CHISPAS_ESTADO!=='demo') L.push('Chispas: no se pudieron leer. No asumas que no hay.');
    else if(typeof CHISPAS!=='undefined'){
      const v=CHISPAS.filter(c=>c.estado==='viva').length;
      L.push(`Chispas: ${CHISPAS.length} en total, ${v} vivas.`+(CHISPAS.length?' Las últimas: '+CHISPAS.slice(0,3).map(c=>`«${recorte(c.texto,140)}»`).join(' · '):''));
    }
    if(typeof LS!=='undefined') L.push('Los L en escena: '+LS.filter(l=>l.escena).map(l=>`${l.nombre} (próximo paso: ${l.paso})`).join('; ')+'.');
    if(typeof FECHAS_MUNDO!=='undefined'){
      const f=FECHAS_MUNDO.map(x=>({ ...x, n:diasHasta(x.iso) })).filter(x=>x.n>=0).sort((a,b)=>a.n-b.n).slice(0,3);
      if(f.length) L.push('Fechas que vienen: '+f.map(x=>x.txt(x.n)).join(' '));
    }
  }catch(e){ console.error('watariEstado chispas:',e); }
  return L.join('\n');
}

/* ---------- la nota del día en Hoy ---------- */
function watariNotaHoy(){
  if(watariDemo() || !WATARI.cargado) return '';
  const hoy=inDia();
  if(!(WATARI.nota && WATARI.nota.dia===hoy)){ try{ const l=JSON.parse(localStorage.getItem('ryu-watari-nota')||'null'); if(l && l.dia===hoy && l.texto) WATARI.nota=l; }catch(e){} }
  if(WATARI.nota && WATARI.nota.dia===hoy) return esc(WATARI.nota.texto);
  if(WATARI.notaPedida!==hoy && Date.now()>=WATARI.notaEspera){
    WATARI.notaPedida=hoy;
    watariLlamar({ modo:'nota', dia:hoy, contexto:watariEstado() }).then(({ data, error })=>{
      if(error){ console.error('Nota de Watari:',error); WATARI.notaPedida=null; WATARI.notaEspera=Date.now()+10*60*1000; return; }
      WATARI.nota=data; try{ localStorage.setItem('ryu-watari-nota', JSON.stringify({ dia:data.dia, texto:data.texto })); }catch(e){}
      const el=document.querySelector('.ry-watari');
      if(el){ el.style.opacity='0'; setTimeout(()=>{ el.textContent=data.texto; el.style.opacity=''; },220); }
    });
  }
  return '';
}

/* ---------- chispas: Watari las conecta ---------- */
async function watariConectarChispa(id, b){
  const c=(typeof CHISPAS!=='undefined'?CHISPAS:[]).find(x=>String(x.id)===String(id));
  if(!c || watariDemo() || c._conectando) return;
  c._conectando=true;
  if(b){ b.disabled=true; b.textContent='Watari está conectando…'; }
  const { data, error }=await watariLlamar({ modo:'chispa', id:c.id, texto:c.texto, fuente:c.fuente||'', contexto:watariEstado() });
  c._conectando=false;
  if(error){ if(b&&b.isConnected){ b.disabled=false; b.textContent='Conectar con Watari'; } showToast('Watari no conectó la chispa: '+error); return; }
  c.watari=data.watari; if(data.guardado!==false && !c.l_id && data.l && data.l!=='ninguno') c.l_id=data.l;
  // vuelve a dibujar solo si se ve una chispa y no estás escribiendo en la página
  const a=document.activeElement, escribiendo=a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('.view-in');
  if(document.querySelector('.ry-chispa') && !escribiendo) rerender();
  showToast(data.guardado===false ? 'Watari la conectó, pero no quedó guardado: si recargas, se pierde' : 'Watari conectó tu chispa');
}

/* ---------- Configuración: el modelo y lo que Watari sabe de ti ---------- */
function watariConfigHtml(){
  const off = watariDemo();
  return `<div class="sec-title">WATARI</div>
    <div class="grid">
      <div class="card c-12 wa-card">
        ${cl('MODELO','CLAUDE')}
        <p class="wa-nota">Watari es Claude, de Anthropic. Elige con qué modelo piensa. Cuando Anthropic saque uno nuevo, Claude Code lo suma aquí.</p>
        <div class="wa-modelos">${WATARI_MODELOS.map(m=>`<button type="button" class="wa-modelo${WATARI.modelo===m.id?' on':''}" aria-pressed="${WATARI.modelo===m.id}" ${off?'disabled':''} onclick="watariElegirModelo('${m.id}',this)"><span class="k">${WATARI.modelo===m.id?RY_LED+'En uso':'Elegir'}</span><b>${m.nom}</b><span class="d">${m.d}</span></button>`).join('')}</div>
      </div>
      <div class="card c-12 wa-card">
        ${cl('LO QUE SABE DE TI','PERFIL')}
        ${WATARI.perfil?`<div class="wa-perfil">${watariMd(WATARI.perfil)}</div>`:`<p class="wa-nota">Todavía no arma tu perfil. Se escribe solo mientras conversan: lo que aprende de ti en un tema lo usa en todos.</p>`}
      </div>
    </div>`;
}
async function watariElegirModelo(id, b){
  if(watariDemo() || WATARI.modelo===id) return;
  const db=getDb(); if(!db){ showToast('La librería de Supabase no cargó'); return; }
  if(b) b.disabled=true;
  const { error }=await db.from('watari_ajustes').upsert({ clave:'modelo', valor:id, updated_at:new Date().toISOString() });
  if(error){ console.error('watariElegirModelo:',error); if(b) b.disabled=false; showToast('No se guardó: '+error.message); return; }
  WATARI.modelo=id; rerender(); showToast('Watari ahora piensa con '+watariModeloNom(id));
}

watariMontar();
// si la app ya dibujó Configuración antes de que cargara este archivo, la vuelve a dibujar
if(typeof currentPage!=='undefined' && currentPage==='configuracion') rerender();
