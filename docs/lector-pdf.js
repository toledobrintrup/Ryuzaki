/* ============================================================
   RYUZAKI — lector-pdf.js · El PDF en la sala de lectura
   Tres mesas: Papel · Texto · Página, con Watari mirando la misma hoja.
   - El PDF completo se queda en el equipo (Mac o iPad): se lee aquí con pdf.js
     y, si se puede, se guarda en el almacenamiento privado del navegador (OPFS)
     para no tener que elegirlo cada vez. Nunca se sube entero.
   - Solo suben las hojas del tramo que se va a leer, como JPEG, a una carpeta
     privada de la cuenta (bucket "hojas", migración 011). Nadie más las ve.
   - En el teléfono nunca se dibuja el PDF para leer: solo se muestran las
     hojas ya preparadas.
   - Nada se adivina: si una página o un rango no se sabe, se pregunta.
   - Modo demo: sin Supabase; las hojas quedan en memoria, en esta pestaña.
   ============================================================ */
const LEC_PDF_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/';
const LEC_PDF_LADO = 1568;        // lado largo de cada hoja, en píxeles
const LEC_PDF_CALIDAD = 0.82;     // JPEG
const LEC_PDF_MAX = 40;           // hojas por tramo
const LEC_PDF_LOTE = 6;           // hojas por tanda al pasar a texto
const LEC_PDF = {
  lib:null,                 // promesa de pdf.js (se carga solo al montar o preparar)
  docs:new Map(),           // huella → { file, doc }
  urls:new Map(),           // "libro/hoja" → promesa de blob URL (para ver)
  demo:new Map(),           // modo demo: "libro/hoja" → Blob (en vez del bucket)
  uid:null,
  prep:null,                // la preparación en curso
  cola:[],                  // preparaciones en espera
  capa:null,                // lo que muestra la capa (rango, desfase, visor)
  maxData:50*1024*1024,     // hasta aquí el PDF va entero al worker; más grande, por pedazos
};
let lecPdfObsHojas=null;

const lecPdfTu = () => typeof currentPage!=='undefined' && currentPage==='ramo';   // en el ramo se tutea; en la sala, de usted
const lecPdfV = (usted, tu) => lecPdfTu() ? tu : usted;

/* ---------- pdf.js y los archivos ---------- */
function lecPdfLib(){
  if(!LEC_PDF.lib){
    LEC_PDF.lib=import(LEC_PDF_CDN+'legacy/build/pdf.min.mjs').then(lib=>{ lib.GlobalWorkerOptions.workerSrc=LEC_PDF_CDN+'legacy/build/pdf.worker.min.mjs'; return lib; });
    LEC_PDF.lib.catch(()=>{ LEC_PDF.lib=null; });
  }
  return LEC_PDF.lib;
}
/* huella: sha-256 del primer MB + "|" + tamaño. Reconoce el mismo archivo sin leerlo entero */
async function lecPdfHuella(file){
  const h=await crypto.subtle.digest('SHA-256', await file.slice(0,1048576).arrayBuffer());
  return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('')+'|'+file.size;
}
async function lecPdfCargar(file){
  const lib=await lecPdfLib();
  const op={ cMapUrl:LEC_PDF_CDN+'cmaps/', cMapPacked:true, standardFontDataUrl:LEC_PDF_CDN+'standard_fonts/', wasmUrl:LEC_PDF_CDN+'wasm/', isEvalSupported:false };
  if(file.size<=LEC_PDF.maxData) op.data=new Uint8Array(await file.arrayBuffer());
  else {   // libros grandes: el worker pide solo los pedazos que necesita
    const tr=new lib.PDFDataRangeTransport(file.size, new Uint8Array(await file.slice(0,262144).arrayBuffer()));
    tr.requestDataRange=(a,z)=>{ file.slice(a,z).arrayBuffer().then(buf=>tr.onDataRange(a,new Uint8Array(buf))).catch(e=>console.error('lector-pdf, pedazo:',e)); };
    Object.assign(op,{ range:tr, disableAutoFetch:true, disableStream:true, rangeChunkSize:262144 });
  }
  try{ return await lib.getDocument(op).promise; }
  catch(e){
    if(e?.name==='PasswordException') throw new Error('Ese PDF tiene candado (contraseña): la app no lo abre.');
    if(e?.name==='InvalidPDFException') throw new Error('Ese archivo no es un PDF válido.');
    throw new Error('No se pudo abrir el PDF: '+(e?.message||e));
  }
}
/* abre un archivo elegido: queda en memoria. En el equipo (OPFS) se guarda recién cuando se sabe que es el PDF
   de un libro (lecPdfOpfsGuardar al montar o al elegirlo de nuevo): un archivo elegido por error no queda copiado */
async function lecPdfAbrirArchivo(file, huella=null){
  if(!file) throw new Error('Falta el archivo');
  if(!/pdf/i.test(file.type||'') && !/\.pdf$/i.test(file.name||'')) throw new Error('Ese archivo no es un PDF.');
  huella=huella||await lecPdfHuella(file);
  const ya=LEC_PDF.docs.get(huella);
  if(ya?.doc) return { doc:ya.doc, huella, file };
  const doc=await lecPdfCargar(file);
  LEC_PDF.docs.set(huella,{ file, doc }); lecPdfLimpiarDocs(huella);
  return { doc, huella, file };
}
/* a lo más dos PDF abiertos a la vez: los demás sueltan la memoria (el archivo queda).
   Nunca se cierra el que se está preparando ni el que muestra la capa */
function lecPdfLimpiarDocs(actual){
  const enUso=[LEC_PDF.prep?.doc, LEC_PDF.capa?.doc].filter(Boolean);
  const abiertos=[...LEC_PDF.docs.entries()].filter(([h,x])=>x.doc && h!==actual && !enUso.includes(x.doc));
  abiertos.slice(0, Math.max(0, abiertos.length-1)).forEach(([,x])=>{ lecPdfCerrarDoc(x.doc); x.doc=null; });
}
/* un PDF que ningún libro usa: fuera de la memoria y del equipo */
function lecPdfOlvidar(huella){
  if(!huella || LEC.libros.some(b=>b.pdf?.huella===huella)) return;
  const x=LEC_PDF.docs.get(huella);
  if(x?.doc && (x.doc===LEC_PDF.prep?.doc || x.doc===LEC_PDF.capa?.doc)) return;   // en uso: se barre al volver a cargar
  lecPdfCerrarDoc(x?.doc); LEC_PDF.docs.delete(huella); lecPdfOpfsBorrar(huella);
}
function lecPdfCerrarDoc(doc){ try{ if(typeof doc?.destroy==='function') doc.destroy(); else doc?.loadingTask?.destroy(); }catch(e){} }
const lecPdfOpfsNombre = huella => String(huella).replace(/[^a-z0-9]/gi,'-')+'.pdf';
async function lecPdfOpfsDir(){ const raiz=await navigator.storage.getDirectory(); return raiz.getDirectoryHandle('libros',{ create:true }); }
async function lecPdfOpfsGuardar(huella, file){
  try{
    if(!navigator.storage?.getDirectory) return false;
    const est=await navigator.storage.estimate?.();
    if(est && est.quota && est.quota-est.usage < file.size*1.2) return false;
    const fh=await (await lecPdfOpfsDir()).getFileHandle(lecPdfOpfsNombre(huella),{ create:true });
    if(typeof fh.createWritable!=='function') return false;   // Safari antiguo: queda solo en memoria
    const w=await fh.createWritable(); await w.write(file); await w.close();
    return true;
  }catch(e){ console.info('lector-pdf: el PDF no quedó guardado en el equipo:', e?.name||e); return false; }
}
async function lecPdfOpfsLeer(huella){
  try{
    if(!navigator.storage?.getDirectory) return null;
    const f=await (await (await lecPdfOpfsDir()).getFileHandle(lecPdfOpfsNombre(huella))).getFile();
    return f.size===+String(huella).split('|')[1] ? f : null;
  }catch(e){ return null; }
}
async function lecPdfOpfsBorrar(huella){ try{ await (await lecPdfOpfsDir()).removeEntry(lecPdfOpfsNombre(huella)); }catch(e){} }
/* ¿está el PDF en este equipo? (en memoria o en OPFS). Barato: no lo abre */
async function lecPdfEnEquipo(huella){
  if(!huella) return null;
  const x=LEC_PDF.docs.get(huella); if(x?.file) return x.file;
  const f=await lecPdfOpfsLeer(huella); if(f) LEC_PDF.docs.set(huella,{ file:f, doc:null });
  return f;
}
/* el PDF del equipo, abierto: { doc, file } o null */
async function lecPdfDelEquipo(huella){
  const f=await lecPdfEnEquipo(huella); if(!f) return null;
  const x=LEC_PDF.docs.get(huella);
  if(!x.doc){ try{ x.doc=await lecPdfCargar(f); lecPdfLimpiarDocs(huella); }catch(e){ console.error('lector-pdf:',e); return null; } }
  return x;
}

