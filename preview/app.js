/* ============================================================
   RYUZAKI — app.js  (prototype / preview)
   ============================================================ */

/* ---------- menú: secciones agrupadas por área de la vida ---------- */
const NAV = [
  { id:'dashboard',     label:'Hoy' },
  { id:'fin-pers',      label:'Finanzas personales',   group:'Finanzas',    area:'finanzas' },
  { id:'finanzas',      label:'Finanzas de negocios',  group:'Finanzas',    area:'finanzas' },
  { id:'manos-obra',    label:'Manos a la obra',       group:'Personal',    area:'personal' },
  { id:'futuro',        label:'Corporación Futuro',    group:'Negocios',    area:'negocios' },
  { id:'bosquemar',     label:'C.D. Bosquemar',        group:'Negocios',    area:'negocios' },
  { id:'construcc',     label:'Construcciones',        group:'Negocios',    area:'negocios' },
  { id:'musica',        label:'Creación musical',      group:'Creativo',    area:'creativo' },
  { id:'mix',           label:'Mix / Mastering',       group:'Creativo',    area:'creativo' },
  { id:'contenido',     label:'Creación de contenido', group:'Creativo',    area:'creativo' },
  { id:'cuaderno',      label:'Cuaderno',              group:'Creativo',    area:'creativo' },
  { id:'equipo',        label:'Equipo',                group:'Creativo',    area:'creativo' },
  { id:'ingles',        label:'Inglés',                group:'Aprendizaje', area:'aprendizaje' },
  { id:'interprete',    label:'Intérprete',            group:'Aprendizaje', area:'aprendizaje', children:[
      { id:'bajo',     label:'Bajo' },
      { id:'piano',    label:'Piano' },
      { id:'guitarra', label:'Guitarra' },
  ]},
  { id:'filosofia',     label:'Filosofía / Teología',  group:'Aprendizaje', area:'aprendizaje' },
  { id:'compromisos',   label:'Compromisos',           group:'Legado',      area:'legado' },
  { id:'testamento',    label:'Testamento',            group:'Legado',      area:'legado' },
  { id:'configuracion', label:'Configuración',         group:'Sistema',     area:'sistema' },
];
/* color de cada área (ver styles.css) */
const AREA = {
  finanzas:'var(--area-finanzas)', personal:'var(--area-personal)', negocios:'var(--area-negocios)',
  creativo:'var(--area-creativo)', aprendizaje:'var(--area-aprendizaje)', legado:'var(--rojo)', sistema:'var(--ink-faint)',
};
/* número índice fijo de cada sección (01 Hoy, 02…), su nombre y su área */
const NAV_META = {};
(function(){
  let ix=0;
  NAV.forEach(n=>{
    ix++; const k=String(ix).padStart(2,'0');
    NAV_META[n.id]={ ix:k, label:n.label, area:n.area };
    (n.children||[]).forEach(c=>{ NAV_META[c.id]={ ix:k, label:n.label+' · '+c.label, area:n.area }; });
  });
})();

/* Marcador de versión · lo sube solo el hook de pre-commit (scripts/bump-version.sh) */
const RYU_VERSION = 'V29';
/* Fecha y hora del commit · también la estampa el hook (scripts/bump-version.sh) */
const RYU_FECHA = '26.11.2026 20:28';

/* Ryuzaki es claro desde el 25.11.2026: ya no hay paletas oscuras */
let currentPage = 'dashboard';
try{ localStorage.removeItem('ryu-palette'); }catch(e){}
let maoActiveTab = 'vietnam';
function maoTab(id){
  maoActiveTab = id;
  document.querySelectorAll('.ptab[data-tab]').forEach(t=>t.classList.toggle('active', t.dataset.tab===id));
  document.querySelectorAll('.mao-panel').forEach(p=>p.style.display='none');
  const panel=document.getElementById('mao-'+id);
  if(panel) panel.style.display='';
}

/* ---------- helpers ---------- */
const $ = (s,r=document)=>r.querySelector(s);
const el = (h)=>{ const t=document.createElement('template'); t.innerHTML=h.trim(); return t.content.firstChild; };
const spark = (arr,hl=-1)=> `<div class="spark">${arr.map((v,i)=>`<i class="${i===((hl<0)?arr.length-1:hl)?'hl':''}" style="height:${v}%"></i>`).join('')}</div>`;
const heat = (n=80)=>{ let s=''; for(let i=0;i<n;i++){ const r=Math.random(); const l=r>.85?'l4':r>.65?'l3':r>.4?'l2':r>.2?'l1':''; s+=`<i class="${l}"></i>`; } return `<div class="heat">${s}</div>`; };
const donut = (pct,label)=>{ const r=46,c=2*Math.PI*r,off=c-(pct/100)*c; return `<div class="donut-wrap"><div class="donut"><svg width="120" height="120"><circle class="track" cx="60" cy="60" r="${r}" fill="none" stroke-width="10"/><circle class="val" cx="60" cy="60" r="${r}" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg></div><div class="center"><b>${pct}%</b><small>${label}</small></div></div>`; };

/* ============================================================
   PIEZAS DEL SISTEMA DE DISEÑO
   Versión en HTML de los componentes de window.Ryuzaki (design system en claude.ai)
   ============================================================ */
const sq = (area,s=9)=>`<i class="ry-sq" style="background:${AREA[area]||AREA.sistema};width:${s}px;height:${s}px"></i>`;
const ixOf = id => NAV_META[id]?.ix || '';
const RY_LED = '<i class="ry-led" aria-hidden="true"></i>';
let ryUid = 0;

/* rótulo mono con cuadro de área y número índice: ■ 02 · PATRIMONIO NETO */
function ryLabel(text, area, id){ const ix=id?ixOf(id):''; return `<span class="ry-label">${area?sq(area):''}${ix?ix+' · ':''}${text}</span>`; }
/* separador de bloque con sus cuadros de área y una acción opcional [texto, sección] */
function rySec(text, areas=[], action){
  return `<div class="sec-title">${areas.map(a=>`<i style="background:${AREA[a]}"></i>`).join('')}${text}${action?`<a href="#" onclick="go('${action[1]}');return false">${action[0]}</a>`:''}</div>`;
}
/* chip de estado: siempre con palabra */
function ryStatus(text, tone='neutral'){ return `<span class="ry-status ${tone}">${text}</span>`; }
/* cifra: grande con tinta degradada, o en puntos (mx) */
function ryFig(text, size='lg', o={}){ return `<span class="ry-fig ry-fig-${size} ${o.mx?'mx':'ry-ink'} ${o.tone||''}"${o.style?` style="${o.style}"`:''}>${text}</span>`; }
function ryMini(k, v, pos){ return `<div class="ry-mini ${pos?'pos':''}"><span>${k}</span>${ryFig(v,'sm',{mx:true,tone:pos?'pos':''})}</div>`; }
function mesesAtras(n){
  const M=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']; const m=new Date().getMonth(); const out=[];
  for(let i=n-1;i>=0;i--) out.push(M[(m-i+120)%12]);
  return out;
}

/* curva suave con área roja y punto final que late */
function smoothPath(pts){
  let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
    d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
  }
  return d;
}
function ryLineChart(values, labels, label, H=200){
  const id='rylc'+(++ryUid), W=640, n=values.length;
  let lo=Math.min(...values), hi=Math.max(...values); const sp=(hi-lo)||1; lo-=sp*.12; hi+=sp*.08;
  const pts=values.map((v,i)=>[12+i*((W-24)/Math.max(1,n-1)), (H-20)-(v-lo)/(hi-lo)*(H-40)]);
  const d=smoothPath(pts), L=pts[n-1], lx=L[0].toFixed(1), ly=L[1].toFixed(1);
  let grid=''; for(let j=0;j<5;j++) for(let i=0;i<n;i++) grid+=`<circle cx="${pts[i][0].toFixed(1)}" cy="${(20+j*((H-40)/4)).toFixed(1)}" r="1.3" class="d-grid"/>`;
  const x = labels?`<figcaption class="ry-chart-x">${labels.map((l,i)=>`<span class="${i===labels.length-1?'now':''}">${l}</span>`).join('')}</figcaption>`:'';
  return `<figure class="ry-chart"><svg class="ry-dsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
    <defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--rojo);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--rojo);stop-opacity:0"/></linearGradient>
      <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--ink-faint)"/><stop offset=".7" style="stop-color:var(--ink)"/><stop offset="1" style="stop-color:var(--rojo)"/></linearGradient>
    </defs>
    ${grid}
    <path d="${d} L${lx} ${H} L${pts[0][0].toFixed(1)} ${H} Z" fill="url(#${id}a)"/>
    <path d="${d}" fill="none" stroke="url(#${id}l)" stroke-width="3" stroke-linecap="round"/>
    <circle class="d-rojo pulso" cx="${lx}" cy="${ly}" r="18" opacity=".12"/>
    <circle class="d-rojo" cx="${lx}" cy="${ly}" r="10" opacity=".22"/>
    <circle class="d-rojo" cx="${lx}" cy="${ly}" r="5.5" stroke="#fff" stroke-width="2"/>
  </svg>${x}</figure>`;
}

/* una racha: los últimos días en puntos, hoy en LED */
function ryDotRow(label, days, total=14, today=false){
  let d=''; for(let i=0;i<total;i++){ const on=(total-1-i)<days, hoy=today&&i===total-1; d+=`<i class="ry-dot${on?' on':''}${hoy?' hoy':''}"></i>`; }
  return `<div class="ry-dotrow"><span class="ry-dotrow-k">${label}</span><span class="ry-dots" role="img" aria-label="${days} días seguidos">${d}</span><span class="ry-dotrow-v">${days}</span></div>`;
}
/* avance en puntos ámbar (área Aprendizaje) */
function ryDotProgress(value, count=10){
  const v=Math.max(0,Math.min(100,value)), on=Math.round(v/100*count); let d='';
  for(let i=0;i<count;i++) d+=`<i class="ry-dot${i<on?' amb':''}"></i>`;
  return `<span class="ry-dots lg" role="img" aria-label="${v} % de avance">${d}</span>`;
}

/* pictogramas de 11×9 puntos: # tinta · r LED · . apagado */
const GLYPHS = {
  colegio:['.....#rr...','.....#.....','....###....','..#######..','.#########.','..#.#.#.#..','..#######..','..#.###.#..','###########'],
  cancha: ['###########','#....#....#','##...#...##','#.#.###.#.#','#.#.#r#.#.#','#.#.###.#.#','##...#...##','#....#....#','###########'],
  obra:   ['###########','.#.......#.','.#.......r.','.#.......r.','.#....####.','.#....#..#.','.#....####.','.#....#..#.','###########'],
  libro:  ['...........','.####.####.','.#..#.#..#.','.####.####.','.#..#.#..#.','.####.####.','.#..#r#..#.','.#########.','...........'],
  nota:   ['......####.','......#..#.','......#..#.','......#..#.','......#..#.','..####...#.','.#####.###.','.#####.###.','..###......'],
  pluma:  ['........##.','.......###.','......###..','.....###...','....###....','...###.....','..##.......','.r.........','r..........'],
  sello:  ['...#####...','..#.....#..','.#..###..#.','.#.#.r.#.#.','.#..###..#.','..#.....#..','...#####...','....#.#....','...##.##...'],
};
function ryGuitarDots(){
  const inside=(x,y)=>{
    const e1=((x-95)/74)**2+((y-150)/70)**2<=1, e2=((x-207)/50)**2+((y-150)/58)**2<=1;
    const waist=x>=130&&x<=200&&Math.abs(y-150)<=46, cut=(x-252)**2+(y-205)**2<=1600;
    return (e1||e2||waist)&&!cut;
  };
  const out=[];
  for(let y=70;y<=230;y+=8) for(let x=12;x<=396;x+=8){
    const b=(x-182)**2+(y-150)**2, hole=b<=324, ring=b>324&&b<=576;
    const bridge=x>=64&&x<=84&&Math.abs(y-150)<=22, neck=x>=196&&x<=340&&Math.abs(y-150)<=10, head=x>340&&x<=390&&Math.abs(y-150)<=18;
    let c=null;
    if(head||neck) c='d-ink';
    else if(inside(x,y)) c=hole?null:(bridge?'d-rojo':(ring?'d-grey':'d-ink'));
    if(c) out.push([x,y,c]);
  }
  return out;
}
function ryGlyph(name, size=96, label){
  if(name==='guitarra'){
    return `<svg class="ry-dsvg" viewBox="0 60 400 180" style="width:100%;height:auto;display:block" role="img" aria-label="${label||'Guitarra en puntos'}">${ryGuitarDots().map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="3" class="${c}"/>`).join('')}</svg>`;
  }
  const rows=GLYPHS[name]||[], cols=rows[0]?.length||0;
  return `<svg class="ry-dsvg" width="${size}" height="${Math.round(size*rows.length/(cols||1))}" viewBox="0 0 ${cols*10} ${rows.length*10}" aria-hidden="true">${rows.map((row,r)=>row.split('').map((ch,c)=>`<circle cx="${5+c*10}" cy="${5+r*10}" r="3.6" class="${ch==='#'?'d-ink':ch==='r'?'d-led':'d-ghost'}"/>`).join('')).join('')}</svg>`;
}

/* el logo vivo: la L de puntos dentro del anillo de las 24 horas del día */
const L_PAT = ['gg.......gg','g.........g','...#.......','...#.......','...#.......','...#.......','...#....r..','...#####r..','g.........g','gg.......gg'];
function ryMark(size=176, hour=new Date().getHours()){
  const id='ryg'+(++ryUid), glow=`filter="url(#${id})"`;
  let s=`<svg class="ry-dsvg" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Ryuzaki · van ${hour} de 24 horas del día"><defs><filter id="${id}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  for(let i=0;i<24;i++){
    const a=(-90+i*15)*Math.PI/180, now=i===hour;
    s+=`<circle cx="${(100+88*Math.cos(a)).toFixed(1)}" cy="${(100+88*Math.sin(a)).toFixed(1)}" r="${now?5:3.6}" class="${i<hour?'d-ink':now?'d-led':'d-off'}" ${now?glow:''}/>`;
  }
  L_PAT.forEach((row,r)=>row.split('').forEach((ch,c)=>{
    s+=`<circle cx="${50+c*10}" cy="${55+r*10}" r="3.4" class="${ch==='#'?'d-ink':ch==='r'?'d-led bl':ch==='g'?'d-grey':'d-ghost'}" ${ch==='r'?glow:''}/>`;
  }));
  return s+'</svg>';
}
/* medalla plana de un récord */
function ryMedal(value, caption='Récord'){ return `<div class="ry-medal" role="img" aria-label="${caption}: ${value}"><div class="ry-medal-in"><span class="ry-medal-v">${value}</span><span class="ry-medal-k">${caption}</span></div></div>`; }
/* paso de una lista (testamento, trámites) con su estado en palabra */
function ryCheck(text, status, tone='neutral', done=false){ return `<div class="ry-check${done?' done':''}" role="listitem"><span class="ry-check-box" aria-hidden="true"></span><span class="ry-check-l">${text}</span>${status?ryStatus(status,tone):''}</div>`; }
/* ficha de equipo, como en una tienda */
function ryProduct(p){
  const media = p.ilustracion || `<span class="ry-stage-add">+ Agregar foto</span>`;
  return `<article class="card ry-product${p.featured?' featured':''}">
    <div class="ry-stage${p.ilustracion?'':' vacio'}">${media}${p.caption?`<span class="ry-stage-cap">${p.caption}</span>`:''}</div>
    <div class="ry-product-body">
      <div class="ry-head"><span class="ry-product-cat">${p.categoria}</span>${p.codigo?`<span class="ry-product-code">${p.codigo}</span>`:''}</div>
      <span class="ry-product-name ry-ink">${p.nombre}</span>
      ${p.chips?`<div class="chips">${p.chips.map(c=>`<span class="ry-chip">${c}</span>`).join('')}</div>`:''}
      ${p.specs?`<div class="ry-specs">${p.specs.map(s=>`<div><span>${s[0]}</span><span>${s[1]}</span></div>`).join('')}</div>`:''}
      ${(p.anio||p.valor)?`<div class="ry-product-foot"><span>${p.anio||''}</span><span class="ry-product-value">${p.valor||''}</span></div>`:''}
    </div>
  </article>`;
}

