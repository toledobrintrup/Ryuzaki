/* ============================================================
   RYUZAKI — watari.js
   Watari dentro de la app: un chat que sabe dónde estás
   (ramo, unidad, tema de inglés), corrige tus demostraciones y
   tus textos, y arma preguntas nuevas. Habla con la función
   `Watari` de Supabase (supabase/functions/watari), que es la
   única que tiene la clave de Claude.
   ============================================================ */
const ANC = { abierto:false, hilo:'general', etiqueta:'', contexto:'', msgs:[], cargando:false, ocupado:false };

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
  if(p==='ramo' && typeof U_VER!=='undefined' && U_VER){
    const { c, r:cod, u }=U_VER, car=CARRERAS[c], r=uRamo(c,cod), e=uRamoEstado(c,r);
    const un = u!==null && r.uni ? r.uni[u] : null, st = un ? uUnidad(c,cod,u) : null;
    return { hilo: un?`${cod}-${u+1}`:cod, etiqueta: un?`${cod} · ${un.t}`:`${cod} · ${r.nom}`,
      contexto: `${car.nombre}. Ramo ${cod} ${r.nom} (semestre ${r.sem}): ${r.desc} Bibliografía: ${r.lib.map(id=>U_LIBROS[id]?.[1]).filter(Boolean).join('; ')||'por definir'}.`
        + (un?` Unidad ${u+1}: ${un.t}. Lectura obligatoria: ${un.lect} Guía: ${un.guia} Estado: lectura ${st.lectura?'hecha':'pendiente'}, guía ${st.guia?'hecha':'pendiente'}, mejor nota de quiz ${st.quiz===null?'sin rendir':notaTxt(st.quiz)}.`:'')
        + ` Nota del ramo: presentación ${e.pres===null?'—':notaTxt(e.pres)}, prueba ${e.prueba===null?'—':notaTxt(e.prueba)}.` };
  }
  if(/^lic-/.test(p) && typeof CARRERAS!=='undefined'){
    const cid=p.slice(4), car=CARRERAS[cid], s=uCarrera(cid);
    return { hilo:p, etiqueta:car.nombre, contexto:`${car.nombre}. ${car.lema} Créditos ${s.cred}/${s.credTot}, ramos aprobados ${s.ap}/${car.ramos.length}${s.siguiente?`, sigue ${s.siguiente.r.cod} ${s.siguiente.r.nom}`:''}.` };
  }
  if(p==='in-grama' && typeof IN_TEMA!=='undefined' && IN_TEMA){ const t=temaById(IN_TEMA), pr=inPrecision('gramatica',3650,t.id);
    return { hilo:'in-'+t.id, etiqueta:`Inglés · ${t.titulo}`, contexto:`Habitación Inglés, gramática: ${t.titulo} (${t.en}, nivel ${t.nivel}). Su precisión en este tema: ${pr.pct===null?'sin practicar':pr.pct+' %'}.` }; }
  if(p==='in-escribe') return { hilo:'in-escribe', etiqueta:'Inglés · Escritura', contexto:'Habitación Inglés, escritura: corrige textos en inglés con precisión y cariño.' };
  if(/^in-|^ingles$/.test(p)) return { hilo:'ingles', etiqueta:'Inglés', contexto:'Habitación Inglés de Ryuzaki: gramática, vocabulario, lectura, pronunciación, escucha, escritura y canciones.' };
  if(p==='u'||p==='facultades'||p==='chispas') return { hilo:'la-u', etiqueta:'La U', contexto:'La U: su universidad personal, con licenciaturas en Matemáticas, Filosofía y Música.' };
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
  return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g,'$1<i>$2</i>')
    .split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
}
function watariPintar(){
  const c=document.getElementById('anc-cuerpo'); if(!c) return;
  document.getElementById('anc-donde').textContent = ANC.etiqueta;
  c.innerHTML = ANC.cargando ? `<div class="anc-vacio">Abriendo la conversación…</div>`
    : (ANC.msgs.length ? ANC.msgs.map(m=>`<div class="anc-msg ${m.rol}">${m.rol==='assistant'?`<span class="anc-quien">${RY_LED}Watari</span>`:''}${watariMd(m.texto)}</div>`).join('')
      : `<div class="anc-vacio"><b>${esc(ANC.etiqueta)}</b><span>Pregúntame lo que no entiendas, pídeme un ejemplo, que te explique una demostración o que te ponga a prueba. Recuerdo lo que conversamos aquí.</span></div>`)
    + (ANC.ocupado?`<div class="anc-msg assistant pensando"><span class="anc-quien">${RY_LED}Watari</span><p>Pensando…</p></div>`:'');
  c.scrollTop=c.scrollHeight;
  const b=document.getElementById('anc-enviar'); if(b) b.disabled=ANC.ocupado;
}
async function watariAbrir(pregunta){
  watariMontar();
  const d=watariDonde(); const cambio=d.hilo!==ANC.hilo || !ANC.msgs.length;
  Object.assign(ANC,{ hilo:d.hilo, etiqueta:d.etiqueta, contexto:d.contexto, abierto:true });
  document.getElementById('anc-drawer').classList.add('open'); document.getElementById('anc-drawer').setAttribute('aria-hidden','false');
  document.getElementById('anc-scrim').classList.add('open');
  if(cambio){
    ANC.msgs=[]; ANC.cargando=true; watariPintar();
    const db=getDb();
    if(db && !(typeof RYU_DEMO!=='undefined' && RYU_DEMO)){
      const { data, error }=await db.from('watari_mensajes').select('rol,texto').eq('hilo',ANC.hilo).order('created_at',{ ascending:false }).limit(40);
      if(error && !esSinTabla(error)) showToast('No se pudo leer la conversación: '+error.message);
      ANC.msgs=(data||[]).reverse();
    }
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
  if(!mensaje || ANC.ocupado) return;
  t.value=''; ANC.msgs.push({ rol:'user', texto:mensaje }); ANC.ocupado=true; watariPintar();
  const { data, error }=await watariLlamar({ modo:'chat', hilo:ANC.hilo, contexto:ANC.contexto, mensaje });
  ANC.ocupado=false;
  if(error){ ANC.msgs.push({ rol:'assistant', texto:`No pude responder: ${error}` }); }
  else ANC.msgs.push({ rol:'assistant', texto:data.texto });
  watariPintar();
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && ANC.abierto) watariCerrar(); });