/* ---------- montar: elegir el PDF del libro ---------- */
function lecPdfElegir(cb){
  document.getElementById('lec-pdf-elegir')?.remove();
  const inp=document.createElement('input'); inp.type='file'; inp.accept='application/pdf,.pdf'; inp.id='lec-pdf-elegir'; inp.hidden=true;
  inp.addEventListener('change',()=>{ const f=inp.files?.[0]; inp.remove(); if(f) cb(f); });
  document.body.appendChild(inp); inp.click();
}
function lecPdfMontar(libroId){
  if(!lecPuede()) return;
  if(LEC_PDF._montando){ showToast('Ya está leyendo un PDF: un momento'); return; }
  lecPdfElegir(f=>lecPdfMontarArchivo(libroId,f));
}
async function lecPdfIndice(doc){
  let raiz=null; try{ raiz=await doc.getOutline(); }catch(e){ return []; }
  const out=[];
  const hoja=async dest=>{
    try{
      let d=dest; if(typeof d==='string') d=await doc.getDestination(d);
      if(!Array.isArray(d) || d[0]==null) return null;
      return typeof d[0]==='object' ? await doc.getPageIndex(d[0]) : Number.isInteger(d[0]) ? d[0] : null;
    }catch(e){ return null; }
  };
  const recorrer=async(items,n)=>{
    for(const it of items||[]){
      if(out.length>=400) return;
      const t=String(it.title||'').replace(/\s+/g,' ').trim().slice(0,200), i=await hoja(it.dest);
      if(t && Number.isInteger(i)) out.push({ t, i, n });
      if(n<1) await recorrer(it.items,n+1);
    }
  };
  await recorrer(raiz,0);
  return out;
}
async function lecPdfEtiquetas(doc){
  let e=null; try{ e=await doc.getPageLabels(); }catch(x){ return null; }
  if(!Array.isArray(e) || !e.length) return null;
  if(e.every((x,i)=>String(x)===String(i+1))) return null;   // iguales al número de hoja: no dicen nada
  return e.map(x=>String(x||'').slice(0,20));
}
const lecPdfNumerico = et => Array.isArray(et) && et.some(x=>/^\d+$/.test(x));
async function lecPdfMontarArchivo(libroId, file){
  const b=lecLibro(libroId); if(!b || !file) return null;
  if(LEC_PDF._montando) return null;
  if(b.pdf && LEC_SES && LEC_SES.paso!=='fin' && LEC_SES.libro?.id===libroId){ showToast('Termine o salga de la sesión de este libro antes de cambiar el PDF'); return null; }
  LEC_PDF._montando=true; lecPdfAviso('Leyendo el PDF…');
  let huella=null;
  try{
    const ab=await lecPdfAbrirArchivo(file), doc=ab.doc; huella=ab.huella;
    const [etiquetas, indice]=await Promise.all([lecPdfEtiquetas(doc), lecPdfIndice(doc)]);
    const prev=b.pdf;
    const pdf={ nombre:recorte(file.name||'libro.pdf',200), bytes:file.size, paginas:doc.numPages, huella, etiquetas, indice,
      desfase: prev?.huella===huella && Number.isInteger(prev.desfase) ? prev.desfase : null };
    if(!await lecUpd('lector_libros',libroId,{ pdf })){ lecPdfOlvidar(huella); return null; }
    b.pdf=pdf;
    lecPdfOpfsGuardar(huella, file);   // ya es el PDF del libro: queda en el equipo (de mejor esfuerzo, sin esperar)
    if(prev?.huella && prev.huella!==huella){   // otro archivo (otra edición, o el mismo anotado): lo preparado con el anterior se rehace con este
      lecPdfOlvidar(prev.huella);   // el PDF anterior sale del equipo, si ningún otro libro lo usa
      await lecPdfDetenerLibro(libroId);   // nada del anterior sigue subiendo
      for(const t of lecTramosDe(libroId).filter(t=>t.hojas?.length || t.pdf_desde!=null)){
        if(await lecUpd('lector_tramos',t.id,{ pdf_desde:null, pdf_hasta:null, hojas:null })){ t.pdf_desde=null; t.pdf_hasta=null; t.hojas=null; }
      }
      for(const k of [...LEC_PDF.demo.keys()]) if(k.startsWith(libroId+'/')) LEC_PDF.demo.delete(k);
      for(const [k,pr] of [...LEC_PDF.urls.entries()]) if(k.startsWith(libroId+'/')){ pr.then(URL.revokeObjectURL).catch(()=>{}); LEC_PDF.urls.delete(k); }
      if(!lecDemo()){ const uid=await lecPdfUid(); if(uid) lecPdfBorrarCarpeta(uid, libroId); }   // las hojas viejas no se mezclan con las nuevas
    }
    showToast(`PDF montado · ${pdf.paginas} hojas · ${indice.length?`índice de ${indice.length} entradas`:'sin índice'}`);
    if(['libro','ramo'].includes(currentPage)) rerender();
    if(!lecPdfNumerico(etiquetas) && pdf.desfase==null) lecPdfPedirDesfase(libroId);
    return pdf;
  }catch(e){ console.error('lector-pdf:',e); lecPdfOlvidar(huella); showToast(e.message||'No se pudo leer el PDF'); return null; }
  finally{ LEC_PDF._montando=false; lecPdfAviso(null); }
}

/* ---------- páginas impresas ↔ hojas del PDF ----------
   hoja i (desde 0) ↔ página impresa p: i = p − 1 + desfase, o según las etiquetas del PDF */
function lecPdfEtq(libro, i){
  const pdf=libro?.pdf; if(!pdf || !Number.isInteger(i)) return null;
  if(Array.isArray(pdf.etiquetas)){ const e=pdf.etiquetas[i]; if(e) return e; }
  if(Number.isInteger(pdf.desfase)){ const p=i+1-pdf.desfase; return p>0 ? String(p) : null; }
  return null;
}
function lecPdfHojaDe(libro, p){
  const pdf=libro?.pdf, v=String(p??'').trim().toLowerCase(); if(!pdf || !v) return null;
  if(Array.isArray(pdf.etiquetas)){ const i=pdf.etiquetas.findIndex(x=>String(x).toLowerCase()===v); if(i>=0) return i; }
  if(Number.isInteger(pdf.desfase) && /^\d+$/.test(v)){ const i=+v-1+pdf.desfase; return i>=0 && i<pdf.paginas ? i : null; }
  return null;
}
const lecPdfSinPaginas = libro => !!libro?.pdf && !lecPdfNumerico(libro.pdf.etiquetas) && !Number.isInteger(libro.pdf.desfase);
const lecPdfRef = (etq, i) => etq ? `p. ${etq}` : `hoja ${i+1}`;
const lecPdfRefDe = (libro, i) => lecPdfRef(lecPdfEtq(libro,i), i);

/* ---------- el rango de un tramo ----------
   De tramo.pdf_desde/hasta si ya se confirmó; si no, de "desde" y "hasta":
   "cap. 5", "caps. 6 y 7", "capítulo 5", "secciones 1.1, 1.2 y 1.5", "cap. 3, secciones 3A y 3B",
   "secciones 5B a 5D", o páginas impresas "p. 21"–"p. 34". Contra el índice, por número o por título.
   El fin es la hoja anterior a la entrada siguiente del mismo nivel o superior. Si no se puede, null. */
const lecPdfN = t => String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
function lecPdfPiezas(txt){
  const out=[]; let tipo=null;
  const partes=lecPdfN(txt).replace(/\([^)]*\)/g,' ').split(/\s*(?:,|;|&|\by\b|\band\b)\s*/);
  for(let parte of partes){
    parte=parte.replace(/\.\s*$/,'').trim(); if(!parte) continue;
    let t=tipo, resto=parte, m;
    if((m=parte.match(/^(?:capitulos?|chapters?|chaps?\.?|caps?\.?|ch\.)(?![a-z])\s*(.+)$/))){ t='cap'; resto=m[1]; }
    else if((m=parte.match(/^(?:secciones|seccion|sections?|secs?\.|§+)(?![a-z])\s*(.+)$/))){ t='sec'; resto=m[1]; }
    else if((m=parte.match(/^(?:paginas?|pages?|pags?\.?|pp?\.)(?![a-z])\s*(.+)$/))){ t='pag'; resto=m[1]; }
    else if(!t && /^\d+(\s*-\s*\d+)?$/.test(parte)) t='pag';
    if(!t) continue;
    const r=resto.match(/^(\S+?)\s*(?:-|\ba\b|\bal\b|\bhasta\b|\bto\b)\s*(\S+)$/);
    const limpio=x=>String(x||'').replace(/^§\s*/,'').replace(/\.$/,'');
    const a=limpio(r?r[1]:resto), z=limpio(r?r[2]:resto);
    const ok=x=>/^(\d+(\.\d+)*[a-z]?|[ivxlcdm]+)$/.test(x);
    if(!ok(a) || !ok(z)) continue;
    tipo=t; out.push({ tipo:t, a, z });
  }
  const secs=out.filter(p=>p.tipo==='sec');   // "cap. 3, secciones 3A y 3B": valen las secciones
  return out.filter(p=>!(p.tipo==='cap' && secs.some(x=>x.a.startsWith(p.a) && /^[.a-z]/.test(x.a.slice(p.a.length)))));
}
/* la entrada del índice para un capítulo o una sección: { k, unica } o null */
function lecPdfEntrada(indice, tipo, id){
  const ex=id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), fin='(?![0-9a-z]|\\.[0-9a-z])';
  const pal = tipo==='cap' ? '(?:chapter|chap\\.?|ch\\.|capitulo|cap\\.?|lecture|leccion|unit|unidad|tema)' : '(?:section|seccion|sec\\.?|§)';
  const con=new RegExp(`^${pal}\\s*${ex}${fin}`), sin=new RegExp(`^${ex}${fin}`);
  const puedeSin = tipo!=='cap' || /^(\d+|[ivxlcdm]+)$/.test(id);
  let mejor=0, cand=[];
  indice.forEach((e,k)=>{
    const t=lecPdfN(e.t).replace(/^(\d+)\.([a-z])\b/,'$1$2');
    const pts = con.test(t) ? 2 : puedeSin && sin.test(t) ? 1 : 0;
    if(!pts) return;
    if(pts>mejor){ mejor=pts; cand=[]; }
    if(pts===mejor) cand.push(k);
  });
  if(!cand.length) return null;
  const nivel=Math.min(...cand.map(k=>indice[k].n)), top=cand.filter(k=>indice[k].n===nivel);
  return { k:top[0], unica:top.length===1 };
}
function lecPdfFinDe(pdf, k){
  const e=pdf.indice[k];
  for(let j=k+1;j<pdf.indice.length;j++) if(pdf.indice[j].n<=e.n) return Math.max(e.i, pdf.indice[j].i-1);
  return pdf.paginas-1;
}
/* el título de una entrada sin su número: "Chapter 5. Limits" → "limits" */
const lecPdfTituloSolo = t => lecPdfN(t).replace(/^(?:chapter|chap\.?|ch\.|capitulo|cap\.?|section|seccion|sec\.?|§|part|parte|lecture|unit)?\s*(?:(?:\d+(?:\.\d+)*[a-z]?|[ivxlcdm]+)(?=[\s.:)\-]|$))?\s*[.:)\-]?\s*/,'').trim();
/* los nombres que da la unidad entre paréntesis: "Spivak, caps. 3 y 4 (Functions; Graphs)." */
function lecPdfNombresDe(tramo){
  const un = tramo?.ramo && tramo.unidad!=null && typeof U_IDX!=='undefined' ? U_IDX[tramo.ramo]?.uni?.[tramo.unidad] : null;
  const m=String(un?.lect||'').split(/\.\s+Apoyo:/)[0].match(/\(([^)]*)\)/);
  return m ? m[1].split(/;/).map(lecPdfN).filter(x=>x.length>2) : [];
}
function lecPdfRango(libro, tramo){
  const pdf=libro?.pdf; if(!pdf || !tramo) return null;
  const N=pdf.paginas, idx=pdf.indice||[];
  const valido = r => r && Number.isInteger(r.desde) && Number.isInteger(r.hasta) && r.desde>=0 && r.hasta<N && r.hasta>=r.desde;
  if(Number.isInteger(tramo.pdf_desde) && Number.isInteger(tramo.pdf_hasta)){
    const r={ desde:tramo.pdf_desde, hasta:tramo.pdf_hasta, seguro:true, fuente:'confirmado' }; return valido(r) ? r : null;
  }
  const piezas=[...lecPdfPiezas(tramo.desde), ...lecPdfPiezas(tramo.hasta)];
  const nombres=lecPdfNombresDe(tramo);
  if(piezas.length){ const r=(()=>{
    let desde=Infinity, hasta=-Infinity, seguro=true; const usadas=[];
    for(const p of piezas){
      if(p.tipo==='pag'){
        const a=lecPdfHojaDe(libro,p.a), z=lecPdfHojaDe(libro,p.z); if(a==null || z==null) return null;
        desde=Math.min(desde,a,z); hasta=Math.max(hasta,a,z);
        if(p.a===p.z && !lecPdfPiezas(tramo.hasta).length && piezas.length===1) return null;   // una sola página sin "hasta": no se adivina el fin
        continue;
      }
      const ea=lecPdfEntrada(idx,p.tipo,p.a), ez=p.z===p.a ? ea : lecPdfEntrada(idx,p.tipo,p.z);
      if(!ea || !ez) return null;
      if(!ea.unica || !ez.unica) seguro=false;
      usadas.push(ea.k, ez.k);
      desde=Math.min(desde, idx[ea.k].i); hasta=Math.max(hasta, lecPdfFinDe(pdf, ez.k));
    }
    /* si la unidad trae los nombres, deben calzar con lo encontrado (otra edición numera distinto) */
    if(nombres.length && usadas.length){ const ts=usadas.map(k=>lecPdfTituloSolo(idx[k].t)); if(!nombres.every(n=>ts.some(t=>t===n || t.startsWith(n)))) seguro=false; }
    const r={ desde, hasta, seguro, fuente:piezas.every(p=>p.tipo==='pag')?'paginas':'indice' };
    return valido(r) ? r : null;
  })(); if(r) return r; }   // si por número no calza, se prueba por los nombres de la unidad
  /* por título: los nombres de la unidad, o el título del tramo, iguales a una entrada del índice */
  const buscar=[...nombres, lecPdfN(tramo.titulo)].filter(x=>x.length>3);
  for(const lista of [nombres, buscar.slice(nombres.length)]){
    if(!lista.length) continue;
    const ks=lista.map(n=>{ const c=idx.map((e,k)=>lecPdfTituloSolo(e.t)===n?k:-1).filter(k=>k>=0); return c.length===1 ? c[0] : null; });
    if(ks.some(k=>k==null)) continue;
    const r={ desde:Math.min(...ks.map(k=>idx[k].i)), hasta:Math.max(...ks.map(k=>lecPdfFinDe(pdf,k))), seguro:lista===nombres, fuente:'titulo' };
    if(valido(r)) return r;
  }
  return null;
}