/* ============================================================
   COMPONENT BUILDERS (secciones antiguas: se visten con styles.css)
   ============================================================ */
function head(tag,title,desc,actions){
  const m = NAV_META[currentPage]||{};
  return `<div class="view-head fade"><div class="view-title"><span class="vt-tag"><i style="background:${AREA[m.area]||AREA.sistema}"></i>${m.ix?m.ix+' · ':''}${tag}</span><h1>${title}</h1><p>${desc}</p></div><div class="view-actions">${actions.join('')}</div></div>`;
}
function btn(t,c=''){ return `<button class="btn ${c}">${t}</button>`; }
function cl(label,tag){ return `<div class="card-head"><span class="card-label"><i></i>${label}</span>${tag?`<span class="card-tag">${tag}</span>`:''}</div>`; }
function clr(label,tag){ return `<span class="card-label"><i></i>${label}</span>${tag?`<span class="card-tag">${tag}</span>`:''}`; }
function li(time,title,meta,dot=''){ return `<div class="list-item"><span class="li-time">${time}</span><span class="li-dot ${dot}"></span><div class="li-body"><div class="li-title">${title}</div><div class="li-meta">${meta}</div></div></div>`; }
function chk(t,done,pri){ return `<div class="check ${done?'done':''}"><div class="box"></div><span>${t}</span><span class="pri">${pri}</span></div>`; }
function prog(label,pct){ return `<div class="prog"><div class="prog-top"><span>${label}</span><b>${pct}%</b></div><div class="prog-bar"><i style="width:${pct}%"></i></div></div>`; }
function kpi(label,val,sub,dir,col){ return `<div class="card ${col}">${cl(label,'')}<div class="metric sm">${val}</div><div class="metric-sub"><span class="delta ${dir==='up'?'up':'down'}">${dir==='up'?'▲':'▼'}</span>${sub}</div></div>`; }
function table(cols,rows){ return `<table class="tbl"><thead><tr>${cols.map((c,i)=>`<th class="${i===cols.length-1?'num':''}">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i===r.length-1?'num':''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
function art(cat,title,excerpt,meta){ return `<div class="card c-4 art"><div class="art-cat">${cat}</div><div class="art-title">${title}</div><div class="art-excerpt">${excerpt}</div><div class="art-meta">${meta}<span class="art-arrow">→</span></div></div>`; }
/* fila de Vietnam · usada en el resumen (compacta) y en la pestaña (con preview) */
function vietnamRow(v,i,preview){
  const isAbs = v.firmeza==='ABSOLUTO';
  const dec   = v.decision||v.titulo||'';
  const veces = v.veces>0
    ? `<span style="font-family:var(--f-mono);font-size:9px;color:var(--accent);margin-left:auto;flex:none">● ${v.veces} caído</span>`
    : `<span style="font-family:var(--f-mono);font-size:9px;color:var(--muted-2);margin-left:auto;flex:none">○</span>`;
  const prev = preview && v.por_que_termina
    ? `<p class="vrow-prev">${v.por_que_termina}</p>` : '';
  return `<div class="vrow" onclick="maoDetail(${i})">
    <div class="vrow-n">${String(i+1).padStart(2,'0')}</div>
    <div style="flex:1;min-width:0">
      <div style="font-size:15px;font-weight:600;color:var(--ink);line-height:1.35;margin-bottom:8px">${dec}</div>
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-family:var(--f-mono);font-size:8px;letter-spacing:.1em;color:${isAbs?'var(--accent)':'var(--muted-2)'}">${v.firmeza}</span>
        <span class="chip on" style="font-size:8px;padding:2px 6px">${v.area}</span>
        <span style="font-family:var(--f-mono);font-size:8px;color:var(--muted-2)">${v.fecha}</span>
        ${veces}
      </div>
      ${prev}
    </div>
    <span class="vrow-arrow">→</span>
  </div>`;
}
function areaSummaryChips(data,field='area'){const counts={};data.forEach(d=>{if(d[field])counts[d[field]]=(counts[d[field]]||0)+1;});return Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([a,n])=>`<span class="chip on">${a}<span style="font-family:var(--f-mono);font-size:9px;opacity:.5;margin-left:3px">${n}</span></span>`).join('');}

/* instrument page builder (Bajo / Piano / Guitarra) */
function instrPage(c){ return `
  ${head('INTÉRPRETE · '+c.up, c.title, c.desc, [btn('Metrónomo'),btn('+ Sesión','accent')])}
  <div class="grid">
    ${kpi('NIVEL',c.level,c.levelSub,'up','c-3')}
    ${kpi('HORAS/SEM',c.hours,'práctica','up','c-3')}
    ${kpi('CANCIONES',c.songs,'repertorio','up','c-3')}
    ${kpi('RACHA',c.streak,'récord','up','c-3')}

    <div class="card c-6 row-2">${cl('TÉCNICA','DOMINIO')}${c.tech.map(t=>prog(t[0],t[1])).join('')}</div>
    <div class="card c-6">${cl('PRÁCTICA · 14 DÍAS','MIN/DÍA')}${spark(c.spark,c.spark.length-1)}<div class="metric-sub" style="margin-top:14px">${c.practiceNote}</div></div>
    <div class="card c-6">${cl('CONSTANCIA','HÁBITO')}<div style="margin:4px 0 14px">${heat(60)}</div><div class="kpi-row"><div class="kpi"><div class="k-val">${c.streak}</div><div class="k-lab">RACHA</div></div><div class="kpi"><div class="k-val">${c.totalH}</div><div class="k-lab">HORAS TOT.</div></div><div class="kpi"><div class="k-val">${c.levelSub}</div><div class="k-lab">EXPERIENCIA</div></div></div></div>

    <div class="card c-8">${cl('REPERTORIO','')}${table(['CANCIÓN','ARTISTA','ESTADO'],c.rep)}</div>
    <div class="card c-4">${cl('OBJETIVOS','')}<div class="list">${c.goals.map(g=>li('',g[0],g[1],g[2])).join('')}</div></div>
  </div>`;
}

/* ============================================================
   RACHAS · datos molde
   Estructura pensada para volverse tablas en Supabase:
     habitos(id, label, meta, activo)
     registro_dia(habito_id, fecha, minutos)   ← de acá salen rachas y horas
   Por ahora son constantes para fijar el diseño.
   ============================================================ */
const RACHAS = [
  { label:'INGLÉS',    dias:34, record:34, hoy:true  },
  { label:'LECTURA',   dias:21, record:47, hoy:true  },
  { label:'GUITARRA',  dias:15, record:22, hoy:true  },
  { label:'BAJO',      dias:12, record:19, hoy:false },
  { label:'PIANO',     dias:9,  record:31, hoy:false },
  { label:'CONTENIDO', dias:6,  record:18, hoy:false },
];
const INSTRUMENTOS = [
  { nombre:'Guitarra', diasMes:18, horasMes:23, racha:15, horasAno:96, horasTotal:412, metaAno:150 },
  { nombre:'Bajo',     diasMes:14, horasMes:17, racha:12, horasAno:71, horasTotal:288, metaAno:120 },
  { nombre:'Piano',    diasMes:11, horasMes:13, racha:9,  horasAno:58, horasTotal:196, metaAno:120 },
];
const INGLES = [
  { skill:'Listening', racha:34, nivel:78, minSem:210 },
  { skill:'Reading',   racha:28, nivel:82, minSem:150 },
  { skill:'Grammar',   racha:34, nivel:71, minSem:120 },
  { skill:'Speaking',  racha:12, nivel:54, minSem:90  },
  { skill:'Writing',   racha:7,  nivel:46, minSem:60  },
];
const CUERPO = {
  pasosHoy:8432, pasosMeta:10000,
  pasosSemana:[7200,9100,6400,11200,8800,5600,8432],
  suenoH:7.2, readiness:84, hrv:62, kmSemana:31.4,
};
const CONTENIDO = { diasMes:11, racha:6, piezasMes:7, publicadas:4, borradores:3 };

/* Patrimonio para Hoy · cifras de ejemplo, en millones */
const PATRIMONIO = {
  serie:[38.1,38.9,39.4,40.2,41.0,41.3,42.7,43.5,44.9,46.0,47.2,48.32],
  total:'$48.320.000', delta:'▲ 2,4 % este mes',
  ingresos:'4.850.000', gastos:'3.120.000', ahorro:'1.730.000',
};
/* Equipo e instrumentos · lo que no se sabe va entre corchetes, no se inventa */
const EQUIPO = [
  { nombre:'Taylor 812ce', categoria:'Guitarra electroacústica', codigo:'812CE', guitarra:true,
    chips:['Grand Concert','Cutaway','Electroacústica'],
    specs:[['Marca','Taylor'],['Modelo','812ce'],['N.º de serie','[—]'],['Estado','[—]']],
    anio:'[Año]', valor:'[Valor]' },
  { nombre:'[Tu bajo]',    categoria:'Bajo',    anio:'Por registrar' },
  { nombre:'[Tu teclado]', categoria:'Teclado', anio:'Por registrar' },
];
const eqItem = e => e.guitarra
  ? { ...e, caption:'Ilustración · foto real pendiente', ilustracion:`<div style="width:90%">${ryGlyph('guitarra',0,'Guitarra Taylor 812ce en puntos')}</div>` }
  : e;
/* Testamento · partes del borrador (aún sin tabla en la base) */
const TESTAMENTO = [
  { parte:'Inventario de bienes',       estado:'Por definir' },
  { parte:'Herederos y bienes',         estado:'Por definir' },
  { parte:'Cuentas y claves de acceso', estado:'Por definir' },
  { parte:'Revisión con abogado',       estado:'Pendiente', tone:'wait' },
];

/* tarjeta de racha · el número manda, el récord susurra */
function rachaCard(r){
  const esRecord = r.dias>=r.record && r.dias>0;
  const col = r.dias===0 ? 'var(--muted-2)' : (r.hoy ? 'var(--good)' : 'var(--warn)');
  return `<div class="card c-2" style="${esRecord?'--bc:var(--accent)':''}">
    <div style="font-family:var(--f-mono);font-size:8px;letter-spacing:.14em;color:var(--muted);margin-bottom:10px">${r.label}</div>
    <div style="display:flex;align-items:baseline;gap:3px">
      <span style="font-family:var(--f-mono);font-size:28px;font-weight:700;line-height:1;color:${col}">${r.dias}</span>
      <span style="font-family:var(--f-mono);font-size:11px;color:var(--muted-2)">d</span>
    </div>
    <div style="font-family:var(--f-mono);font-size:8px;letter-spacing:.08em;color:${esRecord?'var(--accent)':'var(--muted-2)'};margin-top:8px">
      ${esRecord?'◆ RÉCORD':`récord ${r.record}d`}
    </div>
    <div style="font-family:var(--f-mono);font-size:8px;color:${r.hoy?'var(--good)':'var(--muted-2)'};margin-top:5px">
      ${r.hoy?'● hoy listo':'○ pendiente hoy'}
    </div>
  </div>`;
}

/* ---------- manos a la obra · data + modal ---------- */
let MAO_VIETNAM = [
  { decision:'No entrar al coro de la iglesia nunca más', area:'Fe', firmeza:'ABSOLUTO', fecha:'2024', veces:1,
    que_paso:'',
    por_que_termina:'Participé a pesar de tenerlo anotado. Un amigo insistió en que "esta vez sería diferente". No lo fue — él mismo está a punto de renunciar y es un desastre absoluto. Es el único registro que rompí, y quedó demostrado que nunca debí hacerlo.',
    por_que_caigo:'Cuando alguien de confianza dice "esta vez va a ser diferente" o "solo por esta temporada". La insistencia del otro es la señal de peligro, no la razón para ceder.',
    que_costo:'' },
  { decision:'No aportar económicamente a la iglesia', area:'Finanzas', firmeza:'ABSOLUTO', fecha:'2025', veces:0,
    que_paso:'',
    por_que_termina:'Este año van $10M aportados. Termino con la alegría del que da, pero con frustración, sensación de que no se lo merecen y con peleas. El patrón se repite siempre, sin excepción. La generosidad mal dirigida no es virtud, es pérdida de libertad.',
    por_que_caigo:'Ver un problema el domingo y sentir que puedo — y debo — arreglarlo. La generosidad sin estructura se convierte en resentimiento garantizado.',
    que_costo:'' },
];
let MAO_COMPROMISOS = [
  { titulo:'Ser padre presente',                  area:'Familia',     desc:'Prioridad sobre cualquier compromiso profesional o personal. No negociable en ningún escenario.' },
  { titulo:'Estudiar inglés todos los días',      area:'Aprendizaje', desc:'Mínimo 30 minutos. La racha es el método, no la motivación del momento.' },
  { titulo:'Practicar un instrumento a diario',   area:'Música',      desc:'No importa la duración. La constancia construye lo que el talento solo no puede.' },
  { titulo:'No decidir de noche',                 area:'Personal',    desc:'El juicio se nubla después de las 22:00. Dormir y decidir en frío al día siguiente.' },
  { titulo:'Leer todos los días',                 area:'Mente',       desc:'Aunque sea una página. El hábito importa más que la cantidad.' },
  { titulo:'Comprometer tiempo antes que dinero', area:'Negocios',    desc:'El tiempo invertido genera aprendizaje. El dinero sin tiempo genera pérdida sin lección.' },
];
const SUPA_URL = 'https://lddonylokjrfnbzrbpts.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkZG9ueWxva2pyZm5ienJicHRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1MzgzNTEsImV4cCI6MjEwMjExNDM1MX0.4zGW9NlglbBecdwzHPiHcnwiR2pz1cTLGMxd_JEUKqs';
let _supa = null;
function getDb(){
  if(!_supa && window.supabase){
    _supa=window.supabase.createClient(SUPA_URL,SUPA_KEY,{ auth:{ experimental:{ passkey:true } } });
  }
  return _supa;
}
/* ¿este navegador sabe de huellas/Face ID? */
function hayPasskeys(){
  return typeof window.PublicKeyCredential!=='undefined' && window.isSecureContext;
}

/* ============================================================
   ACCESO · sesión con código al correo
   ============================================================ */
const RYU_MARK_SVG = `<svg class="ry-mark" viewBox="0 0 48 48" fill="none" aria-label="Ryuzaki">
  <path class="cm" d="M7 14V7H14 M34 7H41V14 M7 34V41H14 M41 34V41H34"/>
  <rect class="gl" x="16" y="12" width="6.2" height="22"/>
  <rect class="gl" x="16" y="27.8" width="15.5" height="6.2"/>
  <rect class="cr" x="34.5" y="26.5" width="6.2" height="7.5"/>
</svg>`;
let ryuCorreoPendiente = '';

