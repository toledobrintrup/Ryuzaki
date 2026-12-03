/* ============================================================
   RYUZAKI — ingles.js
   La habitación Inglés: teoría por temas, miles de ejercicios,
   vocabulario con repetición espaciada, lectura, pronunciación,
   escucha, escritura, canciones y rachas.
   El contenido de este archivo es público y no tiene nada tuyo.
   Tu progreso, tus palabras y las letras que pegues viven en Supabase
   (supabase/migrations/005_ingles.sql).
   ============================================================ */

/* ---------- estado ---------- */
const IN = { estado:(typeof RYU_DEMO!=='undefined' && RYU_DEMO)?'demo':'sin-cargar', err:'',
             sesiones:[], tarjetas:{}, palabras:[], canciones:[] };
let IN_PREF = { acento:'us', vel:0.95 };
try{ Object.assign(IN_PREF, JSON.parse(localStorage.getItem('ryu-ingles-pref')||'{}')); }catch(e){}
function inPrefGuardar(){ try{ localStorage.setItem('ryu-ingles-pref', JSON.stringify(IN_PREF)); }catch(e){} }

/* el día de estudio cambia a las 05:00 (hora de Chile): estudiar a la 1 AM cuenta para "hoy" */
const IN_CORTE_H = 5;
function inDia(off=0){
  const d=new Date(Date.now()-IN_CORTE_H*3600000+off*86400000);
  return new Intl.DateTimeFormat('en-CA',{ timeZone:'America/Santiago' }).format(d);
}
/* nota chilena: de 1,0 a 7,0, con 60 % de exigencia para el 4,0 */
function notaChilena(ok,total){ if(!total) return null; const p=ok/total; return Math.round((p<0.6 ? 1+3*p/0.6 : 4+3*(p-0.6)/0.4)*10)/10; }
const notaTxt = n => n==null ? '—' : n.toFixed(1).replace('.',',');
const inFecha = iso => { const [y,m,d]=String(iso).slice(0,10).split('-'); return `${d}.${m}.${y}`; };