/* ---------- dibujar una hoja ---------- */
/* zona (opcional): { x, y, w, h } en fracciones de la hoja; se dibuja solo ese pedazo, más nítido */
async function lecPdfDibujar(doc, i, lado, zona=null){
  const page=await doc.getPage(i+1);
  try{
    const v1=page.getViewport({ scale:1 });
    let vp, w, h;
    if(!zona){ const k=lado/Math.max(v1.width,v1.height); vp=page.getViewport({ scale:k }); w=Math.round(vp.width); h=Math.round(vp.height); }
    else {
      const W=v1.width*zona.w, H=v1.height*zona.h, k=Math.min(lado/Math.max(W,H), 8);
      vp=page.getViewport({ scale:k, offsetX:-v1.width*zona.x*k, offsetY:-v1.height*zona.y*k }); w=Math.max(1,Math.round(W*k)); h=Math.max(1,Math.round(H*k));
    }
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    const ctx=c.getContext('2d',{ alpha:false }); ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
    /* intent 'print': no depende de requestAnimationFrame, así sigue aunque la pestaña quede atrás */
    await page.render({ canvas:c, canvasContext:ctx, viewport:vp, intent:'print' }).promise;
    return c;
  } finally { try{ page.cleanup(); }catch(e){} }
}
const lecPdfSoltarCanvas = c => { if(c){ c.width=0; c.height=0; } };
async function lecPdfJpeg(c, q=LEC_PDF_CALIDAD){
  let b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',q));
  if(b && b.size>5*1024*1024) b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.6));
  if(!b) throw new Error('No se pudo convertir la hoja a JPEG');
  return b;
}
async function lecPdfMiniatura(doc, i, lado){
  const c=await lecPdfDibujar(doc,i,lado);
  try{ return URL.createObjectURL(await lecPdfJpeg(c,0.8)); } finally { lecPdfSoltarCanvas(c); }
}

/* ---------- preparar: dibujar las hojas del tramo y subirlas ---------- */
async function lecPdfUid(){
  if(LEC_PDF.uid) return LEC_PDF.uid;
  try{ const { data }=await getDb().auth.getSession(); LEC_PDF.uid=data?.session?.user?.id||null; }catch(e){}
  return LEC_PDF.uid;
}
/* los errores que se muestran tal cual; los demás (de pdf.js o del navegador, en inglés) salen con un aviso en castellano */
const lecPdfError = msg => Object.assign(new Error(msg), { nuestro:true });
async function lecPdfSubir(uid, libroId, i, blob){
  if(lecDemo()){ LEC_PDF.demo.set(libroId+'/'+i, blob); return; }
  const ruta=`${uid}/${libroId}/${i}.jpg`;
  for(let intento=0;;intento++){
    const { error }=await getDb().storage.from('hojas').upload(ruta, blob, { upsert:true, contentType:'image/jpeg' });
    if(!error) return;
    if(intento){ console.error('lector-pdf, subir:',error); throw lecPdfError('No se pudo subir la hoja '+(i+1)+': revise la conexión e intente de nuevo'); }
  }
}
/* prepara un tramo: devuelve una promesa que dice si quedó listo. En silencio: sin aviso ni panel */
function lecPdfPreparar(tramoId, op={}){
  return new Promise(ok=>{
    const p=LEC_PDF.prep;
    if(p?.tramoId===tramoId){ if(!op.silencioso && p.silencioso){ p.silencioso=false; lecPdfPintarProgreso(); } p.oks.push(ok); return; }
    if(op.silencioso){
      if(LEC_PDF.cola.some(j=>j.tramoId===tramoId)) return ok(false);
      LEC_PDF.cola.push({ tramoId, silencioso:true, oks:[ok] });
    } else {
      const ya=LEC_PDF.cola.find(j=>j.tramoId===tramoId);
      if(ya){ ya.silencioso=false; ya.oks.push(ok); LEC_PDF.cola=[ya, ...LEC_PDF.cola.filter(j=>j!==ya)]; }
      else LEC_PDF.cola.unshift({ tramoId, silencioso:false, oks:[ok] });
      if(p?.silencioso){ p.cancelar=true; p.devolver=true; }   // lo pedido pasa adelante; el silencioso vuelve a la cola
    }
    lecPdfTrabajar();
  });
}
async function lecPdfTrabajar(){
  if(LEC_PDF.prep) return;
  const job=LEC_PDF.cola.shift(); if(!job) return;
  let fin; const termino=new Promise(r=>{ fin=r; });
  const p=LEC_PDF.prep={ ...job, hecho:0, total:0, cancelar:false, termino };
  lecPdfPintarProgreso();
  let ok=false;
  try{ ok=await lecPdfPrepararYa(p); }
  catch(e){ console.error('lector-pdf, preparar:',e); if(!p.silencioso && !p.quitado) showToast(e?.nuestro ? e.message : lecPdfV('No se pudieron preparar las hojas: intente de nuevo','No se pudieron preparar las hojas: intenta de nuevo')); }
  LEC_PDF.prep=null; lecPdfPintarProgreso(); fin();
  if(p.devolver && !ok) LEC_PDF.cola.push({ tramoId:p.tramoId, silencioso:true, oks:p.oks });
  else p.oks.forEach(f=>f(ok));
  if(ok && !p.silencioso) lecPdfSiguientes(p.tramoId);
  /* lo pedido redibuja la lista o la lectura; lo silencioso no, para no borrar lo que se esté escribiendo */
  if(ok && !p.silencioso && ['libro','ramo'].includes(currentPage)) rerender();
  if(ok && !p.silencioso && LEC_SES?.tramo?.id===p.tramoId) lecPdfRepintar(LEC_SES);
  lecPdfTrabajar();
}
/* antes de quitar un libro: sale de la cola lo suyo y se para lo que se está preparando, esperando las subidas en
   vuelo (a lo más 20 s: lo que quede lo barre lecPdfBarrer al volver a cargar). Así nada cae en su carpeta después */