function ensureAuthGate(){
  let g=document.getElementById('ryu-gate');
  if(!g){
    g=document.createElement('div'); g.id='ryu-gate'; g.className='gate';
    g.innerHTML=`<div class="gate-box">
      <div class="gate-mark">${RYU_MARK_SVG}</div>
      <div class="gate-word">RYUZAKI</div>
      <div class="gate-sub"><b>強</b> · Acceso privado</div>
      <div id="gate-step"></div>
    </div>`;
    document.body.appendChild(g);
  }
  g.classList.remove('done');
  renderGateStep(hayPasskeys() ? 'esperando' : 'clave');
  return g;
}
function renderGateStep(paso='clave'){
  const s=document.getElementById('gate-step'); if(!s) return;

  if(paso==='esperando'){
    s.innerHTML=`
      <div class="gate-wait"><i></i></div>
      <div class="gate-hint" style="margin-bottom:0">Esperando tu huella…</div>
      <button class="gate-back" onclick="renderGateStep('clave')">Usar contraseña</button>`;
    return;
  }

  s.innerHTML=`
    <div class="gate-hint">Identifícate para continuar</div>
    <input type="email" id="gate-correo" class="form-input" placeholder="tu correo" autocomplete="username" value="${ryuCorreoPendiente}">
    <input type="password" id="gate-clave" class="form-input" placeholder="contraseña" autocomplete="current-password" style="margin-top:9px">
    <button class="btn accent" id="gate-btn" onclick="authEntrar()" style="width:100%;margin-top:12px">Entrar</button>
    <div class="gate-err" id="gate-err"></div>
    ${hayPasskeys()?`<button class="gate-back" onclick="authPasskey()">Reintentar con Touch ID</button>`:''}`;
  const enter=e=>{ if(e.key==='Enter') authEntrar(); };
  const c=document.getElementById('gate-correo'), p=document.getElementById('gate-clave');
  c?.addEventListener('keydown',enter); p?.addEventListener('keydown',enter);
  setTimeout(()=>(ryuCorreoPendiente?p:c)?.focus(),60);
}
function gateError(msg){ const e=document.getElementById('gate-err'); if(e) e.textContent=msg||''; }
function gateOcupado(txt){ const b=document.getElementById('gate-btn'); if(b){ b.disabled=!!txt; b.textContent=txt||b.textContent; } }

async function authEntrar(){
  const correo=document.getElementById('gate-correo')?.value?.trim();
  const clave =document.getElementById('gate-clave')?.value||'';
  if(!correo || !clave){ gateError('Faltan datos'); return; }
  const db=getDb(); if(!db){ gateError('Sin conexión a la base'); return; }
  gateError(''); gateOcupado('Verificando…');
  const { error }=await db.auth.signInWithPassword({ email:correo, password:clave });
  if(error){
    const b=document.getElementById('gate-btn');
    if(b){ b.disabled=false; b.textContent='Entrar'; }
    ryuCorreoPendiente=correo;
    gateError(/invalid login/i.test(error.message) ? 'Correo o contraseña incorrectos' : error.message);
    return;
  }
  await entrarApp();
}
async function authPasskey(){
  const db=getDb(); if(!db) return;
  renderGateStep('esperando');
  try{
    const { error }=await db.auth.signInWithPasskey();
    if(error) throw error;
    await entrarApp();
  }catch(e){
    // Cancelar el diálogo del sistema es una decisión, no un error: cae al formulario y ya
    renderGateStep('clave');
    if(e?.name==='NotAllowedError' || /abort|cancel/i.test(e?.message||'')) return;
    gateError('No se pudo con Touch ID — entra con tu contraseña');
    console.error('authPasskey:',e);
  }
}
async function registrarPasskey(){
  const db=getDb(); if(!db) return;
  const b=document.getElementById('cfg-pk-btn');
  if(b){ b.disabled=true; b.textContent='Esperando huella…'; }
  try{
    const { error }=await db.auth.registerPasskey();
    if(error) throw error;
    showToast('Este dispositivo quedó registrado');
    go('configuracion');
  }catch(e){
    if(b){ b.disabled=false; b.textContent='Registrar este dispositivo'; }
    if(e?.name==='NotAllowedError' || /abort|cancel/i.test(e?.message||'')) return;
    showToast('No se pudo registrar');
    console.error('registrarPasskey:',e);
  }
}
async function entrarApp(){
  document.getElementById('ryu-gate')?.classList.add('done');
  const { error }=await maoLoad();
  go(currentPage||'dashboard');
  // Sin esto la app mostraría los datos de ejemplo como si fueran los tuyos
  if(error) showToast('No se pudieron cargar tus datos: '+error);
}
async function authSalir(){
  try{ await getDb()?.auth.signOut(); }catch(e){}
  location.reload();
}
/* Modo demo: solo en el computador (localhost o archivo local) y con ?demo en la dirección.
   Se salta la pantalla de acceso para revisar el diseño. Los datos siguen cerrados:
   sin sesión la base no entrega nada. En ryuzaki.cl esto no se activa. */
const RYU_DEMO = (['localhost','127.0.0.1',''].includes(location.hostname) || location.protocol==='file:')
  && new URLSearchParams(location.search).has('demo');
async function arrancarSesion(){
  if(RYU_DEMO){ console.info('Ryuzaki · modo demo local, sin sesión'); return; }
  const db=getDb();
  if(!db){ console.error('supabase-js no cargó'); return; }
  const { data }=await db.auth.getSession();
  if(data?.session){ await entrarApp(); return; }
  ensureAuthGate();
  // El diálogo del sistema se pide solo, una vez que el boot terminó de animarse
  if(hayPasskeys()) setTimeout(authPasskey, 1900);
}

async function maoLoad(){
  const db=getDb(); if(!db) return { error:'La librería de Supabase no cargó' };
  const [rv,rc]=await Promise.all([
    db.from('vietnam').select('*').order('created_at'),
    db.from('compromisos').select('*').order('orden')
  ]);
  // supabase-js NO lanza excepciones: el error viene en el resultado. Hay que mirarlo.
  const error = rv.error || rc.error;
  if(error){ console.error('maoLoad:',error); return { error:error.message }; }
  if(rv.data?.length) MAO_VIETNAM=rv.data.map(r=>({_id:r.id,decision:r.decision,area:r.area,firmeza:r.firmeza,fecha:r.fecha,veces:r.veces,que_paso:r.que_paso,por_que_termina:r.por_que_termina,por_que_caigo:r.por_que_caigo,que_costo:r.que_costo}));
  if(rc.data?.length) MAO_COMPROMISOS=rc.data.map(r=>({_id:r.id,titulo:r.titulo,area:r.area,desc:r.descripcion}));
  return {};
}
/* Guarda todo lo pendiente. Cada fila va por separado: si una falla, las demás
   igual se guardan, y devolvemos el primer error para mostrarlo de verdad. */
async function maoSave(){
  const db=getDb(); if(!db) return { error:'La librería de Supabase no cargó' };
  const fallas=[];

  for(const v of MAO_VIETNAM){
    const row={decision:v.decision,area:v.area,firmeza:v.firmeza,fecha:v.fecha,veces:v.veces,
               que_paso:v.que_paso,por_que_termina:v.por_que_termina,por_que_caigo:v.por_que_caigo,que_costo:v.que_costo};
    if(!v._id){
      const { data,error }=await db.from('vietnam').insert(row).select('id').single();
      if(error) fallas.push(error.message); else v._id=data.id;
    } else {
      const { error }=await db.from('vietnam').update(row).eq('id',v._id);
      if(error) fallas.push(error.message);
    }
  }
  for(const c of MAO_COMPROMISOS){
    const row={titulo:c.titulo,area:c.area,descripcion:c.desc};
    if(!c._id){
      const { data,error }=await db.from('compromisos').insert(row).select('id').single();
      if(error) fallas.push(error.message); else c._id=data.id;
    } else {
      const { error }=await db.from('compromisos').update(row).eq('id',c._id);
      if(error) fallas.push(error.message);
    }
  }

  if(fallas.length){ console.error('maoSave:',fallas); return { error:fallas[0] }; }
  return {};
}
function showToast(msg){
  const t=document.createElement('div');
  t.style.cssText='position:fixed;bottom:56px;left:50%;transform:translateX(-50%);background:rgba(255,255,255,.96);box-shadow:var(--shadow-glass-hover);color:var(--ink);font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;padding:12px 20px;z-index:300;pointer-events:none;opacity:0;transition:opacity .2s;max-width:90vw';
  t.textContent=msg; document.body.appendChild(t);
  requestAnimationFrame(()=>{ t.style.opacity='1'; });
  setTimeout(()=>{ t.style.opacity='0'; setTimeout(()=>t.remove(),200); },2500);
}
function ensureMaoModal(){
  if(document.getElementById('mao-modal')) return;
  const m=document.createElement('div'); m.id='mao-modal';
  m.style.cssText='display:none;position:fixed;inset:0;z-index:200;align-items:center;justify-content:center;background:rgba(236,238,242,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)';
  m.innerHTML=`
    <div id="mao-mbox" style="background:rgba(255,255,255,.96);box-shadow:var(--shadow-glass-hover);padding:28px 32px;width:min(560px,92vw);max-height:85vh;overflow-y:auto;box-shadow:var(--shadow-h)">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px">
        <div>
          <div style="font-family:var(--f-mono);font-size:9px;letter-spacing:.18em;color:var(--muted);text-transform:uppercase;margin-bottom:4px">NUEVA ENTRADA</div>
          <div id="mao-m-title" style="font-size:17px;font-weight:600;color:var(--ink)"></div>
        </div>
        <button onclick="closeMaoModal()" aria-label="Cerrar" style="background:var(--surface-bright);border:none;box-shadow:var(--shadow-key);color:var(--ink);font-size:14px;cursor:pointer;padding:0;width:36px;height:36px;line-height:1;margin-top:2px">✕</button>
      </div>
      <div id="mao-m-body"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:22px;padding-top:16px;border-top:1px solid var(--line)">
        <button class="btn" onclick="closeMaoModal()">Cancelar</button>
        <button class="btn accent" id="mao-guardar" onclick="submitMaoEntry()">Guardar entrada</button>
      </div>
    </div>`;
  m.addEventListener('click',e=>{ if(e.target===m) closeMaoModal(); });
  document.body.appendChild(m);
}
function openMaoModal(){
  ensureMaoModal();
  const modal=document.getElementById('mao-modal');
  document.getElementById('mao-m-title').textContent=maoActiveTab==='vietnam'?'No te olvides de Vietnam':'Compromisos';
  const body=document.getElementById('mao-m-body');
  if(maoActiveTab==='vietnam'){
    body.innerHTML=`<div style="display:flex;flex-direction:column;gap:16px">
      <div><label class="form-label">Título — la línea roja</label><input type="text" id="mf-titulo" class="form-input" placeholder="Ej. No volver a entrar al coro de la iglesia"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><label class="form-label">Área</label><input type="text" id="mf-area" class="form-input" placeholder="Fe, Finanzas, Familia…"></div>
        <div><label class="form-label">Fecha de decisión</label><input type="text" id="mf-fecha" class="form-input" placeholder="${new Date().getFullYear()}"></div>
      </div>
      <div><label class="form-label">Firmeza</label>
        <div style="display:flex;gap:20px;margin-top:6px">
          <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px"><input type="radio" name="mf-firmeza" value="ABSOLUTO" checked><span style="font-family:var(--f-mono);color:var(--accent)">ABSOLUTO</span></label>
          <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px"><input type="radio" name="mf-firmeza" value="CONDICIONAL"><span style="font-family:var(--f-mono);color:var(--ink-soft)">CONDICIONAL</span></label>
        </div>
      </div>
      <div><label class="form-label">Qué pasó</label><textarea id="mf-quepaso" class="form-input form-textarea" rows="3" placeholder="El contexto factual: qué ocurrió, cuándo, con quién."></textarea></div>
      <div><label class="form-label">Por qué se termina</label><textarea id="mf-termina" class="form-input form-textarea" rows="3" placeholder="El razonamiento central: por qué esto ya no debe repetirse."></textarea></div>
      <div><label class="form-label">Por qué caigo</label><textarea id="mf-caigo" class="form-input form-textarea" rows="2" placeholder="Qué te hace volver, ceder o racionalizar. La señal de alerta."></textarea></div>
      <div><label class="form-label">Qué me costó aprenderlo</label><textarea id="mf-costo" class="form-input form-textarea" rows="2" placeholder="Tiempo, dinero, energía, foco, relaciones, oportunidades…"></textarea></div>
    </div>`;
  } else {
    body.innerHTML=`<div style="display:flex;flex-direction:column;gap:16px">
      <div><label class="form-label">Compromiso</label><input type="text" id="mf-titulo" class="form-input" placeholder="Ej. Leer todos los días"></div>
      <div><label class="form-label">Área</label><input type="text" id="mf-area" class="form-input" placeholder="Familia, Mente, Música, Personal…"></div>
      <div><label class="form-label">Descripción</label><textarea id="mf-desc" class="form-input form-textarea" rows="3" placeholder="Por qué importa. Qué implica concretamente."></textarea></div>
    </div>`;
  }
  modal.style.display='flex';
  setTimeout(()=>document.getElementById('mf-titulo')?.focus(),50);
}
function closeMaoModal(){
  const m=document.getElementById('mao-modal'); if(m) m.style.display='none';
}

/* ---------- drawer de detalle · Vietnam ---------- */
const VIETNAM_CAMPOS = [
  ['que_paso',        'Qué pasó',                 'El contexto factual: qué ocurrió, cuándo, con quién.'],
  ['por_que_termina', 'Por qué se termina',       'El razonamiento central: por qué esto ya no debe repetirse.'],
  ['por_que_caigo',   'Por qué caigo',            'Qué te hace volver, ceder o racionalizar. La señal de alerta.'],
  ['que_costo',       'Qué me costó aprenderlo',  'Tiempo, dinero, energía, foco, relaciones, oportunidades…'],
];
let maoDetailIdx = -1;
let maoDetailEditing = false;
let maoDetailConfirmDel = false;