/* ---------- corregir una demostración (desde el motor de ejercicios) ---------- */
async function watariCorregir(){
  const R=IN_RUN; if(!R) return; const it=R.items[R.i];
  if(!(R.tuya||'').trim()){ showToast('Escribe tu respuesta para que Watari la corrija'); return; }
  R.corrigiendo=true; inPintar();
  const d=watariDonde(), V=(typeof U_VER!=='undefined'&&U_VER)||{};
  const plano = s => String(s||'').replace(/<[^>]+>/g,'');
  const { data, error }=await watariLlamar({ modo:'corregir', hilo:d.hilo, contexto:d.contexto, enunciado:plano(it.q), modelo:plano(it.sol), respuesta:R.tuya, carrera:V.c, ramo:V.r, unidad:V.u });
  R.corrigiendo=false;
  if(error){ showToast(error); inPintar(); return; }
  R.correccion=data;
  R.res[R.i]={ ok: data.nota!==null && data.nota>=4, m:it.m, tema:it.tema };
  inPintar();
}
function watariCorreccionHtml(c){
  return `<div class="in-fb ${c.nota!==null&&c.nota>=4?'ok':'bad'} anc-correccion"><b>Watari · ${c.nota===null?'sin nota':'nota '+notaTxt(c.nota)} · ${esc(c.veredicto)}</b>${c.error_principal?`<span>${esc(c.error_principal)}</span>`:''}<div class="anc-coment">${watariMd(c.comentario||'')}</div></div>`;
}

/* ---------- preguntas nuevas para un ramo o una unidad ---------- */
async function watariQuiz(cid, cod, u, tipo){
  const r=uRamo(cid,cod), b=event?.target?.closest?.('button');
  const un = u!==null ? r.uni[u] : null, n = tipo==='prueba' ? 12 : 6;
  const temas = un ? `Unidad ${u+1}: ${un.t}. Lectura obligatoria: ${un.lect}` : r.uni.map((x,i)=>`Unidad ${i+1}: ${x.t} (${x.lect})`).join(' ');
  const contexto = `${CARRERAS[cid].nombre}, ramo ${cod} ${r.nom}: ${r.desc} ${temas}`;
  const conocidas = (un ? un.quiz : r.uni.flatMap(x=>x.quiz)).map(q=>'- '+String(q.q).replace(/<[^>]+>/g,'')).join('\n');
  if(b){ b.disabled=true; b.dataset.txt=b.textContent; b.textContent='Watari está armando…'; }
  const { data, error }=await watariLlamar({ modo:'quiz', n, tipo, contexto, evitar:conocidas, carrera:cid, ramo:cod, unidad:u });
  if(b && b.isConnected){ b.disabled=false; b.textContent=b.dataset.txt; }
  if(error){ showToast(error); return; }
  const items=data.preguntas.map(p=>({ t:'mc', m:'u', q:esc(p.pregunta), opts:p.opciones.map(esc), ok:p.correcta, exp:esc(p.explicacion) }));
  const titulo = un ? `${cod} · Unidad ${u+1} · quiz nuevo de Watari` : `${cod} · prueba nueva de Watari`;
  inIniciar('ramo', titulo, items, ()=>watariQuiz(cid,cod,u,tipo), uOpts(cid,cod,u,tipo==='prueba'?'prueba':'quiz',true));
}

/* ---------- corregir un texto de Escritura ---------- */
function watariCorregirTexto(){
  const t=(document.getElementById('in-texto')?.value||'').trim();
  if(!t){ showToast('Escribe primero tu texto'); return; }
  const consigna=document.getElementById('in-consigna')?.textContent||'';
  watariAbrir(`Corrige mi texto en inglés. Consigna: "${consigna}"\n\nMarca cada error, dame la forma correcta y la regla en una línea. Al final, una versión pulida.\n\n${t}`);
}

watariMontar();