async function lecPdfDetenerLibro(libroId){
  const deEl = id => LEC.tramos.find(t=>t.id===id)?.libro_id===libroId;
  LEC_PDF.cola=LEC_PDF.cola.filter(j=>{ if(!deEl(j.tramoId)) return true; j.oks.forEach(f=>f(false)); return false; });
  const p=LEC_PDF.prep;
  if(p && deEl(p.tramoId)){ p.cancelar=true; p.devolver=false; p.quitado=true; await Promise.race([p.termino, new Promise(r=>setTimeout(r,20000))]); }
}
/* redibuja la lectura sin pisar lo que se está haciendo: si escribe, marca una zona o tiene un campo a medias, espera */
function lecPdfOcupado(){
  if(LEC_ESCRIBE || document.querySelector('.lec-hoja.marcando')) return true;
  const a=document.activeElement;
  if(a && a.closest?.('#view') && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return true;
  return [...document.querySelectorAll('#view input.form-input, #view textarea')].some(x=>x.value.trim());
}
function lecPdfRepintar(s){
  clearTimeout(lecPdfRepintar._t);
  if(!s || LEC_SES!==s || currentPage!=='lectura' || s.paso!=='lectura' || s.mirando) return;
  if(lecPdfOcupado()){ lecPdfRepintar._t=setTimeout(()=>lecPdfRepintar(s),1500); return; }
  go('lectura',{ quieto:true });
}
async function lecPdfPrepararYa(p){
  const t=LEC.tramos.find(x=>x.id===p.tramoId), b=t && lecLibro(t.libro_id);
  if(!t || !b?.pdf) throw lecPdfError('Ese libro no tiene el PDF montado');
  const r=lecPdfRango(b,t);
  if(!r || (p.silencioso && !r.seguro)){ if(!p.silencioso) showToast('Primero confirme las páginas del tramo'); return false; }
  const n=r.hasta-r.desde+1;
  if(n>LEC_PDF_MAX){ if(!p.silencioso) showToast(`Son ${n} hojas: Watari mira hasta ${LEC_PDF_MAX} por tramo. Divídalo en partes.`); return false; }
  if(lecPdfSinPaginas(b)){ if(!p.silencioso) showToast('Falta saber qué página impresa es cada hoja'); return false; }
  const x=await lecPdfDelEquipo(b.pdf.huella);
  if(!x?.doc){ if(!p.silencioso) showToast('El PDF de este libro no está en este equipo'); return false; }
  const doc=p.doc=x.doc;   // queda marcado como en uso: lecPdfLimpiarDocs no lo cierra mientras se prepara
  const uid=lecDemo() ? null : await lecPdfUid();
  if(!lecDemo() && !uid) throw lecPdfError('Sin sesión: no se pueden subir las hojas');
  p.total=n; lecPdfPintarProgreso();
  const hojas=[], subiendo=new Set();
  let falla=null;
  for(let i=r.desde;i<=r.hasta;i++){
    if(p.cancelar || falla) break;
    const c=await lecPdfDibujar(doc,i,LEC_PDF_LADO);
    const w=c.width, h=c.height; let blob;
    try{ blob=await lecPdfJpeg(c); } finally { lecPdfSoltarCanvas(c); }
    if(p.cancelar) break;   // se canceló mientras dibujaba: esa hoja ya no sube
    const etq=lecPdfEtq(b,i)||'';   // sin número impreso: no se inventa (queda "hoja N")
    const sube=lecPdfSubir(uid,b.id,i,blob).then(()=>{ p.hecho++; lecPdfPintarProgreso(); }).catch(e=>{ falla=e; }).finally(()=>subiendo.delete(sube));
    subiendo.add(sube);
    if(subiendo.size>=3) await Promise.race(subiendo);   // dibuja la que sigue mientras suben las anteriores
    hojas.push({ i, etq:recorte(etq,20), w, h, hu:b.pdf.huella.slice(0,16) });
  }
  await Promise.all(subiendo);
  if(falla) throw falla;
  if(p.cancelar){ if(!p.silencioso && !p.devolver && !p.quitado) showToast('Preparación cancelada'); return false; }
  const cambios={ hojas, pdf_desde:r.desde, pdf_hasta:r.hasta };
  if(!await lecUpd('lector_tramos',t.id,cambios)) return false;
  Object.assign(t,cambios);
  hojas.forEach(hj=>{ const k=b.id+'/'+hj.i, u=LEC_PDF.urls.get(k); if(u){ u.then(URL.revokeObjectURL).catch(()=>{}); LEC_PDF.urls.delete(k); } });   // si se rehízo, que se vea la nueva
  if(!p.silencioso) showToast(`Hojas listas: ${n} ${n===1?'hoja':'hojas'}, ${lecPdfRefDe(b,r.desde)}${n>1?'–'+(lecPdfEtq(b,r.hasta)||'hoja '+(r.hasta+1)):''}`);
  return true;
}
/* después, en silencio, los 2 tramos siguientes del mismo ramo que ya existen, si su rango está confirmado o se infiere
   sin dudas: primero las otras partes de la misma unidad, después las unidades que siguen. No crea tramos de unidades
   que él no ha abierto (así sigue a mano "Divídelo en partes"). En el teléfono no: ahí no se dibuja el PDF sin pedirlo */
async function lecPdfSiguientes(tramoId){
  try{
    if(lecAngosto()) return;
    const t=LEC.tramos.find(x=>x.id===tramoId), b=t && lecLibro(t.libro_id); if(!b?.pdf || lecPdfSinPaginas(b)) return;
    if(!await lecPdfEnEquipo(b.pdf.huella)) return;
    const cod=t.ramo||b.ramo, r=cod && typeof U_IDX!=='undefined' ? U_IDX[cod] : null;
    let cand=[];
    if(r?.uni?.length && t.unidad!=null){
      const delRamo=lecTramosRamo(b.id,cod);
      cand.push(...delRamo.filter(x=>x.unidad===t.unidad && x.orden>t.orden));
      for(let u=t.unidad+1; u<=t.unidad+2 && u<r.uni.length; u++) cand.push(...delRamo.filter(x=>x.unidad===u));
    } else {
      const todos=cod ? lecTramosRamo(b.id,cod) : lecTramosDe(b.id), k=todos.findIndex(x=>x.id===t.id);
      if(k>=0) cand=todos.slice(k+1);
    }
    cand=cand.filter(x=>!x.hojas?.length).slice(0,2);
    for(const x of cand){
      const rg=lecPdfRango(b,x); if(!rg?.seguro || rg.hasta-rg.desde+1>LEC_PDF_MAX) continue;
      lecPdfPreparar(x.id,{ silencioso:true });
    }
  }catch(e){ console.error('lector-pdf, siguientes:',e); }
}
/* el panel quieto de progreso: el botón se crea una vez y solo cambia el texto (así el clic en Cancelar no se pierde) */
function lecPdfPintarProgreso(){
  const p=LEC_PDF.prep, ver=p && !p.silencioso;
  let el=document.getElementById('lec-pdf-prog');
  if(!ver){ if(el && !el.dataset.aviso) el.remove(); return; }
  if(!el){ el=document.createElement('div'); el.id='lec-pdf-prog'; el.className='lec-pdf-prog'; el.setAttribute('role','status'); document.body.appendChild(el); }
  const modo=p.cancelar?'cancelando':'preparando';
  if(el.dataset.aviso || el.dataset.modo!==modo){
    delete el.dataset.aviso; el.dataset.modo=modo;
    el.innerHTML = p.cancelar ? `<span>Cancelando…</span>` : `<span class="lec-pdf-prog-t"></span><button class="btn sm ghost" onclick="lecPdfCancelar()">Cancelar</button>`;
  }
  const tx=el.querySelector('.lec-pdf-prog-t'); if(tx) tx.textContent=`Preparando · ${p.hecho}/${p.total||'…'} hojas`;
}
function lecPdfAviso(txt){
  let el=document.getElementById('lec-pdf-prog');
  if(!txt){ if(el?.dataset.aviso) el.remove(); return; }
  if(LEC_PDF.prep && !LEC_PDF.prep.silencioso) return;
  if(!el){ el=document.createElement('div'); el.id='lec-pdf-prog'; el.className='lec-pdf-prog'; el.setAttribute('role','status'); document.body.appendChild(el); }
  el.dataset.aviso='1'; el.innerHTML=`<span>${esc(txt)}</span>`;
}
function lecPdfCancelar(){ const p=LEC_PDF.prep; if(p){ p.cancelar=true; lecPdfPintarProgreso(); } }

/* ---------- ver las hojas ya preparadas ---------- */
function lecPdfHojaUrl(libroId, i){
  const k=libroId+'/'+i;
  if(LEC_PDF.urls.has(k)) return LEC_PDF.urls.get(k);
  const pr=(async()=>{
    let blob;
    if(lecDemo()){ blob=LEC_PDF.demo.get(k); if(!blob) throw new Error('Esa hoja no está preparada en esta pestaña'); }
    else {
      const uid=await lecPdfUid(); if(!uid) throw new Error('Sin sesión');
      const { data, error }=await getDb().storage.from('hojas').download(`${uid}/${libroId}/${i}.jpg`);
      if(error || !data) throw new Error('No se pudo bajar la hoja '+(i+1));
      blob=data;
    }
    return URL.createObjectURL(blob);
  })();
  LEC_PDF.urls.set(k,pr); pr.catch(()=>{ if(LEC_PDF.urls.get(k)===pr) LEC_PDF.urls.delete(k); });
  return pr;
}
/* al salir del libro: suelta las hojas de la memoria */
function lecPdfSoltar(){
  for(const pr of LEC_PDF.urls.values()) pr.then(URL.revokeObjectURL).catch(()=>{});
  LEC_PDF.urls.clear(); lecPdfObsHojas?.disconnect(); lecPdfObsHojas=null;
  if(LEC_PDF.capa?.tipo==='ver') lecPdfCapaCerrar();
}
/* al quitar un libro: sus hojas del bucket (y del equipo, si ningún otro libro usa ese PDF) */
async function lecPdfBorrarLibro(libroId, huella){
  for(const k of [...LEC_PDF.demo.keys()]) if(k.startsWith(libroId+'/')) LEC_PDF.demo.delete(k);
  for(const [k,pr] of [...LEC_PDF.urls.entries()]) if(k.startsWith(libroId+'/')){ pr.then(URL.revokeObjectURL).catch(()=>{}); LEC_PDF.urls.delete(k); }
  lecPdfOlvidar(huella);   // el PDF sale del equipo si ningún otro libro lo usa (el libro ya salió de LEC.libros)
  if(lecDemo()) return true;
  const uid=await lecPdfUid(); if(!uid) return false;
  return lecPdfBorrarCarpeta(uid, libroId);
}
async function lecPdfBorrarCarpeta(uid, libroId){
  try{
    const st=getDb().storage.from('hojas'), dir=`${uid}/${libroId}`;
    for(let vuelta=0; vuelta<100; vuelta++){
      const { data, error }=await st.list(dir,{ limit:100, offset:0 });
      if(error){ console.error('lector-pdf, borrar hojas:',error); return false; }
      if(!data?.length) return true;
      const { error:e2 }=await st.remove(data.map(f=>`${dir}/${f.name}`));
      if(e2){ console.error('lector-pdf, borrar hojas:',e2); return false; }
      if(data.length<100) return true;
    }
    return true;
  }catch(e){ console.error('lector-pdf, borrar hojas:',e); return false; }
}
/* red de seguridad, al cargar con sesión real y sin apuro: borra las carpetas de hojas de libros que ya no existen
   (un borrado que falló o una subida que llegó tarde) y los PDF del equipo que ningún libro usa (uno elegido por error,
   una edición anterior). La lista de libros se pide de nuevo justo antes, para no tocar uno recién creado en otro equipo */
async function lecPdfBarrer(){
  if(lecDemo() || LEC.estado!=='ok' || lecPdfBarrer._ya) return;
  lecPdfBarrer._ya=true;
  try{
    const db=getDb(), uid=db && await lecPdfUid(); if(!uid) return;
    const { data:libros, error }=await db.from('lector_libros').select('id,pdf'); if(error || !Array.isArray(libros)) return;
    const ids=new Set(libros.map(b=>b.id)), huellas=new Set(libros.map(b=>b.pdf?.huella).filter(Boolean));
    const { data:carpetas, error:e2 }=await db.storage.from('hojas').list(uid,{ limit:1000 });
    if(!e2) for(const f of carpetas||[]){
      if(f.id || !/^[0-9a-f-]{36}$/i.test(f.name) || ids.has(f.name)) continue;   // solo carpetas con forma de id de libro
      if(await lecPdfBorrarCarpeta(uid, f.name)) console.info('lector-pdf: hojas de un libro quitado, borradas');
    }
    if(!navigator.storage?.getDirectory) return;
    const usados=new Set([...huellas, ...LEC_PDF.docs.keys()].map(lecPdfOpfsNombre)), dir=await lecPdfOpfsDir(), fuera=[];
    for await (const [nombre] of dir.entries()) if(!usados.has(nombre)) fuera.push(nombre);
    for(const nombre of fuera){ try{ await dir.removeEntry(nombre); }catch(e){} }
    if(fuera.length) console.info('lector-pdf: PDF sin libro, borrados del equipo:', fuera.length);
  }catch(e){ console.error('lector-pdf, barrer:',e); }
  finally{ lecPdfBarrer._ya=false; }
}

/* ---------- la capa: rango, página impresa, elegir el PDF, ver una hoja ---------- */
function lecPdfCapa(html, clase=''){
  let c=document.getElementById('lec-capa');
  if(!c){
    c=document.createElement('div'); c.id='lec-capa';
    c.addEventListener('click',e=>{ if(e.target===c) lecPdfCapaCerrar(); });
    document.body.appendChild(c);
  }
  c.className='lec-capa'+(clase?' '+clase:'');
  c.innerHTML=`<div class="lec-capa-in" role="dialog" aria-modal="true">${html}</div>`;
  return c;
}
function lecPdfCapaCerrar(){
  const k=LEC_PDF.capa; LEC_PDF.capa=null;
  document.getElementById('lec-capa')?.remove();
  if(k?.urls) k.urls.forEach(u=>URL.revokeObjectURL(u));
  clearTimeout(k?._t);
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape') return;
  const m=document.querySelector('.lec-hoja.marcando'); if(m){ lecPdfMarcarFin(m); return; }
  if(document.getElementById('lec-capa')) lecPdfCapaCerrar();
});
const lecPdfCabCapa = (titulo, sub) => `<div class="ry-head">${ryLabel(titulo, lecPdfTu()?'u':'guarida')}<button class="btn sm ghost" onclick="lecPdfCapaCerrar()" aria-label="Cerrar">✕</button></div>${sub||''}`;