function ensureMaoDrawer(){
  if(document.getElementById('mao-drawer')) return;
  const s=document.createElement('div'); s.id='mao-scrim'; s.className='drawer-scrim';
  s.addEventListener('click', closeMaoDrawer);
  const d=document.createElement('div'); d.id='mao-drawer'; d.className='drawer';
  document.body.appendChild(s); document.body.appendChild(d);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && d.classList.contains('open')) closeMaoDrawer();
  });
}
function maoDetail(i){
  ensureMaoDrawer();
  maoDetailIdx=i; maoDetailEditing=false; maoDetailConfirmDel=false;
  renderMaoDrawer();
  document.getElementById('mao-drawer').classList.add('open');
  document.getElementById('mao-scrim').classList.add('open');
}
function closeMaoDrawer(){
  document.getElementById('mao-drawer')?.classList.remove('open');
  document.getElementById('mao-scrim')?.classList.remove('open');
  maoDetailIdx=-1; maoDetailEditing=false; maoDetailConfirmDel=false;
}
function renderMaoDrawer(){
  const v=MAO_VIETNAM[maoDetailIdx]; if(!v) return;
  const d=document.getElementById('mao-drawer');
  const n=String(maoDetailIdx+1).padStart(2,'0');
  const isAbs=v.firmeza==='ABSOLUTO';
  const dec=v.decision||v.titulo||'';
  const esc=t=>(t||'').replace(/"/g,'&quot;');

  const head = maoDetailEditing
    ? `<div class="dfield"><label class="form-label">Título — la línea roja</label>
         <input type="text" id="de-titulo" class="form-input" value="${esc(dec)}"></div>
       <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px">
         <div><label class="form-label">Área</label><input type="text" id="de-area" class="form-input" value="${esc(v.area)}"></div>
         <div><label class="form-label">Fecha de decisión</label><input type="text" id="de-fecha" class="form-input" value="${esc(v.fecha)}"></div>
       </div>
       <div style="margin-bottom:4px"><label class="form-label">Firmeza</label>
         <div style="display:flex;gap:20px;margin-top:6px">
           <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px"><input type="radio" name="de-firmeza" value="ABSOLUTO" ${isAbs?'checked':''}><span style="font-family:var(--f-mono);color:var(--accent)">ABSOLUTO</span></label>
           <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px"><input type="radio" name="de-firmeza" value="CONDICIONAL" ${isAbs?'':'checked'}><span style="font-family:var(--f-mono);color:var(--ink-soft)">CONDICIONAL</span></label>
         </div>
       </div>`
    : `<div style="font-size:19px;font-weight:600;color:var(--ink);line-height:1.3;margin-bottom:14px">${dec}</div>
       <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap">
         <span style="font-family:var(--f-mono);font-size:8px;letter-spacing:.12em;color:${isAbs?'var(--accent)':'var(--muted-2)'}">${v.firmeza}</span>
         <span class="chip on" style="font-size:8px;padding:2px 7px">${v.area}</span>
         <span style="font-family:var(--f-mono);font-size:8px;color:var(--muted-2)">${v.fecha}</span>
         <span style="font-family:var(--f-mono);font-size:9px;color:${v.veces>0?'var(--accent)':'var(--muted-2)'};margin-left:auto">${v.veces>0?`● ${v.veces} vez caído`:'○ limpio'}</span>
       </div>`;

  const body = VIETNAM_CAMPOS.map(([key,label,ph],k)=> maoDetailEditing
    ? `<div class="dfield"><label class="form-label">${label}</label>
         <textarea id="de-f${k}" class="form-input form-textarea" rows="3" placeholder="${ph}">${v[key]||''}</textarea></div>`
    : `<div class="dfield">
         <div class="dfield-label">▸ ${label}</div>
         ${v[key] ? `<div class="dfield-text">${v[key]}</div>`
                  : `<div class="dfield-empty">Sin registrar todavía</div>`}
       </div>`
  ).join('');

  const foot = maoDetailEditing
    ? `<button class="btn" onclick="maoCancelEdit()">Cancelar</button>
       <button class="btn accent" onclick="maoSaveDetail()">Guardar cambios</button>`
    : `<button class="btn" id="de-del" onclick="maoDeleteDetail()" style="${maoDetailConfirmDel?'color:var(--accent);border-color:var(--accent)':'margin-right:auto'}">${maoDetailConfirmDel?'¿Seguro? Eliminar':'Eliminar'}</button>
       ${maoDetailConfirmDel?'<button class="btn" onclick="maoCancelDelete()">Cancelar</button>':''}
       <button class="btn accent" onclick="maoEditDetail()">Editar</button>`;

  d.innerHTML=`
    <div class="drawer-head">
      <div style="display:flex;align-items:flex-start;gap:14px;margin-bottom:16px">
        <div class="drawer-n">${n}</div>
        <div style="font-family:var(--f-mono);font-size:9px;letter-spacing:.18em;color:var(--muted);text-transform:uppercase;padding-top:6px">${maoDetailEditing?'Editando entrada':'No te olvides de Vietnam'}</div>
        <button onclick="closeMaoDrawer()" aria-label="Cerrar" style="background:var(--surface-bright);border:none;box-shadow:var(--shadow-key);color:var(--ink);font-size:14px;cursor:pointer;padding:0;width:36px;height:36px;line-height:1;margin-left:auto">✕</button>
      </div>
      ${head}
    </div>
    <div class="drawer-body">${body}</div>
    <div class="drawer-foot">${foot}</div>`;
}
function maoEditDetail(){ maoDetailEditing=true; maoDetailConfirmDel=false; renderMaoDrawer(); setTimeout(()=>document.getElementById('de-titulo')?.focus(),50); }
function maoCancelEdit(){ maoDetailEditing=false; renderMaoDrawer(); }
function maoCancelDelete(){ maoDetailConfirmDel=false; renderMaoDrawer(); }
async function maoSaveDetail(){
  const v=MAO_VIETNAM[maoDetailIdx]; if(!v) return;
  const g=id=>document.getElementById(id)?.value?.trim()||'';
  const t=g('de-titulo');
  if(!t){ const i=document.getElementById('de-titulo'); if(i) i.style.borderColor='var(--accent)'; return; }
  v.decision=t; v.area=g('de-area'); v.fecha=g('de-fecha');
  v.firmeza=document.querySelector('input[name="de-firmeza"]:checked')?.value||v.firmeza;
  VIETNAM_CAMPOS.forEach(([key],k)=>{ v[key]=g('de-f'+k); });
  const { error }=await maoSave();
  if(error){ showToast('No se guardó: '+error); return; }
  maoDetailEditing=false; renderMaoDrawer();
  const keep=maoDetailIdx;
  go('compromisos'); setTimeout(()=>{ maoTab('vietnam'); maoDetailIdx=keep; },10);
  showToast('Cambios guardados');
}
async function maoDeleteDetail(){
  if(!maoDetailConfirmDel){ maoDetailConfirmDel=true; renderMaoDrawer(); return; }
  const v=MAO_VIETNAM[maoDetailIdx]; if(!v) return;
  const db=getDb();
  if(v._id && db){
    const { error }=await db.from('vietnam').delete().eq('id',v._id);
    if(error){ console.error('maoDeleteDetail:',error); showToast('No se pudo eliminar: '+error.message); return; }
  }
  MAO_VIETNAM.splice(maoDetailIdx,1);
  closeMaoDrawer();
  go('compromisos'); setTimeout(()=>maoTab('vietnam'),10);
  showToast('Entrada eliminada');
}
async function submitMaoEntry(){
  const tab=maoActiveTab;
  const titulo=document.getElementById('mf-titulo')?.value?.trim();
  const area=document.getElementById('mf-area')?.value?.trim();
  const ti=document.getElementById('mf-titulo'); const ai=document.getElementById('mf-area');
  if(ti) ti.style.borderColor=titulo?'':'var(--accent)';
  if(ai) ai.style.borderColor=area?'':'var(--accent)';
  if(!titulo||!area) return;
  if(tab==='vietnam'){
    const firmeza=document.querySelector('input[name="mf-firmeza"]:checked')?.value||'ABSOLUTO';
    const fecha=document.getElementById('mf-fecha')?.value?.trim()||String(new Date().getFullYear());
    const g=id=>document.getElementById(id)?.value?.trim()||'';
    MAO_VIETNAM.push({decision:titulo,area,firmeza,fecha,veces:0,
      que_paso:g('mf-quepaso'),por_que_termina:g('mf-termina'),
      por_que_caigo:g('mf-caigo'),que_costo:g('mf-costo')});
  } else {
    const desc=document.getElementById('mf-desc')?.value?.trim()||'';
    MAO_COMPROMISOS.push({titulo,area,desc});
  }
  const btn=document.getElementById('mao-guardar');
  if(btn){ btn.disabled=true; btn.textContent='Guardando…'; }
  const { error }=await maoSave();
  if(btn){ btn.disabled=false; btn.textContent='Guardar entrada'; }

  if(error){
    // Sacamos de memoria lo que no llegó a la base: la pantalla no debe mostrar
    // algo que no existe en Supabase.
    if(tab==='vietnam') MAO_VIETNAM=MAO_VIETNAM.filter(v=>v._id);
    else                MAO_COMPROMISOS=MAO_COMPROMISOS.filter(c=>c._id);
    showToast('No se guardó: '+error);
    return;
  }

  closeMaoModal();
  go('compromisos');
  setTimeout(()=>maoTab(tab),10);
  showToast('Guardado en la base');
}

/* ============================================================
   PAGE CONTENT
   ============================================================ */
const PAGES = {

  /* ---------------- HOY ---------------- */
  dashboard:()=>{
    const now=new Date(), h=now.getHours();
    const saludo = h<6?'Buenas noches':h<13?'Buenos días':h<20?'Buenas tardes':'Buenas noches';
    const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const fecha=`${String(now.getDate()).padStart(2,'0')}.${String(now.getMonth()+1).padStart(2,'0')}.${now.getFullYear()}`;
    const pend=RACHAS.filter(r=>!r.hoy).map(r=>r.label.toLowerCase());
    const lista=pend.length>1 ? pend.slice(0,-1).join(', ')+' y '+pend[pend.length-1] : pend[0];
    const hoyTxt=pend.length ? `Te ${pend.length>1?'faltan':'falta'} ${lista} para cerrar el día.` : 'Cerraste todas tus rachas de hoy.';
    const mejor=RACHAS.reduce((a,b)=>b.dias>a.dias?b:a);
    const esRecord=mejor.dias>=mejor.record;
    const ingles=Math.round(INGLES.reduce((s,e)=>s+e.nivel,0)/INGLES.length);
    const cursos=[['Inglés','Promedio de las cinco habilidades',ingles],
      ...INSTRUMENTOS.map(i=>[i.nombre,`${i.horasAno} de ${i.metaAno} h del año`,Math.round(i.horasAno/i.metaAno*100)])];
    const v=MAO_VIETNAM.slice(0,2);
    const negocios=[
      ['colegio','futuro','Corporación Futuro','Colegios · asistencia','92,1 %','ok','Al día'],
      ['cancha','bosquemar','C.D. Bosquemar','Ocupación de canchas','74 %','ok','Al día'],
      ['obra','construcc','Construcciones','Proyectos activos','4','wait','1 con atraso'],
    ];
    return `
    <section class="ry-greeting">
      ${ryMark(176,h)}
      <div class="ry-greeting-day"><span>${DIAS[now.getDay()]}</span>${RY_LED}<span>${fecha}</span></div>
      <h1 class="ry-ink">${saludo}, Gabriel.</h1>
      <p>${hoyTxt}</p>
      <span class="ry-note">Cifras de ejemplo · Compromisos sí es real</span>
    </section>

    <div class="ry-row">
      <section class="card featured stack" style="flex:2 1 520px">
        <div class="ry-head">${ryLabel('Patrimonio neto','finanzas','fin-pers')}${ryStatus(PATRIMONIO.delta,'ok')}</div>
        ${ryFig(PATRIMONIO.total,'xl')}
        ${ryLineChart(PATRIMONIO.serie, mesesAtras(12), 'Patrimonio neto de los últimos doce meses, al alza')}
        <div class="ry-minis">${ryMini('Ingresos del mes',PATRIMONIO.ingresos)}${ryMini('Gastos del mes',PATRIMONIO.gastos)}${ryMini('Ahorro',PATRIMONIO.ahorro,true)}</div>
      </section>
      <section class="card stack" style="flex:1 1 320px">
        ${ryLabel('Manos a la obra','personal','manos-obra')}
        <div style="display:flex;align-items:center;gap:20px">
          ${ryMedal(mejor.dias, esRecord?'Récord':'Racha')}
          <span class="ry-body" style="font-size:16px">días seguidos de ${mejor.label.toLowerCase()}. ${esRecord?'Llegaste a tu récord.':`Tu récord es ${mejor.record}.`}</span>
        </div>
        <div class="stack" style="gap:10px;border-top:1px solid var(--outline-variant);padding-top:14px">
          ${RACHAS.map(r=>ryDotRow(r.label,r.dias,14,r.hoy)).join('')}
        </div>
      </section>
    </div>

    ${rySec('Negocios',['negocios'])}
    <section class="ry-grid-3">
      ${negocios.map(n=>`<a class="card stack" href="#" onclick="go('${n[1]}');return false">
        <div class="ry-head" style="align-items:flex-start">${ryGlyph(n[0],96)}${ryStatus(n[6],n[5])}</div>
        <div><div class="ry-title">${n[2]}</div><div class="ry-small ry-muted">${ixOf(n[1])} · ${n[3]}</div></div>
        ${ryFig(n[4],'lg')}
      </a>`).join('')}
    </section>

    ${rySec('Aprender y crear',['aprendizaje','creativo'])}
    <div class="ry-row">
      <section class="card stack" style="flex:3 1 480px">
        ${ryLabel('Aprendizaje','aprendizaje')}
        <h2 class="ry-headline ry-ink">Lo que estás estudiando.</h2>
        <div>${cursos.map((c,i)=>`<div style="display:flex;align-items:center;gap:10px 18px;padding:12px 0;flex-wrap:wrap;${i?'border-top:1px solid var(--outline-variant)':''}">
          <div style="flex:1 1 180px"><div style="font-weight:500">${c[0]}</div><div class="ry-small ry-muted">${c[1]}</div></div>
          ${ryDotProgress(c[2])}${ryFig(c[2]+'%','sm',{mx:true,style:'width:48px;text-align:right;font-size:15px'})}
        </div>`).join('')}</div>
        <div class="ry-palabra"><span class="k">PALABRA DEL DÍA</span><span class="w">thorough</span><span class="p">/ˈθʌr.oʊ/ adj.</span><span class="s">Minucioso, hecho con cuidado y al detalle.</span></div>
      </section>
      <section class="card stack" style="flex:2 1 320px;justify-content:space-between">
        ${ryLabel('Cuaderno · poesía','creativo','cuaderno')}
        <figure style="margin:0"><blockquote class="quote" style="white-space:pre-line">Caminante, no hay camino,
se hace camino al andar.</blockquote><figcaption class="quote-by">Antonio Machado · Proverbios y cantares</figcaption></figure>
      </section>
    </div>

    ${rySec(ixOf('equipo')+' · Equipo e instrumentos',['creativo'],['Ver inventario →','equipo'])}
    <div class="ry-row">
      <div style="flex:2 1 560px">${ryProduct(eqItem(EQUIPO[0]))}</div>
      <div style="flex:1 1 260px">${ryProduct(EQUIPO[1])}</div>
    </div>

    ${rySec('Compromisos y legado',['legado'])}
    <div class="ry-row">
      <section class="card" style="flex:1 1 380px">
        <div class="ry-head" style="margin-bottom:10px">${ryLabel('No te olvides de Vietnam','legado','compromisos')}${ryFig(String(MAO_VIETNAM.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${v.length ? v.map((x,i)=>`<button type="button" class="ry-redline${i===0?' first':''}" onclick="maoDetail(${i})">
          <span class="ry-redline-n" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
          <span class="ry-redline-b"><span class="ry-redline-t">${x.decision||x.titulo||''}</span><span class="ry-redline-d">${[x.area,x.fecha].filter(Boolean).join(' · ')}</span></span>
          ${ryStatus(x.firmeza==='ABSOLUTO'?'Absoluto':'Condicional', x.firmeza==='ABSOLUTO'?'firme':'neutral')}
        </button>`).join('') : '<div class="dfield-empty">Sin registrar todavía</div>'}
      </section>
      <section class="card" style="flex:1 1 380px" role="list">
        <div class="ry-head" style="margin-bottom:10px">${ryLabel('Testamento','legado','testamento')}${ryFig(TESTAMENTO.filter(t=>t.hecho).length+'/'+TESTAMENTO.length,'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${TESTAMENTO.map(t=>ryCheck(t.parte,t.estado,t.tone,t.hecho)).join('')}
      </section>
    </div>`;
  },

  /* ---------------- FINANZAS PERSONALES ---------------- */
  'fin-pers':()=>`
  ${head('UNIDAD · PATRIMONIO','Finanzas Personales','Flujo, patrimonio neto, inversiones y presupuesto bajo control.',[btn('Importar cartola'),btn('+ Movimiento','accent')])}
  <div class="grid">
    ${kpi('PATRIMONIO NETO','$1.84B','4,2% mes','up','c-3')}
    ${kpi('LÍQUIDO','$92,4M','1,1%','up','c-3')}
    ${kpi('GASTO MES','$8,9M','6%','up','c-3')}
    ${kpi('AHORRO','41%','meta 35%','up','c-3')}

    <div class="card c-8"><div class="card-head">${clr('FLUJO · ÚLTIMOS 12 MESES','INGRESO vs GASTO')}</div>${spark([55,60,58,66,70,64,72,75,80,78,85,90])}<div class="metric-sub" style="margin-top:14px"><span class="delta up">▲ 18%</span> ingreso anual · superávit promedio $11,2M / mes</div></div>
    <div class="card c-4 row-2">${cl('ASIGNACIÓN','PORTAFOLIO')}<div class="donut" style="position:relative">${donut(58,'RENTA FIJA')}</div><div class="chips" style="margin-top:18px"><span class="chip on">Renta fija 58%</span><span class="chip on">Acciones 22%</span><span class="chip">Inmob. 14%</span><span class="chip">Cripto 6%</span></div></div>

    <div class="card c-8">${cl('MOVIMIENTOS RECIENTES','')}${table(['FECHA','CONCEPTO','CATEGORÍA','MONTO'],[
      ['07/06','Arriendo local comercial','Ingreso','<span class="pos">+$2.400.000</span>'],
      ['06/06','Mercado / supermercado','Hogar','-$340.500'],
      ['05/06','Dividendo fondo mutuo','Inversión','<span class="pos">+$612.000</span>'],
      ['04/06','Bencina + peajes','Transporte','-$98.200'],
      ['03/06','Cuota crédito hipotecario','Deuda','-$1.180.000'],
    ])}</div>
  </div>
  <div class="sec-title">PRESUPUESTO MENSUAL</div>
  <div class="grid">
    <div class="card c-6">${cl('CATEGORÍAS','JUNIO')}${prog('Hogar',68)}${prog('Transporte',42)}${prog('Educación hijos',80)}${prog('Ocio',55)}${prog('Salud',30)}</div>
    <div class="card c-6">${cl('METAS','2026')}${prog('Fondo de emergencia (6 meses)',88)}${prog('Pie segunda propiedad',54)}${prog('Aporte APV',73)}${prog('Viaje familiar',40)}</div>
  </div>`,

  /* ---------------- CORPORACIÓN FUTURO ---------------- */
  futuro:()=>`
  ${head('NEGOCIO · EDUCACIÓN','Corporación Futuro','Sostenedor de 2 colegios. Matrícula, asistencia, finanzas y SEP.',[btn('Ver colegios'),btn('Reporte mensual','accent')])}
  <div class="grid">
    ${kpi('MATRÍCULA TOTAL','1.482','3,4%','up','c-3')}${kpi('ASISTENCIA','92,1%','meta 90%','up','c-3')}${kpi('SUBVENCIÓN MES','$284,5M','2%','up','c-3')}${kpi('SIMCE PROM.','276','8 pts','up','c-3')}

    <div class="card c-6 row-2">${cl('COLEGIO I · LOS ÁNGELES','892 ALUMNOS')}${prog('Asistencia',93)}${prog('Matrícula vs capacidad',86)}${prog('Ejecución presupuesto SEP',71)}${prog('Convivencia escolar',88)}<div class="kpi-row" style="margin-top:18px"><div class="kpi"><div class="k-val">34</div><div class="k-lab">CURSOS</div></div><div class="kpi"><div class="k-val">68</div><div class="k-lab">DOCENTES</div></div><div class="kpi"><div class="k-val">A</div><div class="k-lab">CAT. DESEMP.</div></div></div></div>
    <div class="card c-6 row-2">${cl('COLEGIO II · CONCEPCIÓN','590 ALUMNOS')}${prog('Asistencia',91)}${prog('Matrícula vs capacidad',79)}${prog('Ejecución presupuesto SEP',64)}${prog('Convivencia escolar',82)}<div class="kpi-row" style="margin-top:18px"><div class="kpi"><div class="k-val">24</div><div class="k-lab">CURSOS</div></div><div class="kpi"><div class="k-val">49</div><div class="k-lab">DOCENTES</div></div><div class="kpi"><div class="k-val">B</div><div class="k-lab">CAT. DESEMP.</div></div></div></div>

    <div class="card c-8">${cl('FINANZAS CONSOLIDADAS','2026')}${table(['ÍTEM','PRESUPUESTO','EJECUTADO','SALDO'],[
      ['Subvención base','$2.840M','$1.190M','<span class="pos">$1.650M</span>'],
      ['Aporte SEP','$680M','$310M','<span class="pos">$370M</span>'],
      ['Remuneraciones','$1.920M','$880M','<span class="neg">$1.040M</span>'],
      ['Infraestructura','$420M','$190M','$230M'],
      ['Materiales y operación','$360M','$170M','$190M'],
    ])}</div>
    <div class="card c-4">${cl('ALERTAS','3')}<div class="list">${li('!','Renovar reconocimiento oficial','Colegio II · vence 30 días','a')}${li('!','Plan de mejoramiento PME','Entrega MINEDUC','w')}${li('✓','Auditoría SEP aprobada','Colegio I','g')}</div></div>
  </div>`,

  /* ---------------- BOSQUEMAR ---------------- */
  bosquemar:()=>`
  ${head('NEGOCIO · DEPORTE','Centro Deportivo Bosquemar','Socios, ocupación de canchas, ingresos y operación del recinto.',[btn('Reservas'),btn('+ Socio','accent')])}
  <div class="grid">
    ${kpi('SOCIOS ACTIVOS','1.146','28 mes','up','c-3')}${kpi('OCUPACIÓN','74%','5%','up','c-3')}${kpi('INGRESO MES','$48,2M','9%','up','c-3')}${kpi('RETENCIÓN','88%','meta 85%','up','c-3')}

    <div class="card c-8">${cl('OCUPACIÓN POR HORA','HOY')}${spark([20,28,35,30,45,60,72,68,55,80,92,88,70,50],10)}<div class="metric-sub" style="margin-top:14px">Peak 19:00–21:00 · 92% ocupación · 6 canchas activas</div></div>
    <div class="card c-4 row-2">${cl('DISCIPLINAS','TOP')}${prog('Pádel',92)}${prog('Tenis',71)}${prog('Fútbol 7',64)}${prog('Gimnasio',58)}${prog('Natación',44)}</div>

    <div class="card c-4">${cl('INGRESOS','DESGLOSE')}<div class="donut" style="position:relative">${donut(46,'MEMBRESÍAS')}</div></div>
    <div class="card c-4">${cl('CANCHAS','ESTADO')}<div class="chips"><span class="chip on">P1</span><span class="chip on">P2</span><span class="chip on">P3</span><span class="chip">P4 mant.</span><span class="chip on">T1</span><span class="chip on">T2</span><span class="chip on">F7</span></div><div class="kpi-row" style="margin-top:20px"><div class="kpi"><div class="k-val">7/8</div><div class="k-lab">OPERATIVAS</div></div><div class="kpi"><div class="k-val">312</div><div class="k-lab">RESERVAS/SEM</div></div></div></div>
    <div class="card c-4">${cl('PRÓXIMAS RESERVAS','HOY')}<div class="list">${li('18:00','Pádel P1 — M. González','2h · pagado','g')}${li('18:30','Tenis T2 — Liga interna','1h','a')}${li('19:00','Fútbol 7 — Empresa SC','1h · pagado','g')}${li('20:00','Pádel P3 — Clase grupal','1h','w')}</div></div>
  </div>`,

  /* ---------------- CONSTRUCCIONES ---------------- */
  construcc:()=>`
  ${head('NEGOCIO · OBRAS','Construcciones','Proyectos en ejecución, avance físico-financiero y presupuestos.',[btn('Gantt'),btn('+ Proyecto','accent')])}
  <div class="grid">
    ${kpi('PROYECTOS ACTIVOS','4','2 en obra','up','c-3')}${kpi('AVANCE PROM.','51%','6% mes','up','c-3')}${kpi('BACKLOG','$3,2B','contratado','up','c-3')}${kpi('MARGEN PROM.','18,4%','meta 17%','up','c-3')}

    <div class="card c-12">${cl('CARTERA DE PROYECTOS','')}${table(['PROYECTO','TIPO','AVANCE FÍSICO','PRESUPUESTO','ESTADO'],[
      ['Edificio Bosquemar','Residencial','78%','$1.420M','<span class="pos">En plazo</span>'],
      ['Pabellón Colegio II','Educacional','54%','$680M','<span class="pos">En plazo</span>'],
      ['Bodega industrial','Industrial','32%','$540M','<span class="neg">Atraso 8d</span>'],
      ['Remodelación gimnasio','Deportivo','40%','$310M','En plazo'],
    ])}</div>

    <div class="card c-6">${cl('AVANCE FÍSICO vs PROGRAMADO','EDIF. BOSQUEMAR')}${prog('Obra gruesa',95)}${prog('Terminaciones',62)}${prog('Instalaciones',71)}${prog('Urbanización',40)}</div>
    <div class="card c-6">${cl('CONTROL DE COSTOS','GLOBAL')}${spark([30,38,42,48,55,60,58,65,70,74,78,82])}<div class="metric-sub" style="margin-top:14px"><span class="delta up">▲</span> Costo real 96% de lo presupuestado · sin desviaciones críticas</div></div>

    <div class="card c-4">${cl('PROVEEDORES','PENDIENTES')}<div class="list">${li('','Hormigón Polpaico','OC #4821 · $42M','w')}${li('','Áridos del Sur','Por firmar','a')}${li('','Fierro y acero','Pagado','g')}</div></div>
    <div class="card c-4">${cl('SEGURIDAD','HSE')}<div class="kpi-row"><div class="kpi"><div class="k-val">142</div><div class="k-lab">DÍAS S/ACC.</div></div><div class="kpi"><div class="k-val">0</div><div class="k-lab">INCIDENTES</div></div><div class="kpi"><div class="k-val">100%</div><div class="k-lab">EPP</div></div></div></div>
    <div class="card c-4">${cl('PERSONAL EN OBRA','HOY')}<div class="metric sm">86</div><div class="metric-sub">trabajadores activos · 4 frentes</div>${spark([50,60,70,65,80,86,78])}</div>
  </div>`,

  /* ---------------- FINANZAS (corp) ---------------- */
  finanzas:()=>`
  ${head('NEGOCIO · CONSOLIDADO','Finanzas','Estados consolidados de todas las unidades de negocio. EBITDA, caja y deuda.',[btn('Exportar'),btn('Cierre mensual','accent')])}
  <div class="grid">
    ${kpi('INGRESOS YTD','$6,84B','11%','up','c-3')}${kpi('EBITDA','$1,52B','22,3% mg','up','c-3')}${kpi('CAJA','$412M','saludable','up','c-3')}${kpi('DEUDA / EBITDA','1,8x','desde 2,3x','up','c-3')}

    <div class="card c-8">${cl('INGRESO POR UNIDAD','YTD 2026')}${spark([70,85,60,40,55,30],-2)}<div class="chips" style="margin-top:16px"><span class="chip on">Corp. Futuro 41%</span><span class="chip on">Construcciones 28%</span><span class="chip on">Bosquemar 14%</span><span class="chip">Inmob. 11%</span><span class="chip">Otros 6%</span></div></div>
    <div class="card c-4 row-2">${cl('SALUD FINANCIERA','SCORE')}<div class="donut" style="position:relative">${donut(84,'GLOBAL')}</div><div class="kpi-row" style="margin-top:16px"><div class="kpi"><div class="k-val">2,4</div><div class="k-lab">LIQUIDEZ</div></div><div class="kpi"><div class="k-val">A-</div><div class="k-lab">RATING INT.</div></div></div></div>

    <div class="card c-8">${cl('ESTADO DE RESULTADOS CONSOLIDADO','')}${table(['CONCEPTO','MES','YTD','VAR. AÑO'],[
      ['Ingresos operacionales','$1.140M','$6.840M','<span class="pos">+11%</span>'],
      ['Costos directos','-$680M','-$4.080M','<span class="neg">+8%</span>'],
      ['Gastos administración','-$190M','-$1.140M','<span class="neg">+4%</span>'],
      ['EBITDA','$270M','$1.520M','<span class="pos">+19%</span>'],
      ['Resultado neto','$148M','$840M','<span class="pos">+22%</span>'],
    ])}</div>
    <div class="card c-4">${cl('VENCIMIENTOS','30 DÍAS')}<div class="list">${li('12/06','IVA + PPM','SII · $84M','a')}${li('20/06','Cuota leasing','Banco · $32M','w')}${li('28/06','Remuneraciones','Consolidado','')}</div></div>
  </div>`,

  /* ---------------- MIX / MASTERING ---------------- */
  mix:()=>`
  ${head('CREATIVO · AUDIO','Mix / Mastering','Gestiona tus proyectos de cliente y haz crecer tu oficio. Sesiones + base de conocimiento.',[btn('Plantillas'),btn('+ Sesión','accent')])}

  <div class="sec-title">GESTIÓN · PROYECTOS</div>
  <div class="grid">
    ${kpi('SESIONES ACTIVAS','6','3 en mezcla','up','c-3')}${kpi('ENTREGAS MES','11','4','up','c-3')}${kpi('LUFS OBJETIVO','-14','streaming','up','c-3')}${kpi('SATISFACCIÓN','4,9★','24 reviews','up','c-3')}

    <div class="card c-8">${cl('NIVEL · MASTER ACTUAL','TRACK 03')}${spark([40,55,62,70,58,75,80,72,85,90,84,78,88,92,86],13)}<div class="metric-sub" style="margin-top:14px">Peak -0,9 dBTP · Integrated -14,1 LUFS · DR 9 · listo para entrega</div></div>
    <div class="card c-4 row-2">${cl('CADENA DE SEÑAL','MASTER BUS')}<div class="list">${li('1','EQ corrección','Pultec emulación','g')}${li('2','Compresión bus','SSL · 2dB GR','g')}${li('3','Saturación','Tape · sutil','g')}${li('4','EQ tonal','Curva sonrisa','g')}${li('5','Limiter','True peak -1dB','a')}</div></div>

    <div class="card c-8">${cl('COLA DE TRABAJO','CLIENTES')}${table(['PROYECTO','CLIENTE','TIPO','ESTADO','ENTREGA'],[
      ['Single "Hikari"','Artista indie','Mastering','<span class="pos">Listo</span>','08/06'],
      ['EP 4 tracks','Sello local','Mix + Master','En mezcla','15/06'],
      ['Podcast ep.12','Productora','Edición + Master','Revisión','10/06'],
      ['Demo banda','Banda rock','Mix','Pendiente','22/06'],
    ])}</div>
  </div>

  <div class="sec-title">APRENDER · BASE DE CONOCIMIENTO</div>
  <div class="grid">
    <div class="card c-8">${cl('RUTA DE APRENDIZAJE','MASTERING PRO')}${prog('Fundamentos de loudness',88)}${prog('Cadena de mastering',72)}${prog('Mezcla en mono & balance tonal',64)}${prog('Saturación & color analógico',45)}${prog('Mastering para vinilo',20)}</div>
    <div class="card c-4">${cl('SIGUIENTE LECCIÓN','HOY')}<div class="list">${li('','Compresión multibanda','Técnica · 14 min','a')}${li('','Referencias A/B','Workflow · 8 min','w')}${li('','Stereo imaging','Teoría · 11 min','')}</div></div>

    ${art('FUNDAMENTOS','La cadena de mastering, paso a paso','El orden óptimo de EQ, compresión, saturación y limiting — y por qué cada eslabón importa para un master transparente.','12 min · GUÍA')}
    ${art('LOUDNESS','-14 LUFS: la verdad sobre el loudness','Cómo normalizan Spotify, Apple Music y YouTube, y cómo entregar sin perder pegada ni dinámica.','8 min · ARTÍCULO')}
    ${art('MEZCLA','Balance tonal: la curva de los grandes','Referencias, gestión de graves y por qué revisar siempre en mono cambia tus decisiones.','10 min · APUNTES')}
    ${art('TÉCNICA','Compresión paralela en el bus','Cuándo y cómo aplicarla para ganar pegada sin aplastar la dinámica natural.','6 min · TUTORIAL')}
    ${art('FLUJO','Plantilla de sesión que ahorra horas','Routing, buses y marcadores listos para empezar a mezclar al instante.','7 min · WORKFLOW')}
    ${art('OÍDO','Entrenamiento de oído para ingenieros','Ejercicios para reconocer frecuencias y afinar tus decisiones de EQ con el tiempo.','9 min · PRÁCTICA')}
  </div>`,

  /* ---------------- CREACIÓN MUSICAL ---------------- */
  musica:()=>`
  ${head('CREATIVO · COMPOSICIÓN','Creación Musical','Tu pipeline creativo: ideas, demos, producciones y lanzamientos.',[btn('Banco de ideas'),btn('+ Idea','accent')])}
  <div class="grid">
    ${kpi('IDEAS / LOOPS','37','banco','up','c-3')}${kpi('EN PRODUCCIÓN','5','tracks','up','c-3')}${kpi('LANZADOS 2026','3','singles','up','c-3')}${kpi('OYENTES/MES','12,4K','18%','up','c-3')}

    <div class="card c-6 row-2">${cl('PIPELINE CREATIVO','KANBAN')}<div class="sec-title" style="margin:4px 0 10px">IDEA</div><div class="chips"><span class="chip on">Loop synth Dm</span><span class="chip on">Beat 90bpm</span><span class="chip">Melodía piano</span></div><div class="sec-title" style="margin:16px 0 10px">DEMO</div><div class="chips"><span class="chip on">"Niebla"</span><span class="chip on">"Reflejo"</span></div><div class="sec-title" style="margin:16px 0 10px">PRODUCCIÓN</div><div class="chips"><span class="chip on">"Hikari"</span></div><div class="sec-title" style="margin:16px 0 10px">MASTER / LISTO</div><div class="chips"><span class="chip on">"Origen"</span></div></div>
    <div class="card c-6">${cl('PROGRESO · "HIKARI"','SINGLE')}${prog('Composición',100)}${prog('Arreglos',90)}${prog('Grabación',75)}${prog('Mezcla',55)}${prog('Master',20)}</div>
    <div class="card c-6">${cl('INSPIRACIÓN','SESIÓN')}<div class="kpi-row"><div class="kpi"><div class="k-val">128</div><div class="k-lab">BPM</div></div><div class="kpi"><div class="k-val">Dm</div><div class="k-lab">TONALIDAD</div></div><div class="kpi"><div class="k-val">4/4</div><div class="k-lab">COMPÁS</div></div></div><div class="metric-sub" style="margin-top:16px">Referencias: ambient · neoclásico · electrónica melódica</div></div>

    <div class="card c-12">${cl('LANZAMIENTOS','2026')}${table(['TRACK','FECHA','PLATAFORMAS','REPRODUCCIONES'],[
      ['Origen','12/02','Spotify · Apple · YT','<span class="pos">48.200</span>'],
      ['Reflejo','28/03','Spotify · Apple','21.500'],
      ['Niebla','15/05','Todas','12.800'],
      ['Hikari','— prog.','—','—'],
    ])}</div>
  </div>

  <div class="sec-title">APRENDER · COMPOSICIÓN & PRODUCCIÓN</div>
  <div class="grid">
    <div class="card c-8">${cl('RUTA DE APRENDIZAJE','PRODUCTOR')}${prog('Teoría musical aplicada',76)}${prog('Arreglos & orquestación',58)}${prog('Sound design (síntesis)',64)}${prog('Estructura de canción',70)}${prog('Sampling & resampling',40)}</div>
    <div class="card c-4">${cl('SIGUIENTE LECCIÓN','HOY')}<div class="list">${li('','Progresiones que emocionan','Armonía · 12 min','a')}${li('','Diseñar un bajo analógico','Síntesis · 15 min','w')}${li('','Automatización con intención','Producción · 9 min','')}</div></div>
    ${art('ARMONÍA','Progresiones que conmueven y por qué','Cómo el préstamo modal y las dominantes secundarias crean tensión y emoción en tus tracks.','11 min · GUÍA')}
    ${art('SÍNTESIS','Sound design: del oscilador al patch','Osciladores, filtros y envolventes para crear tus propios sonidos desde cero.','14 min · TUTORIAL')}
    ${art('ARREGLO','La regla del contraste en el arreglo','Mantén el interés sección a sección con energía, densidad y registro.','8 min · APUNTES')}
    ${art('RITMO','Groove: el secreto está en el timing','Swing, microtiming y velocity para que tus beats respiren.','7 min · ARTÍCULO')}
    ${art('MÉTODO','Cómo terminar canciones y no abandonarlas','Un sistema simple para llevar ideas de loop a track terminado.','9 min · MÉTODO')}
    ${art('MEZCLA','Pre-mezcla: decisiones que facilitan todo','Ganancia, paneo y referencia desde el primer día de producción.','6 min · WORKFLOW')}
  </div>`,

  /* ---------------- CONTENIDO ---------------- */
  contenido:()=>`
  ${head('CREATIVO · MEDIA','Creación de Contenido','Calendario editorial, performance por plataforma y pipeline de producción.',[btn('Calendario'),btn('+ Pieza','accent')])}
  <div class="grid">
    ${kpi('SEGUIDORES','86,2K','2,1K','up','c-3')}${kpi('PUBLICADO MES','18','piezas','up','c-3')}${kpi('ALCANCE','420K','24%','up','c-3')}${kpi('ENGAGEMENT','6,8%','0,9pp','up','c-3')}

    <div class="card c-8">${cl('ALCANCE · 30 DÍAS','TODAS LAS PLATAFORMAS')}${spark([40,52,48,60,72,68,80,75,88,92,85,96,90,100],13)}<div class="metric-sub" style="margin-top:14px">Mejor día: 96K · video "Estrategia de vida" viralizó</div></div>
    <div class="card c-4 row-2">${cl('POR PLATAFORMA','SEGUIDORES')}${prog('Instagram',74)}${prog('YouTube',58)}${prog('TikTok',81)}${prog('X / Twitter',32)}${prog('LinkedIn',45)}</div>

    <div class="card c-4">${cl('PIPELINE','ESTADO')}<div class="list">${li('1','Guion video filosofía','Idea','a')}${li('2','Reel estudio musical','Grabado','w')}${li('3','Carrusel finanzas','Edición','w')}${li('4','Short Bosquemar','Listo','g')}</div></div>
    <div class="card c-8">${cl('CALENDARIO EDITORIAL','PRÓX. 7 DÍAS')}${table(['DÍA','PIEZA','FORMATO','PLATAFORMA'],[
      ['Lun','Detrás del estudio','Reel','Instagram'],
      ['Mié','¿Cómo pienso una estrategia?','Video','YouTube'],
      ['Vie','3 hábitos financieros','Carrusel','Instagram'],
      ['Sáb','Día en Bosquemar','Short','TikTok'],
    ])}</div>
  </div>`,

  /* ---------------- APRENDER INGLÉS ---------------- */
  ingles:()=>`
  ${head('APRENDIZAJE · IDIOMA','Aprender Inglés','Camino a la fluidez: nivel, vocabulario, práctica diaria y plan de estudio.',[btn('Flashcards'),btn('Práctica diaria','accent')])}
  <div class="grid">
    ${kpi('NIVEL · CEFR','B2','rumbo a C1','up','c-3')}${kpi('RACHA','34d','récord','up','c-3')}${kpi('VOCABULARIO','2.480','palabras','up','c-3')}${kpi('HORAS/SEM','6,5','1,2','up','c-3')}

    <div class="card c-6 row-2">${cl('HABILIDADES','CEFR')}${prog('Listening',78)}${prog('Speaking',62)}${prog('Reading',86)}${prog('Writing',70)}${prog('Grammar',75)}${prog('Vocabulary',82)}</div>
    <div class="card c-6">${cl('PRÁCTICA · 30 DÍAS','MIN/DÍA')}${spark([30,42,38,50,46,60,55,48,65,70,62,75,68,80,72,85],15)}<div class="metric-sub" style="margin-top:14px">Promedio 56 min/día · mejor racha del trimestre</div></div>
    <div class="card c-6">${cl('CONSTANCIA','HÁBITO')}<div style="margin:4px 0 14px">${heat(60)}</div><div class="kpi-row"><div class="kpi"><div class="k-val">34</div><div class="k-lab">RACHA</div></div><div class="kpi"><div class="k-val">96%</div><div class="k-lab">CONSTANCIA</div></div><div class="kpi"><div class="k-val">128</div><div class="k-lab">LECCIONES</div></div></div></div>

    <div class="card c-8">${cl('VOCABULARIO RECIENTE','')}${table(['PALABRA','SIGNIFICADO','EJEMPLO','DOMINIO'],[
      ['Leverage','Apalancar / influencia','"Leverage your skills"','<span class="pos">Alto</span>'],
      ['Thorough','Minucioso','"A thorough review"','Medio'],
      ['Endeavor','Esfuerzo / empresa','"A new endeavor"','Medio'],
      ['Resilient','Resiliente','"A resilient system"','<span class="pos">Alto</span>'],
      ['Compelling','Convincente','"A compelling story"','Bajo'],
    ])}</div>
    <div class="card c-4">${cl('HOY','PLAN')}<div class="list">${li('','Lección 129 — Conditionals','Gramática','a')}${li('','15 flashcards','Vocabulario','w')}${li('','Shadowing 10 min','Speaking','w')}${li('','Podcast en inglés','Listening','')}</div></div>

    <div class="card c-12">${cl('PLAN DE ESTUDIO','RUMBO A C1')}${prog('Módulo: Advanced Grammar',64)}${prog('Módulo: Business English',48)}${prog('Módulo: Pronunciation',72)}${prog('Módulo: Idioms & Phrasal Verbs',40)}</div>
  </div>

  <div class="sec-title">APRENDER · RECURSOS & LECTURA</div>
  <div class="grid">
    ${art('GRAMÁTICA','Conditionals sin dolor: los 4 tipos','Zero, first, second y third conditional con ejemplos reales del día a día.','9 min · GUÍA')}
    ${art('VOCABULARIO','Phrasal verbs que sí se usan','Los 30 phrasal verbs más frecuentes en conversación y trabajo.','8 min · LISTA')}
    ${art('BUSINESS','Inglés para reuniones y correos','Frases listas para sonar profesional y claro en contextos de negocio.','10 min · ARTÍCULO')}
    ${art('PRONUNCIACIÓN','Los sonidos que el español no tiene','TH, schwa y vocales largas/cortas: cómo entrenarlos.','7 min · TUTORIAL')}
    ${art('LISTENING','Entender inglés a velocidad real','Conexiones, reducciones y shadowing para destrabar el oído.','9 min · MÉTODO')}
    ${art('HÁBITO','30 minutos al día que sí funcionan','Una rutina simple y sostenible para avanzar de B2 a C1.','6 min · APUNTES')}
  </div>`,

  /* ---------------- INTÉRPRETE (overview) ---------------- */
  interprete:()=>`
  ${head('APRENDIZAJE · MÚSICA','Intérprete','Tu faceta de músico ejecutante. Bajo, piano y guitarra: técnica, repertorio y práctica.',[btn('Metrónomo'),btn('+ Sesión','accent')])}
  <div class="grid">
    ${kpi('HORAS TOTAL','570','acumuladas','up','c-3')}${kpi('INSTRUMENTOS','3','activos','up','c-3')}${kpi('REPERTORIO','28','piezas','up','c-3')}${kpi('RACHA GLOBAL','15d','récord','up','c-3')}

    <div class="card c-4">${cl('BAJO','4 AÑOS')}${prog('Dominio general',68)}<div class="metric-sub">Foco: slap & walking bass</div><div class="chips" style="margin-top:14px"><span class="chip on">9 canciones</span><span class="chip">5,0 h/sem</span></div></div>
    <div class="card c-4">${cl('PIANO','3 AÑOS')}${prog('Dominio general',60)}<div class="metric-sub">Foco: voicings de jazz</div><div class="chips" style="margin-top:14px"><span class="chip on">7 canciones</span><span class="chip">6,0 h/sem</span></div></div>
    <div class="card c-4">${cl('GUITARRA','5 AÑOS')}${prog('Dominio general',72)}<div class="metric-sub">Foco: fingerpicking & solos</div><div class="chips" style="margin-top:14px"><span class="chip on">12 canciones</span><span class="chip">4,5 h/sem</span></div></div>

    <div class="card c-4">${cl('DISTRIBUCIÓN','PRÁCTICA')}<div class="donut" style="position:relative">${donut(40,'GUITARRA')}</div><div class="chips" style="margin-top:16px"><span class="chip on">Guitarra 40%</span><span class="chip on">Piano 34%</span><span class="chip">Bajo 26%</span></div></div>
    <div class="card c-8">${cl('REPERTORIO EN CURSO','TODOS')}${table(['PIEZA','INSTRUMENTO','ESTADO'],[
      ['Teen Town','Bajo','Estudio'],
      ['Clair de Lune','Piano','En progreso'],
      ['Hotel California (solo)','Guitarra','Por aprender'],
      ['Autumn Leaves','Piano','Estudio'],
      ['Hysteria','Bajo','En progreso'],
    ])}</div>
  </div>

  <div class="sec-title">APRENDER · MUSICALIDAD</div>
  <div class="grid">
    <div class="card c-8">${cl('RUTA DE APRENDIZAJE','MÚSICO INTEGRAL')}${prog('Teoría musical',72)}${prog('Lectura & ritmo',60)}${prog('Entrenamiento auditivo',54)}${prog('Improvisación',48)}${prog('Armonía funcional',66)}</div>
    <div class="card c-4">${cl('SIGUIENTE LECCIÓN','HOY')}<div class="list">${li('','Círculo de quintas en la práctica','Teoría · 10 min','a')}${li('','Subdivisión rítmica','Ritmo · 8 min','w')}${li('','Reconocer intervalos','Oído · 12 min','')}</div></div>
    ${art('TEORÍA','El círculo de quintas para tocar','Deja de memorizar: entiende tonalidades, relativas y modulación de un vistazo.','10 min · GUÍA')}
    ${art('OÍDO','Entrenamiento auditivo para músicos','Intervalos, acordes y progresiones: cómo desarrollar oído relativo.','12 min · PRÁCTICA')}
    ${art('RITMO','Subdivisión: la base de todo groove','Internaliza corcheas, tresillos y síncopas con el metrónomo.','8 min · TUTORIAL')}
    ${art('IMPRO','Primeros pasos en la improvisación','Escalas, motivos y cómo construir frases con sentido.','9 min · ARTÍCULO')}
    ${art('MÉTODO','Practicar mejor, no más horas','Práctica deliberada: bloques, tempo lento y repetición consciente.','7 min · MÉTODO')}
    ${art('ARMONÍA','Funciones armónicas: tónica, subdom. y dom.','Por qué los acordes "quieren" moverse y cómo usarlo al tocar.','11 min · APUNTES')}
  </div>`,

  /* ---------------- INSTRUMENTOS ---------------- */
  bajo:()=>instrPage({ up:'BAJO', title:'Bajo', desc:'Walking bass, slap, grooves y repertorio. Tu instrumento de groove.',
    level:'Inter.', levelSub:'4 años', hours:'5,0', songs:'9', streak:'12d', totalH:'180',
    tech:[['Walking bass',72],['Slap & pop',55],['Escalas mayores/menores',80],['Grooves & pocket',76],['Lectura',48],['Improvisación',60]],
    spark:[30,45,40,60,55,70,65,80,72,85,60,90,78,88],
    practiceNote:'Foco semanal: slap y walking bass sobre ii–V–I',
    rep:[['Come Together','The Beatles','<span class="pos">Dominada</span>'],['Another One Bites the Dust','Queen','<span class="pos">Dominada</span>'],['Hysteria','Muse','En progreso'],['Teen Town','Jaco Pastorius','Estudio'],['Good Times','Chic','Por aprender']],
    goals:[['Tocar Teen Town a tempo','meta: 30 días','a'],['Internalizar modo dórico','escalas','w'],['Grabar línea para single propio','creación','']] }),

  piano:()=>instrPage({ up:'PIANO', title:'Piano', desc:'Voicings, lectura, improvisación y repertorio clásico. Tu instrumento armónico.',
    level:'Inter.', levelSub:'3 años', hours:'6,0', songs:'7', streak:'9d', totalH:'150',
    tech:[['Escalas & arpegios',74],['Acordes & voicings',68],['Lectura partitura',58],['Independencia de manos',64],['Improvisación jazz',45],['Repertorio clásico',52]],
    spark:[40,50,45,55,65,60,72,68,80,75,85,70,82,90],
    practiceNote:'Foco semanal: voicings de jazz y lectura a primera vista',
    rep:[['Clair de Lune','Debussy','En progreso'],['Gymnopédie No.1','Satie','<span class="pos">Dominada</span>'],['River Flows in You','Yiruma','<span class="pos">Dominada</span>'],['Autumn Leaves','Jazz Standard','Estudio'],['Nocturne Op.9','Chopin','Por aprender']],
    goals:[['Improvisar sobre blues en F','jazz','a'],['Lectura a primera vista nivel 4','meta','w'],['Componer progresión para track','creación','']] }),

  guitarra:()=>instrPage({ up:'GUITARRA', title:'Guitarra', desc:'Acordes, fingerpicking, escalas y solos. Tu instrumento más versátil.',
    level:'Inter.', levelSub:'5 años', hours:'4,5', songs:'12', streak:'15d', totalH:'240',
    tech:[['Acordes abiertos & cejilla',86],['Escalas pentatónicas',78],['Fingerpicking',64],['Solos & bending',58],['Ritmos & strumming',82],['Teoría aplicada',60]],
    spark:[50,55,60,52,68,72,65,78,74,82,70,88,80,85],
    practiceNote:'Foco semanal: fingerpicking Travis y solos pentatónicos',
    rep:[['Wonderwall','Oasis','<span class="pos">Dominada</span>'],['Tears in Heaven','Eric Clapton','En progreso'],['Stairway to Heaven','Led Zeppelin','Estudio'],['Blackbird','The Beatles','En progreso'],['Hotel California (solo)','Eagles','Por aprender']],
    goals:[['Solo de Hotel California','meta: 45 días','a'],['Dominar fingerpicking Travis','técnica','w'],['Grabar guitarra para contenido','creación','']] }),

  /* ---------------- FILOSOFÍA / TEOLOGÍA ---------------- */
  filosofia:()=>`
  ${head('MENTE · CONOCIMIENTO','Filosofía / Teología','Tu biblioteca viva: lecturas, notas, citas y mapas de ideas. El cerebro de Ryuzaki.',[btn('Notas (Zettelkasten)'),btn('+ Cita','accent')])}
  <div class="grid">
    ${kpi('LIBROS 2026','14','leídos','up','c-3')}${kpi('NOTAS','312','vinculadas','up','c-3')}${kpi('RACHA LECTURA','21d','récord','up','c-3')}${kpi('HORAS/SEM','9,5','deep read','up','c-3')}

    <div class="card c-12">${cl('REFLEXIÓN ACTUAL','GUARDADO EN MENTE')}<div class="quote">“La fe y la razón son como las dos alas con las cuales el espíritu humano se eleva hacia la contemplación de la verdad.”<div class="quote-by">— JUAN PABLO II · FIDES ET RATIO</div></div></div>

    <div class="card c-6 row-2">${cl('LEYENDO AHORA','BIBLIOTECA')}<div class="list">${li('','Summa Theologiae','Tomás de Aquino · 64%','a')}${li('','El ser y la nada','Sartre · 30%','w')}${li('','Confesiones','San Agustín · pausado','')}${li('','Meditaciones','Marco Aurelio · 88%','g')}</div><div class="sec-title" style="margin-top:22px">PRÓXIMOS</div><div class="chips"><span class="chip">Crítica de la razón pura</span><span class="chip">Ortodoxia · Chesterton</span><span class="chip">Ética · Spinoza</span></div></div>
    <div class="card c-6 row-2">${cl('MAPA DE TEMAS','CONEXIONES')}<div style="margin:6px 0 16px">${heat(80)}</div><div class="chips"><span class="chip on">Metafísica</span><span class="chip on">Ética</span><span class="chip on">Teología natural</span><span class="chip">Existencialismo</span><span class="chip">Estoicismo</span><span class="chip on">Epistemología</span><span class="chip">Patrística</span><span class="chip">Escolástica</span></div><div class="kpi-row" style="margin-top:22px"><div class="kpi"><div class="k-val">312</div><div class="k-lab">NOTAS</div></div><div class="kpi"><div class="k-val">847</div><div class="k-lab">ENLACES</div></div><div class="kpi"><div class="k-val">28</div><div class="k-lab">TEMAS</div></div></div></div>

    <div class="card c-12">${cl('CITAS DESTACADAS','COLECCIÓN')}${table(['CITA','AUTOR','OBRA','TEMA'],[
      ['"Pienso, luego existo"','Descartes','Discurso del método','Epistemología'],
      ['"El hombre está condenado a ser libre"','Sartre','El existencialismo es un humanismo','Existencialismo'],
      ['"Nuestro corazón está inquieto hasta que descanse en Ti"','San Agustín','Confesiones','Teología'],
      ['"Lo que no me mata me fortalece"','Nietzsche','Crepúsculo de los ídolos','Ética'],
    ])}</div>
  </div>`,

  /* ---------------- MANOS A LA OBRA · indicadores de vida ---------------- */
  'manos-obra':()=>{
    const c = CUERPO;
    const pasosPct = Math.min(100, Math.round(c.pasosHoy/c.pasosMeta*100));
    const horasMusicaAno = INSTRUMENTOS.reduce((s,i)=>s+i.horasAno,0);
    const enRacha = RACHAS.filter(r=>r.dias>0).length;
    const hechoHoy = RACHAS.filter(r=>r.hoy).length;

    return `
      ${head('PRINCIPAL · CONSTANCIA','Manos a la obra','Lo que haces, no lo que dices que vas a hacer. Los números que no admiten discusión.',[])}

      <div class="sec-title">RACHAS ACTIVAS</div>
      <div class="grid" style="margin-bottom:var(--gap)">
        ${RACHAS.map(rachaCard).join('')}
      </div>

      <div class="grid" style="margin-bottom:var(--gap)">
        <div class="card c-4">
          ${cl('HOY','PROGRESO DEL DÍA')}
          <div class="metric sm">${hechoHoy}<span style="font-size:18px;color:var(--muted-2)">/${RACHAS.length}</span></div>
          <div class="metric-sub">hábitos cumplidos · ${enRacha} rachas vivas</div>
          <div style="margin-top:16px">
            ${RACHAS.map(r=>chk(r.label.charAt(0)+r.label.slice(1).toLowerCase(), r.hoy, r.hoy?'✓':'—')).join('')}
          </div>
        </div>
        <div class="card c-8">
          ${cl('MAPA DE CONSTANCIA','ÚLTIMOS 120 DÍAS')}
          <div style="margin:8px 0 18px">${heat(120)}</div>
          <div class="kpi-row">
            ${RACHAS.map(r=>`<div class="kpi"><div class="k-val" style="font-size:20px">${r.dias}</div><div class="k-lab">${r.label}</div></div>`).join('')}
          </div>
        </div>
      </div>

      <div class="sec-title">CUERPO · MOVIMIENTO</div>
      <div class="grid" style="margin-bottom:var(--gap)">
        <div class="card c-4">
          ${cl('PASOS HOY', `META ${c.pasosMeta.toLocaleString('es-CL')}`)}
          <div class="metric sm" style="color:${pasosPct>=100?'var(--good)':'var(--ink)'}">${c.pasosHoy.toLocaleString('es-CL')}</div>
          <div class="metric-sub">${pasosPct}% de la meta diaria</div>
          ${spark(c.pasosSemana.map(p=>Math.round(p/140)), 6)}
        </div>
        <div class="card c-4">
          ${cl('SEMANA','PROMEDIO')}
          <div class="kpi-row" style="margin-top:6px">
            <div class="kpi"><div class="k-val">${Math.round(c.pasosSemana.reduce((a,b)=>a+b,0)/7/100)/10}k</div><div class="k-lab">PASOS/DÍA</div></div>
            <div class="kpi"><div class="k-val">${c.kmSemana}</div><div class="k-lab">KM</div></div>
          </div>
          ${prog('Días sobre la meta', Math.round(c.pasosSemana.filter(p=>p>=c.pasosMeta).length/7*100))}
        </div>
        <div class="card c-4">
          ${cl('RECUPERACIÓN','OURA')}
          <div class="kpi-row" style="margin-top:6px">
            <div class="kpi"><div class="k-val" style="color:var(--good)">${c.readiness}</div><div class="k-lab">READINESS</div></div>
            <div class="kpi"><div class="k-val">${c.suenoH}h</div><div class="k-lab">SUEÑO</div></div>
            <div class="kpi"><div class="k-val">${c.hrv}</div><div class="k-lab">HRV</div></div>
          </div>
          <div class="metric-sub" style="margin-top:14px;font-family:var(--f-mono);font-size:9px;letter-spacing:.1em;color:var(--muted-2)">○ SIN CONECTAR · APPLE HEALTH + OURA</div>
        </div>
      </div>

      <div class="sec-title">MÚSICA · HORAS AL INSTRUMENTO</div>
      <div class="grid" style="margin-bottom:var(--gap)">
        ${INSTRUMENTOS.map(i=>`
          <div class="card c-4">
            ${cl(i.nombre.toUpperCase(), `RACHA ${i.racha}D`)}
            <div style="display:flex;align-items:baseline;gap:6px;margin:6px 0 2px">
              <span class="metric sm" style="margin:0">${i.horasAno}</span>
              <span style="font-family:var(--f-mono);font-size:12px;color:var(--muted-2)">h en 2026</span>
            </div>
            <div class="metric-sub">${i.horasTotal} h acumuladas históricas</div>
            <div style="margin-top:16px">${prog(`Meta ${i.metaAno}h del año`, Math.round(i.horasAno/i.metaAno*100))}</div>
            <div class="kpi-row" style="margin-top:6px">
              <div class="kpi"><div class="k-val">${i.diasMes}</div><div class="k-lab">DÍAS/MES</div></div>
              <div class="kpi"><div class="k-val">${Math.round(i.horasMes/i.diasMes*10)/10}</div><div class="k-lab">H POR SESIÓN</div></div>
            </div>
          </div>`).join('')}
        <div class="card c-4">
          ${cl('REPARTO','HORAS 2026')}
          <div class="donut" style="position:relative">${donut(Math.round(INSTRUMENTOS[0].horasAno/horasMusicaAno*100),'GUITARRA')}</div>
          <div class="chips" style="margin-top:16px">
            ${INSTRUMENTOS.map(i=>`<span class="chip on">${i.nombre} ${i.horasAno}h</span>`).join('')}
          </div>
        </div>
        <div class="card c-8">
          ${cl('TOTAL MÚSICA','ACUMULADO')}
          <div class="kpi-row">
            <div class="kpi"><div class="k-val">${horasMusicaAno}</div><div class="k-lab">HORAS 2026</div></div>
            <div class="kpi"><div class="k-val">${INSTRUMENTOS.reduce((s,i)=>s+i.horasTotal,0)}</div><div class="k-lab">HORAS TOTALES</div></div>
            <div class="kpi"><div class="k-val">${INSTRUMENTOS.reduce((s,i)=>s+i.diasMes,0)}</div><div class="k-lab">SESIONES/MES</div></div>
            <div class="kpi"><div class="k-val">${Math.round(horasMusicaAno/33*10)/10}</div><div class="k-lab">H/SEMANA</div></div>
          </div>
          <div style="margin:18px 0 0">${heat(90)}</div>
        </div>
      </div>

      <div class="sec-title">INGLÉS · POR HABILIDAD</div>
      <div class="grid" style="margin-bottom:var(--gap)">
        <div class="card c-8">
          ${cl('DESGLOSE','LAS CINCO')}
          ${INGLES.map(e=>`
            <div style="display:flex;align-items:center;gap:14px;padding:11px 0;border-top:1px solid var(--line)">
              <span style="font-size:13px;color:var(--ink);width:88px;flex:none">${e.skill}</span>
              <span style="font-family:var(--f-mono);font-size:9px;color:${e.racha>=21?'var(--good)':e.racha>=7?'var(--warn)':'var(--muted-2)'};width:44px;flex:none">${e.racha}d</span>
              <div style="flex:1">${prog('', e.nivel)}</div>
              <span style="font-family:var(--f-mono);font-size:9px;color:var(--muted-2);width:66px;text-align:right;flex:none">${e.minSem} min/sem</span>
            </div>`).join('')}
        </div>
        <div class="card c-4">
          ${cl('LA MÁS FLOJA','ATENCIÓN')}
          <div class="metric sm" style="color:var(--accent)">${INGLES.slice().sort((a,b)=>a.nivel-b.nivel)[0].skill}</div>
          <div class="metric-sub">${INGLES.slice().sort((a,b)=>a.nivel-b.nivel)[0].nivel}% · la que arrastra el promedio</div>
          <div class="kpi-row" style="margin-top:20px">
            <div class="kpi"><div class="k-val">${Math.round(INGLES.reduce((s,e)=>s+e.nivel,0)/INGLES.length)}%</div><div class="k-lab">PROMEDIO</div></div>
            <div class="kpi"><div class="k-val">${Math.round(INGLES.reduce((s,e)=>s+e.minSem,0)/60*10)/10}h</div><div class="k-lab">POR SEMANA</div></div>
          </div>
        </div>
      </div>

      <div class="sec-title">CONTENIDO</div>
      <div class="grid">
        ${kpi('RACHA CREACIÓN',`${CONTENIDO.racha}d`,'días seguidos creando','up','c-3')}
        ${kpi('DÍAS ESTE MES',`${CONTENIDO.diasMes}`,'con algo producido','up','c-3')}
        ${kpi('PIEZAS DEL MES',`${CONTENIDO.piezasMes}`,`${CONTENIDO.publicadas} publicadas`,'up','c-3')}
        ${kpi('EN BORRADOR',`${CONTENIDO.borradores}`,'esperando terminar','down','c-3')}
      </div>
    `;
  },

  /* ---------------- COMPROMISOS · Vietnam + compromisos ---------------- */
  compromisos:()=>{
    maoActiveTab = 'vietnam';
    const vietnam     = MAO_VIETNAM;
    const compromisos = MAO_COMPROMISOS;

    const totalVeces = vietnam.reduce((s,v)=>s+v.veces,0);
    const absolutos  = vietnam.filter(v=>v.firmeza==='ABSOLUTO').length;
    const vList = vietnam.map((v,i)=>vietnamRow(v,i,true)).join('');
    const cCards = compromisos.map(c=>`<div class="card c-4">
      ${cl(c.titulo.toUpperCase(), c.area)}
      <p style="font-size:13px;line-height:1.65;color:var(--muted);font-weight:300;margin-top:6px;">${c.desc}</p>
    </div>`).join('');

    return `
      ${head('PRINCIPAL · LÍMITES','Compromisos','Las líneas rojas que ya cruzaste una vez, y lo que decidiste sostener. Para no volver a discutirlo contigo mismo.',['<button class="btn accent" onclick="openMaoModal()">+ Agregar</button>'])}

      <div class="ptabs">
        <div class="ptab active" data-tab="vietnam" onclick="maoTab('vietnam')">No te olvides de Vietnam</div>
        <div class="ptab" data-tab="compromisos" onclick="maoTab('compromisos')">Compromisos</div>
      </div>

      <div id="mao-vietnam" class="mao-panel">
        <div class="grid" style="margin-bottom:var(--gap)">
          <div class="card c-12">${cl('REGISTRO · LECCIONES APRENDIDAS A FUERZA DE GOLPES','')}
            <div class="kpi-row">
              <div class="kpi"><div class="k-val">${vietnam.length}</div><div class="k-lab">ENTRADAS</div></div>
              <div class="kpi"><div class="k-val">${absolutos}</div><div class="k-lab">ABSOLUTOS</div></div>
              <div class="kpi"><div class="k-val">${vietnam.length-absolutos}</div><div class="k-lab">CONDICIONALES</div></div>
              <div class="kpi"><div class="k-val" style="color:${totalVeces>0?'var(--accent)':'var(--ink)'}">${totalVeces}</div><div class="k-lab">VECES CAÍDO</div></div>
            </div>
          </div>
        </div>
        <div class="grid">
          <div class="card c-12">
            ${cl('EL REGISTRO COMPLETO','CLIC PARA ABRIR')}
            ${vList}
          </div>
        </div>
      </div>

      <div id="mao-compromisos" class="mao-panel" style="display:none">
        <div class="grid" style="margin-bottom:var(--gap)">
          <div class="card c-12">
            ${cl('LO QUE SOSTENGO', `${compromisos.length} ACTIVOS`)}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">${areaSummaryChips(compromisos)}</div>
          </div>
        </div>
        <div class="grid">${cCards}</div>
      </div>
    `;
  },

  /* ---------------- CUADERNO ---------------- */
  cuaderno:()=>`
  ${head('Creativo','Cuaderno','Poemas, letras de canciones y artículos.',[btn('+ Escribir','accent')])}
  <section class="card featured" style="padding:48px 30px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:22px">
    ${ryLabel('Lectura del día','creativo')}
    <figure style="margin:0;max-width:640px"><blockquote class="quote" style="white-space:pre-line">Caminante, son tus huellas
el camino y nada más;
caminante, no hay camino,
se hace camino al andar.</blockquote><figcaption class="quote-by" style="justify-content:center">Antonio Machado · Proverbios y cantares, XXIX</figcaption></figure>
  </section>
  <div class="ry-row" style="margin-top:var(--gap)">
    <section class="card" style="flex:1 1 340px">
      <div class="ry-head" style="margin-bottom:10px">${ryLabel('Tus textos','creativo')}${ryFig('0','sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
      ${[['pluma','[Título de tu poema]'],['nota','[Título de una letra]']].map(t=>`<div style="padding:16px 0;border-top:1px solid var(--outline-variant);display:flex;align-items:center;gap:14px">${ryGlyph(t[0],44)}<div style="flex:1;min-width:0"><div style="font-weight:500">${t[1]}</div><div class="ry-small ry-muted">Sin registrar todavía</div></div>${ryStatus('Borrador')}</div>`).join('')}
    </section>
    <article class="card stack" style="flex:2 1 520px;gap:18px">
      <div class="ry-head">${ryLabel('Filosofía · artículo','aprendizaje','filosofia')}${ryStatus('Ejemplo')}</div>
      <h2 class="ry-headline ry-ink">Lo que depende de mí.</h2>
      <div class="ry-small ry-muted">Notas sobre los estoicos · 2 min de lectura</div>
      <p class="ry-body">Los estoicos partían por una separación simple: hay cosas que dependen de uno y cosas que no. El juicio, la intención y el esfuerzo son propios; el resultado, la opinión ajena y la suerte, no.</p>
      <p class="ry-body">Ordenar la vida desde ahí cambia la pregunta: ya no es qué me va a pasar, sino qué hago yo con lo que pasa.</p>
    </article>
  </div>`,

  /* ---------------- EQUIPO ---------------- */
  equipo:()=>{
    const reg=EQUIPO.filter(e=>!e.nombre.startsWith('[')).length;
    return `
    ${head('Creativo','Equipo e instrumentos','Todo lo que tienes, con sus detalles.',[btn('Exportar'),btn('+ Agregar equipo','accent')])}
    <div class="ry-minis" style="margin-bottom:var(--gap)">${ryMini('Registrados',String(reg))}${ryMini('Por registrar',String(EQUIPO.length-reg))}${ryMini('Valor total','[—]')}</div>
    <div style="margin-bottom:var(--gap)">${ryProduct({...eqItem(EQUIPO[0]),featured:true})}</div>
    <section class="ry-grid-3">${EQUIPO.slice(1).map(e=>ryProduct(e)).join('')}</section>
    ${rySec('Inventario',['creativo'])}
    <section class="card"><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Equipo</th><th>Categoría</th><th class="num">Año</th><th class="num">Valor</th></tr></thead>
      <tbody>${EQUIPO.map(e=>`<tr><td>${e.nombre}</td><td>${e.categoria}</td><td class="num">${e.anio&&e.anio.startsWith('[')?e.anio:'[—]'}</td><td class="num">${e.valor||'[—]'}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>${EQUIPO.length} equipos</td><td></td><td></td><td class="num">[—]</td></tr></tfoot>
    </table></div></section>`;
  },

  /* ---------------- TESTAMENTO ---------------- */
  testamento:()=>`
  ${head('Legado','Testamento','Lo que dejas ordenado, para tu familia.',[btn('Descargar borrador')])}
  <div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',40)}<span>Esto es tu borrador y tu lista de pendientes. No reemplaza al abogado ni al notario: la revisión con ellos es el último paso.</span></div>
  <div class="ry-row">
    <section class="card" style="flex:1 1 340px" role="list">
      <div class="ry-head" style="margin-bottom:10px">${ryLabel('Partes','legado')}${ryFig(TESTAMENTO.filter(t=>t.hecho).length+'/'+TESTAMENTO.length,'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
      ${TESTAMENTO.map(t=>ryCheck(t.parte,t.estado,t.tone,t.hecho)).join('')}
    </section>
    <section class="card featured stack" style="flex:2 1 520px">
      ${ryLabel('Herederos y bienes','legado','testamento')}
      <h2 class="ry-headline ry-ink">Quién recibe qué.</h2>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <div style="flex:2 1 240px"><label class="form-label" for="ts-bien">Bien</label><input id="ts-bien" class="form-input" placeholder="Ej. Participación en una propiedad"></div>
        <div style="flex:1 1 180px"><label class="form-label" for="ts-quien">Para quién</label><input id="ts-quien" class="form-input" placeholder="Nombre del heredero"></div>
      </div>
      <div><label class="form-label" for="ts-instr">Instrucciones</label><textarea id="ts-instr" class="form-input form-textarea" placeholder="Qué quieres que pase con este bien y por qué."></textarea></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;align-items:center"><span class="ry-small ry-muted" style="margin-right:auto">Todavía no se guarda: falta crear su tabla en la base.</span>${btn('+ Otro bien')}</div>
    </section>
  </div>
  <section class="card stack" style="margin-top:var(--gap)">
    ${ryLabel('Cuentas y claves de acceso','legado')}
    <p class="ry-body">Las claves no se guardan aquí. Anota dónde están (por ejemplo, en tu gestor de contraseñas) y quién podrá abrirlas el día que haga falta.</p>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Cuenta</th><th>Dónde está la clave</th><th>Quién puede abrirla</th></tr></thead>
      <tbody><tr><td>[Banco]</td><td>[Gestor de contraseñas]</td><td>[Nombre]</td></tr><tr><td>[Correo]</td><td>[Gestor de contraseñas]</td><td>[Nombre]</td></tr></tbody>
      <tfoot><tr><td>2 por definir</td><td></td><td></td></tr></tfoot>
    </table></div>
  </section>`,

  /* ---------------- CONFIGURACIÓN ---------------- */
  configuracion:()=>`
    ${head('Sistema','Configuración','Tu cuenta, tu acceso con Touch ID y cómo se ve Ryuzaki.',[])}
    <div class="grid">
      <div class="card c-4">${cl('MODO','INTERFAZ')}<div class="metric sm">Claro</div><div class="metric-sub">Único modo, desde el 25.11.2026</div></div>
      <div class="card c-4">${cl('VERSIÓN','BUILD')}<div class="metric sm">${RYU_VERSION}</div><div class="metric-sub">Publicada el ${RYU_FECHA}</div></div>
      <div class="card c-4">${cl('IDIOMA','LOCALE')}<div class="metric sm">ES</div><div class="metric-sub">Español · Chile</div></div>
    </div>
    <div class="sec-title">SESIÓN</div>
    <div class="grid">
      <div class="card c-6">
        ${cl('CUENTA','SESIÓN ACTIVA')}
        <div id="cfg-correo" class="metric-sub" style="margin-bottom:16px">—</div>
        <button class="btn" onclick="authSalir()">Cerrar sesión</button>
      </div>
      <div class="card c-6">
        ${cl('TOUCH ID','ESTE DISPOSITIVO')}
        <p style="font-size:14px;line-height:1.6;color:var(--ink-soft);font-weight:300;margin:6px 0 16px">
          ${hayPasskeys()
            ? 'Registra tu huella para entrar sin escribir la contraseña. Queda guardada en este equipo y nunca sale de él.'
            : 'Este navegador no soporta Touch ID. Prueba en Safari o Chrome sobre https.'}
        </p>
        <button class="btn accent" id="cfg-pk-btn" onclick="registrarPasskey()" ${hayPasskeys()?'':'disabled'}>Registrar este dispositivo</button>
      </div>
    </div>
  `,
};

/* ============================================================
   NAV + ROUTING
   ============================================================ */
function findNav(id){ for(const n of NAV){ if(n.id===id) return n; if(n.children) for(const c of n.children) if(c.id===id) return c; } return null; }

function buildNav(){
  const nav = $('#nav'); let lastGroup=null;
  NAV.forEach((n)=>{
    if(n.group && n.group!==lastGroup){
      nav.appendChild(el(`<div class="nav-sep"><i style="background:${AREA[n.area]||AREA.sistema}"></i>${n.group}</div>`));
      lastGroup=n.group;
    }
    const hasKids = n.children && n.children.length;
    const item = el(`<div class="nav-item ${hasKids?'has-kids':''}" data-nav="${n.id}" role="link" tabindex="0"><span class="ni-ix">${NAV_META[n.id].ix}</span><span class="ni-label">${n.label}</span>${hasKids?'<span class="ni-caret">▸</span>':''}</div>`);
    nav.appendChild(item);
    let wrap=null;
    if(hasKids){
      wrap = el(`<div class="nav-children"></div>`);
      n.children.forEach(c=>{
        const ci = el(`<div class="nav-item child" data-nav="${c.id}" role="link" tabindex="0"><span class="ni-dash">—</span><span class="ni-label">${c.label}</span></div>`);
        ci.addEventListener('click',e=>{ e.stopPropagation(); go(c.id); });
        ci.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); e.stopPropagation(); go(c.id); } });
        wrap.appendChild(ci);
      });
      nav.appendChild(wrap);
    }
    item.addEventListener('click',()=>{ go(n.id); if(hasKids && wrap){ item.classList.toggle('open'); wrap.classList.toggle('open'); setTimeout(navFade,320); } });
    item.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); item.click(); } });
  });
}

/* El menú avisa con un degradado cuando queda más arriba o abajo */
function navFade(){
  const n=$('#nav'); if(!n) return;
  n.classList.toggle('mas-arriba', n.scrollTop>2);
  n.classList.toggle('mas-abajo', n.scrollTop+n.clientHeight < n.scrollHeight-2);
}

function go(id){
  const page = PAGES[id]; if(!page) return;
  currentPage = id;
  const m = NAV_META[id]||{};
  document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.nav===id));
  /* si la sección vive dentro de un grupo (Intérprete), ese grupo se abre */
  document.querySelectorAll('.nav-children').forEach(w=>{ if(w.querySelector('.nav-item.active')){ w.classList.add('open'); w.previousElementSibling?.classList.add('open'); } });
  setTimeout(navFade,320);
  $('#crumb-section').innerHTML = `<b>${m.ix||''}</b> · ${m.label||id}`;
  const view = $('#view');
  view.innerHTML = `<div class="view-in fade" style="--area:${AREA[m.area]||AREA.sistema}">${page()}</div>`;
  view.scrollTop = 0;
  if(window.innerWidth<=820) $('.sidebar').classList.remove('open');
  if(id==='configuracion'){
    getDb()?.auth.getUser().then(({data})=>{
      const c=document.getElementById('cfg-correo');
      if(c) c.textContent = data?.user?.email || 'sin sesión';
    }).catch(()=>{});
  }
}


/* ---------- mobile menu ---------- */
$('#menu-toggle').addEventListener('click',()=> $('.sidebar').classList.toggle('open'));
document.addEventListener('click',e=>{ if(window.innerWidth<=820 && !e.target.closest('.sidebar') && !e.target.closest('#menu-toggle')) $('.sidebar').classList.remove('open'); });

/* ============================================================
   LIVE BITS
   ============================================================ */
function clock(){
  const now = new Date();
  const days=['DOM','LUN','MAR','MIÉ','JUE','VIE','SÁB'];
  const months=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  $('#ro-clock').textContent = now.toLocaleTimeString('es-CL',{hour12:false});
  $('#ro-date').textContent = `${days[now.getDay()]} ${now.getDate()} ${months[now.getMonth()]}`;
}
function ticker(){
  const items = [
    ['CLP/USD','$945,30','dn','-0,8%'],['UF','$38.402','up','+0,1%'],['IPSA','6.842','up','+1,2%'],
    ['BTC','$68.420','up','+2,4%'],['COBRE','$4,28/lb','dn','-0,3%'],['EBITDA YTD','$1,52B','up','+19%'],
    ['MATRÍCULA','1.482','up','+3,4%'],['SOCIOS','1.146','up','+28'],['OBRAS','4 activas','',''],
    ['INGLÉS','B2','up',''],['OYENTES','12,4K','up','+18%'],['RACHA','34 días','up',''],
  ];
  const html = items.map(([l,v,d,c])=>`<span>${l} <b>${v}</b> ${c?`<span class="${d}">${c}</span>`:''}</span>`).join('');
  $('#ticker').innerHTML = html+html;
}

/* ============================================================
   BOOT
   ============================================================ */
function typeWord(){
  const t=$('#boot-type'); if(!t) return; const w='RYUZAKI'; let i=0;
  const iv=setInterval(()=>{ t.textContent=w.slice(0,++i); if(i>=w.length) clearInterval(iv); },115);
}
function boot(){
  const fill = $('#boot-fill'), status=$('#boot-status');
  const steps = ['Iniciando sistema…','Cargando módulos…','Sincronizando datos…','Ryuzaki en línea'];
  typeWord();
  let p=0, si=0;
  const t = setInterval(()=>{
    p += Math.random()*18+8; if(p>100)p=100;
    fill.style.width = p+'%';
    const ns = Math.min(steps.length-1, Math.floor(p/26));
    if(ns!==si){ si=ns; status.textContent=steps[si]; }
    if(p>=100){ clearInterval(t); setTimeout(()=>$('#boot').classList.add('done'),450); }
  },240);
}

/* ============================================================
   INIT
   ============================================================ */
/* Con un index.html viejo en caché estas piezas pueden no existir: nunca botar la app por eso */
{ const v=$('#ro-ver'), f=$('#ro-ver-fecha');
  if(v) v.textContent = RYU_VERSION;
  if(f) f.textContent = RYU_FECHA.slice(0,5)+' '+RYU_FECHA.slice(11); }
buildNav();
$('#nav').addEventListener('scroll', navFade, { passive:true });
window.addEventListener('resize', navFade);
go('dashboard');
arrancarSesion(); // muestra la pantalla de acceso o entra si hay sesión
document.querySelector('.logo').addEventListener('click',()=>go('dashboard'));
$('#settings-btn').addEventListener('click',()=>go('configuracion'));
$('#logout-btn').addEventListener('click',authSalir);
boot();
clock(); setInterval(clock,1000);
ticker();