/* ---------- utilidades ---------- */
function inBarajar(arr){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const inTomar = (arr,n) => inBarajar(arr).slice(0,n);
const inSlug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
/* compara respuestas escritas: minúsculas, apóstrofos rectos, contracciones abiertas, sin puntuación */
function inNorm(s){
  return String(s||'').toLowerCase().replace(/[’‘`´]/g,"'").replace(/[“”]/g,'"')
    .replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'cannot').replace(/\bcan not\b/g,'cannot').replace(/\bshan't\b/g,'shall not')
    .replace(/n't\b/g,' not').replace(/'ll\b/g,' will').replace(/'ve\b/g,' have').replace(/'re\b/g,' are').replace(/'m\b/g,' am')
    .replace(/[.,!?;:"()¿¡]/g,' ').replace(/\s+/g,' ').trim();
}
/* palabras para el dictado y la voz: se compara palabra por palabra */
const inTok = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘`´]/g,"'").replace(/[^a-z0-9'\s-]/g,' ').split(/\s+/).map(w=>w.replace(/^'+|'+$/g,'')).filter(Boolean);
/* qué palabras del modelo aparecen, en orden, en lo que escribiste o dijiste */
function inComparar(modelo, dicho){
  const orig=String(modelo).split(/\s+/).filter(Boolean), a=orig.map(w=>inTok(w).join('')), b=inTok(dicho);
  const m=a.length, n=b.length, dp=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--) for(let j=n-1;j>=0;j--) dp[i][j]= a[i]&&a[i]===b[j] ? dp[i+1][j+1]+1 : Math.max(dp[i+1][j],dp[i][j+1]);
  const hit=new Array(m).fill(false); let i=0,j=0;
  while(i<m&&j<n){ if(a[i]&&a[i]===b[j]){ hit[i]=true; i++; j++; } else if(dp[i+1][j]>=dp[i][j+1]) i++; else j++; }
  const validas=a.filter(Boolean).length||1;
  return { orig, hit, ratio:dp[0][0]/validas, sobran:Math.max(0,n-dp[0][0]) };
}
function inDiffHtml(r){ return r.orig.map((w,k)=>`<span class="${r.hit[k]?'in-hit':'in-miss'}">${esc(w)}</span>`).join(' '); }

/* ---------- la voz: el navegador lee en inglés (Safari en el iPhone también) ---------- */
const IN_SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const IN_AUD=[], IN_AUDI=new Map();
function aud(t){ if(!IN_AUDI.has(t)){ IN_AUDI.set(t,IN_AUD.length); IN_AUD.push(t); } return IN_AUDI.get(t); }
function inVoz(){
  if(!('speechSynthesis' in window)) return null;
  const vs=speechSynthesis.getVoices(), lang=IN_PREF.acento==='uk'?'en-GB':'en-US';
  const fav = IN_PREF.acento==='uk' ? ['Daniel','Serena','Kate','Arthur','Google UK English Female'] : ['Samantha','Ava','Allison','Alex','Google US English'];
  return vs.find(v=>v.lang===lang && fav.some(f=>v.name.includes(f))) || vs.find(v=>v.lang===lang) || vs.find(v=>/^en/i.test(v.lang)) || null;
}
if('speechSynthesis' in window){ speechSynthesis.getVoices(); speechSynthesis.addEventListener?.('voiceschanged',()=>speechSynthesis.getVoices()); }
function decir(i, lento){
  const t = typeof i==='number' ? IN_AUD[i] : i;
  if(!('speechSynthesis' in window) || !t){ showToast('Este navegador no puede leer en voz alta'); return; }
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t), v=inVoz();
  u.lang = v?.lang || (IN_PREF.acento==='uk'?'en-GB':'en-US'); if(v) u.voice=v;
  u.rate = lento ? 0.68 : IN_PREF.vel;
  speechSynthesis.speak(u);
}
const IN_ICO_OIR = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const IN_ICO_MIC = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
function btnOir(t, txt='Escuchar', cls='btn sm'){ return `<button type="button" class="${cls} in-oir" onclick="decir(${aud(t)})">${IN_ICO_OIR}${txt?`<span>${txt}</span>`:''}</button>`; }
function btnLento(t){ return `<button type="button" class="btn sm ghost" onclick="decir(${aud(t)},true)">Lento</button>`; }
/* escuchar al usuario: Safari usa el dictado del sistema. Devuelve hasta tres versiones de lo que oyó */
function inEscuchar(onOk, onErr){
  if(!IN_SR){ onErr('no-soportado'); return null; }
  const r=new IN_SR(); r.lang = IN_PREF.acento==='uk'?'en-GB':'en-US'; r.interimResults=false; r.maxAlternatives=3; r.continuous=false;
  let listo=false;
  r.onresult=e=>{ listo=true; onOk([...e.results[0]].map(a=>a.transcript)); };
  r.onerror=e=>{ listo=true; onErr(e.error||'error'); };
  r.onend=()=>{ if(!listo) onErr('sin-voz'); };
  try{ r.start(); }catch(e){ onErr('error'); return null; }
  return r;
}

/* ---------- tu progreso en Supabase ---------- */
async function inglesLoad(){
  if(IN.estado==='demo') return {};
  const db=getDb(); if(!db){ IN.estado='error'; IN.err='La librería de Supabase no cargó'; return { error:IN.err }; }
  const [s,t,p,c]=await Promise.all([
    db.from('ingles_sesiones').select('*').order('created_at',{ ascending:false }).limit(3000),
    db.from('ingles_tarjetas').select('*'),
    db.from('ingles_palabras').select('*').order('created_at',{ ascending:false }),
    db.from('ingles_canciones').select('*').order('created_at',{ ascending:true }),
  ]);
  const e=s.error||t.error||p.error||c.error;
  if(e){ console.error('inglesLoad:',e); IN.estado=esSinTabla(e)?'sin-tabla':'error'; IN.err=e.message; return { error:e.message }; }
  IN.sesiones=s.data||[]; IN.tarjetas=Object.fromEntries((t.data||[]).map(r=>[r.id,r]));
  IN.palabras=p.data||[]; IN.canciones=c.data||[]; IN.estado='ok';
  return {};
}
function inAvisoGuardar(){
  if(IN.estado==='sin-tabla') return 'Falta crear las tablas de inglés en Supabase: todavía no se guarda.';
  if(IN.estado==='error') return 'No se pudo leer la base: '+esc(IN.err);
  if(IN.estado==='demo') return 'Modo demo: tu avance queda solo en esta pestaña.';
  return '';
}
function inAvisoCard(){
  if(IN.estado==='sin-tabla') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('habla',36)}<span>Falta un paso para guardar tu avance: crear las tablas de inglés en Supabase. El SQL está en <b>supabase/migrations/005_ingles.sql</b>. Mientras tanto puedes practicar igual, pero no queda registro.</span></div>`;
  if(IN.estado==='error') return `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('habla',36)}<span>No se pudo leer tu avance: ${esc(IN.err)}</span></div>`;
  return '';
}
async function inGuardarSesiones(rows){
  rows=rows.filter(r=>r.total>0||r.minutos>0||r.detalle);
  if(!rows.length) return true;
  if(IN.estado==='demo'){ rows.forEach(r=>IN.sesiones.unshift({ ...r, id:'demo-'+Math.random(), created_at:new Date().toISOString() })); return true; }
  if(IN.estado!=='ok'){ showToast(IN.estado==='sin-tabla'?'Falta crear las tablas de inglés en Supabase':'No se pudo guardar: '+IN.err); return false; }
  const { data, error } = await getDb().from('ingles_sesiones').insert(rows).select('*');
  if(error){ console.error('inGuardarSesiones:',error); showToast('No se guardó el avance: '+error.message); return false; }
  IN.sesiones.unshift(...(data||[])); return true;
}

/* ---------- repetición espaciada (cajas de Leitner) ---------- */
const IN_INTERVALO = [0,1,2,4,8,16,32];   // días hasta volver, según la caja (1 a 6)
async function inTarjetaNota(id, nota){    // 0 otra vez · 1 difícil · 2 bien · 3 fácil
  const prev=IN.tarjetas[id]||{ id, caja:0, vistas:0, aciertos:0 };
  const caja = nota===0 ? 1 : nota===1 ? Math.max(1,prev.caja||1) : Math.min(6,(prev.caja||0)+(nota===3?2:1));
  const row={ id, caja, proxima:inDia(nota===0?0:nota===1?1:IN_INTERVALO[caja]),
              vistas:(prev.vistas||0)+1, aciertos:(prev.aciertos||0)+(nota>=2?1:0), updated_at:new Date().toISOString() };
  IN.tarjetas[id]=row;
  if(IN.estado!=='ok') return;
  const { error }=await getDb().from('ingles_tarjetas').upsert(row);
  if(error){ console.error('inTarjetaNota:',error); if(!IN._avisoTarjeta){ IN._avisoTarjeta=true; showToast('No se guardó la tarjeta: '+error.message); } }
}

/* ---------- rachas y números ---------- */
function inDiasSet(){ return new Set(IN.sesiones.map(s=>s.dia)); }
function inRacha(){
  const d=inDiasSet(), hoy=d.has(inDia()); let n=0, off=hoy?0:-1;
  while(d.has(inDia(off))){ n++; off--; }
  return { n, hoy };
}
function inRecord(){
  const ds=[...inDiasSet()].sort(); let best=0, cur=0, prev=null;
  ds.forEach(x=>{ const t=Date.parse(x+'T12:00:00Z'); cur = (prev!==null && Math.round((t-prev)/86400000)===1) ? cur+1 : 1; prev=t; best=Math.max(best,cur); });
  return best;
}
function inMinutos(desdeOff){ const desde=inDia(desdeOff); return IN.sesiones.filter(s=>s.dia>=desde).reduce((a,s)=>a+(s.minutos||0),0); }
function inPrecision(modulo, dias=30, tema){
  const desde=inDia(-(dias-1));
  const ss=IN.sesiones.filter(s=>s.modulo===modulo && s.dia>=desde && (!tema||s.tema===tema));
  const tot=ss.reduce((a,s)=>a+(s.total||0),0), ok=ss.reduce((a,s)=>a+(s.aciertos||0),0);
  return { tot, ok, pct: tot?Math.round(ok/tot*100):null, n:ss.length };
}

/* ============================================================
   GRAMÁTICA · 22 temas con su teoría y sus ejercicios
   G = completar · M = elegir. Los generadores arman miles de frases
   distintas a partir de bancos revisados a mano.
   ============================================================ */
const G=(q,a,exp)=>({ t:'gap', q, a:[].concat(a), exp });
const M=(q,opts,ok,exp)=>({ t:'mc', q, opts, ok, exp });
const tbl=(cab,filas)=>`<div class="tbl-wrap"><table class="tbl in-tabla"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map(f=>`<tr>${f.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const ojo=t=>`<div class="in-ojo"><b>Error típico del hispanohablante</b><p>${t}</p></div>`;
const clave=t=>`<div class="in-clave">${t}</div>`;

/* --- bancos para los generadores --- */
const PRES_V=[['play','plays','playing','the piano'],['watch','watches','watching','the news'],['study','studies','studying','philosophy'],['fix','fixes','fixing','old amplifiers'],['write','writes','writing','emails'],['read','reads','reading','the Psalms'],['cook','cooks','cooking','dinner'],['record','records','recording','new songs'],['run','runs','running','in the park'],['teach','teaches','teaching','English'],['drive','drives','driving','to the office'],['wash','washes','washing','the car'],['carry','carries','carrying','the speakers'],['go','goes','going','to the gym'],['do','does','doing','the accounts'],['have','has','having','lunch with clients'],['mix','mixes','mixing','the tracks'],['visit','visits','visiting','the construction site'],['sing','sings','singing','in the choir'],['check','checks','checking','the budget'],['answer','answers','answering','calls'],['tidy','tidies','tidying','the studio'],['listen','listens','listening','to jazz'],['swim','swims','swimming','at the club'],['arrange','arranges','arranging','music for the choir'],['plan','plans','planning','the week'],['make','makes','making','coffee'],['take','takes','taking','photos'],['wear','wears','wearing','a suit'],['ride','rides','riding','the motorbike']];
const PRES_S=[['I','i'],['You','p'],['We','p'],['They','p'],['He','s'],['She','s'],['My daughter','s'],['The engineer','s'],['Our accountant','s'],['My friends','p']];
const IRREG=[['arise','arose','arisen','surgir'],['be','was|were','been','ser, estar'],['beat','beat','beaten','vencer'],['become','became','become','llegar a ser'],['begin','began','begun','empezar'],['bend','bent','bent','doblar'],['bet','bet','bet','apostar'],['bite','bit','bitten','morder'],['bleed','bled','bled','sangrar'],['blow','blew','blown','soplar'],['break','broke','broken','romper'],['bring','brought','brought','traer'],['build','built','built','construir'],['burn','burnt|burned','burnt|burned','quemar'],['buy','bought','bought','comprar'],['catch','caught','caught','atrapar'],['choose','chose','chosen','elegir'],['come','came','come','venir'],['cost','cost','cost','costar'],['cut','cut','cut','cortar'],['deal','dealt','dealt','tratar, negociar'],['dig','dug','dug','cavar'],['do','did','done','hacer'],['draw','drew','drawn','dibujar'],['dream','dreamt|dreamed','dreamt|dreamed','soñar'],['drink','drank','drunk','beber'],['drive','drove','driven','manejar'],['eat','ate','eaten','comer'],['fall','fell','fallen','caer'],['feed','fed','fed','alimentar'],['feel','felt','felt','sentir'],['fight','fought','fought','pelear'],['find','found','found','encontrar'],['fly','flew','flown','volar'],['forbid','forbade','forbidden','prohibir'],['forget','forgot','forgotten','olvidar'],['forgive','forgave','forgiven','perdonar'],['freeze','froze','frozen','congelar'],['get','got','got|gotten','conseguir'],['give','gave','given','dar'],['go','went','gone','ir'],['grow','grew','grown','crecer'],['hang','hung','hung','colgar'],['have','had','had','tener'],['hear','heard','heard','oír'],['hide','hid','hidden','esconder'],['hit','hit','hit','golpear'],['hold','held','held','sostener'],['hurt','hurt','hurt','herir, doler'],['keep','kept','kept','mantener'],['know','knew','known','saber, conocer'],['lay','laid','laid','colocar'],['lead','led','led','liderar'],['learn','learnt|learned','learnt|learned','aprender'],['leave','left','left','dejar, irse'],['lend','lent','lent','prestar'],['let','let','let','permitir'],['lie','lay','lain','yacer'],['light','lit|lighted','lit|lighted','encender'],['lose','lost','lost','perder'],['make','made','made','hacer, fabricar'],['mean','meant','meant','significar'],['meet','met','met','conocer, reunirse'],['pay','paid','paid','pagar'],['put','put','put','poner'],['quit','quit','quit','renunciar'],['read','read','read','leer'],['ride','rode','ridden','montar'],['ring','rang','rung','sonar'],['rise','rose','risen','subir, elevarse'],['run','ran','run','correr'],['say','said','said','decir'],['see','saw','seen','ver'],['seek','sought','sought','buscar'],['sell','sold','sold','vender'],['send','sent','sent','enviar'],['set','set','set','establecer'],['shake','shook','shaken','sacudir'],['shine','shone|shined','shone|shined','brillar'],['shoot','shot','shot','disparar, filmar'],['show','showed','shown|showed','mostrar'],['shut','shut','shut','cerrar'],['sing','sang','sung','cantar'],['sink','sank','sunk','hundir'],['sit','sat','sat','sentarse'],['sleep','slept','slept','dormir'],['speak','spoke','spoken','hablar'],['spend','spent','spent','gastar, pasar (tiempo)'],['stand','stood','stood','estar de pie'],['steal','stole','stolen','robar'],['stick','stuck','stuck','pegar'],['strike','struck','struck','golpear'],['swear','swore','sworn','jurar'],['sweep','swept','swept','barrer'],['swim','swam','swum','nadar'],['take','took','taken','tomar'],['teach','taught','taught','enseñar'],['tear','tore','torn','rasgar'],['tell','told','told','contar, decir'],['think','thought','thought','pensar'],['throw','threw','thrown','lanzar'],['understand','understood','understood','entender'],['wake','woke','woken','despertar'],['wear','wore','worn','llevar puesto'],['win','won','won','ganar'],['write','wrote','written','escribir']];
/* condicionales: [sujeto, presente, pasado, pasado perfecto, resto] · [sujeto, base, participio(s), resto] */
const COND=[
  [['I','have','have','had','had had','more time'],['I','learn','learned|learnt','counterpoint']],
  [['it','rain','rains','rained','had rained',''],['we','cancel','cancelled|canceled','the match']],
  [['she','study','studies','studied','had studied','harder'],['she','pass','passed','the exam']],
  [['we','sell','sell','sold','had sold','the old piano'],['we','buy','bought','a new one']],
  [['you','call','call','called','had called','me'],['I','help','helped','you']],
  [['the bank','lower','lowers','lowered','had lowered','the interest rate'],['we','build','built','a fourth court']],
  [['they','invite','invite','invited','had invited','us'],['we','go','gone','to the concert']],
  [['he','listen','listens','listened','had listened','carefully'],['he','understand','understood','the harmony']],
  [['I','find','find','found','had found','the score'],['I','play','played','the piece']],
  [['the weather','be','is','were|was','had been','good'],['we','ride','ridden','to the coast']],
  [['you','read','read','read','had read','the contract'],['you','see','seen','the mistake']],
  [['I','wake','wake','woke','had woken','up earlier'],['I','catch','caught','the first flight']],
  [['the choir','rehearse','rehearses','rehearsed','had rehearsed','more'],['the choir','sound','sounded','better']],
  [['we','leave','leave','left','had left','early'],['we','arrive','arrived','on time']],
  [['she','ask','asks','asked','had asked','for help'],['she','finish','finished','sooner']],
  [['I','know','know','knew','had known','the answer'],['I','tell','told','you']],
  [['they','lower','lower','lowered','had lowered','the price'],['I','buy','bought','the amplifier']],
  [['the land','be','is','were|was','had been','cheaper'],['we','sign','signed','the deal']],
  [['he','take','takes','took','had taken','the job'],['he','move','moved','to Santiago']],
  [['we','record','record','recorded','had recorded','the episode'],['we','publish','published','it on Friday']],
];
/* pasiva: [agente, objeto, plural?, base, participio] */
const PASIVA=[['the engineer','the album',0,'mix','mixed'],['our accountant','the accounts',1,'check','checked'],['the choir','the hymns',1,'sing','sung'],['the company','the courts',1,'build','built'],['the teacher','the exams',1,'mark','marked'],['the director','the contract',0,'sign','signed'],['the producer','the episode',0,'edit','edited'],['the city council','the permit',0,'approve','approved'],['the students','the essay',0,'write','written'],['the bank','the loan',0,'grant','granted'],['the architect','the plans',1,'draw','drawn'],['the school','the new rules',1,'announce','announced'],['the critics','the concert',0,'review','reviewed'],['the workers','the roof',0,'repair','repaired'],['the pianist','the sonata',0,'play','played'],['the club','the members',1,'inform','informed'],['the jury','the winner',0,'choose','chosen'],['the translator','the book',0,'translate','translated'],['the police','the thieves',1,'catch','caught'],['the gardener','the trees',1,'cut','cut']];
const PASIVA_T=[['presente simple',(pl)=>pl?'are':'is'],['pasado simple',(pl)=>pl?'were':'was'],['presente perfecto',(pl)=>pl?'have been':'has been'],['futuro con will',()=>'will be'],['presente continuo',(pl)=>pl?'are being':'is being'],['con must',()=>'must be']];
const PREP=[["It depends ___ the weather.","on"],["She is interested ___ philosophy.","in"],["I am good ___ maths.","at"],["He is afraid ___ heights.","of"],["We arrived ___ Santiago at night.","in"],["We arrived ___ the airport late.","at"],["I am looking forward ___ the concert.","to"],["She is married ___ a musician.","to"],["This book consists ___ twelve chapters.","of"],["I agree ___ you.","with"],["He apologised ___ being late.","for"],["She insisted ___ paying.","on"],["They succeeded ___ finishing on time.","in"],["I am responsible ___ the budget.","for"],["It is similar ___ the original.","to"],["It is different ___ what I expected.","from|to|than"],["She is proud ___ her daughter.","of"],["I am tired ___ waiting.","of"],["He is capable ___ anything.","of"],["We have to deal ___ the problem.","with"],["Think ___ it before you decide.","about|over"],["I dreamt ___ you last night.","about|of"],["He was accused ___ fraud.","of"],["She is famous ___ her voice.","for"],["We spent a lot of money ___ the roof.","on"],["I am not used ___ getting up early.","to"],["He is keen ___ cycling.","on"],["The answer ___ your question is no.","to"],["There has been an increase ___ prices.","in"],["What is the reason ___ the delay?","for"],["I have no doubt ___ it.","about"],["She is aware ___ the risks.","of"],["He believes ___ God.","in"],["Listen ___ this chord.","to"],["Wait ___ me!","for"],["It belongs ___ my father.","to"],["I am worried ___ the contract.","about"],["We were surprised ___ the result.","at|by"],["He took part ___ the competition.","in"],["She is in charge ___ the project.","of"],["Congratulations ___ your new job!","on"],["I prefer tea ___ coffee.","to"],["Don't laugh ___ me.","at"],["Divide the cake ___ six pieces.","into"],["He translated the book ___ Spanish.","into"],["I am fond ___ old records.","of"],["We met ___ Monday.","on"],["I was born ___ 1985.","in"],["See you ___ midnight.","at"],["I have lived here ___ ten years.","for"],["I have lived here ___ 2015.","since"],["He is jealous ___ his brother.","of"],["They complained ___ the noise.","about"],["It's very kind ___ you.","of"],["She is good ___ explaining things.","at"],["The concert was cancelled because ___ the rain.","of"],["I'm sorry ___ the delay.","for|about"],["He insisted ___ seeing the manager.","on"],["We are short ___ money this month.","of"],["Are you familiar ___ this software?","with"]];
const PREP_SET=['in','on','at','of','for','to','with','about','from','into','by'];
const GER_MAIN=[['I enjoy','ing'],['I avoid','ing'],['I finished','ing'],["I don't mind",'ing'],['I keep','ing'],['I considered','ing'],['I suggested','ing'],['I miss','ing'],["I can't stand",'ing'],['I postponed','ing'],['I want','to'],['I decided','to'],['I hope','to'],['I plan','to'],['I refused','to'],['I promised','to'],['I agreed','to'],["I can't afford",'to'],['I managed','to'],['I learned','to'],['I offered','to'],['I would like','to']];
const GER_ACT=[['play','playing','the piano'],['record','recording','a podcast'],['read','reading','philosophy'],['study','studying','at night'],['write','writing','songs'],['travel','travelling|traveling','by motorbike'],['learn','learning','counterpoint'],['compose','composing','for the choir'],['speak','speaking','English'],['visit','visiting','old bookshops'],['sing','singing','in public'],['cook','cooking','for friends']];
const COMP=[['cheap','cheaper','cheapest'],['expensive','more expensive','most expensive'],['good','better','best'],['bad','worse','worst'],['far','farther|further','farthest|furthest'],['big','bigger','biggest'],['hot','hotter','hottest'],['thin','thinner','thinnest'],['easy','easier','easiest'],['happy','happier','happiest'],['busy','busier','busiest'],['early','earlier','earliest'],['quiet','quieter|more quiet','quietest|most quiet'],['simple','simpler|more simple','simplest|most simple'],['narrow','narrower|more narrow','narrowest|most narrow'],['beautiful','more beautiful','most beautiful'],['interesting','more interesting','most interesting'],['important','more important','most important'],['difficult','more difficult','most difficult'],['modern','more modern','most modern'],['famous','more famous','most famous'],['useful','more useful','most useful'],['careful','more careful','most careful'],['old','older','oldest'],['young','younger','youngest'],['long','longer','longest'],['short','shorter','shortest'],['strong','stronger','strongest'],['fast','faster','fastest'],['slow','slower','slowest'],['loud','louder','loudest'],['deep','deeper','deepest'],['wide','wider','widest'],['large','larger','largest'],['safe','safer','safest'],['nice','nicer','nicest'],['late','later','latest'],['heavy','heavier','heaviest'],['funny','funnier','funniest'],['dirty','dirtier','dirtiest'],['comfortable','more comfortable','most comfortable'],['reliable','more reliable','most reliable'],['complex','more complex','most complex'],['peaceful','more peaceful','most peaceful'],['high','higher','highest'],['low','lower','lowest'],['bright','brighter','brightest']];
const PHRASAL=[['come up with','We need to come ___ a better idea.','up with','inventar, idear'],['put off',"Don't put ___ the decision any longer.",'off','postergar'],['carry out','The engineers carried ___ several tests.','out','llevar a cabo'],['figure out',"I can't figure ___ this chord.",'out','descifrar, entender'],['bring about','The war brought ___ huge changes.','about','provocar'],['run into','I ran ___ an old friend at the café.','into','encontrarse por casualidad'],['look into','The bank will look ___ the problem.','into','investigar'],['turn down','She turned ___ the offer.','down','rechazar'],['give up',"Don't give ___; you're almost there.",'up','rendirse, dejar'],['set up','They set ___ a new company in 2020.','up','fundar, montar'],['point out','He pointed ___ a mistake in the contract.','out','señalar'],['take over','Who will take ___ the business?','over','hacerse cargo'],['end up','We ended ___ staying until four in the morning.','up','terminar (haciendo algo)'],['back up','Always back ___ your recordings.','up','respaldar, hacer copia'],['rule out',"We can't rule ___ a delay.",'out','descartar'],['account for','Copper accounts ___ half of the exports.','for','representar, explicar'],['look forward to',"I'm looking ___ the concert.",'forward to','esperar con ganas'],['get over','It took him months to get ___ the loss.','over','superar'],['go through',"Let's go ___ the score once more.",'through','repasar'],['come across','I came ___ a beautiful old hymn.','across','toparse con'],['make up','She made ___ an excuse.','up','inventar'],['break down','The car broke ___ on the way to Osorno.','down','averiarse'],['call off','They called ___ the match because of the rain.','off','cancelar'],['catch up on','I need to catch ___ my reading.','up on','ponerse al día'],['cut down on','I should cut ___ coffee.','down on','reducir'],['deal with','Who deals ___ the suppliers?','with','encargarse de'],['fall apart','The old piano is falling ___.','apart','desarmarse'],['get along with','Do you get ___ your neighbours?','along with','llevarse bien con'],['hold on','Hold ___, I will check.','on','esperar un momento'],['keep up with',"It's hard to keep ___ the news.",'up with','mantenerse al día'],['let down',"Don't let me ___.",'down','decepcionar'],['look up','Look ___ the word in the dictionary.','up','buscar (información)'],['pick up',"I'll pick you ___ at eight.",'up','recoger'],['put up with',"I can't put ___ that noise any more.",'up with','tolerar'],['run out of','We ran ___ time.','out of','quedarse sin'],['show up','He showed ___ late again.','up','aparecer'],['sort out',"We'll sort ___ the problem tomorrow.",'out','resolver'],['take up','I took ___ the cello last year.','up','empezar (una actividad)'],['think over','Let me think it ___.','over','pensarlo bien'],['turn up','Turn ___ the volume, please.','up','subir (el volumen)'],['work out','Don\'t worry, things will work ___.','out','resultar bien'],['wind up','The meeting wound ___ at midnight.','up','terminar'],['bring up','She brought ___ an interesting point.','up','plantear, mencionar'],['come down with',"I think I'm coming ___ a cold.",'down with','enfermarse de'],['drop out','He dropped ___ of university.','out','abandonar (estudios)'],['fill in','Please fill ___ this form.','in','rellenar'],['hand in','Hand ___ your essays on Friday.','in','entregar'],['look after','Who looks ___ your daughter on Saturdays?','after','cuidar'],['stand out','Her voice stands ___ in the choir.','out','destacar'],['sum up','To sum ___, the project is viable.','up','resumir']];
const FAMILIAS=[['decide','decision','decisive'],['create','creation','creative'],['inform','information','informative'],['explain','explanation',null],['develop','development',null],['improve','improvement',null],['perform','performance',null],['succeed','success','successful'],['depend','dependence','dependent'],['differ','difference','different'],['compete','competition','competitive'],['produce','production','productive'],['attract','attraction','attractive'],['imagine','imagination','imaginative'],['believe','belief','believable'],['protect','protection','protective'],['destroy','destruction','destructive'],['argue','argument','argumentative'],['choose','choice',null],['grow','growth',null],['know','knowledge','knowledgeable'],['behave','behaviour|behavior',null],['fail','failure',null],['arrive','arrival',null],['refuse','refusal',null],['agree','agreement','agreeable'],['pay','payment',null],['invest','investment',null],['manage','management','manageable'],['compare','comparison','comparable'],['admire','admiration','admirable'],['respond','response','responsive'],['analyse','analysis','analytical'],['please','pleasure','pleasant'],['think','thought','thoughtful'],['persuade','persuasion','persuasive'],['describe','description','descriptive'],['excite','excitement','exciting|excited'],['prefer','preference','preferable'],['harmonise','harmony','harmonious']];
const CONTRARIOS=[['possible','impossible'],['legal','illegal'],['regular','irregular'],['responsible','irresponsible'],['honest','dishonest'],['agree','disagree'],['necessary','unnecessary'],['patient','impatient'],['polite','impolite'],['mature','immature'],['logical','illogical'],['relevant','irrelevant'],['appear','disappear'],['comfortable','uncomfortable'],['likely','unlikely'],['fair','unfair'],['expensive','inexpensive'],['visible','invisible'],['correct','incorrect'],['perfect','imperfect']];
const INCONT=['information','advice','money','furniture','equipment','music','news','homework','research','luggage','knowledge','progress','evidence','traffic','bread','water','time','work','feedback','software','accommodation','rice'];
const CONT=['songs','books','chairs','students','ideas','problems','tickets','guitars','emails','courts','bottles','mistakes','questions','friends','cables','records','chapters','hymns','schools','coins'];

const GRAMATICA = [
/* ---------- TIEMPOS VERBALES ---------- */
{ id:'presente', grupo:'Tiempos verbales', titulo:'Presente simple y continuo', en:'Present simple vs continuous', nivel:'B1',
  intro:'Lo que haces siempre y lo que está pasando ahora.',
  teoria:`<p>El inglés separa con cuidado <b>lo habitual</b> de <b>lo que está pasando</b>. En español "estudio inglés" puede ser las dos cosas; en inglés no.</p>
  ${tbl(['Uso','Forma','Ejemplo'],[['Hábito, rutina, verdad general','presente simple · he/she/it + <b>-s</b>','She <b>plays</b> the piano every day.'],['Acción en curso o temporal','<b>am / is / are + -ing</b>','She <b>is playing</b> the piano right now.'],['Negativo','do/does not + base · am/is/are not + -ing',"He <b>doesn't watch</b> TV. · He <b>isn't watching</b> TV."]])}
  <p><b>Marcadores.</b> Simple: <i>every day, twice a week, on Sundays, most days, usually</i>. Continuo: <i>now, right now, at the moment, this week</i>.</p>
  <p><b>La -s de la tercera persona.</b> Se agrega <b>-es</b> tras s, sh, ch, x y o (<i>watches, goes</i>); consonante + y pasa a <b>-ies</b> (<i>studies</i>); <i>have</i> pasa a <b>has</b>.</p>
  ${clave('Los verbos de estado (<i>know, want, like, believe, own, need</i>) casi nunca van en continuo: <b>I know</b>, no "I am knowing".')}
  ${ojo('"He play the piano" → falta la -s: <b>He plays</b>. Y con <i>doesn\'t</i> el verbo vuelve a la base: "She doesn\'t plays" ✗ → <b>She doesn\'t play</b>.')}`,
  gen:()=>{ const out=[], simp=['every day','twice a week','on Sundays','most days'], cont=['right now','at the moment'];
    PRES_S.forEach(([S,p])=>PRES_V.forEach(v=>[0,1].forEach(neg=>{
      simp.forEach(mk=>{ const ans = neg ? (p==='s'?'does not ':'do not ')+v[0] : (p==='s'?v[1]:v[0]);
        out.push(G(`${S} ___ (${neg?'not / ':''}${v[0]}) ${v[3]} ${mk}.`, ans, `Rutina (<i>${mk}</i>) → presente simple.${neg?' Negativo: do/does not + verbo base.':p==='s'?` Con he/she/it lleva -s: <b>${v[1]}</b>.`:''}`)); });
      cont.forEach(mk=>{ const be=p==='i'?'am':p==='s'?'is':'are';
        out.push(G(`${S} ___ (${neg?'not / ':''}${v[0]}) ${v[3]} ${mk}.`, `${be}${neg?' not':''} ${v[2]}`, `Acción en curso (<i>${mk}</i>) → <b>${be}${neg?' not':''} + -ing</b>.`)); });
    }))); return out; } },

{ id:'irregulares', grupo:'Tiempos verbales', titulo:'Verbos irregulares', en:'Irregular verbs', nivel:'B1',
  intro:`Los ${IRREG.length} verbos que no siguen la regla del -ed.`,
  teoria:`<p>Cada verbo tiene tres formas: <b>base</b> (go), <b>pasado simple</b> (went) y <b>participio</b> (gone). En los regulares las dos últimas terminan en <i>-ed</i>; en los irregulares hay que aprenderlas.</p>
  ${tbl(['Grupo','Ejemplos','Truco'],[['Las tres iguales','cut – cut – cut · put · let · hit · cost','Son cortos y terminan en t o d.'],['Pasado = participio','buy – bought – bought · teach – taught','Los más numerosos.'],['Las tres distintas','write – wrote – written · speak – spoke – spoken','El participio suele terminar en <b>-en</b> o <b>-n</b>.'],['Cambio de vocal i–a–u','sing – sang – sung · drink – drank – drunk','Suenan como una escala.']])}
  <p><b>¿Cuándo uso cada uno?</b> El pasado simple va solo: <i>I <b>wrote</b> a song</i>. El participio va con <i>have</i> (presente perfecto) o con <i>be</i> (pasiva): <i>I have <b>written</b> · It was <b>written</b></i>.</p>
  ${ojo('Mezclar pasado y participio: "I have went" ✗ → <b>I have gone</b>. "I seen it" ✗ → <b>I saw it</b> o <b>I have seen it</b>.')}`,
  gen:()=>{ const out=[];
    IRREG.forEach(([b,pa,pp,es])=>{ const P=pa.split('|'), PP=pp.split('|');
      out.push(G(`Pasado simple de <b>${b}</b> <span class="in-es">(${es})</span>: ___`, P, `${b} – ${P[0]} – ${PP[0]}`));
      out.push(G(`Participio de <b>${b}</b> <span class="in-es">(${es})</span>: ___`, PP, `${b} – ${P[0]} – ${PP[0]}`));
      const malos=[b+(b.endsWith('e')?'d':'ed'), PP[0], b+'en', b+'t'].filter((x,i,a)=>!P.includes(x)&&a.indexOf(x)===i).slice(0,2);
      out.push(M(`¿Cuál es el pasado simple de <b>${b}</b>?`, [P[0],...malos], 0, `${b} – ${P[0]} – ${PP[0]}`));
    }); return out; } },

{ id:'perfecto', grupo:'Tiempos verbales', titulo:'Presente perfecto o pasado simple', en:'Present perfect vs past simple', nivel:'B1',
  intro:'Cuándo el pasado sigue conectado con el presente.',
  teoria:`<p>El <b>pasado simple</b> habla de un momento terminado y definido. El <b>presente perfecto</b> (<i>have/has + participio</i>) conecta el pasado con el ahora: experiencias, resultados o algo que todavía sigue.</p>
  ${tbl(['Pasado simple','Presente perfecto'],[['yesterday, last week, in 2019, two days ago, when…','ever, never, already, yet, just, so far, since, for'],['I <b>saw</b> him yesterday.','I <b>have seen</b> him many times.'],['Mozart <b>wrote</b> 600 works (ya murió).','She <b>has written</b> three books (sigue escribiendo).']])}
  <p><b>for</b> + duración (<i>for ten years</i>) · <b>since</b> + punto de partida (<i>since 2015</i>). <b>been</b> = fue y volvió; <b>gone</b> = se fue y sigue allá.</p>
  ${ojo('"I live here since 2010" ✗ → <b>I have lived here since 2010</b>. Y nunca uses el presente perfecto con un momento definido: "I have seen him yesterday" ✗ → <b>I saw him yesterday</b>.')}`,
  gen:()=>[
    G('I ___ (see) that film last week.','saw','<i>Last week</i> es un momento terminado → pasado simple.'),
    G('I ___ (never / see) such a beautiful church.','have never seen','<i>Never</i>: experiencia sin fecha → presente perfecto.'),
    G('She ___ (live) in Puerto Varas since 2015.',['has lived','has been living'],'<i>Since</i> + punto de partida: empezó y sigue → presente perfecto.'),
    G('We ___ (record) the first episode two years ago.','recorded','<i>Ago</i> fija el momento → pasado simple.'),
    M('___ to London?',['Have you ever been','Have you ever went','Were you ever'],0,'Experiencia de vida sin fecha → <b>Have you ever been…?</b>'),
    G('I ___ (already / finish) the arrangement.','have already finished','<i>Already</i>: ya está hecho y eso importa ahora.'),
    G('They ___ (not / call) us yet.',['have not called'],'<i>Yet</i> en negativas → presente perfecto.'),
    G('Mozart ___ (write) more than 600 works.','wrote','Mozart murió: su vida es un período cerrado → pasado simple.'),
    G('I ___ (know) him for twenty years.','have known','<i>For</i> + duración que sigue → presente perfecto (know es de estado: no va en continuo).'),
    M('When ___ the podcast?',['did you start','have you started','have you start'],0,'<i>When</i> pregunta por un momento → pasado simple.'),
    G('The price of copper ___ (rise) a lot this year.','has risen','<i>This year</i> aún no termina → presente perfecto.'),
    G("I ___ (lose) my keys. I can't get into the studio.",'have lost','Resultado presente (no puedo entrar) → presente perfecto.'),
    G('He ___ (lose) his keys yesterday, but he found them in the car.','lost','<i>Yesterday</i> → pasado simple.'),
    M('I ___ here since March.',['have worked','work','am working'],0,'<i>Since</i> → presente perfecto. El presente simple aquí es el error clásico.'),
    G('We ___ (just / sign) the contract.','have just signed','<i>Just</i> = recién → presente perfecto.'),
    G('In 2019 we ___ (build) the first court.','built','Año terminado → pasado simple.'),
    M('How long ___ English?',['have you studied','you have studied','do you study'],0,'<i>How long</i> + algo que sigue → presente perfecto.'),
    G('She ___ (be) to Rome three times.','has been','Experiencias contadas → presente perfecto. <i>Been</i> = fue y volvió.'),
    G('She ___ (go) to Rome. She comes back on Friday.','has gone','<i>Gone</i> = se fue y sigue allá.'),
    G('Last night I ___ (sleep) only four hours.','slept','<i>Last night</i> → pasado simple.'),
    M('I ___ the book yet.',["haven't read","hasn't read","don't read"],0,'<i>Yet</i> → presente perfecto.'),
    G('So far we ___ (sell) 200 tickets.','have sold','<i>So far</i> = hasta ahora → presente perfecto.'),
    M('This is the first time I ___ counterpoint.',['have studied','study','studied'],0,'"It is the first time…" exige presente perfecto.'),
    G('Shakespeare ___ (die) in 1616.','died','Fecha concreta → pasado simple.'),
  ] },

{ id:'pluscuam', grupo:'Tiempos verbales', titulo:'Pasado perfecto', en:'Past perfect', nivel:'B2',
  intro:'El pasado del pasado, para contar historias.',
  teoria:`<p><b>had + participio</b> marca lo que ocurrió <b>antes</b> de otro momento pasado. Es la herramienta para narrar en orden sin decir "primero… después".</p>
  ${tbl(['Frase','Qué pasó'],[['When I arrived, the concert <b>started</b>.','Llegué y en ese momento empezó.'],['When I arrived, the concert <b>had started</b>.','Ya había empezado cuando llegué.']])}
  <p>Aparece con <i>when, by the time, after, before, already, never… before</i> y en el estilo indirecto (<i>She said she <b>had lost</b> her job</i>).</p>
  ${clave('"It was the first time I <b>had</b>…" exige pasado perfecto, igual que "It is the first time I <b>have</b>…" exige presente perfecto.')}
  ${ojo('Usarlo para todo lo antiguo. Si cuentas hechos en orden, basta el pasado simple: <i>I woke up, had coffee and left.</i>')}`,
  gen:()=>[
    G('When I arrived, the concert ___ (already / start).','had already started','Ya había empezado antes de llegar → had + participio.'),
    G('She ___ (never / see) the sea before that trip.','had never seen','Antes de un momento pasado → pasado perfecto.'),
    G('By the time the bank answered, we ___ (find) another investor.','had found','<i>By the time</i> + pasado → la otra acción va en pasado perfecto.'),
    M('I realised I ___ my phone at home.',['had left','left','have left'],0,'Me di cuenta de algo anterior → pasado perfecto.'),
    G('They ___ (finish) dinner when we got there.','had finished','Cuando llegamos, ya habían terminado.'),
    M('After she ___ the score, she started to practise.',['had read','has read','reads'],0,'<i>After</i> + acción anterior → had read.'),
    G('He was tired because he ___ (work) all night.',['had worked','had been working'],'Causa anterior → pasado perfecto (simple o continuo).'),
    G('We ___ (not / meet) before the conference.','had not met','Negativo: had not + participio.'),
    M('When I got to the station, the train ___.',['had left','has left','leaves'],0,'El tren se fue antes → had left.'),
    G('I knew the song because I ___ (hear) it on the radio.','had heard','Lo había escuchado antes de ese momento.'),
    M('Elige la frase correcta.',['Had you ever played a piano like that before you bought it?','Did you ever played a piano like that before you bought it?','Have you ever played a piano like that before you bought it?'],0,'Experiencia anterior a otro pasado → Had you ever played…?'),
    G('The roof collapsed because nobody ___ (check) it for years.','had checked','Nadie lo había revisado antes del derrumbe.'),
    G('She told me she ___ (lose) her job.','had lost','Estilo indirecto: lo que pasó antes de contármelo.'),
    M('It was the first time I ___ in a choir.',['had sung','have sung','sang'],0,'"It was the first time" exige pasado perfecto.'),
    G('By 2020 they ___ (build) three schools.','had built','<i>By</i> + año pasado → pasado perfecto.'),
    M('When we arrived, everybody ___. The house was empty.',['had gone','went','has gone'],0,'Ya se habían ido cuando llegamos.'),
  ] },

{ id:'futuro', grupo:'Tiempos verbales', titulo:'El futuro', en:'Future forms', nivel:'B1',
  intro:'Will, going to y el presente que habla del futuro.',
  teoria:`<p>El inglés no tiene un solo futuro: elige la forma según <b>cuándo y cómo</b> se tomó la decisión.</p>
  ${tbl(['Forma','Uso','Ejemplo'],[['<b>will</b>','decisión del momento, promesa, predicción u opinión',"I'll answer it. · I think it <b>will</b> rain."],['<b>going to</b>','plan ya decidido, predicción con evidencia','Look at those clouds! It <b>is going to</b> rain.'],['<b>presente continuo</b>','cita o plan fijo con hora','I <b>am seeing</b> the dentist at four.'],['<b>presente simple</b>','horarios oficiales','The train <b>leaves</b> at 6:15.'],['<b>will be + -ing</b>','acción en curso en un momento futuro','This time tomorrow I <b>will be flying</b>.'],['<b>will have + participio</b>','terminado antes de una fecha futura','By 2030 we <b>will have built</b> it.']])}
  ${clave('Después de <i>when, as soon as, until, before, after</i> no va will: <b>When I get home</b>, I will call you.')}
  ${ojo('"I will to go" ✗ → <b>I will go</b>. Y "When I will arrive…" ✗ → <b>When I arrive…</b>')}`,
  gen:()=>[
    M('Look at those clouds! It ___ rain.',['is going to','will','rains'],0,'Predicción con evidencia → going to.'),
    M('The phone is ringing. — I ___ answer it.',["'ll",'am going to','answer'],0,'Decisión del momento → will.'),
    M('I ___ the dentist at 4 tomorrow.',['am seeing','will see','see'],0,'Cita fija → presente continuo.'),
    M('The train ___ at 6:15 tomorrow morning.',['leaves','leaving','will leaving'],0,'Horario oficial → presente simple.'),
    G('We ___ (record) the next episode on Friday; it is all arranged.',['are recording','are going to record'],'Plan ya organizado → presente continuo (o going to).'),
    M('I promise I ___ tell anyone.',["won't","am not going to","don't"],0,"Promesa → will / won't."),
    G('I think the price of copper ___ (go) up next year.',['will go','is going to go'],'Opinión o predicción con <i>I think</i> → will.'),
    M('She has bought the tickets. She ___ visit her sister in May.',['is going to','will','visits'],0,'Plan decidido antes → going to.'),
    M("This time next year I ___ my master's degree.",['will be studying','will study','study'],0,'En curso en un momento futuro → will be + -ing.'),
    M('By 2030 we ___ all the courts.',['will have built','will build','are building'],0,'By + fecha futura → will have + participio.'),
    G("I'm cold. — I ___ (close) the window.",'will close','Ofrecimiento en el momento → will.'),
    M('When I ___ home, I will call you.',['get','will get','am getting'],0,'Tras <i>when</i> no va will: presente simple.'),
    G('As soon as the contract ___ (arrive), we will sign it.','arrives','<i>As soon as</i> + presente simple, aunque hable del futuro.'),
    M('What ___ this weekend?',['are you doing','will you do','do you do'],0,'Planes personales → presente continuo.'),
    M("Don't worry, the concert ___ be a success.",['will','is going','is'],0,'Predicción u opinión → will.'),
    M("I've decided: I ___ to the meeting tomorrow.",['am going to go','going','go'],0,'Decisión ya tomada → going to.'),
  ] },

/* ---------- CONDICIONALES Y DESEOS ---------- */
{ id:'condicionales', grupo:'Condicionales y deseos', titulo:'Condicionales 0, 1, 2 y 3', en:'Conditionals', nivel:'B2',
  intro:'Lo real, lo posible, lo imaginado y lo que no fue.',
  teoria:`<p>Una condicional tiene dos partes: la <b>condición</b> (<i>if…</i>) y el <b>resultado</b>. El tiempo de cada parte dice qué tan real es lo que imaginas.</p>
  ${tbl(['Tipo','Condición','Resultado','Ejemplo'],[['0 · siempre','presente','presente','If you heat ice, it <b>melts</b>.'],['1 · posible','presente','<b>will</b> + verbo','If it rains, we <b>will cancel</b> the match.'],['2 · imaginado','pasado (<b>were</b>)','<b>would</b> + verbo','If I had more time, I <b>would learn</b> counterpoint.'],['3 · lo que no fue','<b>had</b> + participio','<b>would have</b> + participio','If I had known, I <b>would have called</b> you.']])}
  <p>La coma solo va cuando el <i>if</i> va primero. <i>Unless</i> = <i>if not</i>.</p>
  ${clave('En el tipo 2 se usa <b>were</b> con todas las personas: <i>If I were you…</i> (was es coloquial).')}
  ${ojo('Poner would en la condición: "If I would have time" ✗ → <b>If I had time</b>. Y en el tipo 1, "If it will rain" ✗ → <b>If it rains</b>.')}`,
  gen:()=>{ const out=[], sp=x=>x?' '+x:'';
    const EXP={1:'Tipo 1: posible → if + presente, <b>will</b> + verbo.',2:'Tipo 2: imaginado → if + pasado, <b>would</b> + verbo.',3:'Tipo 3: no ocurrió → if + <b>had</b> + participio, <b>would have</b> + participio.'};
    COND.forEach(([c,r])=>{ const [s1,b1,pres,past,pp1,rest1]=c, [s2,base,pp2,rest2]=r, PA=past.split('|'), PP=pp2.split('|');
      [{ n:1, cond:pres, condA:[pres], res:'will '+base, resA:['will '+base] },
       { n:2, cond:PA[0], condA:PA, res:'would '+base, resA:['would '+base] },
       { n:3, cond:pp1, condA:[pp1], res:'would have '+PP[0], resA:PP.map(p=>'would have '+p) }].forEach(t=>{
        out.push(G(`If ${s1} ___ (${b1})${sp(rest1)}, ${s2} ${t.res}${sp(rest2)}.`, t.condA, EXP[t.n]));
        /* si el presente y el pasado se escriben igual (read), la frase admite tipo 1 y tipo 2 */
        const doble = t.n<3 && pres===PA[0];
        out.push(G(`If ${s1} ${t.cond}${sp(rest1)}, ${s2} ___ (${base})${sp(rest2)}.`, doble?['will '+base,'would '+base]:t.resA, doble?`<i>${pres}</i> se escribe igual en presente y en pasado: sirven el tipo 1 (<b>will ${base}</b>) y el tipo 2 (<b>would ${base}</b>).`:EXP[t.n]));
      });
    });
    return out; } },

{ id:'mixtos', grupo:'Condicionales y deseos', titulo:'Condicionales mixtos', en:'Mixed conditionals', nivel:'C1',
  intro:'Cuando el pasado cambia el presente, o al revés.',
  teoria:`<p>Mezclan tiempos porque la condición y el resultado viven en momentos distintos.</p>
  ${tbl(['Mezcla','Forma','Ejemplo'],[['Pasado → presente','if + had + participio, <b>would</b> + verbo','If I had studied music theory earlier, I <b>would be</b> a better composer now.'],['Presente → pasado','if + pasado, <b>would have</b> + participio',"If I <b>were</b> more patient, I <b>would have finished</b> the book."]])}
  ${clave('Pregúntate en qué momento está cada parte: ¿la condición es un hecho pasado o un rasgo permanente? ¿El resultado se ve hoy o fue ayer?')}`,
  gen:()=>[
    M('If I had accepted that job, I ___ in London now.',['would be living','would have lived','will live'],0,'Condición pasada, resultado presente → would + verbo.'),
    M('If she ___ so shy, she would have spoken at the meeting.',["weren't","hasn't been","isn't"],0,"Rasgo permanente con resultado pasado → weren't (también vale hadn't been)."),
    G('If we had bought the land in 2015, we ___ (be) rich now.','would be','Pasado → presente: would + verbo.'),
    G('If I ___ (speak) English fluently, I would have accepted the invitation.','spoke','Hecho general presente → pasado simple en el if.'),
    M('If he had taken the medicine, he ___ sick now.',["wouldn't be","wouldn't have been","won't be"],0,"Resultado actual → wouldn't be."),
    G('If you ___ (not / lend) me the money, I would still be in trouble.','had not lent','Causa pasada → had not + participio.'),
    M('If I were a better planner, I ___ the deadline last week.',["wouldn't have missed","wouldn't miss","didn't miss"],0,'Rasgo presente, consecuencia pasada → would have + participio.'),
    G('If they had listened to the engineer, the building ___ (be) safe today.','would be','Pasado → hoy.'),
    M('If I ___ so tired, I would have gone to the concert.',["weren't","hadn't","am not"],0,"Estado general → weren't."),
    G('If she had studied medicine, she ___ (work) in a hospital now.',['would be working','would work'],'Pasado → presente.'),
    M('If you knew him, you ___ that yesterday.',["wouldn't have said","wouldn't say","didn't say"],0,'Presente → pasado.'),
    G('If I had learned counterpoint as a child, I ___ (find) it easier now.','would find','Pasado → presente.'),
  ] },

{ id:'wish', grupo:'Condicionales y deseos', titulo:'Wish e If only', en:'Wish / If only', nivel:'B2',
  intro:'Deseos, arrepentimientos y quejas.',
  teoria:`<p><i>Wish</i> siempre "retrocede" un tiempo: lo que deseas no es real.</p>
  ${tbl(['Deseo sobre…','Forma','Ejemplo'],[['el presente','wish + <b>pasado</b>','I wish I <b>had</b> more time. · I wish I <b>were</b> taller.'],['el pasado (arrepentimiento)','wish + <b>had</b> + participio','I wish I <b>had started</b> earlier.'],['una habilidad','wish + <b>could</b>','I wish I <b>could</b> sing like her.'],['la conducta de otro (queja)','wish + <b>would</b>','I wish you <b>would</b> stop talking.']])}
  <p><b>If only</b> funciona igual, con más intensidad: <i>If only I had listened!</i></p>
  ${ojo('"I wish I have more time" ✗ → <b>I wish I had</b>. Y no uses <i>would</i> para tus propios deseos: "I wish I would be rich" ✗ → <b>I wish I were rich</b>.')}`,
  gen:()=>[
    G('I wish I ___ (have) more time to read.','had','Deseo presente → pasado simple.'),
    G('I wish I ___ (be) taller.',['were','was'],'Con be se prefiere were (was es informal).'),
    G('I wish I ___ (not / say) that yesterday.','had not said','Arrepentimiento → had + participio.'),
    M('I wish you ___ interrupting me.',['would stop','stopped','had stopped'],0,'Queja sobre otra persona → wish + would.'),
    G('If only we ___ (buy) that land ten years ago!','had bought','Pasado → had + participio.'),
    M('She wishes she ___ play the guitar.',['could','can','would'],0,'Habilidad deseada → could.'),
    G('I wish it ___ (stop) raining.','would stop','Que algo cambie, fuera de tu control → would.'),
    M('I wish I ___ to the concert last night.',['had gone','went','would go'],0,'Pasado → had gone.'),
    G('If only I ___ (know) the answer now!','knew','Presente → pasado.'),
    M("I wish he ___ so loud. It's late.",["wouldn't be",'is not',"hadn't been"],0,"Queja sobre una conducta → wouldn't."),
    G('We wish we ___ (live) closer to the sea.','lived','Presente → pasado.'),
    M('If only I ___ more attention in class when I was at school!',['had paid','paid','would pay'],0,'Arrepentimiento → had paid.'),
    G('I wish I ___ (can) speak English like a native.','could','Can → could.'),
    M('Do you wish you ___ a different career?',['had chosen','chose','would choose'],0,'Decisión pasada → had chosen.'),
  ] },

/* ---------- MODALES Y ESTRUCTURAS ---------- */
{ id:'modales', grupo:'Modales y estructuras', titulo:'Modales: deducción y pasado', en:'Modals of deduction', nivel:'B2',
  intro:'Seguro que sí, seguro que no, quizás, y lo que debiste hacer.',
  teoria:`${tbl(['Certeza','Presente','Pasado'],[['Seguro que sí','He <b>must be</b> tired.','He <b>must have been</b> tired.'],['Seguro que no',"That <b>can't be</b> Maria.","She <b>can't have forgotten</b>."],['Posible','It <b>might / may / could be</b> true.','I <b>might have left</b> it in the car.']])}
  ${tbl(['Otros usos en pasado','Significado'],[['<b>should have</b> + participio','debiste (y no lo hiciste): crítica o arrepentimiento'],['<b>could have</b> + participio','era posible, pero no pasó'],["<b>needn't have</b> + participio",'lo hiciste, pero no era necesario']])}
  ${clave("<b>mustn't</b> = está prohibido · <b>don't have to</b> = no es necesario. No son lo mismo.")}
  ${ojo('"He must to be" ✗ → <b>He must be</b>. Y "should of" ✗: suena igual que <i>should\'ve</i>, pero se escribe <b>should have</b>.')}`,
  gen:()=>[
    M("He isn't answering. He ___ asleep.",['must be','must have','can be'],0,'Deducción segura presente → must be.'),
    M("That ___ be Maria; she's in Paris.",["can't",'must',"mustn't"],0,"Seguro que no → can't."),
    G('The lights are off. They ___ (go) out.','must have gone','Deducción sobre el pasado → must have + participio.'),
    G("You ___ (tell) me earlier! Now it's too late.",['should have told','could have told','might have told'],'Crítica → should have + participio.'),
    M("She ___ the message; she hasn't replied.",["might not have seen",'must see',"can't see"],0,'Posibilidad pasada → might not have seen.'),
    G("He ___ (not / steal) the money. He was with me all night.",["cannot have stolen","could not have stolen"],"Imposible en el pasado → can't have / couldn't have."),
    M('We ___ won the match, but the referee was terrible.',['could have','must have','should'],0,'Posible y no pasó → could have.'),
    G("You ___ (not / bring) a gift. It wasn't necessary, but thank you!",["need not have brought","did not need to bring","did not have to bring","should not have brought"],"Hecho sin necesidad → needn't have + participio."),
    M('The road is wet. It ___ rained.',['must have','should have','can have'],0,'Evidencia → must have.'),
    G('I ___ (not / eat) so much. I feel terrible.','should not have eaten',"Arrepentimiento → shouldn't have."),
    M("Where is Juan? — He ___ be in the studio; I'm not sure.",['might','must',"can't"],0,'Posibilidad → might.'),
    G('She ___ (not / forget) the meeting; she never misses one.',["cannot have forgotten","could not have forgotten"],"No es posible → can't have."),
    M('You ___ wear a suit; it is an informal dinner.',["don't have to","mustn't","can't"],0,"No es necesario → don't have to."),
    M('Students ___ use their phones during the exam.',["mustn't","don't have to","needn't"],0,"Prohibido → mustn't."),
    G('I ___ (leave) my wallet in the car. Let me check.',['might have left','may have left','could have left'],'Posibilidad pasada → might/may/could have.'),
    M('It was a mistake. You ___ signed without reading.',["shouldn't have","mustn't have","couldn't"],0,"Crítica → shouldn't have."),
  ] },

{ id:'pasiva', grupo:'Modales y estructuras', titulo:'La voz pasiva y la causativa', en:'Passive & causative', nivel:'B2',
  intro:'Cuando importa lo que se hizo, no quién lo hizo.',
  teoria:`<p>La pasiva se forma con <b>be</b> en el tiempo que corresponda + <b>participio</b>. El agente va con <i>by</i>, y muchas veces se omite.</p>
  ${tbl(['Tiempo','Activa','Pasiva'],[['Presente simple','The choir sings the hymn.','The hymn <b>is sung</b> by the choir.'],['Pasado simple','They built the courts.','The courts <b>were built</b>.'],['Presente perfecto','Someone has signed it.','It <b>has been signed</b>.'],['Futuro','They will publish it.','It <b>will be published</b>.'],['Presente continuo','They are repairing the roof.','The roof <b>is being repaired</b>.'],['Modal','You must sign it.','It <b>must be signed</b>.']])}
  <p><b>Causativa:</b> cuando otro lo hace por ti. <i>have / get + objeto + participio</i>: <i>I <b>had my piano tuned</b></i> (me lo afinaron).</p>
  <p><b>Pasiva impersonal:</b> <i>It is said that…, He is believed to…</i></p>
  ${ojo('"The piano tuned yesterday" ✗ (falta be) → <b>The piano was tuned yesterday</b>. Y "I tuned my piano" significa que lo afinaste tú.')}`,
  gen:()=>{ const out=[], cap=s=>s[0].toUpperCase()+s.slice(1);
    PASIVA.forEach(([ag,ob,pl,base,pp])=>PASIVA_T.forEach(([nom,be])=>{
      out.push(G(`<span class="in-tag">${nom}</span> ${cap(ob)} ___ (${base}) by ${ag}.`, `${be(pl)} ${pp}`, `Pasiva (${nom}): <b>${be(pl)}</b> + participio (<i>${pp}</i>).`));
    }));
    out.push(
      G('I ___ (have / my piano / tune) every year.','have my piano tuned','Causativa: have + objeto + participio.'),
      G('She ___ (have / her car / repair) last week.','had her car repaired','Causativa en pasado: had + objeto + participio.'),
      G("We're going to ___ (get / the roof / fix).",'get the roof fixed','Get + objeto + participio, más coloquial.'),
      M('El peluquero te cortó el pelo:',['I had my hair cut.','I had cut my hair.','I have cut my hair.'],0,'Causativa → had my hair cut.'),
      G('The contract ___ (must / sign) by Friday.','must be signed','Modal + be + participio.'),
      M('___ that copper prices will rise.',['It is said','It says','It is saying'],0,'Pasiva impersonal: It is said that…'),
    );
    return out; } },

{ id:'indirecto', grupo:'Modales y estructuras', titulo:'Estilo indirecto', en:'Reported speech', nivel:'B2',
  intro:'Contar lo que otro dijo.',
  teoria:`<p>Al contar lo que alguien dijo, los tiempos suelen <b>retroceder un paso</b> y cambian los pronombres y las referencias de tiempo.</p>
  ${tbl(['Dijo','Contado'],[['am / is / are','was / were'],['presente simple','pasado simple'],['pasado / presente perfecto','pasado perfecto'],['will · can · must','would · could · had to'],['tomorrow · yesterday · here','the next day · the day before · there']])}
  <p><b>Preguntas:</b> sin auxiliar y en orden normal: <i>She asked <b>where I lived</b></i>. Si es de sí/no, con <b>if / whether</b>. <b>Órdenes:</b> <i>told me <b>to</b> + verbo</i>.</p>
  ${clave('<b>tell</b> lleva persona (<i>told me that…</i>); <b>say</b> no (<i>said that…</i>).')}
  ${ojo('"She asked me where did I live" ✗ → <b>where I lived</b>. "He said me" ✗ → <b>He told me</b> o <b>He said</b>.')}`,
  gen:()=>[
    G('"I am tired." → She said she ___ tired.','was','Presente → pasado.'),
    G('"We will call you." → They said they ___ call us.','would','Will → would.'),
    G('"I have finished the song." → He said he ___ the song.','had finished','Presente perfecto → pasado perfecto.'),
    M('"Where do you live?" → She asked me ___.',['where I lived','where did I live','where do I live'],0,'Pregunta indirecta: sin auxiliar ni inversión.'),
    G('"Close the door." → He told me ___ the door.','to close','Órdenes → told + persona + to + verbo.'),
    G('"Don\'t be late." → She told us ___ late.','not to be','Orden negativa → not to + verbo.'),
    M('"Do you like jazz?" → He asked me ___ jazz.',['if I liked','did I like','that I liked'],0,'Pregunta de sí/no → if/whether + orden normal.'),
    G('"I can play the cello." → She said she ___ play the cello.','could','Can → could.'),
    G('"We saw the film yesterday." → They said they ___ the film the day before.',['had seen','saw'],'Pasado → pasado perfecto. <i>Yesterday</i> → <i>the day before</i>.'),
    M('"I\'ll do it tomorrow." → He said he would do it ___.',['the next day','tomorrow','yesterday'],0,'Tomorrow → the next day.'),
    M('She ___ me that she was leaving.',['told','said','spoke'],0,'Tell lleva persona; say no.'),
    G('"What are you doing?" → He asked me what I ___.','was doing','Presente continuo → pasado continuo.'),
    G('"I must go." → She said she ___ go.',['had to','must'],'Must → had to (o se mantiene).'),
    M('"Have you ever been to Chile?" → She asked ___ to Chile.',['if I had ever been','if had I ever been','have I ever been'],0,'Sí/no + presente perfecto → if I had ever been.'),
  ] },

{ id:'relativas', grupo:'Modales y estructuras', titulo:'Oraciones de relativo', en:'Relative clauses', nivel:'B2',
  intro:'Who, which, that, whose, where, when.',
  teoria:`${tbl(['Relativo','Para','Ejemplo'],[['who','personas','The man <b>who</b> fixed my piano…'],['which','cosas, o toda una idea','The song <b>which</b> we recorded… · He passed, <b>which</b> surprised everyone.'],['that','personas o cosas (solo especificativas)','The book <b>that</b> I read…'],['whose','posesión','The composer <b>whose</b> music I love…'],['where · when','lugar · tiempo','The studio <b>where</b>… · The year <b>when</b>…']])}
  <p><b>Especificativa</b> (sin comas): dice cuál. <b>Explicativa</b> (entre comas): agrega información y <b>nunca usa that</b>.</p>
  ${clave('Si el relativo es el objeto, se puede omitir: <i>The book (that) I am reading…</i>')}
  ${ojo('"The man which…" ✗ → <b>who</b>. "My sister, that lives in Santiago,…" ✗ → <b>who</b>. Y "the book what I read" ✗.')}`,
  gen:()=>[
    M('The man ___ fixed my piano is from Germany.',['who','which','whose'],0,'Persona → who (o that).'),
    M('The song ___ we recorded last night is ready.',['that','who','whose'],0,'Cosa → that/which (y como es objeto, se puede omitir).'),
    M('That is the composer ___ music I love.',['whose','who','which'],0,'Posesión → whose.'),
    M('My sister, ___ lives in Santiago, is a doctor.',['who','that','which'],0,'Explicativa entre comas → who, nunca that.'),
    M('This is the studio ___ we record the podcast.',['where','which','when'],0,'Lugar → where.'),
    M('1998 was the year ___ I started playing the piano.',['when','where','which'],0,'Tiempo → when.'),
    M('The courts, ___ were built in 2024, are covered.',['which','that','who'],0,'Explicativa de cosas → which.'),
    G('The woman ___ car was stolen called the police.','whose','Posesión → whose.'),
    M('Elige la frase correcta.',['The book I am reading is about Augustine.','The book what I am reading is about Augustine.','The book who I am reading is about Augustine.'],0,'Relativo de objeto omitido.'),
    G('He passed the exam, ___ surprised everyone.','which','<i>Which</i> se refiere a toda la idea anterior.'),
    G('Is this the house ___ you grew up?',['where','in which'],'Lugar → where (o in which, más formal).'),
    M('The theologian ___ I told you about has a new book.',['who','whose','where'],0,'Persona → who (también that, o se omite).'),
    M('Everything ___ he said was true.',['that','which','what'],0,'Después de everything / all / nothing → that.'),
    M('Elige la frase correcta.',['The people I met at the conference were brilliant.','The people which I met at the conference were brilliant.','The people whose I met at the conference were brilliant.'],0,'Personas como objeto: se omite, o who/that.'),
  ] },

{ id:'inversion', grupo:'Modales y estructuras', titulo:'Inversión enfática', en:'Inversion', nivel:'C1',
  intro:'Never have I seen…: el inglés elegante.',
  teoria:`<p>Con ciertas expresiones negativas o restrictivas al inicio, el inglés formal invierte <b>auxiliar + sujeto</b>, como en una pregunta. Da fuerza y elegancia.</p>
  ${tbl(['Expresión','Ejemplo'],[['Never / Rarely / Seldom','<b>Never have I heard</b> such a choir.'],['Not only… but also','<b>Not only did she compose</b> the music, but she also wrote the lyrics.'],['Hardly… when · No sooner… than','<b>No sooner had we signed</b> than prices rose.'],['Only then / Only after / Not until','<b>Only then did I understand</b>.'],['Under no circumstances','<b>Under no circumstances should you</b> open it.'],['Condicional sin if','<b>Had I known</b>… · <b>Should you need</b> anything…']])}
  ${ojo('Olvidar el auxiliar: "Never I have seen" ✗ → <b>Never have I seen</b>. "Not only she composed" ✗ → <b>Not only did she compose</b>.')}`,
  gen:()=>[
    G('Never ___ (I / hear) such a beautiful choir.','have I heard','Never + have + sujeto + participio.'),
    G('Rarely ___ (we / see) him at church these days.','do we see','Rarely + do + sujeto + verbo.'),
    G('Not only ___ (she / compose) the music, but she also wrote the lyrics.','did she compose','Not only + did + sujeto + verbo.'),
    G('Hardly ___ (I / arrive) when the phone rang.','had I arrived','Hardly had… when.'),
    G('No sooner ___ (we / sign) the contract than prices went up.','had we signed','No sooner had… than.'),
    M('Under no circumstances ___ the door.',['should you open','you should open','you open'],0,'Under no circumstances + auxiliar + sujeto.'),
    M('Only after the concert ___ how tired I was.',['did I realise','I realised','I did realise'],0,'Only after… + inversión.'),
    G('Seldom ___ (he / make) mistakes.','does he make','Seldom + does + sujeto + verbo.'),
    M('Little ___ that he was being watched.',['did he know','he knew','knew he'],0,'Little did he know…'),
    G('___ (I / know) about the problem, I would have helped.','Had I known','Had I known = If I had known.'),
    M('___ you need anything, call me.',['Should','Would','Had'],0,'Should you need = If you need (formal).'),
    M('Not until I heard him play ___ how good he was.',['did I understand','I understood','understood I'],0,'Not until… + inversión en la principal.'),
  ] },

{ id:'tags', grupo:'Modales y estructuras', titulo:'Question tags', en:'Question tags', nivel:'B1',
  intro:'El "¿no?" y el "¿cierto?" del inglés.',
  teoria:`<p>El tag repite el <b>auxiliar</b> con el <b>pronombre</b>, y cambia la polaridad: afirmativa → tag negativo; negativa → tag positivo.</p>
  ${tbl(['Frase','Tag'],[["You're coming,","aren't you?"],["She plays the cello,","doesn't she?"],["They didn't call,","did they?"]])}
  <p><b>Casos especiales:</b> <i>I am → aren't I</i> · <i>Let's → shall we</i> · imperativo → <i>will you</i> · <i>nobody/everybody → they</i> · <i>there is → isn't there</i> · <i>never, rarely, nothing</i> cuentan como negativos.</p>
  ${ojo('Usar "no?" o "right?" para todo. Con un buen tag suenas mucho más natural.')}`,
  gen:()=>[["You're coming tomorrow, ___?","aren't you"],["She plays the cello, ___?","doesn't she"],["They didn't call, ___?","did they"],["We have met before, ___?","haven't we"],["He can drive, ___?","can't he"],["I'm right, ___?","aren't I"],["Let's start, ___?","shall we"],["Close the door, ___?","will you|would you|could you|can you"],["Nobody called, ___?","did they"],["There is a problem, ___?","isn't there"],["You won't tell anyone, ___?","will you"],["She had finished, ___?","hadn't she"],["It was a great concert, ___?","wasn't it"],["You should rest, ___?","shouldn't you"],["They'll arrive late, ___?","won't they"],["He never listens, ___?","does he"],["Your daughter likes music, ___?","doesn't she"],["This is your guitar, ___?","isn't it"],["We aren't late, ___?","are we"],["Everybody was happy, ___?","weren't they"],["You've got a minute, ___?","haven't you|don't you"],["It rarely rains here, ___?","does it"],["The bank approved the loan, ___?","didn't it"],["You'd rather stay, ___?","wouldn't you"]].map(([q,a])=>G(q,a.split('|'),`Auxiliar + pronombre, con la polaridad contraria: <b>${a.split('|')[0]}</b>.`)) },

/* ---------- PALABRAS QUE MANDAN ---------- */
{ id:'articulos', grupo:'Palabras que mandan', titulo:'Artículos', en:'Articles', nivel:'B2',
  intro:'a, an, the… o nada.',
  teoria:`${tbl(['Artículo','Cuándo','Ejemplo'],[['a / an','uno cualquiera, primera mención, profesiones','She is <b>an</b> architect.'],['the','algo específico o único, instrumentos, superlativos','<b>The</b> moon · play <b>the</b> piano · <b>the</b> best'],['(nada)','generalizaciones con plurales o incontables, idiomas, deportes, comidas','<b>Life</b> is short. · I play <b>tennis</b>.']])}
  <p><b>a</b> o <b>an</b> depende del <b>sonido</b>, no de la letra: <i>an honour</i> (h muda), <i>a university</i> (suena "yu").</p>
  <p>Instituciones por su función van sin artículo: <i>go to church, go to school, in prison</i>.</p>
  ${ojo('"The life is beautiful" ✗ → <b>Life is beautiful</b>. "She is doctor" ✗ → <b>She is a doctor</b>. "I play the tennis" ✗ → <b>I play tennis</b>.')}`,
  gen:()=>[['___ life is short.',['(sin artículo)','The','A'],'Generalización → sin artículo.'],['My daughter wants to be ___ architect.',['an','a','the'],'Profesiones con a/an; an ante sonido vocálico.'],['Can you pass me ___ salt, please?',['the','a','(sin artículo)'],'Algo específico que ambos conocemos → the.'],['I play ___ piano.',['the','an','these'],'Instrumentos → the.'],['I play ___ tennis on Saturdays.',['(sin artículo)','the','a'],'Deportes → sin artículo.'],['We go to ___ church every Sunday.',['(sin artículo)','the','a'],'Institución por su función → sin artículo.'],['___ United Kingdom has four nations.',['The','(sin artículo)','A'],'Kingdom, States, Republic → the.'],['She speaks ___ English very well.',['(sin artículo)','the','an'],'Idiomas → sin artículo.'],["It's ___ honour to be here.",['an','a','the'],'Honour empieza con sonido vocálico → an.'],['He works at ___ university in Valdivia.',['a','an','(sin artículo)'],'University suena "yu" → a.'],["___ copper is one of Chile's main exports.",['(sin artículo)','The','A'],'Incontable en general → sin artículo.'],['___ copper from this mine is very pure.',['The','(sin artículo)','A'],'Específico → the.'],['I had ___ amazing dream last night.',['an','a','the'],'Primera mención, sonido vocálico → an.'],['___ moon looks huge tonight.',['The','A','(sin artículo)'],'Único → the.'],['She is ___ best student in the class.',['the','a','(sin artículo)'],'Superlativo → the.'],['We had ___ dinner at nine.',['(sin artículo)','a','the'],'Comidas en general → sin artículo.'],['___ Andes cross seven countries.',['The','(sin artículo)','A'],'Cordilleras → the.'],['He went to ___ prison for fraud.',['(sin artículo)','the','a'],'Como preso → sin artículo.'],['___ rich should pay more taxes.',['The','(sin artículo)','A'],'The + adjetivo = grupo de personas.'],['What ___ beautiful voice!',['a','the','(sin artículo)'],'What + a + contable singular.']].map(([q,o,e])=>M(q,o,0,e)) },

{ id:'preposiciones', grupo:'Palabras que mandan', titulo:'Preposiciones que van pegadas', en:'Dependent prepositions', nivel:'B2',
  intro:'depend on, interested in, good at… 60 combinaciones.',
  teoria:`<p>Muchas palabras exigen una preposición fija que no se deduce del español: <i>depender <b>de</b></i> → <i>depend <b>on</b></i>. No hay regla: se aprenden como bloque.</p>
  ${tbl(['Español','Inglés'],[['depender de','depend <b>on</b>'],['interesado en','interested <b>in</b>'],['bueno para','good <b>at</b>'],['casado con','married <b>to</b>'],['llegar a (ciudad / lugar)','arrive <b>in</b> Santiago · arrive <b>at</b> the airport'],['consistir en','consist <b>of</b>'],['pensar en','think <b>about</b>']])}
  ${clave('Después de una preposición, el verbo va en <b>-ing</b>: <i>I am tired of <b>waiting</b>. · Thank you for <b>coming</b>.</i>')}
  ${ojo('"Depend of" ✗ → <b>depend on</b>. "Married with" ✗ → <b>married to</b>. "Arrive to Santiago" ✗ → <b>arrive in</b>.')}`,
  gen:()=>{ const out=[];
    PREP.forEach(([q,a],k)=>{ const A=a.split('|');
      out.push(G(q,A,`La combinación correcta: <b>${q.replace('___',A[0])}</b>`));
      const malos=PREP_SET.filter(p=>!A.includes(p)); const d=[malos[(k*3)%malos.length],malos[(k*7+2)%malos.length]].filter((x,i,arr)=>arr.indexOf(x)===i);
      if(d.length<2) d.push(malos[(k+5)%malos.length]);
      out.push(M(q,[A[0],...d.slice(0,2)],0,`<b>${q.replace('___',A[0])}</b>`));
    }); return out; } },

{ id:'gerundio', grupo:'Palabras que mandan', titulo:'Gerundio o infinitivo', en:'Gerund or infinitive', nivel:'B2',
  intro:'enjoy playing, decide to play… y los que cambian de sentido.',
  teoria:`${tbl(['Van con -ing','Van con to + verbo'],[["enjoy, avoid, finish, mind, keep, consider, suggest, miss, can't stand, postpone, deny, imagine",'want, decide, hope, plan, refuse, promise, agree, afford, manage, learn, offer, would like']])}
  <p><b>Cambian de sentido</b> según la forma:</p>
  ${tbl(['Verbo','+ -ing','+ to'],[['stop','dejar de hacer: <i>I stopped drinking coffee.</i>','detenerse para: <i>I stopped to buy bread.</i>'],['remember','recordar algo vivido: <i>I remember playing it.</i>','acordarse de hacer: <i>Remember to lock the door.</i>'],['forget','olvidar algo vivido','olvidar hacer algo'],['try','probar a ver si funciona','intentar con esfuerzo'],['regret','arrepentirse de algo hecho','lamentar informar (formal)']])}
  ${ojo('"I enjoy to play" ✗ → <b>I enjoy playing</b>. "I want playing" ✗ → <b>I want to play</b>.')}`,
  gen:()=>{ const out=[];
    GER_MAIN.forEach(([main,tipo])=>GER_ACT.forEach(([base,ing,rest])=>{
      if(main==='I learned' && base==='learn') return;
      const ans = tipo==='ing' ? ing.split('|') : ['to '+base];
      const v=main.replace(/^I (don't )?/,'');
      out.push(G(`${main} ___ (${base}) ${rest}.`, ans, `<b>${v}</b> va seguido de ${tipo==='ing'?'<b>-ing</b>':'<b>to + verbo</b>'}.`));
    }));
    out.push(
      M('I stopped ___ coffee. Now I only drink tea.',['drinking','to drink'],0,'Stop + -ing = dejar de hacer algo.'),
      M('On the way home I stopped ___ some bread.',['to buy','buying'],0,'Stop + to = detenerse para hacer otra cosa.'),
      M('Remember ___ the door when you leave.',['to lock','locking'],0,'Remember + to = acordarse de hacer algo.'),
      M('I remember ___ the piano for the first time.',['playing','to play'],0,'Remember + -ing = recordar algo vivido.'),
      M("I'll never forget ___ the Andes from the plane.",['seeing','to see'],0,'Forget + -ing = recuerdo de algo vivido.'),
      M("Don't forget ___ the bank.",['to call','calling'],0,'Forget + to = olvidar una tarea.'),
      M('Try ___ the window if it is too hot.',['opening','to open'],0,'Try + -ing = probar a ver si funciona.'),
      M('I tried ___ the window, but it was stuck.',['to open','opening'],0,'Try + to = intentar con esfuerzo.'),
      M('I regret ___ you that the concert is cancelled.',['to tell','telling'],0,'Regret + to = lamentar informar.'),
      M('I regret ___ the land so cheaply.',['selling','to sell'],0,'Regret + -ing = arrepentirse de algo hecho.'),
    ); return out; } },

{ id:'comparativos', grupo:'Palabras que mandan', titulo:'Comparativos y superlativos', en:'Comparatives & superlatives', nivel:'B1',
  intro:'cheaper, more expensive, the best.',
  teoria:`${tbl(['Adjetivo','Comparativo','Superlativo'],[['una sílaba: cheap','<b>cheaper</b> than','the <b>cheapest</b>'],['termina en consonante-vocal-consonante: big','<b>bigger</b>','the <b>biggest</b>'],['dos sílabas en -y: easy','<b>easier</b>','the <b>easiest</b>'],['dos sílabas en -le, -ow: simple, narrow','<b>simpler</b> (o more simple)','the <b>simplest</b>'],['dos o más sílabas: expensive','<b>more</b> expensive','the <b>most</b> expensive'],['irregulares','good → <b>better</b> · bad → <b>worse</b> · far → <b>further</b>','<b>the best · the worst · the furthest</b>']])}
  <p><b>as… as</b> para igualdad (<i>as heavy as</i>) · <b>the more…, the more…</b> para progresiones · <b>-er and -er</b> para "cada vez más".</p>
  ${ojo('"More cheap" ✗ → <b>cheaper</b>. "More better" ✗ → <b>better</b>. "Than me" es correcto en inglés informal.')}`,
  gen:()=>{ const out=[];
    COMP.forEach(([a,c,s])=>{ const C=c.split('|'), S=s.split('|');
      out.push(G(`This one is ___ (${a}) than that one.`, C, `<b>${a}</b> → ${C[0]} → the ${S[0]}`));
      out.push(G(`Of all of them, this one is ___ (${a}).`, S.map(x=>'the '+x), `<b>${a}</b> → ${C[0]} → the ${S[0]}`));
    });
    out.push(
      M('The more you practise, ___ you play.',['the better','better','the best'],0,'The + comparativo…, the + comparativo.'),
      G('This piano is not as ___ (heavy) as I thought.','heavy','As + adjetivo base + as.'),
      M('She is ___ singer in the choir.',['the most talented','the more talented','most talented'],0,'Superlativo → the most.'),
      M('Prices are getting ___.',['higher and higher','more and more high','highest'],0,'"Cada vez más" → comparativo and comparativo.'),
    ); return out; } },

{ id:'phrasal', grupo:'Palabras que mandan', titulo:'Phrasal verbs', en:'Phrasal verbs', nivel:'B2',
  intro:'Los 50 que más vas a escuchar.',
  teoria:`<p>Un phrasal verb es verbo + partícula (<i>up, out, off, over…</i>) con un significado propio, muchas veces imposible de deducir: <i>turn down</i> = rechazar.</p>
  ${tbl(['Tipo','Ejemplo'],[['Separables (el objeto puede ir al medio)','turn down the offer · turn <b>it</b> down'],['Inseparables','look after your daughter (no "look your daughter after")'],['De tres palabras','put up with, look forward to, run out of']])}
  ${clave('Con un pronombre, en los separables va al medio sí o sí: <i>turn it down</i>, nunca "turn down it".')}
  ${ojo('Traducirlos palabra por palabra. Apréndelos con una frase completa, no sueltos.')}`,
  gen:()=>{ const out=[], todos=PHRASAL.map(p=>p[3]);
    PHRASAL.forEach(([pv,frase,part,es],k)=>{
      out.push(G(frase, part, `<b>${pv}</b> = ${es}`));
      const d=[todos[(k+7)%todos.length],todos[(k+19)%todos.length]];
      out.push(M(`¿Qué significa <b>${pv}</b>?`,[es,...d],0,`<b>${pv}</b> = ${es}. Ej.: ${frase.replace('___',part)}`));
    }); return out; } },

{ id:'formacion', grupo:'Palabras que mandan', titulo:'Formación de palabras', en:'Word formation', nivel:'C1',
  intro:'decide → decision → decisive.',
  teoria:`${tbl(['Para formar…','Sufijos frecuentes','Ejemplos'],[['sustantivos','-tion, -sion, -ment, -ance, -ence, -ure, -al','creation, decision, payment, performance, failure, arrival'],['adjetivos','-ive, -ful, -able, -ent, -ous, -al','creative, successful, manageable, dependent'],['contrarios','un-, in-, im-, il-, ir-, dis-','unfair, inexpensive, impossible, illegal, irregular, dishonest']])}
  ${clave('im- antes de p, m, b (<i>impossible</i>); il- antes de l (<i>illegal</i>); ir- antes de r (<i>irregular</i>).')}`,
  gen:()=>{ const out=[];
    FAMILIAS.forEach(([v,n,a])=>{ const N=n.split('|');
      out.push(G(`Sustantivo de <b>${v}</b>: ___`, N, `${v} → <b>${N[0]}</b>${a?` → ${a.split('|')[0]}`:''}`));
      if(a) out.push(G(`Adjetivo de <b>${v}</b>: ___`, a.split('|'), `${v} → ${N[0]} → <b>${a.split('|')[0]}</b>`));
    });
    CONTRARIOS.forEach(([b,c])=>out.push(G(`Contrario de <b>${b}</b>: ___`, c, `${b} → <b>${c}</b>`)));
    return out; } },

{ id:'conectores', grupo:'Palabras que mandan', titulo:'Conectores', en:'Linking words', nivel:'B2',
  intro:'although, despite, however, whereas, unless…',
  teoria:`${tbl(['Idea','Van con frase (sujeto + verbo)','Van con sustantivo o -ing','Entre oraciones'],[['contraste','although, even though, whereas','despite, in spite of','however, nevertheless'],['causa','because, since, as','because of, due to',''],['consecuencia','so','','therefore, as a result'],['condición','unless, as long as, in case','',''],['agregar','','','moreover, furthermore, in addition']])}
  ${ojo('"Despite it was raining" ✗ → <b>Although it was raining</b> o <b>Despite the rain</b>. Y "However" va con punto y coma o punto antes.')}`,
  gen:()=>[['___ it was raining, we went for a walk.',['Although','Despite','However'],'Although + sujeto + verbo.'],['___ the rain, we went for a walk.',['Despite','Although','However'],'Despite + sustantivo.'],['The plan is risky. ___, it could work.',['However','Although','Despite'],'However conecta dos oraciones.'],['She studied hard; ___, she passed.',['therefore','although','despite'],'Consecuencia → therefore.'],['___ being tired, he kept playing.',['In spite of','Even though','Whereas'],'In spite of + -ing.'],['I like jazz, ___ my wife prefers classical music.',['whereas','despite','therefore'],'Contraste entre dos personas → whereas.'],["We'll play ___ it rains.",['even if','despite','however'],'Even if = aunque (hipotético).'],['___ to the report, prices will rise.',['According','Despite','Although'],'According to = según.'],['The match was cancelled ___ the storm.',['due to','because','although'],'Due to + sustantivo.'],['Take an umbrella ___ it rains.',['in case','unless','so that'],'In case = por si acaso.'],["You won't pass ___ you study.",['unless','if','in case'],'Unless = a menos que.'],['I saved money ___ I could buy a piano.',['so that','in case','unless'],'So that = para que.'],['___, the project was a success.',['All in all','Whereas','Unless'],'All in all = en resumen.'],['___ his age, he plays brilliantly.',['Despite','Although','However'],'Despite + sustantivo.'],['The first option is cheaper. The second, ___, is safer.',['on the other hand','whereas','despite'],'On the other hand = por otro lado.'],['___ we had little time, we finished the album.',['Even though','In spite of','Moreover'],'Even though + frase.'],['The rent is high. ___, the place is noisy.',['Moreover','However','Unless'],'Moreover = además.'],['He was late, ___ he missed the beginning.',['so','although','unless'],'So = así que.'],['___ I know, the meeting is at five.',['As far as','As long as','As soon as'],'As far as I know = que yo sepa.'],['You can borrow my guitar ___ you look after it.',['as long as','as far as','even though'],'As long as = siempre que.']].map(([q,o,e])=>M(q,o,0,e)) },

{ id:'contables', grupo:'Palabras que mandan', titulo:'Contables e incontables', en:'Countable & uncountable', nivel:'B1',
  intro:'much o many, few o little, y las palabras sin plural.',
  teoria:`${tbl(['','Contables (songs, ideas)','Incontables (money, advice)'],[['¿Cuántos?','How <b>many</b>…?','How <b>much</b>…?'],['Pocos','a <b>few</b>','a <b>little</b>'],['Muchos (negativas y preguntas)','<b>many</b>','<b>much</b>'],['En afirmativas','<b>a lot of</b> (ambos)','<b>a lot of</b> (ambos)']])}
  <p>Incontables que en español sí se cuentan: <i>information, advice, news, furniture, equipment, research, luggage, homework, progress, feedback</i>. Para contarlas: <i>a piece of advice</i>.</p>
  ${ojo('"Informations", "an advice", "the news are" ✗ → <b>information</b>, <b>a piece of advice</b>, <b>the news is</b>.')}`,
  gen:()=>{ const out=[];
    INCONT.forEach(n=>{ out.push(M(`How ___ ${n} do we have?`,['much','many'],0,`<b>${n}</b> es incontable → much.`)); out.push(M(`We only have a ___ ${n} left.`,['little','few'],0,`<b>${n}</b> es incontable → a little.`)); });
    CONT.forEach(n=>{ out.push(M(`How ___ ${n} do we have?`,['many','much'],0,`<b>${n}</b> es contable → many.`)); out.push(M(`We only have a ___ ${n} left.`,['few','little'],0,`<b>${n}</b> es contable → a few.`)); });
    return out; } },
];
const GRAMA_GRUPOS=['Tiempos verbales','Condicionales y deseos','Modales y estructuras','Palabras que mandan'];
function inItemsTema(t){ if(!t._items) t._items=t.gen().map(it=>({ ...it, m:'gramatica', tema:t.id })); return t._items; }
const temaById = id => GRAMATICA.find(t=>t.id===id);

/* ============================================================
   VOCABULARIO · mazos para la repetición espaciada
   [palabra, significado, ejemplo]
   ============================================================ */
const MAZOS = [
  { id:'fil', nombre:'Pensar en inglés', sub:'Filosofía', glyph:'libro', cartas:[
    ['contingent','contingente: que podría no haber sido','Our existence is contingent; it did not have to happen.'],
    ['ineffable','inefable','Some mystics speak of an ineffable experience of God.'],
    ['a priori','a priori: previo a la experiencia','Kant argued that some knowledge is a priori.'],
    ['teleology','teleología: el estudio de los fines',"Aristotle's ethics is built on teleology."],
    ['virtue','virtud','For Aquinas, virtue is a stable habit of doing good.'],
    ['reasoning','razonamiento','Her reasoning was clear and rigorous.'],
    ['assumption','supuesto, premisa','Every argument rests on some assumption.'],
    ['fallacy','falacia','Attacking the person instead of the idea is a fallacy.'],
    ['to argue','sostener, argumentar','Augustine argues that evil is the absence of good.'],
    ['consciousness','conciencia (darse cuenta de uno mismo)','Consciousness remains one of the great mysteries.'],
    ['conscience','conciencia moral','Follow your conscience, even when it costs you.'],
    ['free will','libre albedrío','Can free will coexist with divine providence?'],
    ['meaningful','significativo, con sentido','He wanted a meaningful life, not just a busy one.'],
    ['to grasp','captar, comprender a fondo','It took me years to grasp what Heidegger meant.'],
    ['insight','comprensión profunda, intuición','That conversation gave me a new insight.'],
    ['nonetheless','no obstante','The argument is weak; nonetheless, it is beautiful.'],
  ]},
  { id:'teo', nombre:'La fe en inglés', sub:'Teología', glyph:'cruz', cartas:[
    ['grace','gracia','Grace is a gift; it cannot be earned.'],
    ['covenant','alianza, pacto',"The Bible tells the story of God's covenant with his people."],
    ['sin','pecado','Augustine wrote honestly about his own sin.'],
    ['salvation','salvación','Salvation is a central theme of the New Testament.'],
    ['the Scriptures','las Escrituras','He reads the Scriptures every morning.'],
    ['faith','fe','Faith seeks understanding.'],
    ['to worship','adorar, dar culto','They worship in a small church near the lake.'],
    ['sermon','sermón','The sermon was short but powerful.'],
    ['hymn','himno','The choir sang an old Lutheran hymn.'],
    ['the Gospel','el Evangelio','The Gospel of John begins with the Word.'],
    ['saint','santo','Thomas Aquinas is the patron saint of students.'],
    ['to pray','rezar, orar','She prays before every concert.'],
    ['heresy','herejía','Early councils debated what counted as heresy.'],
    ['providence','providencia','He trusted in providence during the crisis.'],
    ['the Incarnation','la Encarnación','The Incarnation is at the heart of the Christian faith.'],
    ['forgiveness','perdón','Forgiveness frees the one who forgives.'],
  ]},
  { id:'mus', nombre:'La música en inglés', sub:'Música', glyph:'nota', cartas:[
    ['voice leading','conducción de voces','Good voice leading makes simple chords sound rich.'],
    ['counterpoint','contrapunto','Bach is the master of counterpoint.'],
    ['chord progression','progresión de acordes','The song uses a classic chord progression.'],
    ['key signature','armadura','The key signature has three flats.'],
    ['bar','compás (la unidad)','Start again from bar 32.'],
    ['time signature','indicación de compás','The piece is in six-eight time.'],
    ['downbeat','tiempo fuerte','The bass enters on the downbeat.'],
    ['suspension','retardo','The suspension resolves down by step.'],
    ['cadence','cadencia','The phrase ends with a perfect cadence.'],
    ['dominant seventh','séptima de dominante','The dominant seventh pulls toward the tonic.'],
    ['voicing','disposición de un acorde','Try a wider voicing in the left hand.'],
    ['sight-reading','lectura a primera vista','Her sight-reading is impressive.'],
    ['ear training','entrenamiento auditivo','Ear training helps you transcribe faster.'],
    ['sharp / flat','sostenido / bemol',"It's F sharp, not F natural."],
    ['arrangement','arreglo','He wrote a new arrangement for the choir.'],
    ['borrowed chord','acorde prestado (intercambio modal)','The flat six is a borrowed chord from the minor key.'],
    ['mixing','mezcla','Mixing takes longer than recording.'],
    ['groove','groove, el pulso que se siente','The bass and drums lock into a groove.'],
  ]},
  { id:'neg', nombre:'Negocios y finanzas', sub:'Negocios', glyph:'grafico', cartas:[
    ['cash flow','flujo de caja','The company is profitable but has cash flow problems.'],
    ['revenue','ingresos','Revenue grew twelve per cent this year.'],
    ['net worth','patrimonio neto','His net worth includes the land and the courts.'],
    ['equity','capital propio, patrimonio','They raised equity instead of taking more debt.'],
    ['leverage','apalancamiento','Too much leverage makes a company fragile.'],
    ['yield','rentabilidad, rendimiento','The bond has a yield of five per cent.'],
    ['overhead','gastos generales','We need to cut overhead.'],
    ['break-even point','punto de equilibrio','We will reach the break-even point in year three.'],
    ['stakeholder','parte interesada','Parents are key stakeholders in a school.'],
    ['due diligence','revisión previa, debida diligencia','Do your due diligence before you buy.'],
    ['tender','licitación','The company won the tender for the new building.'],
    ['lease','contrato de arriendo','The lease runs for ten years.'],
    ['payroll','planilla de sueldos','Payroll is paid on the last working day.'],
    ['enrolment','matrícula (de alumnos)','Enrolment rose by three per cent this year.'],
    ['budget','presupuesto',"We're over budget on the roof."],
    ['shareholder','accionista','The shareholders approved the plan.'],
    ['to outsource','externalizar','They outsource the cleaning.'],
    ['bottleneck','cuello de botella','The permit is the real bottleneck.'],
  ]},
  { id:'con', nombre:'Conectores y expresiones', sub:'C1', glyph:'habla', cartas:[
    ['nevertheless','sin embargo','It was expensive; nevertheless, we bought it.'],
    ['whereas','mientras que (contraste)','I prefer mornings, whereas she works at night.'],
    ['albeit','aunque, si bien','It was a success, albeit a small one.'],
    ['hence','de ahí, por eso','The road was closed, hence the delay.'],
    ['by and large','en general','By and large, the project went well.'],
    ['in the long run','a la larga','In the long run, quality pays off.'],
    ['to some extent','hasta cierto punto','To some extent, he was right.'],
    ['on the whole','en conjunto','On the whole, I enjoyed it.'],
    ['as a matter of fact','de hecho',"As a matter of fact, I've read it twice."],
    ['a blessing in disguise','no hay mal que por bien no venga','Losing that job was a blessing in disguise.'],
    ['the elephant in the room','el tema que nadie se atreve a tocar','Debt was the elephant in the room.'],
    ['to beat around the bush','andarse con rodeos','Stop beating around the bush and tell me.'],
    ['once in a blue moon','muy de vez en cuando','I only drink wine once in a blue moon.'],
    ['to get the hang of it','agarrarle la mano',"Counterpoint is hard at first, but you'll get the hang of it."],
    ['to hit the nail on the head','dar en el clavo','You hit the nail on the head.'],
    ['food for thought','algo para reflexionar','His lecture gave me food for thought.'],
  ]},
  { id:'fal', nombre:'Falsos amigos', sub:'Trampas', glyph:'sello', cartas:[
    ['actually','en realidad (no "actualmente")',"Actually, I've never been to London."],
    ['currently','actualmente','I am currently studying counterpoint.'],
    ['eventually','finalmente, con el tiempo (no "eventualmente")','Eventually, we found a solution.'],
    ['embarrassed','avergonzado (no "embarazada")',"I was so embarrassed I couldn't speak."],
    ['sensible','sensato (no "sensible")',"That's a sensible decision."],
    ['sensitive','sensible','She is very sensitive to criticism.'],
    ['library','biblioteca (no "librería")','I spent the afternoon at the library.'],
    ['bookshop','librería',"There's a lovely old bookshop near the square."],
    ['to realise','darse cuenta (no "realizar")','I realised I had left the score at home.'],
    ['to attend','asistir (no "atender")','Two hundred people attended the concert.'],
    ['carpet','alfombra (no "carpeta")','The studio has a thick carpet.'],
    ['folder','carpeta','Save the file in the project folder.'],
    ['argument','discusión, pelea (y también argumento)','They had an argument about money.'],
    ['exit','salida (no "éxito")','The exit is on the left.'],
    ['success','éxito','The concert was a huge success.'],
    ['to assist','ayudar (no "asistir")','A nurse assisted the doctor.'],
  ]},
];
MAZOS.forEach(m=>m.cartas.forEach(c=>{ c.id=m.id+'-'+inSlug(c[0]); }));

/* ============================================================
   PRONUNCIACIÓN · teoría + ejercicios
   ============================================================ */
const ED=[['worked','t'],['played','d'],['wanted','id'],['needed','id'],['stopped','t'],['called','d'],['decided','id'],['laughed','t'],['watched','t'],['cleaned','d'],['started','id'],['recorded','id'],['finished','t'],['opened','d'],['visited','id'],['kissed','t'],['lived','d'],['ended','id'],['washed','t'],['listened','d'],['waited','id'],['helped','t'],['loved','d'],['painted','id'],['missed','t'],['arrived','d'],['invited','id'],['fixed','t'],['changed','d'],['added','id'],['cooked','t'],['studied','d'],['landed','id'],['danced','t'],['rained','d'],['counted','id'],['talked','t'],['moved','d'],['created','id'],['passed','t'],['closed','d'],['collected','id'],['jumped','t'],['used','d'],['rested','id'],['pushed','t'],['cried','d'],['pointed','id'],['asked','t'],['answered','d'],['tested','id'],['liked','t'],['tried','d'],['shouted','id'],['hoped','t'],['allowed','d'],['attended','id'],['reached','t'],['followed','d'],['admitted','id']];
const ESES=[['cats','s'],['dogs','z'],['watches','iz'],['books','s'],['songs','z'],['buses','iz'],['maps','s'],['chairs','z'],['boxes','iz'],['laughs','s'],['keys','z'],['wishes','iz'],['works','s'],['plays','z'],['washes','iz'],['stops','s'],['sings','z'],['misses','iz'],['hats','s'],['pianos','z'],['judges','iz'],['cups','s'],['ideas','z'],['changes','iz'],['months','s'],['friends','z'],['pages','iz'],['students','s'],['schools','z'],['places','iz'],['writes','s'],['reads','z'],['uses','iz'],['shops','s'],['calls','z'],['finishes','iz'],['likes','s'],['loves','z'],['fixes','iz'],['chefs','s'],['drums','z'],['prizes','iz']];
const PARES=[['ship','sheep'],['live','leave'],['fill','feel'],['bit','beat'],['full','fool'],['pull','pool'],['cat','cut'],['bag','bug'],['bad','bed'],['man','men'],['think','sink'],['thick','sick'],['three','tree'],['thin','tin'],['they','day'],['then','den'],['berry','very'],['ban','van'],['best','vest'],['sheep','cheap'],['shoes','choose'],['wash','watch'],['sip','zip'],['rice','rise'],['price','prize'],['light','right'],['glass','grass'],['hair','air'],['heat','eat'],['walk','work']];
const ACENTO=[['photograph',['pho','to','graph'],0],['photography',['pho','to','gra','phy'],1],['photographic',['pho','to','gra','phic'],2],['develop',['de','ve','lop'],1],['comfortable',['com','for','ta','ble'],0],['vegetable',['ve','ge','ta','ble'],0],['hotel',['ho','tel'],1],['record (sustantivo)',['re','cord'],0],['record (verbo)',['re','cord'],1],['present (sustantivo)',['pre','sent'],0],['present (verbo)',['pre','sent'],1],['economy',['e','co','no','my'],1],['economic',['e','co','no','mic'],2],['interesting',['in','te','res','ting'],0],['important',['im','por','tant'],1],['determine',['de','ter','mine'],1],['analysis',['a','na','ly','sis'],1],['character',['cha','rac','ter'],0],['guitar',['gui','tar'],1],['piano',['pi','a','no'],1],['orchestra',['or','ches','tra'],0],['theology',['the','o','lo','gy'],1],['philosophy',['phi','lo','so','phy'],1],['philosophical',['phi','lo','so','phi','cal'],2],['category',['ca','te','go','ry'],0],['event',['e','vent'],1],['career',['ca','reer'],1],['chocolate',['cho','co','late'],0],['mathematics',['ma','the','ma','tics'],2],['technology',['tech','no','lo','gy'],1]];
const LEER_VOZ=['I think this theory is worth thinking about.','The very best voices were heard in the village church.','She usually reads the Psalms in the evening.','We watched the whole show and laughed a lot.','The choir rehearsed the hymn three times.','I would have played it differently.','Could you turn the volume up a little?','My daughter wants to learn the cello.','The bank approved the loan this morning.','Copper prices rose sharply last year.','Counterpoint is the art of combining independent melodies.','Faith and reason are like two wings.',"There's nothing like a quiet hotel lobby at midnight.","I'm looking forward to the next episode.",'What would you have done in my place?','Thank you for your patience and support.',"The studio is ready; let's record the first take.",'Whether or not it rains, the match will go on.','Thirty-three thousand people thought it was thrilling.','I usually leave the office late on Thursdays.'];
const TRABA=['She sells seashells by the seashore.','Red lorry, yellow lorry.','How much wood would a woodchuck chuck if a woodchuck could chuck wood?','Peter Piper picked a peck of pickled peppers.','Six slippery snails slid slowly seaward.','Fresh fried fish, fish fresh fried.','Three thin thinkers thinking thick thoughtful thoughts.','I scream, you scream, we all scream for ice cream.'];
const PRONUN = [
  { id:'sonidos', titulo:'Los sonidos que no existen en español',
    teoria:`<p>El inglés tiene unos 44 sonidos; el español, unos 24. Estos son los que más delatan al hispanohablante:</p>
    ${tbl(['Sonido','Cómo se hace','Ejemplos'],[['/θ/','la lengua entre los dientes, sin voz','<b>th</b>ink, <b>th</b>ree, ma<b>th</b>s'],['/ð/','igual, pero con voz (vibra)','<b>th</b>is, <b>th</b>ey, mo<b>th</b>er'],['/v/','labio inferior con los dientes de arriba, con voz: no es b','<b>v</b>ery, <b>v</b>oice, lo<b>v</b>e'],['/ʃ/','"sh", el sonido de pedir silencio','<b>sh</b>e, wa<b>sh</b>, pa<b>ti</b>ence'],['/dʒ/','como la "y" rioplatense fuerte','<b>j</b>ob, a<b>g</b>e, bri<b>dg</b>e'],['/z/','una s que vibra (zumbido de abeja)','<b>z</b>ero, rea<b>s</b>on, mu<b>s</b>ic'],['/h/','solo aire, muy suave: no es jota','<b>h</b>ot, <b>h</b>ouse, be<b>h</b>ind (en <i>hour</i> y <i>honest</i> no suena)']])}
    ${ojo('La "e" de apoyo: "espain", "eschool", "estudy". En inglés la s inicial se dice sola: <b>Spain, school, study</b>.')}` ,
    drills:[['Pares mínimos (escucha y elige)','pares']] },
  { id:'vocales', titulo:'Vocales largas, cortas y la schwa',
    teoria:`<p>En inglés la <b>duración</b> y la <b>tensión</b> de la vocal cambian el significado. El español tiene cinco vocales; el inglés, doce más los diptongos.</p>
    ${tbl(['Par','Larga y tensa','Corta y relajada'],[['/iː/ – /ɪ/','sh<b>ee</b>p, l<b>ea</b>ve, f<b>ee</b>l','sh<b>i</b>p, l<b>i</b>ve, f<b>i</b>ll'],['/uː/ – /ʊ/','f<b>oo</b>l, p<b>oo</b>l','f<b>u</b>ll, p<b>u</b>ll'],['/æ/ – /ʌ/','c<b>a</b>t (boca abierta, entre a y e)','c<b>u</b>t (una a corta y neutra)']])}
    <p><b>La schwa /ə/</b> es la vocal más frecuente del inglés: una "e" floja, sin acento. Está en las sílabas débiles: <i>a</i>bout, sof<i>a</i>, doct<i>or</i>, comf<i>or</i>t<i>a</i>ble.</p>
    ${clave('Si pronuncias todas las vocales "llenas", como en español, el inglés suena golpeado. La schwa es el secreto del ritmo.')}`,
    drills:[['Pares mínimos (escucha y elige)','pares']] },
  { id:'ed', titulo:'La terminación -ed', teoria:`<p>La <b>-ed</b> del pasado tiene tres pronunciaciones, y casi nunca es "ed":</p>
    ${tbl(['Sonido','Cuándo','Ejemplos'],[['/t/','después de sonido sordo: p, k, f, s, sh, ch, x','work<b>ed</b>, stopp<b>ed</b>, laugh<b>ed</b>, watch<b>ed</b>'],['/d/','después de sonido sonoro o vocal','play<b>ed</b>, call<b>ed</b>, liv<b>ed</b>, studi<b>ed</b>'],['/ɪd/','solo después de t o d: agrega una sílaba','want<b>ed</b>, need<b>ed</b>, decid<b>ed</b>, record<b>ed</b>']])}
    ${ojo('Decir "work-ed" o "play-ed" con una sílaba extra. Solo agregan sílaba los que terminan en t o d.')}`, drills:[['Clasifica la -ed','ed']] },
  { id:'s', titulo:'La terminación -s', teoria:`<p>Plurales, tercera persona y posesivos se pronuncian igual:</p>
    ${tbl(['Sonido','Cuándo','Ejemplos'],[['/s/','después de sonido sordo','cat<b>s</b>, book<b>s</b>, work<b>s</b>'],['/z/','después de sonido sonoro o vocal','dog<b>s</b>, song<b>s</b>, play<b>s</b>, piano<b>s</b>'],['/ɪz/','después de s, z, sh, ch, j: agrega sílaba','watch<b>es</b>, bus<b>es</b>, chang<b>es</b>, pag<b>es</b>']])}`, drills:[['Clasifica la -s','s']] },
  { id:'acento', titulo:'El acento de la palabra', teoria:`<p>En inglés la sílaba acentuada se alarga y las demás se debilitan. Equivocarse de sílaba puede hacer que no te entiendan, aunque digas bien cada sonido.</p>
    ${tbl(['Regla útil','Ejemplos'],[['Sustantivo con acento al inicio, verbo al final','<b>RE</b>cord (un disco) · re<b>CORD</b> (grabar) · <b>PRE</b>sent · pre<b>SENT</b>'],['-tion, -sion, -ic, -ical: acento justo antes','infor<b>MA</b>tion, eco<b>NO</b>mic, philo<b>SO</b>phical'],['-ity, -ogy, -graphy: acento en la antepenúltima sílaba','pho<b>TO</b>graphy, the<b>O</b>logy, elec<b>TRI</b>city']])}
    ${clave('El acento salta dentro de la misma familia: <b>PHO</b>tograph · pho<b>TO</b>graphy · photo<b>GRA</b>phic.')}`, drills:[['Encuentra el acento','acento']] },
  { id:'ritmo', titulo:'Ritmo, formas débiles y conexión', teoria:`<p>El inglés es un idioma de <b>ritmo acentual</b>: las palabras importantes (sustantivos, verbos, adjetivos) se marcan y las pequeñas se aplastan.</p>
    ${tbl(['Palabra','Forma fuerte','Forma débil (la normal)'],[['to','/tuː/','/tə/: I want <i>to</i> go'],['and','/ænd/','/ən/: rock <i>and</i> roll'],['can','/kæn/','/kən/: I <i>can</i> swim'],['of','/ɒv/','/əv/: a cup <i>of</i> tea'],['for','/fɔː/','/fə/: <i>for</i> you']])}
    <p><b>Conexión:</b> la consonante final se une a la vocal siguiente: <i>an apple</i> suena "anapple"; <i>turn it off</i> suena "tur-ni-toff".</p>
    ${clave('Leer en voz alta con un modelo (shadowing) es la mejor forma de tomar el ritmo: escuchas, repites encima, y comparas.')}`, drills:[['Lee en voz alta','voz'],['Trabalenguas','traba']] },
];

/* ============================================================
   LECTURA · textos cortos sobre las facultades de la U
   Textos originales, escritos para Ryuzaki.
   ============================================================ */
const LECTURAS = [
  { id:'counterpoint', fac:'musica', nivel:'B2', titulo:'The Art of Counterpoint',
    texto:`Counterpoint is the art of combining two or more melodies so that each one keeps its own character while the whole sounds coherent. The word comes from the Latin punctus contra punctum, "note against note". For centuries, composers learned it the same way: by writing exercises in strict styles, one species at a time, before they were allowed to write freely.

What makes counterpoint so demanding is that every voice must make sense horizontally, as a melody, and vertically, as harmony. A beautiful line can create an ugly clash with another; a correct chord can produce a dull melody. The composer constantly negotiates between the two.

Johann Sebastian Bach is often considered the greatest master of this craft. In his fugues, a short theme enters in one voice, is imitated by the others, and is transformed in ways that seem endless. Yet counterpoint is not only for the past. Jazz arrangers, film composers and choir directors use the same principles whenever they want several parts to move with independence and purpose.

Studying counterpoint, then, is less about rules than about listening: learning to hear several conversations at once.`,
    glosa:[['coherent','coherente'],['strict','estricto'],['demanding','exigente'],['clash','choque, disonancia'],['craft','oficio'],['purpose','propósito']],
    preguntas:[['What does the Latin expression mean?',['Note against note','Point of view','Against the rules']],['Why is counterpoint demanding?',['Each voice must work as melody and as harmony','It needs many instruments','It can only be written in Latin']],['What happens in a fugue?',['A theme is imitated and transformed by several voices','All voices sing the same melody','The melody is improvised']],['Who uses counterpoint today?',['Jazz arrangers, film composers and choir directors','Only historians','Nobody: it belongs to the past']],['What is the main idea of the last sentence?',['Counterpoint is about hearing several lines at once','Rules matter more than listening','Conversations distract musicians']]] },
  { id:'harmony', fac:'musica', nivel:'B2', titulo:'Tonal and Modern Harmony',
    texto:`Tonal harmony is built on a simple idea: some chords feel like home and others create tension that wants to return there. In a major key, the tonic chord (I) is home, the dominant (V) creates the strongest pull back to it, and the subdominant (IV) prepares the journey. Most classical music, hymns and pop songs move along this path of rest, departure and return.

Modern harmony keeps the same gravity but adds colour. Jazz musicians enrich chords with sevenths, ninths and thirteenths. Songwriters borrow chords from the parallel minor key, such as the flat six or the flat seven, to darken a progression for a moment. Secondary dominants briefly turn another chord into a temporary home.

Learning harmony, therefore, is not about memorising chord names. It is about recognising function: what a chord is doing, where it wants to go, and how a composer can delay or surprise that expectation. Once you hear function, every song becomes a story you can read.`,
    glosa:[['pull','atracción, tirón'],['to prepare','preparar'],['to enrich','enriquecer'],['to borrow','tomar prestado'],['to darken','oscurecer'],['to delay','retrasar']],
    preguntas:[['Which chord creates the strongest pull back home?',['The dominant (V)','The subdominant (IV)','The tonic (I)']],['What do songwriters borrow from the parallel minor key?',['Chords like the flat six or flat seven','Melodies','Time signatures']],['What does a secondary dominant do?',['It briefly turns another chord into a temporary home','It replaces the tonic forever','It removes all tension']],['According to the text, learning harmony is mainly about…',['Recognising what each chord is doing','Memorising chord names','Playing fast']]] },
  { id:'augustine', fac:'filosofia', nivel:'C1', titulo:'Augustine and the Mystery of Time',
    texto:`In the eleventh book of his Confessions, Augustine of Hippo asks a question that sounds simple: what is time? His answer has become famous. If no one asks him, he knows; if he wants to explain it to someone who asks, he does not know.

Augustine notices a strange problem. The past no longer exists, the future does not exist yet, and the present, if it never became past, would not be time but eternity. How, then, can we measure something that seems to have no being?

His solution is to look inward. We measure time, he suggests, in the mind: memory holds the past, attention holds the present, and expectation holds the future. When we recite a psalm we know by heart, our expectation shrinks as our memory grows, while attention passes from one to the other.

This idea, that time is a kind of "distension of the soul", has fascinated philosophers ever since, from Husserl to Ricoeur. It also has a theological edge: for Augustine, God does not live in time at all, but in an eternal present from which all times are seen at once.`,
    glosa:[['to measure','medir'],['being','ser, existencia'],['inward','hacia dentro'],['to recite','recitar'],['to shrink','encogerse'],['edge','filo, matiz']],
    preguntas:[['What happens when Augustine tries to explain time to someone who asks?',['He realises he cannot explain it','He gives a precise definition','He refuses to answer']],['Why is the present a problem?',['If it never became past, it would be eternity, not time','It lasts too long','It cannot be remembered']],['Where do we measure time, according to Augustine?',['In the mind','In the stars','In the church calendar']],['In the psalm example, what grows as we recite?',['Memory','Expectation','Eternity']],['How does God relate to time for Augustine?',['He lives in an eternal present','He lives in the future','He measures time as we do']]] },
  { id:'stoics', fac:'filosofia', nivel:'B2', titulo:'What Depends on Us',
    texto:`The Stoic philosopher Epictetus, who was born a slave, opened his Handbook with a sharp distinction. Some things are up to us: our judgements, our intentions, our desires and aversions. Other things are not: our bodies, our reputation, our property, and most of what happens in the world.

For the Stoics, most suffering comes from confusing the two. We worry about other people's opinions, about results we cannot control, about the weather on the day of the concert. Meanwhile, we neglect the one thing that is truly ours: the way we respond.

This does not mean being passive. A Stoic still prepares, practises and fights for what is good. But he places his peace in the effort and the intention, not in the outcome. Centuries later, the same idea appears in a prayer often recited in difficult times: the serenity to accept what cannot be changed, the courage to change what can, and the wisdom to know the difference.`,
    glosa:[['sharp','tajante, nítido'],['judgement','juicio'],['aversion','rechazo'],['to neglect','descuidar'],['outcome','resultado'],['serenity','serenidad']],
    preguntas:[['How did Epictetus begin his Handbook?',['With a distinction between what is and is not up to us','With a story about his slavery','With a prayer']],['Which of these is up to us, according to the text?',['Our judgements','Our reputation','The weather']],['Does Stoicism mean being passive?',['No: you still prepare and fight for what is good','Yes: you should accept everything','Only on Sundays']],['Where does a Stoic place his peace?',['In the effort and the intention','In the final result','In other people\'s opinions']]] },
  { id:'anselm', fac:'filosofia', nivel:'B2', titulo:'Faith Seeking Understanding',
    texto:`In the eleventh century, Anselm of Canterbury summed up an entire way of thinking in three Latin words: fides quaerens intellectum, "faith seeking understanding". For Anselm, believing is not the end of thinking but its beginning. A person of faith does not stop asking questions; he asks them because he loves what he believes.

Two centuries later, Thomas Aquinas built a vast system on the same conviction. Reason and faith, he argued, cannot truly contradict each other, because both come from the same source of truth. Reason can show that God exists and say something about his nature; revelation goes further, into mysteries that reason alone could never reach.

This tradition is a quiet challenge to two opposite temptations: a faith that refuses to think, and a reason that refuses to wonder. Pope John Paul II returned to it in 1998, describing faith and reason as two wings on which the human spirit rises to contemplate the truth.`,
    glosa:[['to sum up','resumir'],['conviction','convicción'],['to contradict','contradecir'],['source','fuente'],['to reach','alcanzar'],['to wonder','maravillarse, preguntarse']],
    preguntas:[['What does "faith seeking understanding" suggest?',['Believing is the beginning of thinking','Believing ends all questions','Understanding must come before faith']],['Why can reason and faith not truly contradict each other, for Aquinas?',['Both come from the same source of truth','Reason is always wrong','Faith is only a feeling']],['Which two temptations does the tradition challenge?',['A faith that refuses to think and a reason that refuses to wonder','Wealth and power','Music and silence']],['How did John Paul II describe faith and reason?',['As two wings','As two enemies','As two books']]] },
  { id:'primes', fac:'matematicas', nivel:'B2', titulo:'Why the Primes Never End',
    texto:`A prime number can only be divided by one and by itself: 2, 3, 5, 7, 11, 13 and so on. As numbers grow, primes seem to become rarer. Is there a last one?

More than two thousand years ago, Euclid showed that there is not, with an argument so elegant that it is still taught today. Suppose, he said, that we had a complete list of all the primes. Multiply them all together and add one. This new number leaves a remainder of one when divided by any prime on the list, so none of them divides it. Therefore, either the new number is itself a prime, or it is divisible by some prime that was missing from the list. Either way, the list was not complete.

The beauty of the proof is not only its conclusion but its method. It does not search for primes one by one; it shows that any attempt to stop them must fail. That is what mathematicians mean by a proof: not evidence that something is usually true, but certainty that it could not be otherwise.`,
    glosa:[['to divide','dividir'],['rare','escaso, raro'],['remainder','resto'],['either way','en cualquier caso'],['proof','demostración'],['attempt','intento']],
    preguntas:[['What is a prime number?',['A number divisible only by one and itself','An even number','A number with many factors']],['In Euclid\'s argument, what do we do with the list of primes?',['Multiply them all and add one','Add them all and subtract one','Divide them by two']],['What does the argument prove?',['There is no last prime','Primes become more frequent','All numbers are prime']],['What does a mathematical proof give, according to the text?',['Certainty that it could not be otherwise','Evidence that it is usually true','A list of examples']]] },
  { id:'zero', fac:'matematicas', nivel:'B1', titulo:'A Short History of Zero',
    texto:`It is hard to imagine mathematics without zero, but for most of history people managed without it. The Babylonians used an empty space, and later a special sign, to show that a position in a number was empty. They did not, however, treat zero as a number in its own right.

That step was taken in India. In the seventh century, the mathematician Brahmagupta wrote rules for calculating with zero: a number plus zero is the same number, and a number minus itself is zero. The Indian system of ten digits, including zero, travelled to the Islamic world and then to Europe. In 1202, Leonardo of Pisa, known as Fibonacci, explained it to European merchants in a book on calculation.

Zero changed everything. It made the place-value system possible, so that the same digit could mean five, fifty or five hundred. Without it there would be no algebra as we know it, no calculus and no computers, which, in the end, think only in ones and zeros.`,
    glosa:[['to manage','arreglárselas'],['in its own right','por derecho propio'],['digit','dígito'],['merchant','comerciante'],['place value','valor posicional'],['calculus','cálculo (infinitesimal)']],
    preguntas:[['How did the Babylonians show an empty position?',['With an empty space and later a special sign','With the digit 0','They could not show it']],['Who wrote rules for calculating with zero?',['Brahmagupta','Euclid','Fibonacci']],['What did Fibonacci do in 1202?',['He explained the system to European merchants','He invented zero','He built a computer']],['Why is zero so important?',['It makes the place-value system possible','It is the largest number','It replaced all other digits']]] },
  { id:'copper', fac:'historia', nivel:'B2', titulo:'Why Copper Matters',
    texto:`Copper is one of the oldest metals used by humans, but it has never been more important than it is today. It conducts electricity extremely well, which is why it is found in almost every cable, motor and electronic device around us.

Chile is the world's largest producer of copper, and the metal has shaped the country's economy for more than a century. When prices rise, public revenue grows and new projects appear; when they fall, the effects are felt from Santiago to the smallest mining town.

The energy transition has given copper a new role. Electric cars, wind turbines and solar farms all need far more copper than the technologies they replace. As a result, many analysts expect demand to grow strongly in the coming decades, while new deposits are becoming harder and more expensive to develop.

This creates both an opportunity and a challenge. Countries that produce copper may benefit from higher prices, but they also face pressure to reduce the environmental and social costs of mining. How they manage that balance will be one of the important geopolitical questions of this century.`,
    glosa:[['to conduct','conducir (electricidad)'],['revenue','ingresos'],['to shape','moldear'],['deposit','yacimiento'],['demand','demanda'],['challenge','desafío']],
    preguntas:[['Why is copper used in cables?',['It conducts electricity very well','It is the cheapest metal','It never rusts']],["What is Chile's position in copper production?",['The largest producer in the world','The second largest importer','A small producer']],['Why does the energy transition matter for copper?',['New technologies need much more copper','It replaces copper with steel','It makes mining unnecessary']],['What challenge do producing countries face?',['Reducing the environmental and social costs of mining','Finding buyers','Lowering prices']]] },
  { id:'printing', fac:'historia', nivel:'B2', titulo:'The Press and the Reformation',
    texto:`Around 1450, Johannes Gutenberg began printing with movable metal type in the German city of Mainz. Before him, books in Europe were copied by hand or printed from carved wooden blocks, and they were scarce and expensive. Within a few decades, printing presses were working in dozens of cities, and the price of books fell dramatically.

When Martin Luther published his Ninety-five Theses in 1517, the press turned a local academic dispute into a European event. His ideas spread in short, cheap pamphlets, often written in German rather than Latin, so that ordinary people could read them or hear them read aloud. Luther's opponents quickly used the same technology to answer him.

Historians still debate how much the press caused the Reformation and how much it simply accelerated it. What is clear is that, for the first time, ideas could travel faster than the authorities could control them. Every new medium since then, from newspapers to podcasts, has raised the same question.`,
    glosa:[['movable type','tipos móviles'],['carved','tallado'],['scarce','escaso'],['dispute','disputa'],['pamphlet','panfleto, folleto'],['to accelerate','acelerar']],
    preguntas:[['What did Gutenberg introduce around 1450?',['Printing with movable metal type','Wooden blocks','Hand copying']],['How did Luther\'s ideas spread?',['In short, cheap pamphlets, often in German','Only in Latin books','Through the radio']],['What do historians still debate?',['Whether the press caused or accelerated the Reformation','Whether Gutenberg existed','The date of the Theses']],['What question do new media raise, according to the text?',['How fast ideas travel compared to control','How to make books expensive','How to stop reading']]] },
  { id:'podcast', fac:'creacion', nivel:'B1', titulo:'How a Podcast Is Born',
    texto:`Most podcast episodes begin long before anyone presses the record button. They begin with a question that will not leave you alone: a verse you cannot stop thinking about, a conversation that ended too soon, an idea you heard at midnight and wanted to share.

The next step is research. Good hosts read, listen and take notes, not to sound like experts, but to ask better questions. Then comes the outline: a short plan with the main points, a few stories and, ideally, a surprise for the listener.

Recording is often the easiest part, especially when two friends already know how to talk to each other. The difficult part is editing. Removing what is unnecessary takes courage, because every minute you cut is a minute you once thought was important.

Finally, the episode is published, shared and forgotten by almost everyone except a few loyal listeners. But those listeners are the reason it exists. A podcast is not a broadcast to the world; it is a long conversation with people you may never meet.`,
    glosa:[['to press','apretar'],['research','investigación'],['host','conductor'],['outline','esquema'],['courage','valentía'],['loyal','fiel']],
    preguntas:[['How do most episodes begin?',['With a question that stays in your mind','With a microphone test','With an advertisement']],['Why do good hosts do research?',['To ask better questions','To sound like experts','To make episodes longer']],['What is usually the hardest part?',['Editing','Recording','Publishing']],['How does the text describe a podcast?',['A long conversation with people you may never meet','A broadcast to the whole world','A lecture for experts']]] },
];
const LECT_FAC = { musica:'Música', filosofia:'Filosofía', matematicas:'Matemáticas', historia:'Historia y Geopolítica', creacion:'Creación' };

/* ============================================================
   ESCUCHA · dictado por nivel
   ============================================================ */
const DICTADO = { B1:["I usually study English late at night.","The concert starts at nine o'clock.","We bought a new microphone for the studio.","My daughter loves singing in the car.","It has been raining all week in the south.","Could you send me the score by email?","The new courts will be ready in March.","I have never seen such a beautiful lake.","She played the piano for almost an hour.","Let's meet at the café near the hotel."],
  B2:["If I had more time, I would learn counterpoint properly.","The board approved the budget after a long discussion.","He has been working on that arrangement since Monday.","Despite the rain, hundreds of people came to the opening.","The episode was recorded in a single take.","I wish I had started studying philosophy earlier.","By the time we arrived, the choir had already begun.","Copper accounts for a large share of Chile's exports.","You should have told me about the change of plans.","Nobody expected the project to be finished so soon."],
  C1:["Had I known about the delay, I would have rescheduled the meeting.","Not only did she compose the music, but she also wrote the lyrics.","Augustine confessed that he knew what time was until someone asked him.","The more carefully you listen, the more you notice the inner voices.","Rarely do we find a contractor who finishes on schedule.","Her argument, albeit persuasive, rested on a questionable assumption.","Whether the market recovers depends largely on interest rates.","No sooner had we signed the lease than the price of steel went up.","It is said that the cathedral took two centuries to complete.","Under no circumstances should the recordings be deleted."] };

/* ============================================================
   ESCRITURA · traducción inversa y consignas
   ============================================================ */
const TRADUCCION=[
  ['Llevo tres años estudiando inglés.',['I have been studying English for three years.'],'"Llevo + tiempo + -ando" → <b>have been + -ing + for</b>.'],
  ['Me di cuenta de que había dejado la partitura en casa.',['I realised I had left the score at home.'],'Darse cuenta = <b>realise</b>; había dejado = <b>had left</b>.'],
  ['Si hubiera sabido, te habría llamado.',['If I had known, I would have called you.'],'Condicional tipo 3.'],
  ['Ojalá tuviera más tiempo para leer.',['I wish I had more time to read.'],'Wish + pasado para el presente.'],
  ['No vale la pena discutir.',["It's not worth arguing."],'<b>worth + -ing</b>.'],
  ['Hace años que no voy a un concierto.',["I haven't been to a concert for years.","It's been years since I went to a concert."],'Presente perfecto negativo + for.'],
  ['Me cuesta concentrarme por la mañana.',['I find it hard to concentrate in the morning.'],'<b>find it hard to</b> + verbo = me cuesta.'],
  ['Deberías haberme avisado.',['You should have told me.','You should have let me know.'],'should have + participio.'],
  ['Estoy acostumbrado a trabajar tarde.',["I'm used to working late."],'<b>be used to + -ing</b>.'],
  ['Por mucho que lo intente, no me sale ese acorde.',["However hard I try, I can't get that chord right."],'<b>However hard I try</b> = por mucho que lo intente.'],
  ['Cuanto más practicas, mejor tocas.',['The more you practise, the better you play.'],'The more…, the better…'],
  ['La reunión fue cancelada por la lluvia.',['The meeting was cancelled because of the rain.'],'Pasiva + because of.'],
  ['Me hice arreglar el auto.',['I had my car repaired.','I got my car fixed.'],'Causativa: have/get + objeto + participio.'],
  ['No solo compuso la música, sino que también escribió la letra.',['Not only did he compose the music, but he also wrote the lyrics.','He not only composed the music but also wrote the lyrics.'],'Not only… but also (con inversión si va al inicio).'],
  ['¿Sabes dónde está la biblioteca?',['Do you know where the library is?'],'Pregunta indirecta: sin inversión al final. Y biblioteca = <b>library</b>.'],
  ['Tengo ganas de ver el próximo episodio.',["I'm looking forward to the next episode.","I can't wait to see the next episode."],'<b>look forward to</b> + sustantivo o -ing.'],
  ['Prefiero leer que ver televisión.',["I prefer reading to watching TV.","I'd rather read than watch TV."],'prefer -ing to -ing · would rather + base + than.'],
  ['Me lo explicó, pero sigo sin entenderlo.',["He explained it to me, but I still don't understand it."],'<b>explain it to me</b> (nunca "explain me").'],
  ['Hace frío, ¿no?',["It's cold, isn't it?"],'Question tag.'],
  ['Llegamos al aeropuerto justo a tiempo.',['We arrived at the airport just in time.'],'arrive <b>at</b> un lugar puntual · just in time = justo a tiempo.'],
];
const CONSIGNAS=['Describe your favourite hiding place in about 120 words. Use three adjectives you never use.','Explain counterpoint to a curious ten-year-old in five sentences.','Summarise the last Radio Crea episode for an English-speaking listener.','Write a short email to an architect asking for an update on the courts.','Argue for or against this statement: "Night is the best time to think."','Retell a passage of the Bible that moves you, in your own words.','Describe a piece of music you love without naming the composer.','Write a letter to yourself ten years from now.','Explain why copper matters to Chile, as if you were writing for a British newspaper.','Describe your ideal day in your own university.','What did you learn this week that blew your mind? Use at least two connectors.','Review the last book or video you studied: what convinced you, and what did not?'];
const CONECTORES_EN=['however','moreover','therefore','whereas','although','despite','nevertheless','furthermore','hence','in addition','on the other hand','as a result','in contrast','even though','albeit','in spite of','consequently','meanwhile','otherwise','instead'];

/* ============================================================
   EL MOTOR · corre cualquier serie de ejercicios
   tipos: gap (completar) · mc (elegir) · card (tarjeta) · dict (dictado)
          trans (traducción) · say (leer en voz alta) · par (par mínimo)
   Es el mismo motor que usarán las licenciaturas de la U.
   ============================================================ */
let IN_RUN = null;
const IN_TIPO = { prob:'Problema', gap:'Completar', mc:'Elegir', card:'Tarjeta', dict:'Dictado', trans:'Traducción', say:'En voz alta', par:'Par mínimo' };
const IN_MOD = { u:'La U', gramatica:'Gramática', vocabulario:'Vocabulario', lectura:'Lectura', pronunciacion:'Pronunciación', escucha:'Escucha', escritura:'Escritura', canciones:'Canciones', inmersion:'Inmersión' };

function inPrep(it){
  if(it.t!=='mc' && it.t!=='par') return { ...it };
  const idx=inBarajar(it.opts.map((_,k)=>k));
  return { ...it, opts:idx.map(k=>it.opts[k]), ok:idx.indexOf(it.ok) };
}
function inIniciar(pagina, titulo, items, rehacer, opts={}){
  if(!items || !items.length){ showToast('No hay ejercicios para esto todavía'); return; }
  if('speechSynthesis' in window) speechSynthesis.cancel();
  IN_RUN={ pagina, titulo, items:items.map(inPrep), i:0, inicio:Date.now(), fase:'q', res:[], rehacer, opts };
  if(currentPage!==pagina) go(pagina); else rerender();
  requestAnimationFrame(()=>document.getElementById('in-run')?.scrollIntoView({ block:'start', behavior:'smooth' }));
  inAlEntrar(); inTrasPintar();
}
function inRunHtml(){ return IN_RUN && IN_RUN.pagina===currentPage ? `<div id="in-run" class="in-run-wrap">${inRunInner()}</div>` : ''; }
function inPintar(){ const c=document.getElementById('in-run'); if(c){ c.innerHTML=inRunInner(); inTrasPintar(); } }
function inTrasPintar(){
  requestAnimationFrame(()=>{ const R=IN_RUN; if(!R) return;
    if(R.fase==='q') document.getElementById('in-resp')?.focus({ preventScroll:true });
    else if(R.fase==='fb') document.getElementById('in-next')?.focus({ preventScroll:true });
  });
}
/* lo que suena solo al aparecer un ejercicio (siempre dentro de un clic: Safari lo exige) */
function inAlEntrar(){ const R=IN_RUN; const it=R&&R.items[R.i]; if(!it) return;
  if(it.t==='dict') decir(it.texto); else if(it.t==='par') decir(it.opts[it.ok]); }

function inRunInner(){
  const R=IN_RUN; if(R.fase==='fin') return inResumenHtml();
  const it=R.items[R.i], n=R.items.length, ultimo=R.i===n-1;
  const prog=R.items.map((_,k)=>`<i class="${R.res[k]?(R.res[k].ok?'ok':'bad'):k===R.i?'now':''}"></i>`).join('');
  return `<section class="card featured in-run">
    <div class="in-run-top"><span class="ry-label">${sq(R.opts?.area||'ingles')}${esc(R.titulo)}</span><span class="in-run-n">${String(R.i+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}</span><button type="button" class="btn sm ghost" onclick="inTerminar()" ${R.corrigiendo?'disabled':''} title="${R.opts?.nota||R.opts?.completa?'Lo que no respondas cuenta como malo':'Guarda lo que llevas'}">Terminar aquí</button></div>
    <div class="in-run-prog" aria-hidden="true">${prog}</div>${R.opts?.antes?R.opts.antes():''}
    <div class="in-kind">${IN_TIPO[it.t]||''}${it.m?' · '+(IN_MOD[it.m]||''):''}${it.tema&&temaById(it.tema)?' · '+temaById(it.tema).titulo:''}</div>
    <div class="in-run-body">${inItemHtml(it, R.res[R.i], ultimo)}</div>
  </section>`;
}
const inFrase = it => it.q.replace(/<span class="in-tag">.*?<\/span>/g,'').replace(/___\s*\([^)]*\)/,it.a?it.a[0]:'').replace('___',it.a?it.a[0]:'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function inFb(it, r, ultimo){
  const sig=`<button type="button" id="in-next" class="btn accent" onclick="inSiguiente()">${ultimo?'Ver resultado':'Siguiente'} →</button>`;
  let cuerpo='';
  if(it.t==='gap') cuerpo = r.ok ? '' : `<span>Respuesta: <em>${esc(it.a[0])}</em>${r.dada?` · escribiste <s>${esc(r.dada)}</s>`:''}</span>`;
  if(it.t==='dict'||it.t==='say') cuerpo = `<span class="in-pct">${Math.round(r.diff.ratio*100)} %</span><div class="in-diff">${inDiffHtml(r.diff)}</div>${r.oido?`<span class="ry-small ry-muted">Entendí: «${esc(r.oido)}»</span>`:''}`;
  const frase = it.t==='gap' && it.m==='gramatica' && !/^(Pasado|Participio|Sustantivo|Adjetivo|Contrario)/.test(it.q);
  const oir = frase ? btnOir(inFrase(it),'Escuchar la frase') : (it.audio ? btnOir(it.audio,'Escuchar') : '');
  return `<div class="in-fb ${r.ok?'ok':'bad'}"><b>${r.ok?'Correcto':it.t==='say'||it.t==='dict'?'Casi':'No era así'}</b>${cuerpo}${it.exp?`<p>${it.exp}</p>`:''}</div>
    <div class="in-fb-acc">${oir}${it.t==='say'?`<button type="button" class="btn sm" onclick="inReintentar()">Otra vez</button>`:''}${sig}</div>`;
}
function inItemHtml(it, r, ultimo){
  const R=IN_RUN, fb=R.fase==='fb';
  if(it.t==='gap') return `<div class="in-q">${it.q.replace('___','<span class="in-hueco"></span>')}</div>
    ${fb?inFb(it,r,ultimo):`<form class="in-form" onsubmit="inResponder();return false"><input id="in-resp" class="form-input in-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Tu respuesta" enterkeyhint="done"><button type="submit" class="btn accent">Comprobar</button></form>`}`;
  if(it.t==='mc'||it.t==='par') return `${it.t==='par'?`<div class="in-q">¿Qué palabra escuchaste?</div><div class="in-audio">${btnOir(it.opts[it.ok],'Escuchar','btn accent in-oir')}${btnLento(it.opts[it.ok])}</div>`:`<div class="in-q">${it.q}</div>${it.audio?`<div class="in-audio">${btnOir(it.audio,'Escuchar')}</div>`:''}`}
    <div class="in-opts">${it.opts.map((o,k)=>`<button type="button" class="in-opt${fb?(k===it.ok?' ok':r&&k===r.elegida?' bad':''):''}" ${fb?'disabled':''} onclick="inElegir(${k})"><span class="k">${k+1}</span><span>${o}</span></button>`).join('')}</div>
    ${fb?inFb(it,r,ultimo):''}`;
  if(it.t==='card') return `<div class="in-card">
      <div class="in-card-deck">${esc(it.mazo)}${IN.tarjetas[it.id]?` · caja ${IN.tarjetas[it.id].caja}`:' · nueva'}</div>
      <div class="in-card-w"><span>${esc(it.w)}</span>${btnOir(it.w,'','btn sm ghost in-oir')}</div>
      ${!fb?`<button type="button" id="in-next" class="btn accent" onclick="inVoltear()">Mostrar</button><span class="ry-small ry-muted">Piensa qué significa antes de mirar.</span>`:`
      <div class="in-card-es">${esc(it.es)}</div>
      ${it.ej?`<div class="in-card-ej"><span>${esc(it.ej)}</span>${btnOir(it.ej,'','btn sm ghost in-oir')}</div>`:''}
      <div class="in-rate"><button type="button" class="btn sm" onclick="inNota(0)"><span class="k">1</span>Otra vez</button><button type="button" class="btn sm" onclick="inNota(1)"><span class="k">2</span>Difícil</button><button type="button" id="in-next" class="btn sm accent" onclick="inNota(2)"><span class="k">3</span>Bien</button><button type="button" class="btn sm" onclick="inNota(3)"><span class="k">4</span>Fácil</button></div>`}
    </div>`;
  if(it.t==='dict') return `<div class="in-q">Escucha y escribe exactamente lo que oyes.</div>
    <div class="in-audio">${btnOir(it.texto,'Escuchar','btn accent in-oir')}${btnLento(it.texto)}</div>
    ${fb?inFb(it,r,ultimo):`<form class="in-form" onsubmit="inResponder();return false"><input id="in-resp" class="form-input in-input" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" placeholder="Escribe la frase" enterkeyhint="done"><button type="submit" class="btn">Comprobar</button></form>`}`;
  if(it.t==='prob'){
    if(R.fase==='modelo') return `<div class="in-q in-prob">${it.q}</div>
      <div class="in-modelo"><span class="k">Tu respuesta</span><p class="in-tuya">${esc(R.tuya||'—')}</p><span class="k">Solución modelo</span><div class="in-sol">${it.sol}</div></div>
      ${R.correccion ? `${watariCorreccionHtml(R.correccion)}<div class="in-fb-acc"><button type="button" id="in-next" class="btn accent" onclick="inSiguiente()">${R.i===R.items.length-1?'Ver resultado':'Siguiente'} →</button></div>`
      : `${R.correccionAviso&&typeof watariCorreccionHtml==='function'?watariCorreccionHtml(R.correccionAviso):''}<div class="in-rate"><span class="ry-small ry-muted">Compárala con honestidad:</span><button type="button" class="btn sm accent" onclick="inAuto(true)">Lo tenía</button><button type="button" class="btn sm" onclick="inAuto(false)">A medias</button><button type="button" class="btn sm" onclick="inAuto(false)">No me salió</button>${typeof watariCorregir==='function'&&(R.tuya||'').trim()?`<span class="in-o">o</span><button type="button" class="btn sm anc-btn" ${R.corrigiendo?'disabled':''} onclick="watariCorregir()">${R.corrigiendo?'Watari está leyendo…':'Que lo corrija Watari'}</button>`:''}</div>`}`;
    return `<div class="in-q in-prob">${it.q}</div>
      <form class="in-form col" onsubmit="inVerModelo();return false"><textarea id="in-resp" class="form-input form-textarea in-input in-mate" rows="5" spellcheck="false" placeholder="Escribe tu demostración o tu solución. Si la hiciste en papel, anota aquí lo esencial."></textarea><button type="submit" class="btn accent">Ver la solución</button></form>`;
  }
  if(it.t==='trans'){
    if(R.fase==='modelo') return `<div class="in-q in-q-es">${esc(it.es)}</div>
      <div class="in-modelo"><span class="k">Tu versión</span><p>${esc(R.tuya||'—')}</p><span class="k">Modelo</span>${it.models.map(m=>`<p class="en">${esc(m)} ${btnOir(m,'','btn sm ghost in-oir')}</p>`).join('')}${it.exp?`<span class="k">Clave</span><p>${it.exp}</p>`:''}</div>
      <div class="in-rate"><span class="ry-small ry-muted">¿Cómo te fue?</span><button type="button" class="btn sm accent" onclick="inAuto(true)">Lo tenía</button><button type="button" class="btn sm" onclick="inAuto(false)">Casi</button><button type="button" class="btn sm" onclick="inAuto(false)">No</button></div>`;
    return `<div class="in-q in-q-es">${esc(it.es)}</div>
      <form class="in-form col" onsubmit="inVerModelo();return false"><textarea id="in-resp" class="form-input form-textarea in-input" rows="2" autocapitalize="sentences" spellcheck="false" placeholder="Escríbelo en inglés"></textarea><button type="submit" class="btn accent">Ver el modelo</button></form>`;
  }
  if(it.t==='say') return `<div class="in-q in-say">${esc(it.texto)}</div>
    <div class="in-audio">${btnOir(it.texto,'Modelo')}${btnLento(it.texto)}</div>
    ${fb?inFb(it,r,ultimo):(IN_SR && !R.sinMic ? `<button type="button" class="btn accent in-mic" id="in-mic" onclick="inGrabar()">${IN_ICO_MIC}<span>Leer en voz alta</span></button><span class="ry-small ry-muted">Escucha el modelo, después lee tú. La primera vez Safari te pedirá permiso para el micrófono.</span>`
      : `<p class="ry-small ry-muted">${R.sinMic?'No tengo acceso al micrófono.':'Este navegador no puede escucharte.'} Lee en voz alta y califícate con honestidad.</p><div class="in-rate"><button type="button" class="btn sm accent" onclick="inAuto(true)">Me salió bien</button><button type="button" class="btn sm" onclick="inAuto(false)">Me costó</button></div>`)}`;
  return '';
}

/* ---------- respuestas ---------- */
function inResponder(){
  const R=IN_RUN; if(!R||R.fase!=='q') return; const it=R.items[R.i];
  const v=document.getElementById('in-resp')?.value||'';
  if(!v.trim()){ document.getElementById('in-resp')?.focus(); return; }
  if(it.t==='gap') inMarcar(it.a.some(a=>inNorm(a)===inNorm(v)), { dada:v });
  else if(it.t==='dict'){ const d=inComparar(it.texto,v); inMarcar(d.ratio>=0.9 && d.sobran<=1, { dada:v, diff:d }); }
}
function inElegir(k){ const R=IN_RUN; if(!R||R.fase!=='q') return; const it=R.items[R.i]; if(it.t!=='mc'&&it.t!=='par') return; inMarcar(k===it.ok, { elegida:k }); }
function inMarcar(ok, extra={}){ const R=IN_RUN, it=R.items[R.i]; R.res[R.i]={ ok, m:it.m, tema:it.tema, ...extra }; R.fase='fb'; inPintar(); }
function inSiguiente(){
  const R=IN_RUN; if(!R||R.terminando) return;
  if('speechSynthesis' in window) speechSynthesis.cancel();
  R.i++; R.fase='q'; R.tuya=''; R.correccion=null; R.correccionAviso=null; R.corrigiendo=false;
  if(R.i>=R.items.length){ inTerminar(); return; }
  inPintar(); inAlEntrar();
}
function inVoltear(){ const R=IN_RUN; if(!R) return; R.fase='fb'; inPintar(); }
function inNota(n){
  const R=IN_RUN, it=R.items[R.i]; if(!R||it.t!=='card') return;
  inTarjetaNota(it.id, n);
  R.res[R.i]={ ok:n>=2, m:it.m, tema:it.tema };
  if(n===0 && !it.repetida) R.items.push({ ...it, repetida:true });
  inSiguiente();
}
function inVerModelo(){ const R=IN_RUN; R.tuya=document.getElementById('in-resp')?.value||''; R.fase='modelo'; inPintar(); }
function inAuto(ok){ const R=IN_RUN, it=R.items[R.i]; R.res[R.i]={ ok, m:it.m, tema:it.tema }; inSiguiente(); }
function inReintentar(){ const R=IN_RUN; R.res[R.i]=null; R.fase='q'; inPintar(); }
function inGrabar(){
  const R=IN_RUN, it=R.items[R.i], b=document.getElementById('in-mic');
  if(b){ b.disabled=true; b.classList.add('rec'); b.querySelector('span').textContent='Escuchando…'; }
  inEscuchar(alts=>{
    const mejor=alts.map(a=>({ a, d:inComparar(it.texto,a) })).sort((x,y)=>y.d.ratio-x.d.ratio)[0];
    inMarcar(mejor.d.ratio>=0.8, { diff:mejor.d, oido:mejor.a });
  }, err=>{
    if(err==='not-allowed'||err==='service-not-allowed'){ R.sinMic=true; showToast('Safari no dio permiso para el micrófono'); }
    else if(err==='sin-voz'||err==='no-speech') showToast('No alcancé a escucharte. Prueba de nuevo, un poco más cerca.');
    else showToast('No pude escuchar: '+err);
    inPintar();
  });
}

/* ---------- final de la serie: se guarda por módulo y por tema ---------- */
async function inTerminar(){
  const R=IN_RUN; if(!R||R.terminando) return; R.terminando=true;
  if('speechSynthesis' in window) speechSynthesis.cancel();
  const resp=R.res.filter(Boolean);
  /* con nota, lo que no alcanzaste a responder cuenta como malo: si no, terminar antes subiría la nota */
  const res = (R.opts?.nota || R.opts?.completa) && resp.length ? R.items.map((it,i)=>R.res[i]||{ ok:false, m:it.m, tema:it.tema }) : resp;
  R.fase='fin';
  const min=res.length ? Math.max(1, Math.min(120, Math.round((Date.now()-R.inicio)/60000))) : 0;
  const g={}; res.forEach(r=>{ const k=r.m+'|'+(r.tema||''); g[k] ||= { modulo:r.m, tema:r.tema||null, aciertos:0, total:0 }; g[k].total++; if(r.ok) g[k].aciertos++; });
  const filas=Object.values(g); let resto=min;
  filas.forEach((f,k)=>{ f.minutos = k===filas.length-1 ? Math.max(0,resto) : Math.round(min*f.total/res.length); resto-=f.minutos; });
  R.resumen={ ok:res.filter(r=>r.ok).length, total:res.length, min, filas };
  R.guardado = !res.length ? true : R.opts?.guardar ? await R.opts.guardar(R.resumen) : await inGuardarSesiones(filas.map(f=>({ dia:inDia(), modulo:f.modulo, tema:f.tema, minutos:f.minutos, aciertos:f.aciertos, total:f.total })));
  inPintar();
}
function inResumenHtml(){
  const R=IN_RUN, s=R.resumen||{ ok:0, total:0, min:0, filas:[] }, pct=s.total?Math.round(s.ok/s.total*100):0, rc=inRacha();
  const nota = R.opts?.nota && s.total ? notaChilena(s.ok,s.total) : null;
  const frase = !s.total ? 'Sin respuestas esta vez.' : nota!==null ? (nota>=6?'Excelente.':nota>=5?'Bien.':nota>=4?'Aprobado. Repasa lo que falló.':'Todavía no. Vuelve a la lectura y repite cuando quieras.') : pct>=90 ? 'Impecable.' : pct>=70 ? 'Bien. Lo que falló vuelve solo en las próximas rondas.' : 'Lo difícil es justo lo que más sirve. Vuelve cuando quieras.';
  return `<section class="card featured in-run in-fin">
    <div class="in-run-top"><span class="ry-label">${sq(R.opts?.area||'ingles')}${esc(R.titulo)} · terminado</span></div>
    <div class="in-fin-main">${nota!==null?`<div class="in-nota${nota<4?' roja':''}">${ryFig(notaTxt(nota),'xl',{ mx:true })}<span>nota</span></div>`:ryFig(`${s.ok}<span class="in-fin-de">/${s.total}</span>`,'xl')}<div class="stack" style="gap:6px"><span class="ry-title">${frase}</span><span class="ry-small ry-muted">${nota!==null?`${s.ok} de ${s.total} correctas · `:''}${pct} % de aciertos · ${s.min} min${R.opts?.area?'':` · racha de ${rc.n} ${rc.n===1?'día':'días'}`}</span></div></div>
    ${s.filas.length>1?`<div class="ry-specs">${s.filas.map(f=>`<div><span>${IN_MOD[f.modulo]||f.modulo}${f.tema&&temaById(f.tema)?' · '+temaById(f.tema).titulo:''}</span><span>${f.aciertos} / ${f.total}</span></div>`).join('')}</div>`:''}
    ${R.guardado?'':`<span class="ry-small" style="color:var(--rojo)">${inAvisoGuardar()||'No se guardó este avance.'}</span>`}
    <div class="in-fin-acc">${R.rehacer?`<button type="button" class="btn accent" onclick="inOtraRonda()">Otra ronda</button>`:''}${R.opts?.finAcc?R.opts.finAcc():''}<button type="button" class="btn" onclick="inCerrar()">Cerrar</button></div>
  </section>`;
}
function inOtraRonda(){ const f=IN_RUN&&IN_RUN.rehacer; if(f) f(); }
function inCerrar(){ IN_RUN=null; rerender(); }

/* teclado: 1–4 para elegir o calificar, espacio para dar vuelta, Enter para seguir */
document.addEventListener('keydown',e=>{
  const R=IN_RUN; if(!R || R.pagina!==currentPage || !document.getElementById('in-run') || R.fase==='fin') return;
  const en=e.target, campo=en && /^(INPUT|TEXTAREA|SELECT)$/.test(en.tagName), it=R.items[R.i];
  if(campo) return;
  if(/^[1-4]$/.test(e.key)){ const k=+e.key-1;
    if(R.fase==='q' && (it.t==='mc'||it.t==='par') && k<it.opts.length){ e.preventDefault(); inElegir(k); }
    else if(R.fase==='fb' && it.t==='card'){ e.preventDefault(); inNota(k); } }
  else if(e.key===' ' && R.fase==='q' && it.t==='card'){ e.preventDefault(); inVoltear(); }
  else if(e.key==='Enter' && R.fase==='fb' && en.tagName!=='BUTTON' && it.t!=='card'){ e.preventDefault(); inSiguiente(); }
});

/* ---------- armar series ---------- */
const itemDict  = (texto,nivel) => ({ t:'dict', m:'escucha', tema:nivel, texto });
const itemTrans = ([es,models,exp]) => ({ t:'trans', m:'escritura', tema:'traduccion', es, models, exp });
const itemPar   = ([a,b]) => ({ t:'par', m:'pronunciacion', tema:'pares', q:'', opts:[a,b], ok:Math.random()<.5?0:1, exp:`<b>${a}</b> y <b>${b}</b> solo se distinguen por un sonido. Escucha los dos con calma.` });
const itemSay   = (texto,tema='voz') => ({ t:'say', m:'pronunciacion', tema, texto });
const IPA_ED={ t:'/t/', d:'/d/', id:'/ɪd/' }, IPA_S={ s:'/s/', z:'/z/', iz:'/ɪz/' };
const itemEd = ([w,c]) => ({ ...M(`¿Cómo suena la -ed de <b>${w}</b>?`,['/t/','/d/','/ɪd/'],['t','d','id'].indexOf(c),`<b>${w}</b> termina en ${IPA_ED[c]}. ${c==='id'?'Agrega una sílaba porque la base termina en t o d.':c==='t'?'Después de sonido sordo, la -ed suena /t/.':'Después de sonido sonoro o vocal, la -ed suena /d/.'}`), m:'pronunciacion', tema:'ed', audio:w });
const itemS  = ([w,c]) => ({ ...M(`¿Cómo suena la -s de <b>${w}</b>?`,['/s/','/z/','/ɪz/'],['s','z','iz'].indexOf(c),`<b>${w}</b> termina en ${IPA_S[c]}.`), m:'pronunciacion', tema:'s', audio:w });
const itemAcento = ([w,syl,k]) => ({ ...M(`¿Dónde va el acento de <b>${w}</b>?`, syl.map((_,i)=>syl.map((s,j)=>j===i?`<b>${s.toUpperCase()}</b>`:s).join('·')), k, `${syl.map((s,j)=>j===k?s.toUpperCase():s).join('·')}`), m:'pronunciacion', tema:'acento', audio:w.replace(/\s*\(.*\)/,'') });

function inTarjetasHoy(max=20, mazoId){
  const hoy=inDia(), cartas=[];
  MAZOS.filter(m=>!mazoId||m.id===mazoId).forEach(m=>m.cartas.forEach(c=>cartas.push({ id:c.id, w:c[0], es:c[1], ej:c[2], mazo:m.nombre })));
  if(!mazoId || mazoId==='mias') IN.palabras.forEach(p=>cartas.push({ id:'mia-'+p.id, w:p.palabra, es:p.significado||'', ej:p.ejemplo||'', mazo:'Mis palabras' }));
  const rep=cartas.filter(c=>IN.tarjetas[c.id] && IN.tarjetas[c.id].proxima<=hoy).sort((a,b)=>IN.tarjetas[a.id].proxima.localeCompare(IN.tarjetas[b.id].proxima));
  const nuevas=cartas.filter(c=>!IN.tarjetas[c.id]);
  const cupo=Math.max(0, Math.min(8, max-rep.length));
  return [...rep.slice(0,max), ...inTomar(nuevas,cupo)].map(c=>({ t:'card', m:'vocabulario', tema:c.id.split('-')[0], ...c }));
}
function inTarjetasPendientes(){ return inTarjetasHoy(999).length; }
function inTemasMenosPracticados(n){
  const cuenta={}; IN.sesiones.filter(s=>s.modulo==='gramatica' && s.dia>=inDia(-29)).forEach(s=>{ cuenta[s.tema]=(cuenta[s.tema]||0)+(s.total||0); });
  return GRAMATICA.map(t=>({ t, c:(cuenta[t.id]||0)+Math.random() })).sort((a,b)=>a.c-b.c).slice(0,n).map(x=>x.t);
}
function inNivelEscucha(){ const p=inPrecision('escucha',30).pct; return p===null?'B2':p>=85?'C1':p>=65?'B2':'B1'; }
function inArmarSesion(){
  const nivel=inNivelEscucha();
  return [
    ...inTarjetasHoy(8),
    ...inTemasMenosPracticados(2).flatMap(t=>inTomar(inItemsTema(t),3)).slice(0,5),
    ...inTomar(DICTADO[nivel],2).map(x=>itemDict(x,nivel)),
    itemTrans(inTomar(TRADUCCION,1)[0]),
    itemPar(inTomar(PARES,1)[0]),
    itemSay(inTomar(LEER_VOZ,1)[0]),
  ];
}
function inEmpezarSesion(){ inIniciar('in-sesion','Sesión del día', inArmarSesion(), inEmpezarSesion); }
function inPracticarTema(id, n=12){ const t=temaById(id); inIniciar('in-grama', t.titulo, inTomar(inItemsTema(t),n), ()=>inPracticarTema(id,n)); }
function inPracticarMezcla(grupo, n=15){ const ts=GRAMATICA.filter(t=>!grupo||t.grupo===grupo); inIniciar('in-grama', grupo||'Toda la gramática', inTomar(ts.flatMap(inItemsTema),n), ()=>inPracticarMezcla(grupo,n)); }
function inRepasar(mazoId){ const items=inTarjetasHoy(20,mazoId); if(!items.length){ showToast('Nada pendiente en este mazo por hoy'); return; } inIniciar('in-vocab', mazoId?(MAZOS.find(m=>m.id===mazoId)?.nombre||'Mis palabras'):'Repaso de hoy', items, ()=>inRepasar(mazoId)); }
function inDictado(nivel){ inIniciar('in-escucha',`Dictado ${nivel}`, inTomar(DICTADO[nivel],6).map(x=>itemDict(x,nivel)), ()=>inDictado(nivel)); }
function inTraducir(){ inIniciar('in-escribe','Traducción inversa', inTomar(TRADUCCION,6).map(itemTrans), inTraducir); }
function inDrill(tipo){
  const map={ pares:()=>inTomar(PARES,10).map(itemPar), ed:()=>inTomar(ED,12).map(itemEd), s:()=>inTomar(ESES,12).map(itemS), acento:()=>inTomar(ACENTO,10).map(itemAcento), voz:()=>inTomar(LEER_VOZ,6).map(x=>itemSay(x)), traba:()=>inTomar(TRABA,4).map(x=>itemSay(x,'trabalenguas')) };
  const nom={ pares:'Pares mínimos', ed:'La -ed', s:'La -s', acento:'Acento de palabra', voz:'Leer en voz alta', traba:'Trabalenguas' };
  inIniciar('in-pronun', nom[tipo], map[tipo](), ()=>inDrill(tipo));
}

/* ============================================================
   CANCIONES · cada canción es un proyecto:
   letra → inglés → armonía → historia → guion del video → cover
   La letra la pegas tú y vive solo en tu base: tiene derechos de autor.
   La armonía la sacas tú; el analizador te devuelve los grados.
   ============================================================ */
let IN_CANCION = null;
const CANCION_ETAPAS = [['letra','Letra'],['ingles','Inglés'],['armonia','Armonía'],['historia','Historia'],['guion','Guion'],['cover','Cover']];
const GUION_PARTES = [['gancho','El gancho','Los primeros 20 segundos: por qué quedarse.'],['contexto','Contexto','La banda, el disco, el momento.'],['letra','Lo que dice la letra','La historia y las palabras que importan.'],['armonia','Lo que hace la armonía','El acorde que sorprende y por qué funciona.'],['como','Cómo la toco','Voicings, digitaciones, el detalle que nadie ve.'],['cierre','Cierre','Qué te llevas, y la invitación al cover.']];
const COVER_PASOS = [['tono','Tonalidad del cover elegida'],['arreglo','Arreglo escrito'],['voz','Voz grabada'],['instrumentos','Piano y guitarras grabados'],['mezcla','Mezcla y máster'],['video','Video grabado'],['publicado','Publicado']];

/* ---------- el analizador armónico ---------- */
const IN_NOTA = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
const IN_GRADO = ['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII'];
function inPc(letra, alt){ let v=IN_NOTA[letra.toUpperCase()]; for(const ch of (alt||'')) v += (ch==='#'||ch==='♯')?1:-1; return (v+120)%12; }
function inTono(t){
  const m=/^\s*([A-Ga-g])([#b♯♭]?)\s*(.*)$/.exec(t||''); if(!m) return null;
  const resto=m[3].toLowerCase().trim();
  const menor = /^(m(?!aj|ayor)|min|minor|menor|-)/.test(resto);
  return { pc:inPc(m[1],m[2]), menor, nombre:m[1].toUpperCase()+(m[2]||'').replace('b','♭').replace('#','♯')+(menor?' menor':' mayor') };
}
function inCalidad(s){
  s=s.replace(/♭/g,'b').replace(/♯/g,'#');
  if(/^(m7b5|min7b5|-7b5|ø)/.test(s)) return 'semidis';
  if(/^(dim7|°7|o7)/.test(s)) return 'dis7';
  if(/^(dim|°|o)/.test(s)) return 'dis';
  if(/^(maj|M|Δ|ma7)/.test(s)) return 'maj7';
  if(/^(mmaj7|mM7|m\(maj7\))/.test(s)) return 'mM7';
  if(/^(m|min|-)/.test(s)) return /^(m|min|-)(7|9|11|13)/.test(s) ? 'm7' : 'm';
  if(/^(aug|\+)/.test(s)) return 'aum';
  if(/^(7|9|11|13)/.test(s)) return 'dom';
  if(/^sus/.test(s)) return /7|9/.test(s) ? 'dom' : 'sus';
  return 'M';
}
const IN_SUF = { M:'', m:'', maj7:'maj7', m7:'7', mM7:'(maj7)', dom:'7', semidis:'ø7', dis:'°', dis7:'°7', aum:'+', sus:'sus' };
const IN_MENOR_Q = ['m','m7','mM7','dis','dis7','semidis'];
const DIA_MAY = { 0:['M','maj7','sus'], 2:['m','m7','sus'], 4:['m','m7'], 5:['M','maj7','sus'], 7:['M','dom','sus'], 9:['m','m7','sus'], 11:['dis','semidis'] };
const DIA_MEN = { 0:['m','m7','mM7','sus'], 2:['dis','semidis'], 3:['M','maj7','aum'], 5:['m','m7','sus'], 7:['m','m7','M','dom','sus'], 8:['M','maj7'], 10:['M','dom','sus'], 11:['dis','dis7'] };
const CAL_MAY = { 0:'M', 2:'m', 4:'m', 5:'M', 7:'M', 9:'m' }, CAL_MEN = { 0:'m', 3:'M', 5:'m', 7:'m', 8:'M', 10:'M' };
function inNumeral(iv, q){ let g=IN_GRADO[iv]; if(iv===6 && !['dis','semidis','dis7'].includes(q)) g='♭V'; return (IN_MENOR_Q.includes(q) ? g.replace(/[IV]+/,x=>x.toLowerCase()) : g)+IN_SUF[q]; }
function inAnalizarAcorde(tok, tono){
  const m=/^([A-G])([#b♯♭]?)([^/]*)(?:\/([A-G])([#b♯♭]?))?$/.exec(tok); if(!m) return null;
  if(/[a-zA-Z]{2,}/.test(m[3].replace(/mM|maj|min|dim|aug|sus|add|alt/g,''))) return null;
  const pc=inPc(m[1],m[2]), q=inCalidad(m[3]), iv=(pc-tono.pc+12)%12;
  const dia=tono.menor?DIA_MEN:DIA_MAY, par=tono.menor?DIA_MAY:DIA_MEN, cal=tono.menor?CAL_MEN:CAL_MAY;
  let bajo='';
  if(m[4]){ const b=inPc(m[4],m[5]), r=(b-pc+12)%12; bajo = r===3||r===4 ? '/3ª' : r===7 ? '/5ª' : r===10||r===11 ? '/7ª' : '/'+IN_GRADO[(b-tono.pc+12)%12]; }
  const num=inNumeral(iv,q)+bajo;
  if(dia[iv]?.includes(q)) return { tok, num, tipo:'dia', txt:'Diatónico' };
  if(par[iv]?.includes(q)) return { tok, num, tipo:'pres', txt:`Prestado del modo ${tono.menor?'mayor':'menor'} (intercambio modal)` };
  if(q==='dom' || q==='M'){ const obj=(iv+5)%12; if(cal[obj]) return { tok, num, tipo:'sec', txt:`Dominante secundaria · V${q==='dom'?'7':''}/${inNumeral(obj,cal[obj]==='m'?'m':'M')}` }; }
  if(iv===1 && (q==='M'||q==='maj7')) return { tok, num, tipo:'pres', txt:'Acorde napolitano (♭II)' };
  if(q==='dom'){ const obj=(iv+11)%12; if(cal[obj]) return { tok, num, tipo:'sub', txt:`Sustituto tritonal · subV7/${inNumeral(obj,cal[obj]==='m'?'m':'M')}` }; }
  if(q==='dis7'||q==='dis'||q==='semidis'){ const obj=(iv+1)%12; if(cal[obj]) return { tok, num, tipo:'sec', txt:`Disminuido de paso hacia ${inNumeral(obj,cal[obj]==='m'?'m':'M')}` }; }
  return { tok, num, tipo:'crom', txt:'Cromático: fuera de la tonalidad' };
}
function inAnalizar(texto, tonoTxt){
  const tono=inTono(tonoTxt); if(!tono) return { error:'Escribe la tonalidad (por ejemplo E, F#m o Bb).' };
  const secciones=[];
  String(texto||'').split('\n').forEach(linea=>{
    let nom='', resto=linea.trim(); if(!resto) return;
    const mm=/^([^:]{1,24}):\s*(.*)$/.exec(resto); if(mm && !/^[A-G][#b♯♭]?(m|maj|dim|aug|sus|\d)*$/.test(mm[1].trim())){ nom=mm[1].trim(); resto=mm[2]; }
    const toks=resto.split(/[\s|,]+/).filter(t=>t && !/^(%|-|x\d+|\(x\d+\)|n\.?c\.?|\/)$/i.test(t));
    secciones.push({ nom, acordes:toks.map(t=>inAnalizarAcorde(t.replace(/[()]/g,''),tono)||{ tok:t, num:'?', tipo:'raro', txt:'No reconocí este acorde' }) });
  });
  return { tono, secciones };
}
function inArmoniaHtml(c){
  if(!(c.acordes||'').trim()) return emptyState('Sin acordes todavía','Escribe la tonalidad y tu transcripción, una sección por línea. Ejemplo:  Verso: E | C#m7 | A | B7');
  const r=inAnalizar(c.acordes, c.tonalidad); if(r.error) return emptyState('Falta la tonalidad', r.error);
  const fuera={}; r.secciones.forEach(s=>s.acordes.forEach(a=>{ if(a.tipo!=='dia') fuera[a.tok]=a; }));
  const tot=r.secciones.reduce((n,s)=>n+s.acordes.length,0), dias=r.secciones.reduce((n,s)=>n+s.acordes.filter(a=>a.tipo==='dia').length,0);
  return `<div class="in-arm-tono"><span class="k">Tonalidad</span><b>${r.tono.nombre}</b><span class="ry-small ry-muted">${tot} acordes · ${tot?Math.round(dias/tot*100):0} % diatónicos</span></div>
    ${r.secciones.map(s=>`<div class="in-arm-sec">${s.nom?`<span class="in-arm-nom">${esc(s.nom)}</span>`:''}<div class="in-arm-fila">${s.acordes.map(a=>`<span class="in-acorde ${a.tipo}" title="${esc(a.txt)}"><b>${esc(a.tok)}</b><i>${a.num}</i></span>`).join('')}</div></div>`).join('')}
    ${Object.keys(fuera).length?`<div class="in-arm-sorpresa"><span class="k">Lo que sorprende · material para el video</span>${Object.values(fuera).map(a=>`<div><b>${esc(a.tok)}</b> <i>${a.num}</i> — ${a.txt}</div>`).join('')}</div>`:'<p class="ry-small ry-muted">Todo es diatónico: la gracia estará en el ritmo, la melodía o los voicings.</p>'}
    <div class="in-arm-ley"><span class="in-acorde dia"><i>diatónico</i></span><span class="in-acorde sec"><i>dominante secundaria</i></span><span class="in-acorde pres"><i>prestado</i></span><span class="in-acorde sub"><i>sustituto</i></span><span class="in-acorde crom"><i>cromático</i></span></div>`;
}
let inArmTimer=null;
function inArmVivo(){ clearTimeout(inArmTimer); inArmTimer=setTimeout(()=>{ const o=document.getElementById('in-arm-out'); if(o) o.innerHTML=inArmoniaHtml({ acordes:document.getElementById('cn-acordes')?.value, tonalidad:document.getElementById('cn-tonalidad')?.value }); },250); }

/* ---------- la letra se vuelve ejercicio ---------- */
const IN_LETRA_STOP = new Set('the and you your that this with what when where have from they them there then just like will would could into over only been were cause dont cant wont youre ive oh yeah ooh'.split(' '));
const inLineas = c => String(c.letra||'').split('\n').map(l=>l.trim()).filter(l=>l && !/^\[.*\]$/.test(l) && !/^\(.*\)$/.test(l));
function inClozeLinea(l, c){
  const ws=(l.match(/[A-Za-z'’]{4,}/g)||[]).filter(w=>!IN_LETRA_STOP.has(w.toLowerCase().replace(/[’']/g,'')));
  if(!ws.length) return null;
  const w=ws.slice().sort((a,b)=>b.length-a.length)[0];
  const re=new RegExp('\\b'+esc(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b');
  return { t:'gap', m:'canciones', tema:'cancion:'+c.id, q:esc(l).replace(re,'___'), a:[w], exp:`El verso completo: <i>${esc(l)}</i>`, audio:l };
}
function inCantarLetra(id, orden){
  const c=IN.canciones.find(x=>x.id===id); if(!c) return;
  let items=inLineas(c).map(l=>inClozeLinea(l,c)).filter(Boolean);
  if(!items.length){ showToast('Primero pega la letra'); return; }
  items = orden ? items.slice(0,30) : inTomar(items,12);
  inIniciar('in-canciones', `${c.titulo} · completar la letra`, items, ()=>inCantarLetra(id,orden));
}
function inLeerLetra(id){
  const c=IN.canciones.find(x=>x.id===id); if(!c) return;
  const items=inLineas(c).filter(l=>l.split(/\s+/).length>=3).slice(0,16).map(l=>({ ...itemSay(l,'cancion:'+c.id), m:'canciones' }));
  if(!items.length){ showToast('Primero pega la letra'); return; }
  inIniciar('in-canciones', `${c.titulo} · en voz alta`, items, ()=>inLeerLetra(id));
}
const IN_COMUNES = new Set('about after again also always another away back because before being better come could down each even every first going good great here into know last little long look made make many more most much must need never night only other people really right same should since some something still such take tell than their these thing think those through time under very want well were what when where which while who will with without world would years your yours never feel heart love baby girl tonight away'.split(' '));
function inPalabrasCancion(c){
  const vistas=new Set();
  return (String(c.letra||'').match(/[A-Za-z'’]{5,}/g)||[]).map(w=>w.toLowerCase().replace(/’/g,"'")).filter(w=>!IN_COMUNES.has(w) && !w.includes("'") && !vistas.has(w) && vistas.add(w)).slice(0,40);
}

/* ---------- guardar ---------- */
async function inNuevaCancion(titulo, artista){
  titulo=(titulo||document.getElementById('cn-nuevo-t')?.value||'').trim(); artista=(artista??document.getElementById('cn-nuevo-a')?.value??'').trim();
  if(!titulo){ document.getElementById('cn-nuevo-t')?.focus(); return; }
  const row={ titulo, artista:artista||null };
  if(IN.estado==='demo'){ const c={ ...row, id:'demo-'+Date.now(), guion:{}, cover:{}, created_at:new Date().toISOString() }; IN.canciones.push(c); IN_CANCION=c.id; rerender(); return; }
  if(IN.estado!=='ok'){ showToast(IN.estado==='sin-tabla'?'Falta crear las tablas de inglés en Supabase':'No se pudo guardar: '+IN.err); return; }
  const { data, error }=await getDb().from('ingles_canciones').insert(row).select('*').single();
  if(error){ console.error('inNuevaCancion:',error); showToast('No se guardó: '+error.message); return; }
  IN.canciones.push(data); IN_CANCION=data.id; rerender();
}
async function inGuardarCancion(id, campos, msg='Guardado'){
  const c=IN.canciones.find(x=>x.id===id); if(!c) return;
  const upd={ ...campos, updated_at:new Date().toISOString() };
  if(IN.estado==='demo'){ Object.assign(c,upd); rerender(); showToast('Modo demo: '+msg.toLowerCase()+' solo en esta pestaña'); return; }
  if(IN.estado!=='ok'){ showToast(IN.estado==='sin-tabla'?'Falta crear las tablas de inglés en Supabase':'No se pudo guardar: '+IN.err); return; }
  const { error }=await getDb().from('ingles_canciones').update(upd).eq('id',id);
  if(error){ console.error('inGuardarCancion:',error); showToast('No se guardó: '+error.message); return; }
  Object.assign(c,upd); rerender(); showToast(msg);
}
const cnVal = id => document.getElementById(id)?.value ?? '';
function inGuardarLetra(id){ inGuardarCancion(id,{ letra:cnVal('cn-letra') },'Letra guardada'); }
function inGuardarArmonia(id){ inGuardarCancion(id,{ tonalidad:cnVal('cn-tonalidad').trim()||null, tempo:cnVal('cn-tempo').trim()||null, compas:cnVal('cn-compas').trim()||null, acordes:cnVal('cn-acordes'), analisis:cnVal('cn-analisis') },'Armonía guardada'); }
function inGuardarHistoria(id){ inGuardarCancion(id,{ historia:cnVal('cn-historia'), fuentes:cnVal('cn-fuentes') },'Historia guardada'); }
function inGuardarGuion(id){ const g={}; GUION_PARTES.forEach(([k])=>{ g[k]=cnVal('cn-g-'+k); }); inGuardarCancion(id,{ guion:g },'Guion guardado'); }
function inGuardarCover(id){ const v={}; COVER_PASOS.forEach(([k])=>{ v[k]=!!document.getElementById('cn-c-'+k)?.checked; }); v.notas=cnVal('cn-c-notas'); inGuardarCancion(id,{ cover:v },'Cover guardado'); }
function inCopiarGuion(id){
  const c=IN.canciones.find(x=>x.id===id); if(!c) return; const g=c.guion||{};
  const txt=`${c.titulo}${c.artista?' — '+c.artista:''}\n\n`+GUION_PARTES.map(([k,t])=>`${t.toUpperCase()}\n${g[k]||'—'}`).join('\n\n');
  navigator.clipboard?.writeText(txt).then(()=>showToast('Guion copiado')).catch(()=>showToast('No se pudo copiar'));
}
async function inBorrarCancion(id, b){
  if(b.dataset.ok!=='1'){ b.dataset.ok='1'; b.textContent='¿Seguro? Se borra todo'; b.classList.add('accent'); setTimeout(()=>{ if(b.isConnected){ b.dataset.ok=''; b.textContent='Borrar canción'; b.classList.remove('accent'); } },4000); return; }
  if(IN.estado==='ok'){ const { error }=await getDb().from('ingles_canciones').delete().eq('id',id); if(error){ showToast('No se pudo borrar: '+error.message); return; } }
  IN.canciones=IN.canciones.filter(c=>c.id!==id); IN_CANCION=null; rerender(); showToast('Canción borrada');
}
function inEtapasCancion(c){
  const g=c.guion||{}, cv=c.cover||{};
  return { letra:!!(c.letra||'').trim(), ingles:IN.sesiones.some(s=>s.tema==='cancion:'+c.id), armonia:!!(c.acordes||'').trim()&&!!c.tonalidad, historia:!!(c.historia||'').trim(), guion:GUION_PARTES.filter(([k])=>(g[k]||'').trim()).length>=3, cover:!!cv.publicado };
}

/* ============================================================
   LAS PÁGINAS DE LA HABITACIÓN INGLÉS
   ============================================================ */
Object.assign(GLYPHS, {
  play:      ['###########','#.........#','#..#......#','#..###....#','#..####r..#','#..###....#','#..#......#','#.........#','###########'],
  arbol:     ['.....r.....','....#.#....','...#...#...','..#.....#..','.#.#...#.#.','#...#.#...#','...........','##.##.##.##','...........'],
  tarjeta:   ['..#########','..#.......#','#########.#','#.......#.#','#..###..#.#','#.......#.#','#..#r#..###','#.......#..','#########..'],
  audif:     ['...#####...','..#.....#..','.#.......#.','.#.......#.','###.....###','#r#.....###','###.....###','###.....###','...........'],
  calendario:['.#.......#.','###########','#.........#','#.#.#.#.#.#','#.........#','#.#.#.#.#.#','#.........#','#.#.#.r...#','###########'],
});
let IN_TEMA=null, IN_LECT=null, IN_LECT_FAC='';
const IN_PIEZAS = [
  ['in-sesion','play','Sesión del día','Tarjetas, gramática, dictado, traducción y voz: unos 15 minutos.'],
  ['in-grama','arbol','Gramática','22 temas con teoría y miles de ejercicios.'],
  ['in-vocab','tarjeta','Vocabulario','Repetición espaciada: cada palabra vuelve justo antes de olvidarla.'],
  ['in-lee','libro','Lectura','Textos cortos sobre las facultades de la U.'],
  ['in-canciones','nota','Canciones','Letra, armonía, historia, guion para YouTube y cover.'],
  ['in-pronun','micro','Pronunciación','Teoría de los sonidos y lectura en voz alta.'],
  ['in-escucha','audif','Escucha','Dictados en tres niveles, con acento a elección.'],
  ['in-escribe','pluma','Escritura','Traducción inversa y consignas para escribir.'],
];
const inCuentaEjercicios = () => GRAMATICA.reduce((n,t)=>n+inItemsTema(t).length,0);
function inPrefsHtml(){
  return `<div class="in-prefs"><span class="k">Voz</span>
    <button type="button" class="ry-toggle${IN_PREF.acento==='us'?' on':''}" onclick="IN_PREF.acento='us';inPrefGuardar();rerender()">Americana</button>
    <button type="button" class="ry-toggle${IN_PREF.acento==='uk'?' on':''}" onclick="IN_PREF.acento='uk';inPrefGuardar();rerender()">Británica</button>
    <span class="k">Velocidad</span>
    <button type="button" class="ry-toggle${IN_PREF.vel<0.9?' on':''}" onclick="IN_PREF.vel=0.8;inPrefGuardar();rerender()">Calma</button>
    <button type="button" class="ry-toggle${IN_PREF.vel>=0.9?' on':''}" onclick="IN_PREF.vel=0.95;inPrefGuardar();rerender()">Natural</button>
    ${btnOir('This is how I will sound.','Probar')}</div>`;
}
function inDotsRacha(dias=35){
  const d=inDiasSet(); let h='';
  for(let i=dias-1;i>=0;i--){ const k=inDia(-i); h+=`<i class="ry-dot${d.has(k)?' on':''}${i===0?(d.has(k)?' hoy':' hoy-vacio'):''}" title="${inFecha(k)}"></i>`; }
  return `<div class="in-dots-racha">${h}</div>`;
}
function inLineaHoy(){
  const r=inRacha(), pend=inTarjetasPendientes();
  return `<div class="ry-quiet in-hoy">${sq('ingles')}<span class="k">Inglés</span><span class="t">${r.n?`Racha de ${r.n} ${r.n===1?'día':'días'}${r.hoy?'':' · hoy todavía no'}`:'Sin racha todavía'} · ${pend} ${pend===1?'tarjeta':'tarjetas'} para hoy</span><a href="#" onclick="inEmpezarSesion();return false">Sesión del día →</a></div>`;
}
function inLecturasDe(fac){ return LECTURAS.filter(l=>l.fac===fac); }
function inVerLecturas(fac){ IN_LECT=null; IN_LECT_FAC=fac||''; go('in-lee'); }

Object.assign(PAGES, {
  /* ---------------- PORTADA ---------------- */
  ingles:()=>{
    const r=inRacha(), rec=inRecord(), pend=inTarjetasPendientes(), minSem=inMinutos(-6), minHoy=inMinutos(0);
    const habil=[['gramatica','Gramática'],['vocabulario','Vocabulario'],['escucha','Escucha'],['pronunciacion','Pronunciación'],['lectura','Lectura'],['canciones','Canciones']];
    return `
    ${roomHead('habla','Inglés.','Tu escuela de inglés. Teoría para entender, ejercicios para que quede y un poco cada día, a tu hora.',[`<button class="btn accent" onclick="inEmpezarSesion()">Empezar la sesión del día</button>`])}
    ${inAvisoCard()}
    <div class="ry-row">
      <section class="card featured stack" style="flex:3 1 460px">
        <div class="ry-head">${ryLabel('Racha','ingles')}${r.hoy?ryStatus('Hoy listo','ok'):r.n?ryStatus('Hoy todavía no','wait'):ryStatus('Por empezar')}</div>
        <div class="in-racha">${ryMedal(r.n, rec&&r.n>=rec&&r.n>0?'Récord':'Días')}<div class="stack" style="gap:6px"><span class="ry-title">${r.n?`${r.n} ${r.n===1?'día seguido':'días seguidos'}`:'Tu primera racha parte hoy'}</span><span class="ry-small ry-muted">Récord: ${rec} ${rec===1?'día':'días'} · el día de estudio cambia a las 05:00, así que la 1 AM cuenta para hoy</span></div></div>
        ${inDotsRacha(35)}
      </section>
      <section class="card stack" style="flex:2 1 300px">
        ${ryLabel('Hoy','ingles')}
        <div class="in-hoy-fig">${ryFig(String(pend),'lg',{ mx:true })}<span class="ry-small ry-muted">${pend===1?'tarjeta espera':'tarjetas esperan'} repaso hoy</span></div>
        <div class="ry-specs"><div><span>Minutos hoy</span><span>${minHoy}</span></div><div><span>Minutos en 7 días</span><span>${minSem}</span></div></div>
        <button class="btn" style="margin-top:auto" onclick="go('in-rachas')">Ver el registro completo</button>
      </section>
    </div>
    ${rySec('Las piezas',['ingles'])}
    <section class="ry-grid-4">${IN_PIEZAS.map(([id,gl,t,d])=>`<a class="card ry-fac" href="#" onclick="go('${id}');return false">${ryGlyph(gl,52)}<div class="ry-fac-n">${t}</div><div class="ry-small ry-muted" style="flex:1">${d}</div><div class="ry-lfoot"><span>Abrir</span><span class="arr">→</span></div></a>`).join('')}</section>
    ${rySec('Precisión de los últimos 30 días',['ingles'])}
    <section class="card">${habil.map(([k,t])=>{ const p=inPrecision(k,30); return `<div class="in-habil"><span class="n">${t}</span>${ryDotProgress(p.pct||0).replace(/ry-dot amb/g,'ry-dot ing')}<span class="v">${p.pct===null?'—':p.pct+' %'}</span><span class="ry-small ry-muted">${p.tot?`${p.ok} de ${p.tot}`:'sin datos'}</span></div>`; }).join('')}</section>
    <div class="ry-quiet">${sq('ingles')}<span class="k">Contenido</span><span class="t">${inCuentaEjercicios().toLocaleString('es-CL')} ejercicios de gramática en ${GRAMATICA.length} temas · ${MAZOS.reduce((n,m)=>n+m.cartas.length,0)} tarjetas · ${LECTURAS.length} lecturas · ${DICTADO.B1.length+DICTADO.B2.length+DICTADO.C1.length} dictados</span></div>`;
  },

  /* ---------------- SESIÓN DEL DÍA ---------------- */
  'in-sesion':()=>`
    ${head('Inglés','Sesión del día','Una ronda completa y variada. Empieza por las tarjetas que tocan hoy y termina con tu voz.',[`<button class="btn accent" onclick="inEmpezarSesion()">${IN_RUN&&IN_RUN.pagina==='in-sesion'?'Empezar otra':'Empezar'}</button>`])}
    ${inAvisoCard()}
    ${inRunHtml()}
    ${IN_RUN&&IN_RUN.pagina==='in-sesion'?'':`<section class="card stack">
      ${ryLabel('Lo que trae','ingles')}
      <div class="ry-specs">${[['Tarjetas','hasta 8: repasos pendientes y algunas nuevas'],['Gramática','5 ejercicios de los temas que menos has practicado'],['Escucha','2 dictados de nivel '+inNivelEscucha()],['Escritura','1 traducción inversa'],['Pronunciación','1 par mínimo y 1 frase en voz alta']].map(x=>`<div><span>${x[0]}</span><span>${x[1]}</span></div>`).join('')}</div>
      ${inPrefsHtml()}
    </section>`}`,

  /* ---------------- GRAMÁTICA ---------------- */
  'in-grama':()=>{
    if(IN_TEMA){ const t=temaById(IN_TEMA), p=inPrecision('gramatica',3650,t.id), n=inItemsTema(t).length;
      return `<a class="ry-link in-volver" href="#" onclick="IN_TEMA=null;IN_RUN=null;rerender();return false">← Todos los temas</a>
      ${head(t.grupo+' · '+t.nivel, t.titulo, t.intro, [`<button class="btn" onclick="inPracticarTema('${t.id}',10)">Practicar 10</button>`,`<button class="btn accent" onclick="inPracticarTema('${t.id}',25)">Practicar 25</button>`])}
      ${inRunHtml()}
      <div class="ry-row">
        <article class="card in-teoria" style="flex:3 1 520px">${ryLabel('Teoría · '+t.en,'ingles')}${t.teoria}</article>
        <aside class="card stack" style="flex:1 1 240px;align-self:flex-start">${ryLabel('Tu avance','ingles')}
          ${ryFig(n.toLocaleString('es-CL'),'md',{mx:true})}<span class="ry-small ry-muted">ejercicios distintos en este tema</span>
          <div class="ry-specs"><div><span>Respondidos</span><span>${p.tot}</span></div><div><span>Precisión</span><span>${p.pct===null?'—':p.pct+' %'}</span></div><div><span>Rondas</span><span>${p.n}</span></div></div>
        </aside>
      </div>`; }
    const total=inCuentaEjercicios();
    return `${head('Inglés','Gramática',`${GRAMATICA.length} temas, de B1 a C1. Cada uno con su teoría y su error típico del hispanohablante, y ${total.toLocaleString('es-CL')} ejercicios en total.`,[`<button class="btn accent" onclick="inPracticarMezcla(null,15)">Mezcla de todo</button>`])}
      ${inRunHtml()}
      ${(()=>{ let n=0; return GRAMA_GRUPOS.map(g=>`${rySec(g,['ingles'])}<section class="card in-temario">${GRAMATICA.filter(t=>t.grupo===g).map(t=>{ const p=inPrecision('gramatica',3650,t.id); n++;
        return `<a class="in-tema" href="#" onclick="IN_TEMA='${t.id}';IN_RUN=null;rerender();document.getElementById('view').scrollTop=0;return false"><span class="n">${String(n).padStart(2,'0')}</span><span class="t"><b>${t.titulo}</b><span>${t.intro}</span></span><span class="ry-lgrupo">${t.nivel}</span><span class="c">${inItemsTema(t).length.toLocaleString('es-CL')}</span><span class="p">${p.pct===null?'—':p.pct+' %'}</span><span class="arr">→</span></a>`; }).join('')}</section>`).join(''); })()}`;
  },

  /* ---------------- VOCABULARIO ---------------- */
  'in-vocab':()=>{
    const hoy=inDia(), est=ids=>{ let nu=0,rep=0,dom=0; ids.forEach(id=>{ const t=IN.tarjetas[id]; if(!t) nu++; else { if(t.proxima<=hoy) rep++; if(t.caja>=5) dom++; } }); return { nu, rep, dom }; };
    const pend=inTarjetasPendientes(), mias=IN.palabras.map(p=>'mia-'+p.id), em=est(mias);
    return `${head('Inglés','Vocabulario','Repetición espaciada: lo que sabes vuelve cada vez más espaciado, lo que te cuesta vuelve pronto. Seis cajas, de un día a un mes.',[`<button class="btn accent" onclick="inRepasar()">Repasar lo de hoy (${pend})</button>`])}
      ${inAvisoCard()}
      ${inRunHtml()}
      <section class="ry-grid-3 in-g3">${MAZOS.map(m=>{ const e=est(m.cartas.map(c=>c.id));
        return `<article class="card ry-fac"><div class="ry-head" style="align-items:flex-start">${ryGlyph(m.glyph,48)}<span class="ry-lgrupo">${m.sub}</span></div><div class="ry-fac-n">${m.nombre}</div>
          <div class="ry-specs"><div><span>Nuevas</span><span>${e.nu}</span></div><div><span>Para hoy</span><span>${e.rep}</span></div><div><span>Dominadas</span><span>${e.dom} / ${m.cartas.length}</span></div></div>
          <button class="btn" onclick="inRepasar('${m.id}')">Estudiar este mazo</button></article>`; }).join('')}</section>
      ${rySec('Mis palabras',['ingles'])}
      <div class="ry-row">
        <section class="card featured stack" style="flex:2 1 360px;align-self:flex-start">${ryLabel('Agregar una palabra','ingles')}
          <form class="stack" style="gap:12px" onsubmit="inGuardarPalabra();return false">
            <div class="ry-form-row"><div style="flex:1 1 160px"><label class="form-label" for="mp-palabra">Palabra o expresión</label><input id="mp-palabra" class="form-input" autocapitalize="off" value="${esc(IN._prefill||'')}"></div><div style="flex:1 1 160px"><label class="form-label" for="mp-sig">Significado</label><input id="mp-sig" class="form-input"></div></div>
            <div><label class="form-label" for="mp-ej">Un ejemplo (de donde la sacaste)</label><input id="mp-ej" class="form-input" autocapitalize="sentences"></div>
            <div class="ry-form-foot"><span class="ry-small ry-muted">${inAvisoGuardar()||'Entra al mismo sistema de repaso.'}</span><button class="btn accent" type="submit">Guardar palabra</button></div>
          </form></section>
        <section class="card stack" style="flex:3 1 420px">
          <div class="ry-head">${ryLabel('Tus palabras','ingles')}${IN.palabras.length?`<button class="btn sm" onclick="inRepasar('mias')">Repasar (${em.rep+em.nu})</button>`:''}</div>
          ${IN.palabras.length?`<div class="ry-specs">${IN.palabras.slice(0,40).map(p=>`<div><span>${esc(p.palabra)}</span><span>${esc(p.significado||'')}</span></div>`).join('')}</div>`:emptyState('Ninguna todavía','Las que encuentres en una lectura, una canción o un video. Las de la U también sirven.')}
        </section>
      </div>`;
  },

  /* ---------------- LECTURA ---------------- */
  'in-lee':()=>{
    if(IN_LECT){ const L=LECTURAS.find(x=>x.id===IN_LECT), p=inPrecision('lectura',3650,L.id);
      let txt=esc(L.texto); L.glosa.forEach(([w,es])=>{ txt=txt.replace(new RegExp('\\b('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','i'),`<mark class="in-glosa" title="${esc(es)}">$1</mark>`); });
      return `<a class="ry-link in-volver" href="#" onclick="IN_LECT=null;IN_RUN=null;rerender();return false">← Todas las lecturas</a>
      ${head((LECT_FAC[L.fac]||'')+' · '+L.nivel, L.titulo, `${L.texto.split(/\s+/).length} palabras · ${(m=>`unos ${m} ${m===1?'minuto':'minutos'}`)(Math.max(1,Math.round(L.texto.split(/\s+/).length/150)))}`, [btnOir(L.texto,'Escuchar el texto','btn'),`<button class="btn" onclick="inLeerTexto('${L.id}')">${IN_ICO_MIC} Leerlo en voz alta</button>`,`<button class="btn accent" onclick="inPreguntas('${L.id}')">Preguntas</button>`])}
      ${inRunHtml()}
      <div class="ry-row">
        <article class="card in-lectura" style="flex:3 1 520px">${txt.split('\n\n').map(par=>`<p>${par}</p>`).join('')}</article>
        <aside class="card stack" style="flex:1 1 260px;align-self:flex-start">${ryLabel('Glosario','ingles')}
          ${L.glosa.map(([w,es])=>`<div class="in-glosa-fila"><span><b>${esc(w)}</b> ${esc(es)}</span><button class="btn sm ghost" title="Agregar a mis palabras" onclick="inPrefill(${esc(JSON.stringify(w))},${esc(JSON.stringify(es))})">+</button></div>`).join('')}
          <div class="ry-specs" style="margin-top:8px"><div><span>Tu mejor lectura</span><span>${p.pct===null?'—':p.pct+' %'}</span></div></div>
        </aside>
      </div>`; }
    const facs=Object.keys(LECT_FAC);
    return `${head('Inglés','Lectura','Textos cortos y originales sobre lo que estudias en la U: filosofía, teología, música, matemáticas e historia. Con glosario, audio y preguntas.',[])}
      <div class="in-prefs">${['',...facs].map(f=>`<button type="button" class="ry-toggle${IN_LECT_FAC===f?' on':''}" onclick="IN_LECT_FAC='${f}';rerender()">${f?LECT_FAC[f]:'Todas'}</button>`).join('')}</div>
      <section class="ry-grid-2" style="margin-top:var(--gap)">${LECTURAS.filter(l=>!IN_LECT_FAC||l.fac===IN_LECT_FAC).map(l=>{ const p=inPrecision('lectura',3650,l.id);
        return `<a class="card ry-fac" href="#" onclick="IN_LECT='${l.id}';IN_RUN=null;rerender();document.getElementById('view').scrollTop=0;return false"><div class="ry-head"><span class="ry-lgrupo">${LECT_FAC[l.fac]} · ${l.nivel}</span>${p.pct===null?ryStatus('Sin leer'):ryStatus(p.pct+' %','ok')}</div><div class="ry-fac-n">${l.titulo}</div><div class="ry-small ry-muted" style="flex:1">${esc(l.texto.slice(0,150))}…</div><div class="ry-lfoot"><span>${l.texto.split(/\s+/).length} palabras · ${l.preguntas.length} preguntas</span><span class="arr">→</span></div></a>`; }).join('')}</section>`;
  },

  /* ---------------- CANCIONES ---------------- */
  'in-canciones':()=>{
    const c=IN_CANCION&&IN.canciones.find(x=>x.id===IN_CANCION);
    if(c){ const et=inEtapasCancion(c), g=c.guion||{}, cv=c.cover||{}, palabras=inPalabrasCancion(c), lineas=inLineas(c), pc=inPrecision('canciones',3650,'cancion:'+c.id);
      return `<a class="ry-link in-volver" href="#" onclick="IN_CANCION=null;IN_RUN=null;rerender();return false">← Todas las canciones</a>
      ${head('Canciones'+(c.artista?' · '+esc(c.artista):''), esc(c.titulo), 'Del inglés de la letra a la armonía, la historia, el video y el cover.',[`<button class="btn sm ghost" onclick="inBorrarCancion('${c.id}',this)">Borrar canción</button>`])}
      <section class="card featured in-etapas">${CANCION_ETAPAS.map(([k,t],i)=>`<a href="#cn-${k}" class="in-etapa${et[k]?' hecha':''}" onclick="document.getElementById('cn-${k}')?.scrollIntoView({behavior:'smooth'});return false"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t">${t}</span>${et[k]?RY_LED:''}</a>`).join('')}</section>
      ${inRunHtml()}
      <section class="card stack" id="cn-letra" style="margin-top:var(--gap)">
        <div class="ry-head">${ryLabel('01 · Letra','ingles')}<span class="ry-small ry-muted">${lineas.length} versos · se guarda solo en tu base: la letra tiene derechos de autor</span></div>
        <textarea id="cn-letra" class="form-input form-textarea in-letra" rows="${lineas.length?10:6}" placeholder="Pega aquí la letra. Puedes marcar las partes así: [Verse], [Chorus].">${esc(c.letra||'')}</textarea>
        <div class="ry-form-foot"><span class="ry-small ry-muted">${inAvisoGuardar()||'Con la letra guardada se arman los ejercicios.'}</span><button class="btn accent" onclick="inGuardarLetra('${c.id}')">Guardar letra</button></div>
      </section>
      <section class="card stack" id="cn-ingles" style="margin-top:var(--gap)">
        <div class="ry-head">${ryLabel('02 · Inglés de la canción','ingles')}${pc.pct===null?ryStatus('Sin practicar'):ryStatus(`Memoria ${pc.pct} %`,'ok')}</div>
        ${lineas.length?`<div class="ry-row" style="gap:10px"><button class="btn accent" onclick="inCantarLetra('${c.id}',true)">Completar la letra, en orden</button><button class="btn" onclick="inCantarLetra('${c.id}',false)">12 versos al azar</button><button class="btn" onclick="inLeerLetra('${c.id}')">${IN_ICO_MIC} Decirla en voz alta</button></div>
          <span class="form-label" style="margin-top:6px">Palabras para estudiar · toca una para agregarla a tu mazo</span>
          <div class="chips">${palabras.map(w=>`<button type="button" class="ry-toggle" onclick="inPrefill('${w.replace(/'/g,"\\'")}','')">${esc(w)}</button>`).join('')||'<span class="ry-small ry-muted">Nada especial: el inglés de esta canción es directo.</span>'}</div>`
          :emptyState('Primero la letra','Con la letra guardada aparecen los ejercicios: completar versos, decirla en voz alta y sus palabras.')}
      </section>
      <section class="card stack" id="cn-armonia" style="margin-top:var(--gap)">
        <div class="ry-head">${ryLabel('03 · Armonía','ingles')}<span class="ry-small ry-muted">Tú la sacas; Watari te devuelve los grados</span></div>
        <div class="ry-form-row"><div style="flex:1 1 120px"><label class="form-label" for="cn-tonalidad">Tonalidad</label><input id="cn-tonalidad" class="form-input" placeholder="E, F#m, Bb…" value="${esc(c.tonalidad||'')}" oninput="inArmVivo()"></div><div style="flex:1 1 120px"><label class="form-label" for="cn-tempo">Tempo</label><input id="cn-tempo" class="form-input" placeholder="BPM" value="${esc(c.tempo||'')}"></div><div style="flex:1 1 120px"><label class="form-label" for="cn-compas">Compás</label><input id="cn-compas" class="form-input" placeholder="4/4" value="${esc(c.compas||'')}"></div></div>
        <div class="ry-row" style="align-items:stretch">
          <div style="flex:1 1 320px" class="stack"><label class="form-label" for="cn-acordes">Tu transcripción · una sección por línea</label><textarea id="cn-acordes" class="form-input form-textarea in-mono" rows="8" spellcheck="false" autocapitalize="off" placeholder="Intro: E | A | E | A&#10;Verso: E | C#m7 | A | B7&#10;Coro: A | B | G#m7 | C#m7" oninput="inArmVivo()">${esc(c.acordes||'')}</textarea></div>
          <div style="flex:1 1 360px" class="in-arm" id="in-arm-out">${inArmoniaHtml(c)}</div>
        </div>
        <div><label class="form-label" for="cn-analisis">Tus notas de armonía</label><textarea id="cn-analisis" class="form-input form-textarea" rows="3" placeholder="Voicings, inversiones, lo que hace el bajo, lo que escuchas.">${esc(c.analisis||'')}</textarea></div>
        <div class="ry-form-foot"><span class="ry-small ry-muted">Grados relativos a la escala mayor de la tónica (en menor, el ♭III es el relativo mayor).</span><button class="btn accent" onclick="inGuardarArmonia('${c.id}')">Guardar armonía</button></div>
      </section>
      <section class="card stack" id="cn-historia" style="margin-top:var(--gap)">
        ${ryLabel('04 · Historia','ingles')}
        <textarea id="cn-historia" class="form-input form-textarea" rows="4" placeholder="Quién la escribió, para qué disco, qué estaba pasando, qué se ha dicho de ella.">${esc(c.historia||'')}</textarea>
        <div><label class="form-label" for="cn-fuentes">Fuentes</label><textarea id="cn-fuentes" class="form-input form-textarea" rows="2" placeholder="Entrevistas, libros, créditos del disco. Lo que no tenga fuente, márcalo como supuesto.">${esc(c.fuentes||'')}</textarea></div>
        <div class="ry-form-foot"><span></span><button class="btn accent" onclick="inGuardarHistoria('${c.id}')">Guardar historia</button></div>
      </section>
      <section class="card stack" id="cn-guion" style="margin-top:var(--gap)">
        <div class="ry-head">${ryLabel('05 · Guion para el video','ingles')}<button class="btn sm" onclick="inCopiarGuion('${c.id}')">Copiar guion</button></div>
        <div class="in-guion">${GUION_PARTES.map(([k,t,d])=>`<div><label class="form-label" for="cn-g-${k}">${t}</label><textarea id="cn-g-${k}" class="form-input form-textarea" rows="3" placeholder="${d}">${esc(g[k]||'')}</textarea></div>`).join('')}</div>
        <div class="ry-form-foot"><span class="ry-small ry-muted">Escríbelo en inglés si te atreves: también es práctica.</span><button class="btn accent" onclick="inGuardarGuion('${c.id}')">Guardar guion</button></div>
      </section>
      <section class="card stack" id="cn-cover" style="margin-top:var(--gap)">
        <div class="ry-head">${ryLabel('06 · Cover','ingles')}<span class="ry-small ry-muted">Con <a class="ry-link" href="#" onclick="go('l-productor');return false">L-Productor</a> y <a class="ry-link" href="#" onclick="go('l-pianista');return false">L-Pianista</a></span></div>
        <div class="in-cover">${COVER_PASOS.map(([k,t])=>`<label class="ry-check${cv[k]?' done':''}"><input type="checkbox" id="cn-c-${k}" ${cv[k]?'checked':''}><span class="ry-check-l">${t}</span></label>`).join('')}</div>
        <div><label class="form-label" for="cn-c-notas">Notas del cover</label><textarea id="cn-c-notas" class="form-input form-textarea" rows="2" placeholder="Tonalidad, instrumentación, idea del video.">${esc(cv.notas||'')}</textarea></div>
        <div class="ry-form-foot"><span></span><button class="btn accent" onclick="inGuardarCover('${c.id}')">Guardar avance</button></div>
      </section>`; }
    const sugerida=!IN.canciones.some(x=>/^anna$/i.test(x.titulo));
    return `${head('Inglés','Canciones','Cada canción es un proyecto: aprendes su inglés, sacas su armonía, investigas su historia, escribes el guion de un video y grabas tu versión.',[])}
      ${inAvisoCard()}
      <div class="ry-row">
        <section class="card featured stack" style="flex:2 1 340px;align-self:flex-start">${ryLabel('Nueva canción','ingles')}
          <form class="stack" style="gap:12px" onsubmit="inNuevaCancion();return false"><div class="ry-form-row"><div style="flex:2 1 160px"><label class="form-label" for="cn-nuevo-t">Título</label><input id="cn-nuevo-t" class="form-input"></div><div style="flex:1 1 140px"><label class="form-label" for="cn-nuevo-a">Artista</label><input id="cn-nuevo-a" class="form-input"></div></div>
          <div class="ry-form-foot"><span class="ry-small ry-muted">${inAvisoGuardar()}</span><button class="btn accent" type="submit">Crear proyecto</button></div></form>
          ${sugerida?`<div class="in-sugerida"><span class="k">Primera sugerida, la que elegiste</span><b>Anna</b><span class="ry-small ry-muted">Toto · del disco The Seventh One (1988)</span><button class="btn sm" onclick="inNuevaCancion('Anna','Toto')">Empezar con Anna</button></div>`:''}
        </section>
        <section class="card stack" style="flex:3 1 420px">${ryLabel('Tus canciones','ingles')}
          ${IN.canciones.length?IN.canciones.map(x=>{ const et=inEtapasCancion(x), n=Object.values(et).filter(Boolean).length;
            return `<a class="in-cancion" href="#" onclick="IN_CANCION='${x.id}';IN_RUN=null;rerender();document.getElementById('view').scrollTop=0;return false">${ryGlyph('nota',36)}<div style="flex:1;min-width:0"><div class="ry-title">${esc(x.titulo)}</div><div class="ry-small ry-muted">${esc(x.artista||'')}</div></div><div class="in-etapas-mini">${CANCION_ETAPAS.map(([k])=>`<i class="${et[k]?'on':''}"></i>`).join('')}</div><span class="ry-small ry-muted">${n}/6</span></a>`; }).join(''):emptyState('Ninguna todavía','Crea la primera. La letra la pegas tú dentro del proyecto.')}
        </section>
      </div>`;
  },

  /* ---------------- PRONUNCIACIÓN ---------------- */
  'in-pronun':()=>`
    ${head('Inglés','Pronunciación','Primero entender cómo se hace cada sonido; después leer en voz alta y que el teléfono te escuche.',[`<button class="btn accent" onclick="inDrill('voz')">${IN_ICO_MIC} Leer en voz alta</button>`])}
    ${inRunHtml()}
    ${inPrefsHtml()}
    ${PRONUN.map((p,i)=>`<article class="card in-teoria" style="margin-top:var(--gap)">
      <div class="ry-head">${ryLabel(String(i+1).padStart(2,'0')+' · '+p.titulo,'ingles')}<div class="ry-row" style="gap:8px">${p.drills.map(([t,k])=>`<button class="btn sm" onclick="inDrill('${k}')">${t}</button>`).join('')}</div></div>
      ${p.teoria}</article>`).join('')}
    ${IN_SR?'':`<div class="ry-aviso" style="margin-top:var(--gap)">${ryGlyph('micro',36)}<span>Este navegador no puede escucharte. En Safari del iPhone y del Mac sí: usa el dictado del sistema.</span></div>`}`,

  /* ---------------- ESCUCHA ---------------- */
  'in-escucha':()=>`
    ${head('Inglés','Escucha','Dictado: escuchas una frase, la escribes y comparamos palabra por palabra. Es lo que más rápido entrena el oído.',[])}
    ${inRunHtml()}
    ${inPrefsHtml()}
    <section class="ry-grid-3" style="margin-top:var(--gap)">${[['B1','Frases del día a día, ritmo pausado.'],['B2','Tiempos compuestos, conectores, más velocidad.'],['C1','Inversiones, vocabulario académico, frases largas.']].map(([n,d])=>{ const p=inPrecision('escucha',3650,n);
      return `<article class="card ry-fac">${ryGlyph('audif',48)}<div class="ry-fac-n">Dictado ${n}</div><div class="ry-small ry-muted" style="flex:1">${d}</div><div class="ry-specs"><div><span>Frases</span><span>${DICTADO[n].length}</span></div><div><span>Tu precisión</span><span>${p.pct===null?'—':p.pct+' %'}</span></div></div><button class="btn${n===inNivelEscucha()?' accent':''}" onclick="inDictado('${n}')">Empezar</button></article>`; }).join('')}</section>`,

  /* ---------------- ESCRITURA ---------------- */
  'in-escribe':()=>{
    const consigna=CONSIGNAS[diaDelAnio()%CONSIGNAS.length], escritos=IN.sesiones.filter(s=>s.modulo==='escritura'&&s.detalle);
    return `${head('Inglés','Escritura','Traducir del español te obliga a pensar en inglés. Escribir libre te da voz propia.',[`<button class="btn accent" onclick="inTraducir()">Traducción inversa</button>`])}
      ${inRunHtml()}
      <section class="card featured stack">
        <div class="ry-head">${ryLabel('Consigna del día','ingles')}<button class="btn sm ghost" onclick="IN._consigna=(IN._consigna||0)+1;rerender()">Otra</button></div>
        <h2 class="ry-headline ry-ink" id="in-consigna">${esc(CONSIGNAS[(diaDelAnio()+(IN._consigna||0))%CONSIGNAS.length])}</h2>
        <textarea id="in-texto" class="form-input form-textarea in-escrito" rows="8" autocapitalize="sentences" placeholder="Write here…" oninput="inContarEscrito()"></textarea>
        <div class="in-cuenta" id="in-cuenta">0 palabras · 0 conectores</div>
        <div class="ry-form-foot"><span class="ry-small ry-muted">${inAvisoGuardar()||'Se guarda en tu registro, con la fecha.'}</span><div class="ry-row" style="gap:8px">${typeof watariCorregirTexto==='function'?`<button class="btn anc-btn" onclick="watariCorregirTexto()">Que lo corrija Watari</button>`:''}<button class="btn accent" onclick="inGuardarEscrito()">Guardar texto</button></div></div>
      </section>
      ${rySec('Lo que has escrito',['ingles'])}
      <section class="card">${escritos.length?escritos.slice(0,12).map(s=>`<details class="in-escrito-fila"><summary><span class="ry-small ry-muted">${inFecha(s.dia)}</span><span>${esc(String(s.detalle).split('\n')[0].slice(0,90))}</span><span class="ry-small ry-muted">${String(s.detalle).split(/\s+/).length} palabras</span></summary><p>${esc(s.detalle)}</p></details>`).join(''):emptyState('Nada todavía','Tu primer texto puede ser corto. Lo importante es que sea tuyo.')}</section>`;
  },

  /* ---------------- RACHAS ---------------- */
  'in-rachas':()=>{
    const r=inRacha(), rec=inRecord(), d=inDiasSet();
    let heat=''; for(let w=15;w>=0;w--){ heat+='<div class="in-heat-col">'; for(let k=6;k>=0;k--){ const off=-(w*7+k), dia=inDia(off), min=IN.sesiones.filter(s=>s.dia===dia).reduce((a,s)=>a+(s.minutos||0),0); heat+=`<i class="${min>=30?'l3':min>=15?'l2':d.has(dia)?'l1':''}${off===0?' hoy':''}" title="${inFecha(dia)} · ${min} min"></i>`; } heat+='</div>'; }
    const semanas=[]; for(let w=7;w>=0;w--){ const desde=inDia(-(w*7+6)), hasta=inDia(-(w*7)); semanas.push({ k:inFecha(hasta).slice(0,5), min:IN.sesiones.filter(s=>s.dia>=desde&&s.dia<=hasta).reduce((a,s)=>a+(s.minutos||0),0) }); }
    const maxS=Math.max(30,...semanas.map(s=>s.min));
    const porMod={}; IN.sesiones.forEach(s=>{ const m=porMod[s.modulo] ||= { n:0, min:0, ok:0, tot:0 }; m.n++; m.min+=s.minutos||0; m.ok+=s.aciertos||0; m.tot+=s.total||0; });
    const filas=Object.entries(porMod), tot=filas.reduce((a,[,m])=>({ n:a.n+m.n, min:a.min+m.min, ok:a.ok+m.ok, tot:a.tot+m.tot }),{ n:0, min:0, ok:0, tot:0 });
    return `${head('Inglés','Rachas y registro','Todo lo que has estudiado, día por día. Sin castigos: la racha es tuya.',[])}
      ${inAvisoCard()}
      <div class="ry-minis">${ryMini('Racha actual',`${r.n} ${r.n===1?'día':'días'}`)}${ryMini('Récord',`${rec} ${rec===1?'día':'días'}`)}${ryMini('Días estudiados',String(d.size))}${ryMini('Horas en total',(tot.min/60).toLocaleString('es-CL',{ maximumFractionDigits:1 }))}</div>
      <div class="ry-row" style="margin-top:var(--gap)">
        <section class="card stack" style="flex:3 1 460px">${ryLabel('Últimas 16 semanas','ingles')}<div class="in-heat">${heat}</div><span class="ry-small ry-muted">Gris: estudiaste · más oscuro: 15 y 30 minutos o más.</span></section>
        <section class="card stack" style="flex:2 1 320px">${ryLabel('Minutos por semana','ingles')}<div class="in-barras">${semanas.map(s=>`<div><i style="height:${Math.round(s.min/maxS*100)}%"></i><span>${s.min}</span><em>${s.k}</em></div>`).join('')}</div></section>
      </div>
      ${rySec('Por pieza',['ingles'])}
      <section class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pieza</th><th class="num">Rondas</th><th class="num">Minutos</th><th class="num">Aciertos</th><th class="num">Precisión</th></tr></thead>
        <tbody>${filas.length?filas.map(([k,m])=>`<tr><td>${IN_MOD[k]||k}</td><td class="num">${m.n}</td><td class="num">${m.min}</td><td class="num">${m.ok} / ${m.tot}</td><td class="num">${m.tot?Math.round(m.ok/m.tot*100)+' %':'—'}</td></tr>`).join(''):'<tr><td colspan="5" class="ry-muted">Sin registros todavía</td></tr>'}</tbody>
        <tfoot><tr><td>Total</td><td class="num">${tot.n}</td><td class="num">${tot.min}</td><td class="num">${tot.ok} / ${tot.tot}</td><td class="num">${tot.tot?Math.round(tot.ok/tot.tot*100)+' %':'—'}</td></tr></tfoot></table></div></section>
      ${rySec('Inmersión',['ingles'])}
      <section class="card featured stack">${ryLabel('Lo que viste o escuchaste en inglés','ingles')}
        <form class="ry-form-row" onsubmit="inGuardarInmersion();return false" style="align-items:flex-end"><div style="flex:3 1 260px"><label class="form-label" for="im-que">Qué fue</label><input id="im-que" class="form-input" placeholder="Una serie, un podcast, un video de teología…"></div><div style="flex:1 1 100px"><label class="form-label" for="im-min">Minutos</label><input id="im-min" class="form-input" inputmode="numeric" placeholder="30"></div><button class="btn accent" type="submit">Anotar</button></form>
        <span class="ry-small ry-muted">Cuenta para la racha. ${inAvisoGuardar()}</span>
      </section>`;
  },
});

/* ---------- acciones de las páginas ---------- */
function inPreguntas(id){ const L=LECTURAS.find(x=>x.id===id); inIniciar('in-lee', L.titulo+' · preguntas', L.preguntas.map(([q,o])=>({ ...M(q,o,0,''), m:'lectura', tema:L.id })), ()=>inPreguntas(id)); }
function inLeerTexto(id){ const L=LECTURAS.find(x=>x.id===id); const fr=L.texto.replace(/\n+/g,' ').match(/[^.!?]+[.!?]+/g)||[]; inIniciar('in-lee', L.titulo+' · en voz alta', fr.slice(0,8).map(f=>({ ...itemSay(f.trim(),L.id), m:'lectura' })), ()=>inLeerTexto(id)); }
function inPrefill(w, es){ IN._prefill=w; go('in-vocab'); setTimeout(()=>{ const s=document.getElementById('mp-sig'); if(s){ s.value=es||''; (es?document.getElementById('mp-ej'):s).focus(); } },60); }
async function inGuardarPalabra(){
  const palabra=cnVal('mp-palabra').trim(), significado=cnVal('mp-sig').trim(), ejemplo=cnVal('mp-ej').trim();
  if(!palabra){ document.getElementById('mp-palabra')?.focus(); return; }
  const row={ palabra, significado:significado||null, ejemplo:ejemplo||null }; IN._prefill='';
  if(IN.estado==='demo'){ IN.palabras.unshift({ ...row, id:'demo-'+Date.now(), created_at:new Date().toISOString() }); rerender(); showToast('Modo demo: guardada solo en esta pestaña'); return; }
  if(IN.estado!=='ok'){ showToast(IN.estado==='sin-tabla'?'Falta crear las tablas de inglés en Supabase':'No se pudo guardar: '+IN.err); return; }
  const { data, error }=await getDb().from('ingles_palabras').insert(row).select('*').single();
  if(error){ console.error('inGuardarPalabra:',error); showToast('No se guardó: '+error.message); return; }
  IN.palabras.unshift(data); rerender(); showToast('Palabra guardada');
}
function inContarEscrito(){
  const t=(document.getElementById('in-texto')?.value||''), n=(t.match(/[A-Za-z'’]+/g)||[]).length, low=' '+t.toLowerCase()+' ';
  const usados=CONECTORES_EN.filter(c=>new RegExp('\\b'+c+'\\b').test(low));
  const el=document.getElementById('in-cuenta'); if(el) el.innerHTML=`${n} palabras · ${usados.length} ${usados.length===1?'conector':'conectores'}${usados.length?': <b>'+usados.join(', ')+'</b>':''}`;
}
async function inGuardarEscrito(){
  const t=(document.getElementById('in-texto')?.value||'').trim(); if(!t){ document.getElementById('in-texto')?.focus(); return; }
  const consigna=document.getElementById('in-consigna')?.textContent||'';
  const ok=await inGuardarSesiones([{ dia:inDia(), modulo:'escritura', tema:'libre', minutos:Math.max(1,Math.round(t.split(/\s+/).length/12)), aciertos:0, total:0, detalle:t }]);
  if(ok){ showToast('Texto guardado'); rerender(); }
}
async function inGuardarInmersion(){
  const que=cnVal('im-que').trim(), min=parseInt(cnVal('im-min'),10)||0;
  if(!que || !min){ showToast('Falta qué fue y cuántos minutos'); return; }
  const ok=await inGuardarSesiones([{ dia:inDia(), modulo:'inmersion', tema:null, minutos:Math.min(600,min), aciertos:0, total:0, detalle:que }]);
  if(ok){ showToast('Anotado'); rerender(); }
}

/* si llegaste con ?demo=in-… la página aún no existía cuando app.js arrancó */
if(typeof ryDemoPag!=='undefined' && ryDemoPag && PAGES[ryDemoPag] && currentPage!==ryDemoPag) go(ryDemoPag);