/* "¿qué número de página trae impreso esta hoja?" — una vez por libro, si el PDF no trae etiquetas */
async function lecPdfPedirDesfase(libroId){
  const b=lecLibro(libroId); if(!b?.pdf) return;
  lecPdfCapaCerrar();
  const k=LEC_PDF.capa={ tipo:'desfase', libroId, paso:'buscando', doc:null, dI:Math.min(19, b.pdf.paginas-1), urls:[] };
  lecPdfCapaPintar();
  const x=await lecPdfDelEquipo(b.pdf.huella);
  if(LEC_PDF.capa!==k) return;
  if(!x){ k.paso='elegir'; lecPdfCapaPintar(); return; }
  k.doc=x.doc; lecPdfCapaSeguir(k);
}
function lecPdfDesfaseHtml(k, b){
  return `<p class="ry-body" style="margin:0"><b>¿Qué número de página trae impreso esta hoja?</b></p>
    <span class="ry-small ry-muted">Hoja ${k.dI+1} de ${b.pdf.paginas} del PDF. Con ese número, la app traduce las páginas del libro a las hojas del PDF. Se pregunta una vez.</span>
    <div class="lec-capa-hoja" id="lec-capa-dhoja"><span class="ry-small ry-muted">Dibujando la hoja…</span></div>
    <div class="lec-capa-fila"><input id="lec-capa-dnum" class="form-input" inputmode="numeric" autocomplete="off" placeholder="Número impreso" aria-label="Número de página impreso" onkeydown="if(event.key==='Enter'){event.preventDefault();lecPdfDesfaseGuardar();}"><button class="btn accent" onclick="lecPdfDesfaseGuardar()">Guardar</button></div>
    <div class="ry-row" style="gap:6px"><button class="btn sm ghost" onclick="lecPdfDesfaseOtra()">Esta no trae número: otra hoja</button><button class="btn sm ghost" onclick="lecPdfDesfaseGuardar(0)" title="Las páginas se cuentan como las hojas del PDF">El PDF no trae números</button>${k.tipo==='desfase'?`<button class="btn sm ghost" onclick="lecPdfCapaCerrar()">Después</button>`:''}${k.sesion?`<button class="btn sm" onclick="lecPdfSinHojas()">Leer sin hojas</button>`:''}</div>`;
}
async function lecPdfDesfaseDibujar(k){
  const el=document.getElementById('lec-capa-dhoja'); if(!el || !k.doc) { if(el) el.innerHTML='<span class="ry-small ry-muted">El PDF no está abierto en este equipo.</span>'; return; }
  const dI=k.dI;
  try{
    const u=await lecPdfMiniatura(k.doc, dI, lecAngosto()?900:1300);
    if(LEC_PDF.capa!==k){ URL.revokeObjectURL(u); return; }   // la capa se cerró mientras dibujaba
    k.urls.push(u);
    if(k.dI!==dI) return;
    const e2=document.getElementById('lec-capa-dhoja'); if(e2) e2.innerHTML=`<img src="${u}" alt="Hoja ${dI+1} del PDF">`;
  }catch(e){ console.error(e); el.innerHTML='<span class="ry-small ry-muted">No se pudo dibujar la hoja.</span>'; }
}
function lecPdfDesfaseOtra(){ const k=LEC_PDF.capa, b=k && lecLibro(k.libroId); if(!b) return; k.dI=(k.dI+6)%b.pdf.paginas; lecPdfCapaPintar(); }
async function lecPdfDesfaseGuardar(fijo){
  const k=LEC_PDF.capa, b=k && lecLibro(k.libroId); if(!b?.pdf) return;
  let desfase;
  if(fijo===0) desfase=0;
  else {
    const v=(document.getElementById('lec-capa-dnum')?.value||'').trim();
    if(!/^\d{1,5}$/.test(v)){ showToast(lecPdfV('Escriba el número arábigo que trae impreso; si es romano, pida otra hoja','Escribe el número arábigo que trae impreso; si es romano, pide otra hoja')); return; }
    desfase=k.dI-(+v)+1;
  }
  const pdf={ ...b.pdf, desfase };
  if(!await lecUpd('lector_libros',b.id,{ pdf })) return;
  b.pdf=pdf;
  if(['libro','ramo'].includes(currentPage)) rerender();
  if(LEC_PDF.capa!==k) return;
  if(k.tipo==='rango'){ lecPdfCapaSeguir(k); return; }
  lecPdfCapaCerrar(); showToast(desfase===0 && fijo===0 ? 'Listo: las páginas se cuentan como las hojas del PDF' : 'Listo: ya sé qué página es cada hoja');
}

/* confirmar el rango (una vez por tramo) y preparar. op.sesion: { formato, desde } si viene de empezar a leer */
async function lecPdfConfirmar(tramoId, op={}){
  const t=LEC.tramos.find(x=>x.id===tramoId), b=t && lecLibro(t.libro_id); if(!b?.pdf) return;
  if(LEC_PDF.prep?.tramoId===tramoId){   // se estaba preparando en silencio: se muestra, y al terminar se abre
    const p=LEC_PDF.prep; p.silencioso=false; lecPdfPintarProgreso();
    if(op.sesion) p.oks.push(ok=>{ if(ok) lecIniciar(tramoId, op.sesion.formato, op.sesion.desde); });
    showToast('Ese tramo se está preparando: se abre al terminar'); return;
  }
  lecPdfCapaCerrar();
  const k=LEC_PDF.capa={ tipo:'rango', tramoId, libroId:b.id, sesion:op.sesion||null, paso:'buscando', doc:null, urls:[], miniU:new Map() };
  lecPdfCapaPintar();
  const x=await lecPdfDelEquipo(b.pdf.huella);
  if(LEC_PDF.capa!==k) return;
  if(!x){ k.paso='elegir'; lecPdfCapaPintar(); return; }
  k.doc=x.doc; lecPdfCapaSeguir(k);
}
async function lecPdfCapaArchivo(file){
  const k=LEC_PDF.capa, b=k && lecLibro(k.libroId); if(!b || !file) return;
  k.paso='buscando'; k.error=''; lecPdfCapaPintar();
  try{
    /* primero la huella (lee solo el primer MB): si es otro archivo, no se abre ni se guarda nada */
    const huella=await lecPdfHuella(file);
    if(LEC_PDF.capa!==k) return;
    if(huella!==b.pdf.huella){ k.paso='elegir'; k.error=lecPdfV('Ese archivo no es el PDF que montó para este libro: es otro archivo u otra edición. Si cambió de PDF, móntelo de nuevo desde el libro.','Ese archivo no es el PDF que montaste para este libro: es otro archivo u otra edición. Si cambiaste de PDF, móntalo de nuevo desde el libro.'); lecPdfCapaPintar(); return; }
    const x=await lecPdfAbrirArchivo(file, huella);
    lecPdfOpfsGuardar(huella, file);   // es el del libro: queda en el equipo para la próxima vez
    if(LEC_PDF.capa!==k) return;
    k.doc=x.doc; lecPdfCapaSeguir(k);
  }catch(e){ if(LEC_PDF.capa!==k) return; k.paso='elegir'; k.error=e.message; lecPdfCapaPintar(); }
}
function lecPdfCapaSeguir(k){
  const b=lecLibro(k.libroId); if(!b?.pdf){ lecPdfCapaCerrar(); return; }
  if(k.tipo==='desfase'){ k.paso='desfase'; lecPdfCapaPintar(); return; }
  const t=LEC.tramos.find(x=>x.id===k.tramoId); if(!t){ lecPdfCapaCerrar(); return; }
  if(lecPdfSinPaginas(b)){ k.paso='desfase'; k.dI=Math.min(19,b.pdf.paginas-1); lecPdfCapaPintar(); return; }
  const r=lecPdfRango(b,t);
  k.paso='rango'; k.d=r?.desde??null; k.h=r?.hasta??null; k.fuente=r?.fuente||null;
  k.dTxt=r ? (lecPdfEtq(b,r.desde)||'') : ''; k.hTxt=r ? (lecPdfEtq(b,r.hasta)||'') : '';
  lecPdfCapaPintar();
}
function lecPdfCapaPintar(){
  const k=LEC_PDF.capa; if(!k) return;
  if(k.tipo==='ver'){ lecPdfVerPintar(); return; }
  const b=lecLibro(k.libroId); if(!b?.pdf){ lecPdfCapaCerrar(); return; }
  const t=k.tipo==='rango' ? LEC.tramos.find(x=>x.id===k.tramoId) : null; if(k.tipo==='rango' && !t){ lecPdfCapaCerrar(); return; }
  const tu=lecPdfTu();
  const cab = t ? lecPdfCabCapa(k.sesion?'Antes de leer':'Las hojas del tramo', `<div class="lec-capa-t"><b>${esc(t.titulo||'Tramo')}</b><span class="ry-small ry-muted">${esc([lecRango(t), b.titulo].filter(Boolean).join(' · '))}</span></div>`)
    : lecPdfCabCapa('El PDF', `<div class="lec-capa-t"><b>${esc(b.titulo)}</b><span class="ry-small ry-muted">${esc(b.pdf.nombre||'')} · ${b.pdf.paginas} hojas</span></div>`);
  const sinHojas = k.sesion ? `<button class="btn" onclick="lecPdfSinHojas()">Leer sin hojas</button>` : '';
  let cuerpo='';
  if(k.paso==='buscando') cuerpo=`<p class="ry-small ry-soft" style="margin:0">Buscando el PDF en este equipo…</p>`;
  else if(k.paso==='elegir') cuerpo=`<p class="ry-body" style="margin:0">${tu?'El PDF de este libro no está en este equipo. Elígelo de nuevo: se lee aquí y no se sube entero.':'El PDF de este libro no está en este equipo. Elíjalo de nuevo: se lee aquí y no se sube entero.'}</p>
      ${k.error?`<p class="ry-small lec-capa-err" style="margin:0">${esc(k.error)}</p>`:''}
      <div class="ry-row" style="gap:8px"><label class="btn accent"><input type="file" accept="application/pdf,.pdf" hidden onchange="lecPdfCapaArchivo(this.files[0]);this.value=''">Elegir el PDF</label>${sinHojas}</div>`;
  else if(k.paso==='desfase') cuerpo=lecPdfDesfaseHtml(k,b);
  else cuerpo=`${t?.hojas?.length?`<p class="ry-small ry-soft" style="margin:0">${tu?'Las hojas de este tramo ya están listas. Si el rango quedó mal o falta una hoja, ajústalo y vuelve a prepararlas.':'Las hojas de este tramo ya están listas. Si el rango quedó mal o falta una hoja, ajústelo y vuelva a prepararlas.'}</p>`:k.fuente==='confirmado'?'':`<p class="ry-small ry-soft" style="margin:0">${k.d==null?(tu?'No encontré este tramo en el índice del PDF. Escribe las páginas impresas donde empieza y termina.':'No encontré este tramo en el índice del PDF. Escriba las páginas impresas donde empieza y termina.'):`Esto propongo según ${k.fuente==='paginas'?'las páginas del tramo':'el índice del PDF'}. ${tu?'Revisa la primera y la última hoja, y ajusta si hace falta.':'Revise la primera y la última hoja, y ajuste si hace falta.'}`}</p>`}
      ${lecAngosto()?'':`<div class="lec-capa-mini" id="lec-capa-mini"></div>`}
      <div class="lec-pdf-campos"><label><span class="ry-small ry-muted">Desde la página</span><input id="lec-capa-d" class="form-input" value="${esc(k.dTxt||'')}" autocomplete="off" oninput="lecPdfCapaCampos()"></label><label><span class="ry-small ry-muted">Hasta la página</span><input id="lec-capa-h" class="form-input" value="${esc(k.hTxt||'')}" autocomplete="off" oninput="lecPdfCapaCampos()"></label></div>
      <div id="lec-capa-res">${lecPdfCapaResHtml(k,b)}</div>
      ${lecAngosto()?`<span class="ry-small ry-muted">En el teléfono va lento: conviene preparar las hojas en el Mac o el iPad.</span>`:''}
      <div class="ry-row" style="gap:8px" id="lec-capa-acc">${lecPdfCapaAccHtml(k)}</div>`;
  lecPdfCapa(cab+cuerpo);
  if(k.paso==='desfase'){ lecPdfDesfaseDibujar(k); setTimeout(()=>document.getElementById('lec-capa-dnum')?.focus({ preventScroll:true }),40); }
  if(k.paso==='rango') lecPdfCapaMinis(k);
}
function lecPdfCapaResHtml(k, b){
  if(k.d==null || k.h==null) return k.dTxt||k.hTxt ? `<p class="ry-small lec-capa-err" style="margin:0">${k.d==null&&k.dTxt?`No encuentro la página ${esc(k.dTxt)} en el PDF. `:''}${k.h==null&&k.hTxt?`No encuentro la página ${esc(k.hTxt)} en el PDF.`:''}</p>` : '';
  if(k.h<k.d) return `<p class="ry-small lec-capa-err" style="margin:0">La última página va antes que la primera.</p>`;
  const n=k.h-k.d+1, ed=lecPdfEtq(b,k.d), eh=lecPdfEtq(b,k.h);
  const linea=`<p class="lec-capa-linea">Hojas ${k.d+1} a ${k.h+1} del PDF${ed&&eh?` · p. ${esc(ed)}–${esc(eh)} impresas`:''} · ${n} ${n===1?'hoja':'hojas'}</p>`;
  if(n<=LEC_PDF_MAX) return linea;
  const partes=Math.ceil(n/LEC_PDF_MAX);
  return linea+`<div class="ry-aviso"><span>${lecPdfV(`Son ${n} hojas, y Watari mira hasta ${LEC_PDF_MAX} por tramo. Acórtelo o divídalo en partes.`,`Son ${n} hojas, y Watari mira hasta ${LEC_PDF_MAX} por tramo. Acórtalo o divídelo en partes.`)}</span><button class="btn sm" onclick="lecPdfDividir()">Dividir en ${partes} partes</button></div>`;
}
function lecPdfCapaAccHtml(k){
  const ok=k.d!=null && k.h!=null && k.h>=k.d && k.h-k.d+1<=LEC_PDF_MAX;
  const rehacer=!!LEC.tramos.find(x=>x.id===k.tramoId)?.hojas?.length;   // un tramo con hojas: se rehacen (el rango solo no basta)
  return `<button class="btn accent" ${ok?'':'disabled'} onclick="lecPdfRangoGuardar('preparar')">${rehacer?'Rehacer las hojas':'Preparar las hojas'}</button>${k.sesion?`<button class="btn" onclick="lecPdfSinHojas()">Leer sin hojas</button>`:rehacer?'':`<button class="btn ghost" ${ok?'':'disabled'} onclick="lecPdfRangoGuardar('guardar')">Solo guardar el rango</button>`}`;
}
function lecPdfCapaCampos(){
  const k=LEC_PDF.capa, b=k && lecLibro(k.libroId); if(!b || k.paso!=='rango') return;
  k.dTxt=(document.getElementById('lec-capa-d')?.value||'').trim(); k.hTxt=(document.getElementById('lec-capa-h')?.value||'').trim();
  k.d=lecPdfHojaDe(b,k.dTxt); k.h=lecPdfHojaDe(b,k.hTxt); k.fuente='a mano';
  const res=document.getElementById('lec-capa-res'); if(res) res.innerHTML=lecPdfCapaResHtml(k,b);
  const acc=document.getElementById('lec-capa-acc'); if(acc) acc.innerHTML=lecPdfCapaAccHtml(k);
  clearTimeout(k._t); k._t=setTimeout(()=>lecPdfCapaMinis(k),350);
}
/* miniaturas de la primera y la última hoja (no en el teléfono) */
async function lecPdfCapaMinis(k){
  const el=document.getElementById('lec-capa-mini'); if(!el || !k.doc) return;
  const b=lecLibro(k.libroId), cual=[['Primera',k.d],['Última',k.h]];
  if(k.d==null || k.h==null || k.h<k.d){ el.innerHTML=''; return; }
  el.innerHTML=cual.map(([n,i])=>`<figure data-i="${i}"><div class="lec-capa-img"></div><figcaption class="ry-small ry-muted">${n} · ${esc(lecPdfRefDe(b,i))} · hoja ${i+1}</figcaption></figure>`).join('');
  for(const [,i] of cual){
    try{
      let u=k.miniU.get(i);
      if(!u){
        u=await lecPdfMiniatura(k.doc,i,480);
        if(LEC_PDF.capa!==k){ URL.revokeObjectURL(u); return; }   // la capa se cerró mientras dibujaba
        k.urls.push(u); k.miniU.set(i,u);
      }
      if(LEC_PDF.capa!==k) return;
      document.querySelectorAll(`#lec-capa-mini figure[data-i="${i}"] .lec-capa-img`).forEach(d=>{ d.innerHTML=`<img src="${u}" alt="Hoja ${i+1}">`; });
    }catch(e){ console.error('lector-pdf, miniatura:',e); }
  }
}
async function lecPdfRangoGuardar(accion){
  const k=LEC_PDF.capa, t=k && LEC.tramos.find(x=>x.id===k.tramoId); if(!t || k.paso!=='rango') return;
  if(k.d==null || k.h==null || k.h<k.d || k.h-k.d+1>LEC_PDF_MAX) return;
  if(t.pdf_desde!==k.d || t.pdf_hasta!==k.h){
    const cambios={ pdf_desde:k.d, pdf_hasta:k.h };
    if(!await lecUpd('lector_tramos',t.id,cambios)) return;
    Object.assign(t,cambios);
  }
  const ses=k.sesion; lecPdfCapaCerrar();
  if(accion==='guardar'){ showToast('Rango guardado'); if(['libro','ramo'].includes(currentPage)) rerender(); return; }
  const ok=await lecPdfPreparar(t.id);
  if(ok && ses) lecIniciar(t.id, ses.formato, ses.desde);
}
function lecPdfSinHojas(){ const k=LEC_PDF.capa; if(!k?.sesion) return; lecPdfCapaCerrar(); lecIniciar(k.tramoId, k.sesion.formato, k.sesion.desde, { sinHojas:true }); }
/* un tramo de más de 40 hojas: se divide en partes parejas, cortando donde empieza una entrada del índice si hay una cerca */
async function lecPdfDividir(){
  const k=LEC_PDF.capa, t=k && LEC.tramos.find(x=>x.id===k.tramoId), b=t && lecLibro(t.libro_id); if(!b || k.d==null || k.h==null) return;
  if(lecPdfDividir._ya) return; lecPdfDividir._ya=true;
  try{
    const n=k.h-k.d+1, partes=Math.ceil(n/LEC_PDF_MAX), cortes=[k.d];
    const inicios=[...new Set((b.pdf.indice||[]).map(e=>e.i))].sort((a,z)=>a-z);
    for(let j=1;j<partes;j++){
      const meta=k.d+Math.round(n*j/partes), prev=cortes[j-1];
      const cerca=inicios.filter(i=>i>prev && i<=k.h && Math.abs(i-meta)<=6 && i-prev<=LEC_PDF_MAX).sort((a,z)=>Math.abs(a-meta)-Math.abs(z-meta))[0];
      cortes.push(Math.min(cerca??meta, prev+LEC_PDF_MAX));
    }
    const tramos=cortes.map((c,j)=>({ d:c, h:j+1<cortes.length ? cortes[j+1]-1 : k.h }));
    if(tramos.some(x=>x.h-x.d+1>LEC_PDF_MAX || x.h<x.d)){ showToast('No pude dividirlo parejo: ajuste las páginas a mano'); return; }
    const base=recorte(t.titulo||lecRango(t)||'Tramo',100), pag=i=>recorte(lecPdfRefDe(b,i),20);
    /* los tramos que vienen después se corren, para que las partes queden seguidas */
    for(const x of lecTramosDe(b.id).filter(x=>x.orden>t.orden)){ if(await lecUpd('lector_tramos',x.id,{ orden:x.orden+partes-1 })) x.orden+=partes-1; }
    const primero={ titulo:`${base} · parte 1`, desde:pag(tramos[0].d), hasta:pag(tramos[0].h), pdf_desde:tramos[0].d, pdf_hasta:tramos[0].h };
    if(!await lecUpd('lector_tramos',t.id,primero)) return;
    Object.assign(t,primero);
    for(let j=1;j<tramos.length;j++){
      const row=await lecIns('lector_tramos',{ libro_id:b.id, orden:t.orden+j, titulo:`${base} · parte ${j+1}`, desde:pag(tramos[j].d), hasta:pag(tramos[j].h), origen:'sin-texto', ramo:t.ramo??null, unidad:t.unidad??null, pdf_desde:tramos[j].d, pdf_hasta:tramos[j].h });
      if(row) LEC.tramos.push(row);
    }
    showToast(lecPdfV(`Quedó en ${partes} partes. Revise la primera y prepare sus hojas.`,`Quedó en ${partes} partes. Revisa la primera y prepara sus hojas.`));
    if(LEC_PDF.capa===k){ k.d=t.pdf_desde; k.h=t.pdf_hasta; k.dTxt=lecPdfEtq(b,k.d)||''; k.hTxt=lecPdfEtq(b,k.h)||''; k.fuente='confirmado'; lecPdfCapaPintar(); }
    if(['libro','ramo'].includes(currentPage)) rerender();
  } finally { lecPdfDividir._ya=false; }
}

/* ---------- en las listas: montar, "Hojas listas" o "Preparar" ---------- */
function lecPdfLibroHtml(b, tu){
  if(!b || b.fuente!=='digital') return '';
  if(!b.pdf) return `<div class="lec-pdf-montar">${lecAngosto()?`<span class="ry-small ry-muted">Conviene montarlo en el Mac o el iPad.</span>`:`<span class="ry-small ry-muted">${tu?'Elige el archivo en este equipo. No se sube entero: solo las hojas que vas a leer.':'Elija el archivo en este equipo. No se sube entero: solo las hojas que va a leer.'}</span>`}<button class="btn sm${lecAngosto()?'':' accent'}" onclick="lecPdfMontar('${b.id}')">Montar el PDF</button></div>`;
  return `<div class="lec-pdf-montar">${ryStatus(`PDF montado · ${b.pdf.paginas} hojas`,'ok')}<span class="ry-small ry-muted">${esc(recorte(b.pdf.nombre||'',60))}${lecPdfSinPaginas(b)?` · <a class="ry-link" href="#" onclick="lecPdfPedirDesfase('${b.id}');return false">${tu?'dime qué página es cada hoja':'dígame qué página es cada hoja'}</a>`:''} · <a class="ry-link" href="#" onclick="lecPdfMontar('${b.id}');return false" title="${tu?'Si lo anotaste o bajaste otra edición: las hojas preparadas se borran y se vuelven a preparar con el nuevo':'Si lo anotó o bajó otra edición: las hojas preparadas se borran y se vuelven a preparar con el nuevo'}">cambiar el PDF</a></span></div>`;
}
/* "Ajustar": cambiar el rango de un tramo que ya tiene hojas, o rehacerlas */
const lecPdfAjustarBtn = id => `<button class="btn sm ghost" onclick="lecPdfConfirmar('${id}')" title="Cambiar el rango o volver a preparar las hojas">Ajustar</button>`;
function lecPdfTramoEstado(t){
  const b=t && lecLibro(t.libro_id); if(!b?.pdf) return '';
  if(LEC_PDF.prep?.tramoId===t.id && !LEC_PDF.prep.silencioso) return ryStatus('Preparando','vivo');
  if(t.hojas?.length) return ryStatus('Hojas listas','ok')+lecPdfAjustarBtn(t.id);
  return `<button class="btn sm ghost" onclick="lecPdfConfirmar('${t.id}')" title="Dibujar sus hojas para que Watari las vea">Preparar</button>`;
}
function lecPdfUnidadEstado(cod, u){
  const r=typeof U_IDX!=='undefined' && U_IDX[cod]; if(!r?.uni?.[u]) return '';
  const b=lecBuscarLibro(lecFichaUnidad(r,u)); if(!b?.pdf) return '';
  const partes=lecTramosRamo(b.id,cod).filter(t=>t.unidad===u);
  if(partes.some(t=>LEC_PDF.prep?.tramoId===t.id && !LEC_PDF.prep.silencioso)) return ryStatus('Preparando','vivo');
  if(partes.length && partes.every(t=>t.hojas?.length)) return ryStatus('Hojas listas','ok')+(partes.length===1?lecPdfAjustarBtn(partes[0].id):'');   // con varias partes, se ajustan en el libro
  return `<button class="btn sm ghost" onclick="lecPdfPrepararUnidad('${cod}',${u})">Preparar</button>`;
}
async function lecPdfPrepararUnidad(cod, u){
  if(!lecPuede() || lecPdfPrepararUnidad._ya) return;
  lecPdfPrepararUnidad._ya=true;
  try{
    const r=U_IDX?.[cod], b=r && lecBuscarLibro(lecFichaUnidad(r,u)); if(!b) return;
    let t=lecTramosRamo(b.id,cod).find(x=>x.unidad===u && !x.hojas?.length);
    if(!t) t=await lecTramoUnidad(cod,u);
    if(t) lecPdfConfirmar(t.id);
  } finally { lecPdfPrepararUnidad._ya=false; }
}

/* ---------- empezar a leer: ¿hay hojas? ---------- */
/* devuelve 'capa' si la capa sigue (preparar o leer sin hojas), o 'papel' si el PDF no está en este equipo */
async function lecPdfAntesDeLeer(tramo, libro, formato, desde){
  const f=await lecPdfEnEquipo(libro.pdf.huella);
  if(!f) return 'papel';
  lecPdfConfirmar(tramo.id,{ sesion:{ formato, desde } });
  return 'capa';
}

/* ---------- Página: las hojas una bajo otra ---------- */
function lecPdfPaginaHtml(s){
  const hojas=s.tramo?.hojas||[];
  return `<div class="lec-hojas">${hojas.map(h=>{ const ref=lecPdfRef(h.etq,h.i);
    return `<figure class="lec-hoja" data-i="${h.i}" data-ref="${esc(ref)}" style="aspect-ratio:${h.w||17}/${h.h||22}"><img alt="Hoja ${esc(ref)}" draggable="false" decoding="async">
      <figcaption class="lec-hoja-cab"><a class="lec-hoja-p" href="#" data-i="${h.i}" onclick="lecPdfSelHoja(+this.dataset.i);return false" title="Seleccionar la hoja entera">${esc(ref)}</a><button type="button" class="btn sm lec-hoja-marcar" onclick="lecPdfMarcar(this.closest('.lec-hoja'),this)" title="Arrastre sobre la zona que quiere preguntar">Marcar</button></figcaption></figure>
      <div class="lec-inline" data-ref="${esc(ref)}">${lecGlosasDe(ref)}</div>`; }).join('')}</div>`;
}
/* carga perezosa: cada hoja se baja cuando se acerca a la vista */
function lecPdfObservarHojas(){
  lecPdfObsHojas?.disconnect(); lecPdfObsHojas=null;
  const s=LEC_SES, figs=[...document.querySelectorAll('#lec-texto .lec-hoja[data-i]')]; if(!s || !figs.length) return;
  let obs=null;
  /* se deja de observar solo cuando la hoja llegó: si falla, se reintenta al volver a pasar por ella o tocando el aviso */
  const cargar=fig=>{
    const img=fig.querySelector('img'); if(!img || img.dataset.pedida) return;
    img.dataset.pedida='1'; fig.querySelector('.lec-hoja-err')?.remove();
    lecPdfHojaUrl(s.libro.id, +fig.dataset.i).then(u=>{ obs?.unobserve(fig); if(img.isConnected) img.src=u; })
      .catch(e=>{ img.dataset.pedida=''; if(fig.isConnected && !fig.querySelector('.lec-hoja-err')) fig.appendChild(lecPdfErrBtn(e.message, ()=>cargar(fig))); });
  };
  if(!('IntersectionObserver' in window)){ figs.forEach(cargar); return; }
  obs=lecPdfObsHojas=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) cargar(e.target); }),{ root:document.getElementById('view'), rootMargin:'900px 0px' });
  figs.forEach(f=>obs.observe(f));
}
/* el aviso de una hoja que no bajó: tocarlo la pide de nuevo */
function lecPdfErrBtn(msg, reintentar){
  const b=document.createElement('button'); b.type='button'; b.className='lec-hoja-err ry-small';
  b.textContent=msg+' · Tocar para reintentar';
  b.addEventListener('click',e=>{ e.stopPropagation(); b.remove(); reintentar(); });
  return b;
}
/* tocar "p. 93": la hoja entera queda seleccionada */
function lecPdfSelHoja(i){
  const s=LEC_SES, h=s?.tramo?.hojas?.find(x=>x.i===i); if(!h) return;
  LEC_SEL={ cita:'', ref:lecPdfRef(h.etq,h.i), hoja:{ i:h.i, etq:h.etq } }; LEC_ESCRIBE=null;
  lecBarra();
  const f=document.querySelector(`#lec-texto .lec-hoja[data-i="${i}"]`); if(f){ f.classList.add('sel'); setTimeout(()=>f.classList.remove('sel'),900); }
}

/* ---------- Marcar zona: arrastrar un rectángulo sobre la hoja (dedo o mouse) ---------- */
function lecPdfMarcar(fig, btn){
  if(!fig) return;
  if(fig.classList.contains('marcando')){ lecPdfMarcarFin(fig); return; }
  document.querySelectorAll('.lec-hoja.marcando').forEach(f=>lecPdfMarcarFin(f));
  const img=fig.querySelector('img');
  if(!img?.naturalWidth){ showToast('Espere a que cargue la hoja'); return; }
  fig._btn=btn||fig.querySelector('.lec-hoja-marcar');
  fig.classList.add('marcando'); if(fig._btn){ fig._btn.textContent='Cancelar'; fig._btn.classList.add('accent'); }
  let caja=null, x0=0, y0=0, z=null;
  const pos=e=>{ const r=img.getBoundingClientRect(); return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)), Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]; };
  const pintar=()=>Object.assign(caja.style,{ left:z.x*100+'%', top:z.y*100+'%', width:z.w*100+'%', height:z.h*100+'%' });
  fig.onpointerdown=e=>{
    if(e.target.closest('button,a') || e.button>0) return;
    e.preventDefault(); try{ fig.setPointerCapture(e.pointerId); }catch(_){}
    [x0,y0]=pos(e); fig.querySelectorAll('.lec-zona').forEach(x=>x.remove());
    caja=document.createElement('div'); caja.className='lec-zona'; fig.appendChild(caja); z={ x:x0, y:y0, w:0, h:0 }; pintar();
  };
  fig.onpointermove=e=>{ if(!caja) return; const [x,y]=pos(e); z={ x:Math.min(x0,x), y:Math.min(y0,y), w:Math.abs(x-x0), h:Math.abs(y-y0) }; pintar(); };
  fig.onpointerup=()=>{
    if(!caja) return; const c=caja, zz=z; caja=null;
    if(zz.w<0.02 || zz.h<0.01){ c.remove(); return; }   // un toque: se sigue marcando
    c.classList.add('hecha'); lecPdfMarcarFin(fig,true); lecPdfZona(fig,zz);
  };
  fig.onpointercancel=()=>{ caja?.remove(); caja=null; };
}
function lecPdfMarcarFin(fig, dejarZona){
  fig.classList.remove('marcando'); fig.onpointerdown=fig.onpointermove=fig.onpointerup=fig.onpointercancel=null;
  if(fig._btn){ fig._btn.textContent='Marcar'; fig._btn.classList.remove('accent'); }
  if(!dejarZona) fig.querySelectorAll('.lec-zona').forEach(x=>x.remove());
}
/* el recorte: de la imagen ya bajada, o más nítido desde el PDF si está en este equipo (nunca en el teléfono) */
async function lecPdfZona(fig, z){
  const s=LEC_SES; if(!s) return;
  const i=+fig.dataset.i, h=s.tramo?.hojas?.find(x=>x.i===i), ref=fig.dataset.ref, img=fig.querySelector('img');
  document.querySelectorAll('.lec-zona.hecha').forEach(x=>{ if(!fig.contains(x)) x.remove(); });
  let c=null;
  try{
    const mismo = h?.hu && s.libro?.pdf?.huella?.startsWith(h.hu);   // solo se redibuja desde el mismo PDF del que salió la hoja
    if(!lecAngosto() && mismo){ const x=await lecPdfDelEquipo(s.libro.pdf.huella); if(x?.doc) c=await lecPdfDibujar(x.doc,i,LEC_PDF_LADO,z); }
  }catch(e){ c=null; }
  if(!c){
    const nw=img.naturalWidth, nh=img.naturalHeight, sx=z.x*nw, sy=z.y*nh, sw=Math.max(1,z.w*nw), sh=Math.max(1,z.h*nh), k=Math.min(1,LEC_PDF_LADO/Math.max(sw,sh));
    c=document.createElement('canvas'); c.width=Math.round(sw*k); c.height=Math.round(sh*k);
    const ctx=c.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height); ctx.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);
  }
  let data, mini;
  try{
    data=c.toDataURL('image/jpeg',0.85).split(',')[1];
    const k=Math.min(1,260/Math.max(c.width,c.height)), m=document.createElement('canvas'); m.width=Math.max(1,Math.round(c.width*k)); m.height=Math.max(1,Math.round(c.height*k));
    m.getContext('2d').drawImage(c,0,0,m.width,m.height); mini=m.toDataURL('image/jpeg',0.72); lecPdfSoltarCanvas(m);
  } finally { lecPdfSoltarCanvas(c); }
  if(!data || data.length>5*1024*1024){ showToast('La zona quedó demasiado pesada: marque una más chica'); return; }
  if(LEC_SES!==s) return;
  LEC_SEL={ cita:'', ref, zona:{ data, i, etq:h?.etq||'' }, mini }; LEC_ESCRIBE=null;
  if(LEC_PDF.capa?.tipo==='ver') lecPdfVerPie(); else lecBarra();
}

/* ---------- Papel: la tira con las páginas, y una hoja a pantalla completa ---------- */
function lecPdfTiraHtml(s){
  const hojas=s.tramo?.hojas||[]; if(!hojas.length) return '';
  const pars=s.plano?.paradas||[];
  return `<div class="lec-tira"><span class="k">Las hojas del tramo</span><div class="lec-tira-n">${hojas.map(h=>{ const ref=lecPdfRef(h.etq,h.i), par=pars.some(p=>lecPagDe(p.ref)===lecPagDe(ref));
    return `<button type="button" class="${par?'parada':''}" data-i="${h.i}" onclick="lecPdfVer(+this.dataset.i)" title="${esc(ref)}${par?' · con una parada':''}">${esc(h.etq||String(h.i+1))}</button>`; }).join('')}</div></div>`;
}
function lecPdfVer(i){
  const s=LEC_SES, h=s?.tramo?.hojas?.find(x=>x.i===i); if(!h) return;
  if(LEC_SEL?.zona && LEC_SEL.zona.i!==i) LEC_SEL=null;
  lecPdfCapaCerrar();
  LEC_PDF.capa={ tipo:'ver', i, libroId:s.libro.id, urls:[] };
  lecPdfVerPintar();
  /* las paradas de esta hoja aparecen al margen al abrirla */
  const ref=lecPdfRef(h.etq,h.i), k=lecPagDe(ref);
  (s.plano?.paradas||[]).filter(p=>lecPagDe(p.ref)===k).forEach(p=>lecParadaVer(s,p,ref));
}
function lecPdfVerRef(ref){ const s=LEC_SES, k=lecPagDe(ref), h=s?.tramo?.hojas?.find(x=>lecPagDe(lecPdfRef(x.etq,x.i))===k); if(h){ lecPdfVer(h.i); return true; } return false; }
function lecPdfVerPintar(){
  const k=LEC_PDF.capa, s=LEC_SES; if(!k || k.tipo!=='ver' || !s){ lecPdfCapaCerrar(); return; }
  const hojas=s.tramo?.hojas||[], j=hojas.findIndex(x=>x.i===k.i), h=hojas[j]; if(!h){ lecPdfCapaCerrar(); return; }
  const ref=lecPdfRef(h.etq,h.i);
  lecPdfCapa(`<div class="lec-ver-cab"><span class="lec-ver-t"><b>${esc(ref)}</b><span class="ry-small ry-muted">Hoja ${h.i+1} del PDF · ${j+1} de ${hojas.length}</span></span>
      <span class="lec-ver-acc"><button class="btn sm ghost lec-ver-flecha" ${j>0?'':'disabled'} onclick="lecPdfVer(${hojas[j-1]?.i})" aria-label="Hoja anterior">←</button><button class="btn sm ghost lec-ver-flecha" ${j+1<hojas.length?'':'disabled'} onclick="lecPdfVer(${hojas[j+1]?.i})" aria-label="Hoja siguiente">→</button><button class="btn sm" id="lec-ver-marcar" onclick="lecPdfMarcar(document.querySelector('#lec-capa .lec-hoja'),this)">Marcar</button><button class="btn sm ghost" onclick="lecPdfCapaCerrar()" aria-label="Cerrar">✕</button></span></div>
    <div class="lec-ver-cuerpo"><figure class="lec-hoja" data-i="${h.i}" data-ref="${esc(ref)}" style="aspect-ratio:${h.w||17}/${h.h||22}"><img alt="Hoja ${esc(ref)}" draggable="false"></figure>
      <div class="lec-inline lec-ver-glosas" data-ref="${esc(ref)}" data-ver="1">${lecGlosasVer(ref)}</div></div>
    <div class="lec-ver-pie" id="lec-ver-pie"></div>`,'ver');
  lecPdfVerPie();
  lecPdfHojaUrl(s.libro.id,h.i).then(u=>{ const img=document.querySelector('#lec-capa .lec-hoja img'); if(img && LEC_PDF.capa===k) img.src=u; })
    .catch(e=>{ const f=document.querySelector('#lec-capa .lec-hoja'); if(f && LEC_PDF.capa===k) f.appendChild(lecPdfErrBtn(e.message, ()=>{ if(LEC_PDF.capa===k) lecPdfVerPintar(); })); });
}
function lecPdfVerPie(){
  const el=document.getElementById('lec-ver-pie'), k=LEC_PDF.capa; if(!el || !k) return;
  const z=LEC_SEL?.zona && LEC_SEL.zona.i===k.i ? LEC_SEL : null;
  el.innerHTML = z ? `<span class="lec-sel">${z.mini?`<img class="lec-sel-mini" src="${esc(z.mini)}" alt="">`:''}Zona de ${esc(z.ref)}</span><button class="btn sm accent" onclick="lecPdfVerAccion('explicar')">Explicar</button><button class="btn sm" onclick="lecPdfVerAccion('comentario')">Comentar</button><button class="btn sm" onclick="lecPdfVerAccion('tarjeta')">Tarjeta</button><button class="btn sm ghost" onclick="LEC_SEL=null;document.querySelectorAll('#lec-capa .lec-zona').forEach(x=>x.remove());lecPdfVerPie()" aria-label="Quitar la zona">✕</button>`
    : `<span class="ry-small ry-muted">${lecPdfV('Toque Marcar y arrastre sobre lo que quiere preguntar.','Toca Marcar y arrastra sobre lo que quieres preguntar.')}</span>`;
}
function lecPdfVerAccion(tipo){ lecPdfCapaCerrar(); lecAccion(tipo); }

/* ---------- Texto: pasar las hojas a texto con Watari, de a 6 ---------- */
/* el tope de largo para Watari (200 párrafos, 150 mil caracteres), mirado en el texto mismo: sigue valiendo al volver a entrar */
const lecPdfTope = s => !!s && (s._pdfTope || s.parrafos.length>=195 || s.parrafos.reduce((a,p)=>a+(p.texto||'').length,0)>=147000);
function lecPdfTextoDesde(s){
  const t=s.tramo, hojas=t?.hojas||[]; if(!hojas.length) return 0;
  const tx=hojas.map(h=>!!h.tx).lastIndexOf(true); if(tx>=0) return tx+1;   // hasta dónde se pasó a texto (queda guardado en la base; también las hojas sin texto)
  if(!s.parrafos.length) return 0;
  if(t.origen!=='pdf') return hojas.length;
  if(Number.isInteger(t._pdfTextoHasta)){ const j=hojas.findIndex(h=>h.i===t._pdfTextoHasta); if(j>=0) return j+1; }
  const k=lecPagDe(s.parrafos.at(-1)?.ref); if(!k) return hojas.length;
  const j=hojas.findIndex(h=>lecPagDe(lecPdfRef(h.etq,h.i))===k);
  return j>=0 ? j+1 : hojas.length;
}
function lecPdfTextoHtml(s){
  const hojas=s.tramo?.hojas||[], x=s._pdfTexto;
  const prog = x ? `<span class="ry-small">${RY_LED}Pasando a texto · ${x.hecho}/${x.total} hojas</span><button class="btn sm ghost" onclick="lecPdfTextoParar()">Detener</button>` : '';
  const desde=lecPdfTextoDesde(s), lleno=lecPdfTope(s) ? `<span class="ry-small ry-muted">El tramo ya no cabe en texto para Watari: lo que sigue, léalo en Página.</span>` : '';
  if(!s.parrafos.length) return `<div class="lec-papel"><span class="k">Las hojas, en texto</span><div class="lec-papel-r">${hojas.length} ${hojas.length===1?'hoja':'hojas'}</div>
    <p class="ry-small ry-soft">${desde>=hojas.length && !x ? 'Watari no encontró texto en estas hojas: léalas en Página.' : `Watari puede pasar las hojas a texto, de a ${LEC_PDF_LOTE}. Así puede seleccionar frases, y él cita por párrafo. Las fórmulas, figuras y partituras se leen mejor en Página.`}</p>
    <div class="ry-row" style="gap:8px">${prog||(desde<hojas.length?`<button class="btn accent" onclick="lecPdfTranscribir()">Pasar a texto con Watari</button>`:'')}</div></div>`;
  if(prog) return `<div class="lec-mas">${prog}</div>`;
  if(lleno) return `<div class="lec-mas">${lleno}</div>`;
  if(desde<hojas.length) return `<div class="lec-mas"><button class="btn sm" onclick="lecPdfTranscribir()">Seguir pasando a texto (desde ${esc(lecPdfRef(hojas[desde].etq,hojas[desde].i))})</button></div>`;
  return '';
}
function lecPdfTextoParar(){ const s=LEC_SES; if(s?._pdfTexto){ s._pdfTexto.parar=true; showToast('Se detiene al terminar la tanda en curso'); } }
async function lecPdfTranscribir(){
  const s=LEC_SES, t=s?.tramo; if(!s || !t?.hojas?.length || s._pdfTexto || LEC_TRANSCRIBIENDO.has(t.id)) return;
  const hojas=t.hojas; let k=lecPdfTextoDesde(s);
  if(k>=hojas.length){ showToast('Ya están todas las hojas en texto'); return; }
  if(lecPdfTope(s)){ showToast('El tramo ya no cabe en texto para Watari: léalo en Página'); return; }
  /* solo se redibuja si se está mirando Texto, y sin pisar lo que se esté escribiendo o marcando (lecPdfRepintar espera) */
  const pintar=()=>{ if(LEC_SES===s && lecVistaDe(s)==='texto') lecPdfRepintar(s); };
  const sinTexto=[];   // tandas en que Watari no encontró texto (hojas en blanco, solo figuras): se saltan y se avisa
  s._pdfTexto={ hecho:k, total:hojas.length, parar:false }; LEC_TRANSCRIBIENDO.add(t.id); pintar();
  try{
    for(; k<hojas.length; k+=LEC_PDF_LOTE){
      if(s._pdfTexto.parar || LEC_SES!==s) break;
      const lote=hojas.slice(k,k+LEC_PDF_LOTE).map(h=>({ i:h.i, etq:h.etq }));
      const ult=s.parrafos.at(-1)?.ref ? String(s.parrafos.at(-1).ref).split('·')[0] : '';
      /* sin las hojas del tramo en el contexto: aquí van solo las de la tanda (y el texto cambia en cada tanda) */
      const ctx=lecCtx(s); delete ctx.tramo.hojas;
      const { data, error }=await lecLlamar({ modo:'transcribir', ...ctx, hojas:lote, ref_sistema:s.libro?.ref_sistema||'pagina', pista_ref:ult||lecPdfRef(lote[0].etq,lote[0].i), continua:!!ult });
      const vacia = !error ? !(data?.parrafos||[]).length : /no encontr[óo] texto/i.test(error);
      if(error && !vacia){ showToast(error); break; }
      const nuevos=lecRefsUnicos((data?.parrafos||[]).filter(p=>p && typeof p.texto==='string' && p.texto.trim()).map(p=>({ ref:recorte(String(p.ref||'').replace(/·/g,''),20), texto:p.texto.trim() })), s.parrafos);
      if(nuevos.length){
        const todos=[...s.parrafos, ...nuevos], largo=todos.reduce((a,p)=>a+p.texto.length,0);
        if(todos.length>200 || largo>150000){ s._pdfTope=true; showToast('El tramo quedaría demasiado largo en texto para Watari: lo que sigue, léalo en Página'); break; }
        if(!await lecUpd('lector_tramos',t.id,{ parrafos:todos, origen:'pdf' })){ showToast('El texto no se guardó: intente de nuevo'); break; }
        s.parrafos=todos; t.origen='pdf'; if(lecDemo()) t.parrafos=todos;
      } else sinTexto.push(lote);
      t._pdfTextoHasta=lote.at(-1).i;
      const hechas=new Set(lote.map(h=>h.i)); (t.hojas||[]).forEach(h=>{ if(hechas.has(h.i)) h.tx=true; }); await lecUpd('lector_tramos',t.id,{ hojas:t.hojas });
      s._pdfTexto.hecho=Math.min(hojas.length,k+LEC_PDF_LOTE); pintar();
    }
  } finally {
    LEC_TRANSCRIBIENDO.delete(t.id); s._pdfTexto=null; pintar();
    if(sinTexto.length) showToast(`Sin texto en ${sinTexto.map(l=>l.length>1?`${lecPdfRef(l[0].etq,l[0].i)}–${l.at(-1).etq||'hoja '+(l.at(-1).i+1)}`:lecPdfRef(l[0].etq,l[0].i)).join(', ')}: esas hojas quedan para leer en Página`);
  }
}
