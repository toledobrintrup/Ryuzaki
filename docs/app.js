/* ============================================================
   RYUZAKI — app.js  (prototype / preview)
   ============================================================ */

/* ============================================================
   LA PLANTA · siete habitaciones
   01 Hoy (la nota de Watari) · 02 La U · 03 Inglés · 04 Los L · 05 Salud · 06 Legado · 07 Guarida
   Las secciones antiguas siguen vivas dentro de una habitación (OCULTAS):
   se llega a ellas desde su L o su facultad, no desde el menú.
   ============================================================ */

/* Los L: cada versión de ti con su obra.
   acervo = lo que ya existe (dato tuyo) · paso = sugerencia de Watari, se cambia contigo
   propuesta = nombre que sugirió Watari y falta que confirmes */
const LS = [
  { id:'l-compositor', nombre:'L-Compositor', grupo:'Crear', glyph:'nota', escena:true,
    mision:'Componer y arreglar: que lo que suena en tu cabeza quede escrito y grabado.',
    acervo:[['Piezas de piano guardadas','≈ 70'],['Arreglos de coro para la iglesia','≈ 20']],
    obras:['Pieza terminada','Arreglo','Grabación'],
    paso:'Catalogar las piezas guardadas: nombre, año y en qué estado está cada una.',
    tablero:['Taller de composición','musica'] },
  { id:'l-pianista', nombre:'L-Pianista', grupo:'Crear', glyph:'teclado',
    mision:'Tocar lo tuyo y lo que amas, hasta poder grabarlo.',
    acervo:[['Piano clásico y popular','4 años'],['También tocas','Bajo, guitarra y teclados']],
    obras:['Pieza grabada','Repertorio de memoria'],
    paso:'Elegir tres piezas, tuyas o ajenas, para tener siempre en los dedos.',
    tablero:['Práctica de piano','piano'] },
  { id:'l-productor', nombre:'L-Productor', grupo:'Crear', glyph:'perilla', propuesta:true,
    mision:'Grabar, mezclar y masterizar en tu propio estudio.',
    acervo:[['Estudio de grabación','Propio']],
    obras:['Mezcla','Máster'],
    paso:'Registrar el equipo del estudio en la Guarida, pieza por pieza.',
    tablero:['Mix y mastering','mix'] },
  { id:'l-radiocrea', nombre:'L-Radio Crea', grupo:'Crear', glyph:'micro', escena:true,
    mision:'Hablar de la Biblia, la Iglesia y la esencia de la religión, con profundidad y entretenimiento.',
    acervo:[['Temporada en curso','T4'],['Canal','YouTube · @RadioCrea']],
    obras:['Episodio','Corto'],
    paso:'Llevar a la próxima grabación una chispa de la U.',
    enlace:['Abrir el canal','https://www.youtube.com/@RadioCrea'],
    tablero:['Contenido','contenido'] },
  { id:'l-filosofo', nombre:'L-Filósofo', grupo:'Pensar', glyph:'libro', escena:true,
    mision:'Pensar a fondo y dejarlo escrito o dicho.',
    acervo:[['De cabecera','Aquino, Agustín, Juan Pablo II'],['Corrientes','Existencialismo y estoicismo']],
    obras:['Ensayo','Episodio','Clase'],
    paso:'Armar la U antes de decidir el magíster de la UAI. Las becas cierran el 18.12.',
    tablero:['Licenciatura en Filosofía','lic-fil'] },
  { id:'l-teologo', nombre:'L-Teólogo', grupo:'Pensar', glyph:'cruz',
    mision:'Estudiar la fe con rigor y llevarla a Radio Crea.',
    acervo:[],
    obras:['Ensayo','Episodio'],
    paso:'Anotar el tema teológico que más vuelve en tus conversaciones.',
    tablero:['Licenciatura en Filosofía','lic-fil'] },
  { id:'l-matematico', nombre:'L-Matemático', grupo:'Pensar', glyph:'pi',
    mision:'Aprender matemáticas a fondo, desde los fundamentos.',
    acervo:[],
    obras:['Módulo aprobado','Demostración escrita'],
    paso:'Decidir si la U basta o si tomas el módulo MST124 de la Open University.',
    tablero:['Licenciatura en Matemáticas con Física','lic-mat'] },
  { id:'l-escritor', nombre:'L-Escritor', grupo:'Pensar', glyph:'pluma', propuesta:true,
    mision:'Escribir lo que piensas y lo que sientes: artículos, poemas y letras.',
    acervo:[],
    obras:['Artículo','Poema','Letra'],
    paso:'Convertir una chispa en tu primer artículo.',
    tablero:['Cuaderno','cuaderno'] },
  { id:'l-sostenedor', nombre:'L-Sostenedor', grupo:'Negocios', glyph:'colegio', propuesta:true,
    mision:'Sostener los dos colegios de la Corporación Futuro.',
    acervo:[['Colegios','2']],
    obras:['Año escolar cerrado','Proyecto educativo'],
    paso:'Definir contigo qué es un buen año para los colegios.',
    tablero:['Corporación Futuro','futuro'] },
  { id:'l-bosquemar', nombre:'L-Bosquemar', grupo:'Negocios', glyph:'cancha', escena:true, propuesta:true,
    mision:'El centro deportivo: pádel, tenis, fútbol y sus socios.',
    acervo:[['Canchas techadas en obra','3 de 40 × 20 m']],
    obras:['Cancha inaugurada','Temporada'],
    paso:'Seguir la obra de las tres canchas techadas.',
    tablero:['C.D. Bosquemar','bosquemar'] },
  { id:'l-constructor', nombre:'L-Constructor', grupo:'Negocios', glyph:'obra', propuesta:true,
    mision:'Proyectos inmobiliarios y obras.',
    acervo:[],
    obras:['Obra entregada','Proyecto aprobado'],
    paso:'Definir contigo qué proyectos entran aquí.',
    tablero:['Construcciones','construcc'] },
  { id:'l-inversionista', nombre:'L-Inversionista', grupo:'Negocios', glyph:'grafico', propuesta:true,
    mision:'Tu patrimonio y el de tus negocios, bajo control.',
    acervo:[],
    obras:['Inversión hecha','Meta de patrimonio'],
    paso:'Conectar tus cifras reales: hoy el tablero es un ejemplo.',
    tablero:['Finanzas personales','fin-pers'], tablero2:['Finanzas de negocios','finanzas'] },
];
const L_GRUPOS = [['Crear','ele'],['Pensar','ele'],['Negocios','negocios']];

/* las facultades de la U */
const FACULTADES = [
  { id:'filosofia',   nombre:'Filosofía',              glyph:'libro', ruta:'lic-fil',
    lineas:'Licenciatura en cinco Partes, pluralista y laica: Grecia, China e India desde el comienzo; Aquino y Kant a fondo; América Latina y África' },
  { id:'idiomas',     nombre:'Idiomas',                glyph:'habla', ruta:'ingles',
    lineas:'Inglés, con su propia habitación: teoría, ejercicios, lectura, voz y canciones' },
  { id:'musica',      nombre:'Música',                 glyph:'nota',  ruta:'lic-mus',
    lineas:'Licenciatura en cinco Partes con el piano de base: clásico, popular y jazz; armonía, contrapunto, composición y los sabores del mundo',
    desc:'La música se estudia de por vida. Estas cátedras no se aprueban: se profundizan.',
    ramos:['Armonía tonal','Armonía moderna','Contrapunto','Composición','Arreglo','Instrumentos: piano, bajo y guitarra'],
    ls:['l-compositor','l-pianista','l-productor'], practica:['Práctica de instrumentos','interprete'] },
  { id:'matematicas', nombre:'Matemáticas',            glyph:'pi',    ruta:'lic-mat',
    lineas:'Licenciatura en cinco Partes con la columna del Tripos de Cambridge: análisis, álgebra, geometría y física teórica', desc:'A fondo, desde los fundamentos. De aquí sale L-Matemático.' },
  { id:'historia',    nombre:'Historia y Geopolítica', glyph:'globo', ruta:'historia',
    lineas:'Historia, geopolítica y economía', desc:'Historia y geopolítica, sin apuro. La economía también vive aquí, porque se cruza con la geopolítica.' },
];

/* convenios: programas de afuera que la U podría usar. Fechas revisadas el 28.11.2026 */
const CONVENIOS = [
  { id:'uai', inst:'Universidad Adolfo Ibáñez', prog:'Magíster en Filosofía Contemporánea', fac:'filosofia',
    fechas:[['Cierre de becas','2026-12-18'],['Inicio de clases','2027-03-23']],
    nota:'Programa completo de magíster.' },
  { id:'ou', inst:'The Open University · Reino Unido', prog:'MST124 · Essential Mathematics 1', fac:'matematicas',
    fechas:[['Cierre de inscripción','2027-01-12'],['Inicio','2027-01-30']],
    nota:'Se puede tomar como módulo suelto, sin entrar al grado completo (BSc Mathematics, Q31). Precio en Inglaterra: £2.044; desde Chile hay que revisarlo en la página del módulo.' },
];
/* fechas del mundo: no son cercos tuyos, son plazos de afuera. Watari solo avisa */
const FECHAS_MUNDO = [
  { iso:'2026-12-18', txt:n=> n===0 ? 'Hoy cierran las becas de la UAI. Su regla: primero la U, después la matrícula.'
                                    : `${n===1?'Falta 1 día':`Faltan ${n} días`} para que cierren las becas de la UAI. Su regla: primero la U, después la matrícula.` },
  { iso:'2027-01-12', txt:n=> n===0 ? 'Hoy cierra la inscripción del MST124 de la Open University, si la U lo pide.'
                                    : `${n===1?'Falta 1 día':`Faltan ${n} días`} para inscribirse en el MST124 de la Open University, si la U lo pide.` },
];

/* el menú: seis habitaciones. Solo la habitación en que estás muestra sus piezas */
const ROOMS = [
  { id:'dashboard', label:'Hoy',     area:'hoy' },
  { id:'u',         label:'La U',    area:'u', kids:[
      { id:'chispas',    label:'Chispas' },
      { id:'facultades', label:'Facultades' },
      { id:'convenios',  label:'Convenios' },
  ]},
  { id:'ingles',    label:'Inglés',  area:'ingles', kids:[
      { id:'in-sesion',    label:'Sesión del día' },
      { id:'in-grama',     label:'Gramática' },
      { id:'in-vocab',     label:'Vocabulario' },
      { id:'in-lee',       label:'Lectura' },
      { id:'in-canciones', label:'Canciones' },
      { id:'in-pronun',    label:'Pronunciación' },
      { id:'in-escucha',   label:'Escucha' },
      { id:'in-escribe',   label:'Escritura' },
      { id:'in-rachas',    label:'Rachas' },
  ]},
  { id:'ele',       label:'Los L',   area:'ele', kids:
      L_GRUPOS.flatMap(([g,a])=>[{ sub:g, area:a }, ...LS.filter(l=>l.grupo===g).map(l=>({ id:l.id, label:l.nombre }))]) },
  { id:'salud',     label:'Salud',   area:'salud', kids:[
      { id:'manos-obra', label:'Mediciones' },
  ]},
  { id:'legado',    label:'Legado',  area:'legado', kids:[
      { id:'compromisos', label:'Compromisos' },
      { id:'testamento',  label:'Testamento' },
  ]},
  { id:'guarida',   label:'Guarida', area:'guarida', kids:[
      { id:'equipo',     label:'Equipo' },
      { id:'biblioteca', label:'Biblioteca' },
      { id:'discos',     label:'Discos' },
  ]},
];
/* secciones que no van en el menú: viven dentro de su pieza (parent) */
const OCULTAS = {
  filosofia:    { parent:'facultades',      label:'Filosofía' },
  'fac-musica': { parent:'facultades',      label:'Música' },
  interprete:   { parent:'facultades',      label:'Música · Práctica' },
  bajo:         { parent:'facultades',      label:'Música · Bajo' },
  piano:        { parent:'facultades',      label:'Música · Piano' },
  guitarra:     { parent:'facultades',      label:'Música · Guitarra' },
  matematicas:  { parent:'facultades',      label:'Matemáticas' },
  historia:     { parent:'facultades',      label:'Historia y Geopolítica' },
  musica:       { parent:'l-compositor',    label:'Taller' },
  mix:          { parent:'l-productor',     label:'Mix y mastering' },
  contenido:    { parent:'l-radiocrea',     label:'Contenido' },
  cuaderno:     { parent:'l-escritor',      label:'Cuaderno' },
  futuro:       { parent:'l-sostenedor',    label:'Corporación Futuro' },
  bosquemar:    { parent:'l-bosquemar',     label:'C.D. Bosquemar' },
  construcc:    { parent:'l-constructor',   label:'Construcciones' },
  'fin-pers':   { parent:'l-inversionista', label:'Finanzas personales' },
  finanzas:     { parent:'l-inversionista', label:'Finanzas de negocios' },
  'lic-mat':    { parent:'facultades',      label:'Licenciatura en Matemáticas con Física' },
  'lic-fil':    { parent:'facultades',      label:'Licenciatura en Filosofía' },
  'lic-mus':    { parent:'facultades',      label:'Licenciatura en Música' },
  ramo:         { parent:'facultades',      label:'Ramo' },
  configuracion:{ label:'Configuración', area:'sistema' },
};
/* tableros que todavía muestran cifras de ejemplo: llevan aviso arriba */
const EJEMPLO = new Set(['fin-pers','finanzas','futuro','bosquemar','construcc','musica','mix','contenido',
  'interprete','bajo','piano','guitarra','filosofia','manos-obra']);

/* color de cada habitación (ver styles.css). Los demás son de las secciones antiguas */
const AREA = {
  hoy:'var(--led)', u:'var(--area-aprendizaje)', ingles:'var(--area-ingles)', ele:'var(--area-creativo)', salud:'var(--area-finanzas)',
  legado:'var(--rojo)', guarida:'var(--area-personal)',
  finanzas:'var(--area-finanzas)', personal:'var(--area-personal)', negocios:'var(--area-negocios)',
  creativo:'var(--area-creativo)', aprendizaje:'var(--area-aprendizaje)', sistema:'var(--ink-faint)',
};
/* índice de cada sección: número de su habitación, nombre, color, habitación y miga de pan */
const NAV_META = {};
(function(){
  ROOMS.forEach((r,i)=>{
    const ix=String(i+1).padStart(2,'0');
    NAV_META[r.id]={ ix, label:r.label, area:r.area, room:r.id, crumb:r.label };
    let area=r.area;
    (r.kids||[]).forEach(k=>{
      if(k.sub){ area=k.area||r.area; return; }
      NAV_META[k.id]={ ix, label:k.label, area, room:r.id, crumb:r.label+' · '+k.label };
    });
  });
  Object.entries(OCULTAS).forEach(([id,o])=>{
    const p=NAV_META[o.parent]||{};
    NAV_META[id]={ ix:p.ix||'', label:o.label, area:o.area||p.area||'sistema', room:p.room||null,
                   parent:o.parent, crumb:(p.crumb?p.crumb+' · ':'')+o.label };
  });
})();

/* Marcador de versión · lo sube solo el hook de pre-commit (scripts/bump-version.sh) */
const RYU_VERSION = 'V48';
/* Fecha y hora del commit · también la estampa el hook (scripts/bump-version.sh) */
const RYU_FECHA = '03.12.2026 11:00';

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
  /* las seis habitaciones y los L */
  L:      ['...........','...#.......','...#.......','...#.......','...#.......','...#....r..','...#####r..','...........','...........'],
  chispa: ['.....#.....','.#...#...#.','..#..#..#..','....###....','####.r.####','....###....','..#..#..#..','.#...#...#.','.....#.....'],
  corazon:['.###...###.','#####.#####','###########','#####r#####','.#########.','..#######..','...#####...','....###....','.....#.....'],
  guarida:['.....#.....','...#####...','.#########.','..#.....#..','..#..r..#..','..#.....#..','..#.###.#..','..#.#.#.#..','###########'],
  disco:  ['...#####...','.##.....##.','.#..###..#.','#..#...#..#','#..#.r.#..#','#..#...#..#','.#..###..#.','.##.....##.','...#####...'],
  micro:  ['....###....','...#####...','...##r##...','...#####...','.#..###..#.','..#.....#..','...#####...','.....#.....','...#####...'],
  teclado:['...........','###########','#.##.###.##','#.##.###.##','#.##.###.##','#.#.#.#.#.#','#.#.#.#r#.#','#.#.#.#.#.#','###########'],
  perilla:['.#...#...#.','.#...#..###','.#...#...#.','###..#...#.','.#...#...#.','.#..#r#..#.','.#...#...#.','.#...#...#.','.#...#...#.'],
  grafico:['#..........','#........r.','#.......#..','#...#..#...','#..#.#.#...','#.#...#....','##.........','#..........','###########'],
  cruz:   ['.....#.....','.....#.....','..###r###..','.....#.....','.....#.....','.....#.....','.....#.....','.....#.....','...#####...'],
  pi:     ['...........','.#########.','...#...#...','...#...#...','...#...#...','...#...#...','...#...#...','..#....##r.','...........'],
  globo:  ['...#####...','..#..#..#..','.#...#...#.','.#########.','.#..r#...#.','.#########.','.#...#...#.','..#..#..#..','...#####...'],
  habla:  ['###########','#.........#','#.##.###..#','#.........#','#.###.##r.#','#.........#','###########','..##.......','.#.........'],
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
/* tus horas de oro: de 23:00 a 04:00. Van en ámbar en el anillo */
const HORAS_ORO = [23,0,1,2,3];
function ryMark(size=176, hour=new Date().getHours()){
  const id='ryg'+(++ryUid), glow=`filter="url(#${id})"`;
  let s=`<svg class="ry-dsvg" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Ryuzaki · van ${hour} de 24 horas del día; las horas de oro van de 23 a 04"><defs><filter id="${id}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  for(let i=0;i<24;i++){
    const a=(-90+i*15)*Math.PI/180, now=i===hour, oro=HORAS_ORO.includes(i);
    s+=`<circle cx="${(100+88*Math.cos(a)).toFixed(1)}" cy="${(100+88*Math.sin(a)).toFixed(1)}" r="${now?5:oro?4.2:3.6}" class="${now?'d-led':oro?'d-oro':i<hour?'d-ink':'d-off'}" ${now?glow:''}/>`;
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
  // Con la sesión ya guardada, esto puede correr antes de que carguen ingles.js,
  // licenciaturas.js y watari.js: hay que esperarlos o su avance no se lee
  if(document.readyState==='loading') await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{ once:true }));
  const [rm,rc]=await Promise.all([maoLoad(), chispasLoad(), ...[typeof inglesLoad==='function'?inglesLoad:null, typeof uLoad==='function'?uLoad:null, typeof watariAjustesLoad==='function'?watariAjustesLoad:null, typeof lectorLoad==='function'?lectorLoad:null].map(f=>f?Promise.resolve().then(f).catch(e=>{ console.error('carga:',e); return { error:e?.message||String(e) }; }):Promise.resolve({}))]);
  // cada pieza opcional se cae sola: un archivo que no cargó no bota el ingreso
  go(currentPage||'dashboard');
  climaLoad();
  // Sin esto la app mostraría los datos de ejemplo como si fueran los tuyos
  if(rm.error) showToast('No se pudieron cargar tus datos: '+rm.error);
  // Si falta la tabla de chispas no es un error: la U lo avisa en su página
  else if(rc.error && CHISPAS_ESTADO!=='sin-tabla') showToast('No se pudieron cargar las chispas: '+rc.error);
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

  /* ---------------- HOY · la nota de Watari ---------------- */
  dashboard:()=>{
    const now=new Date(), h=now.getHours();
    const oro = HORAS_ORO.includes(h);
    const saludo = (h>=5&&h<13)?'Buenos días':(h>=13&&h<20)?'Buenas tardes':'Buenas noches';
    const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const fecha=`${String(now.getDate()).padStart(2,'0')}.${String(now.getMonth()+1).padStart(2,'0')}.${now.getFullYear()}`;
    return `
    <section class="ry-greeting">
      ${ryMark(176,h)}
      <div class="ry-greeting-day"><span>${DIAS[now.getDay()]}</span>${RY_LED}<span>${fecha}</span></div>
      <h1 class="ry-ink">${saludo}, Gabriel.</h1>
      <p class="ry-watari">${notaDeWatari()}</p>
      ${oro?'<span class="ry-note oro">Horas de oro · La guarida está abierta</span>':''}
    </section>

    ${rySec('En escena',['ele'],['Todos los L →','ele'])}
    <section class="ry-grid-4">${LS.filter(l=>l.escena).map(l=>lCard(l,{hoy:true})).join('')}</section>

    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card featured stack" style="flex:3 1 460px">
        <div class="ry-head">${ryLabel('Una chispa','u')}<a class="ry-link" href="#" onclick="go('chispas');return false">Todas las chispas →</a></div>
        ${chispaForm('hc-')}
      </section>
      <section class="card stack" style="flex:2 1 320px">
        ${ryLabel('La pista del día','hoy')}
        ${pistaDelDia()}
      </section>
    </div>

    <div class="ry-row" style="margin-top:var(--gap)">
      ${medicionDelDia()}
      <section class="card stack" style="flex:1 1 300px;justify-content:space-between">${cierreDelDia()}</section>
    </div>

    ${typeof inLineaHoy==='function'?inLineaHoy():''}
    <div class="ry-quiet">${sq('salud')}<span class="k">Salud</span><span class="t">Medicamentos, horas y exámenes sin registrar. Apple Health y Oura sin conectar.</span><a href="#" onclick="go('salud');return false">Abrir →</a></div>`;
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
  ${head('L-Escritor','Cuaderno','Poemas, letras de canciones y artículos.',[btn('+ Escribir','accent')])}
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
    ${head('Guarida','Equipo e instrumentos','Todo lo que tienes, con sus detalles.',[btn('Exportar'),btn('+ Agregar equipo','accent')])}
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
    ${typeof watariConfigHtml==='function'?watariConfigHtml():''}
  `,
};

/* ============================================================
   LA U · CHISPAS
   Una chispa = lo que te voló la cabeza. Vive en la tabla `chispas`
   (supabase/migrations/004_chispas.sql). Sin sesión no se lee ni se guarda nada.
   ============================================================ */
let CHISPAS = [];
let CHISPAS_ESTADO = RYU_DEMO ? 'demo' : 'sin-cargar';   // demo · sin-cargar · ok · sin-tabla · error
let CHISPAS_ERR = '';
let chispaPreset = {};
const DESTINOS = ['Episodio de Radio Crea','Canción','Artículo','Poema','Pieza de piano','Clase'];
const CHISPA_ESTADOS = { viva:['Viva','neutral'], cosechada:['Cosechada','wait'], obra:['Obra','vivo'] };

const esc = s => String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const recorte = (s,n) => { s=String(s||''); return s.length>n ? s.slice(0,n-1).trimEnd()+'…' : s; };
const fechaCorta = iso => { let s=String(iso||''); if(s.length>10){ const t=new Date(s); if(!isNaN(t)) s=t.toLocaleDateString('en-CA',{ timeZone:'America/Santiago' }); } const [y,m,d]=s.slice(0,10).split('-'); return `${d}.${m}.${y}`; };
function diasHasta(iso){ const hoy=new Date(); hoy.setHours(0,0,0,0); const [y,m,d]=iso.split('-').map(Number); return Math.round((new Date(y,m-1,d)-hoy)/86400000); }
function diaDelAnio(){ const n=new Date(), i=new Date(n.getFullYear(),0,0); return Math.floor((n-i)/86400000); }
const lById = id => LS.find(l=>l.id===id);
const facById = id => FACULTADES.find(f=>f.id===id);
const listaY = a => a.length>1 ? a.slice(0,-1).join(', ')+' y '+a[a.length-1] : (a[0]||'');
const lsDe = f => f.ls ? f.ls.map(lById) : LS.filter(l=>l.tablero&&l.tablero[1]===f.ruta);
const chispasDe = lid => CHISPAS.filter(c=>c.l_id===lid);
/* el "L-" va en rojo, como la L del logo */
const lName = n => n.startsWith('L-') ? `<span class="l-pre">L-</span>${n.slice(2)}` : n;

function esSinTabla(e){ return e?.code==='42P01' || e?.code==='PGRST205' || /does not exist|could not find the table/i.test(e?.message||''); }
async function chispasLoad(){
  const db=getDb(); if(!db){ CHISPAS_ESTADO='error'; CHISPAS_ERR='La librería de Supabase no cargó'; return { error:CHISPAS_ERR }; }
  const { data, error } = await db.from('chispas').select('*').order('created_at',{ ascending:false });
  // supabase-js no lanza: el error viene en el resultado
  if(error){ console.error('chispasLoad:',error); CHISPAS_ESTADO=esSinTabla(error)?'sin-tabla':'error'; CHISPAS_ERR=error.message; return { error:error.message }; }
  CHISPAS=data||[]; CHISPAS_ESTADO='ok'; return {};
}
function chispaAviso(){
  if(CHISPAS_ESTADO==='demo')      return 'Modo demo: queda solo en esta pestaña.';
  if(CHISPAS_ESTADO==='sin-tabla') return 'Falta crear su tabla en Supabase. Todavía no se guarda.';
  if(CHISPAS_ESTADO==='error')     return 'No se pudo leer la base: '+esc(CHISPAS_ERR);
  return 'Se guarda en tu base. Solo tú la ves.';
}
function chispasAvisoCard(){
  if(CHISPAS_ESTADO==='sin-tabla') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('chispa',36)}<span>Falta un paso para guardar chispas: crear su tabla en Supabase. El SQL está en <b>supabase/migrations/004_chispas.sql</b>.</span></div>`;
  if(CHISPAS_ESTADO==='error')     return `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('chispa',36)}<span>No se pudieron leer las chispas: ${esc(CHISPAS_ERR)}</span></div>`;
  return '';
}

/* Watari escucha: dos chispas se tocan si comparten palabras con peso */
const STOP = new Set(('porque sobre entre desde hasta donde cuando como estos estas todos todas pero tambien mucho mucha muchos muchas '+
  'tiene tengo tienen puede pueden solo cada otra otro otros otras mismo misma algo nada siempre nunca porque ahora antes despues '+
  'video videos libro hablar dice decir hacer hecho sobre gente cosas cosa manera forma quiero quiere sería seria estaba estoy').split(' '));
function palabras(t){
  const out=new Map();
  (String(t||'').match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{5,}/g)||[]).forEach(w=>{
    const k=w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    if(!STOP.has(k) && !out.has(k)) out.set(k,w.toLowerCase());
  });
  return out;
}
function ecos(c){
  const p=palabras(c.texto+' '+(c.conexion||''));
  return CHISPAS.filter(o=>o!==c).map(o=>{
    const q=palabras(o.texto+' '+(o.conexion||''));
    return { o, com:[...p.keys()].filter(k=>q.has(k)).map(k=>p.get(k)) };
  }).filter(x=>x.com.length).sort((a,b)=>b.com.length-a.com.length).slice(0,2);
}
function palabraQueSeRepite(){
  const cuenta=new Map();
  CHISPAS.forEach(c=>palabras(c.texto+' '+(c.conexion||'')).forEach((w,k)=>{ const x=cuenta.get(k)||{w,n:0}; x.n++; cuenta.set(k,x); }));
  const top=[...cuenta.values()].sort((a,b)=>b.n-a.n)[0];
  return top && top.n>=2 ? top : null;
}

function chispaForm(pre, o={}){
  const full=!!o.full, L=o.l||'', F=o.fac||'';
  return `<form class="stack" style="gap:14px" onsubmit="guardarChispa('${pre}');return false" novalidate>
    <div><label class="form-label" for="${pre}texto">¿Qué te voló la cabeza?</label>
      <textarea id="${pre}texto" class="form-input form-textarea" placeholder="Dila como te salga. En el iPhone puedes dictarla con el micrófono del teclado."></textarea></div>
    <div class="ry-form-row">
      <div style="flex:2 1 220px"><label class="form-label" for="${pre}fuente">De dónde salió</label><input id="${pre}fuente" class="form-input" placeholder="Un video, un libro, una conversación"></div>
      ${full?`<div style="flex:1 1 180px"><label class="form-label" for="${pre}facultad">Facultad</label><select id="${pre}facultad" class="form-input"><option value="">Sin facultad</option>${FACULTADES.map(f=>`<option value="${f.id}"${F===f.id?' selected':''}>${f.nombre}</option>`).join('')}</select></div>`:''}
    </div>
    ${full?`<div><label class="form-label" for="${pre}conexion">Con qué se conecta de lo que ya sabías</label><textarea id="${pre}conexion" class="form-input form-textarea" style="min-height:64px" placeholder="Esto me recordó a…"></textarea></div>
    <div><span class="form-label">Podría volverse</span><div class="chips" id="${pre}destino">${DESTINOS.map(d=>`<button type="button" class="ry-toggle" aria-pressed="false" onclick="this.setAttribute('aria-pressed',this.classList.toggle('on'))">${d}</button>`).join('')}</div></div>
    <div><label class="form-label" for="${pre}l">Para qué L</label><select id="${pre}l" class="form-input"><option value="">Todavía no sé</option>${LS.map(l=>`<option value="${l.id}"${L===l.id?' selected':''}>${l.nombre}</option>`).join('')}</select></div>`:''}
    <div class="ry-form-foot"><span class="ry-small ry-muted">${chispaAviso()}</span><button type="submit" class="btn accent" id="${pre}btn">Guardar chispa</button></div>
  </form>`;
}
async function guardarChispa(pre){
  const g=id=>document.getElementById(pre+id)?.value?.trim()||'';
  const texto=g('texto'), ti=document.getElementById(pre+'texto');
  if(!texto){ if(ti){ ti.style.boxShadow='0 0 0 1.5px var(--rojo)'; ti.focus(); } return; }
  const destino=[...document.querySelectorAll('#'+pre+'destino .ry-toggle.on')].map(b=>b.textContent).join(', ');
  const row={ texto, fuente:g('fuente')||null, conexion:g('conexion')||null, destino:destino||null,
              facultad:g('facultad')||null, l_id:g('l')||null, estado:'viva' };
  if(CHISPAS_ESTADO==='demo'){
    CHISPAS.unshift({ ...row, id:'demo-'+Date.now(), created_at:new Date().toISOString() });
    rerender(); showToast('Modo demo: la chispa queda solo en esta pestaña'); return;
  }
  if(CHISPAS_ESTADO==='sin-tabla'){ showToast('Falta crear la tabla de chispas en Supabase'); return; }
  const db=getDb(); if(!db){ showToast('La librería de Supabase no cargó'); return; }
  const b=document.getElementById(pre+'btn'); if(b){ b.disabled=true; b.textContent='Guardando…'; }
  const { data, error } = await db.from('chispas').insert(row).select('*').single();
  if(error){
    console.error('guardarChispa:',error);
    if(esSinTabla(error)) CHISPAS_ESTADO='sin-tabla';
    if(b){ b.disabled=false; b.textContent='Guardar chispa'; }
    showToast('No se guardó: '+error.message); return;
  }
  CHISPAS.unshift(data); CHISPAS_ESTADO='ok';
  rerender(); showToast('Chispa guardada');
  // Watari la conecta en segundo plano con tus otras chispas y lo que estudias
  if(typeof watariConectarChispa==='function') watariConectarChispa(data.id);
}
async function chispaEstado(id, estado){
  const c=CHISPAS.find(x=>String(x.id)===String(id)); if(!c) return;
  if(CHISPAS_ESTADO!=='demo'){
    const { error }=await getDb().from('chispas').update({ estado }).eq('id',c.id);
    if(error){ console.error('chispaEstado:',error); showToast('No se guardó: '+error.message); return; }
  }
  c.estado=estado; rerender();
  showToast(estado==='obra'?'Ya es obra':'Cosechada');
}
/* soltar = borrar. Pide un segundo clic, sin culpa */
async function chispaSoltar(id, b){
  if(b.dataset.ok!=='1'){
    b.dataset.ok='1'; b.textContent='¿Seguro?'; b.classList.add('accent');
    setTimeout(()=>{ if(b.isConnected){ b.dataset.ok=''; b.textContent='Soltar'; b.classList.remove('accent'); } },4000);
    return;
  }
  if(CHISPAS_ESTADO!=='demo'){
    const { error }=await getDb().from('chispas').delete().eq('id',id);
    if(error){ console.error('chispaSoltar:',error); showToast('No se pudo soltar: '+error.message); return; }
  }
  CHISPAS=CHISPAS.filter(c=>String(c.id)!==String(id)); rerender(); showToast('Chispa soltada');
}
function nuevaChispaPara(lid, fac){
  chispaPreset={ l:lid||'', fac:fac||'' }; go('chispas');
  setTimeout(()=>document.getElementById('ch-texto')?.focus(),80);
}
function chispaItem(c, o={}){
  const l=lById(c.l_id), f=facById(c.facultad), est=CHISPA_ESTADOS[c.estado]||CHISPA_ESTADOS.viva, ec=ecos(c);
  const meta=[c.created_at?fechaCorta(c.created_at):'', c.fuente&&esc(c.fuente), f&&f.nombre, l&&l.nombre, c.destino&&esc(c.destino)].filter(Boolean);
  const acc = !o.acciones ? '' : (
    (c.estado==='viva'?`<button type="button" class="btn sm" onclick="chispaEstado('${c.id}','cosechada')">Cosechar</button>`:'')+
    (c.estado==='cosechada'?`<button type="button" class="btn sm" onclick="chispaEstado('${c.id}','obra')">Ya es obra</button>`:'')+
    (!c.watari && CHISPAS_ESTADO==='ok' && typeof watariConectarChispa==='function' ? `<button type="button" class="btn sm anc-btn" ${c._conectando?'disabled':''} onclick="watariConectarChispa('${c.id}',this)">${c._conectando?'Watari está conectando…':'Conectar con Watari'}</button>`:'')+
    `<button type="button" class="btn sm ghost" onclick="chispaSoltar('${c.id}',this)">Soltar</button>`);
  return `<div class="ry-chispa">
    <div class="ry-chispa-b">
      <div class="ry-chispa-t">${esc(c.texto)}</div>
      ${c.conexion?`<div class="ry-chispa-c"><b>Conexión</b>${esc(c.conexion)}</div>`:''}
      ${c.watari?`<div class="ry-chispa-c ry-chispa-w"><b>${RY_LED}Watari</b>${esc(c.watari)}</div>`:''}
      ${meta.length?`<div class="ry-chispa-m">${meta.map(x=>`<span>${x}</span>`).join('')}</div>`:''}
      ${ec.length?`<div class="ry-chispa-eco">${RY_LED}<span>Se toca con ${ec.map(e=>`«${esc(recorte(e.o.texto,46))}»`).join(' y ')} · ${esc(ec[0].com.slice(0,3).join(', '))}</span></div>`:''}
    </div>
    <div class="ry-chispa-acc">${ryStatus(est[0],est[1])}${acc}</div>
  </div>`;
}

/* ---------- piezas de las habitaciones ---------- */
function emptyState(t, d){ return `<div class="ry-empty"><b>${t}</b><span>${d}</span></div>`; }
function roomHead(glyph, title, desc, actions=[], tag='Habitación'){
  const m=NAV_META[currentPage]||{};
  return `<div class="view-head room-head fade"><div class="view-title"><span class="vt-tag"><i style="background:${AREA[m.area]||AREA.sistema}"></i>${m.ix} · ${tag}</span><h1>${title}</h1><p>${desc}</p>${actions.length?`<div class="view-actions">${actions.join('')}</div>`:''}</div><div class="room-glyph" aria-hidden="true">${ryGlyph(glyph,128)}</div></div>`;
}
function lCard(l, o={}){
  const ch=chispasDe(l.id), obras=ch.filter(c=>c.estado==='obra').length, vivas=ch.length-obras;
  const top = o.hoy ? `<span class="ry-lgrupo">${l.grupo}</span>` : (l.escena?ryStatus('En escena','vivo'):ryStatus('En la guarida'));
  return `<a class="card ry-lcard" href="#" onclick="go('${l.id}');return false">
    <div class="ry-head" style="align-items:flex-start">${ryGlyph(l.glyph,60)}${top}</div>
    <div class="ry-lname">${lName(l.nombre)}</div>
    <div class="ry-lpaso">${o.hoy?'<span class="k">Próximo paso</span>':''}${esc(l.paso)}</div>
    <div class="ry-lfoot"><span>${obras} ${obras===1?'obra':'obras'} · ${vivas} ${vivas===1?'chispa':'chispas'}</span><span class="arr">→</span></div>
  </a>`;
}
function facCard(f){
  const n=CHISPAS.filter(c=>c.facultad===f.id).length;
  return `<a class="card ry-fac" href="#" onclick="go('${f.ruta}');return false">
    ${ryGlyph(f.glyph,52)}
    <div class="ry-fac-n">${f.nombre}</div>
    <div class="ry-small ry-muted" style="flex:1">${f.lineas}</div>
    <div class="ry-lfoot"><span>${n} ${n===1?'chispa':'chispas'}</span><span class="arr">→</span></div>
  </a>`;
}
function convCard(c, corto){
  return `<section class="card stack">
    <div class="ry-head">${ryLabel(c.inst,'u')}${ryStatus('Por decidir','wait')}</div>
    <div class="ry-title" style="font-size:22px;font-weight:600;letter-spacing:-.02em">${c.prog}</div>
    <div class="ry-specs">${c.fechas.map(f=>{ const n=diasHasta(f[1]);
      return `<div><span>${f[0]}</span><span>${fechaCorta(f[1])}${n>=0?` <em class="ry-dias">${n===0?'hoy':n===1?'mañana':`en ${n} días`}</em>`:' <em class="ry-dias pasado">pasó</em>'}</span></div>`; }).join('')}</div>
    ${corto?'':`<p class="ry-small ry-soft" style="margin:0;line-height:1.6">${c.nota}</p>`}
  </section>`;
}
function notaDeWatari(){
  // la escribe Watari una vez al día; mientras llega, la nota de siempre
  const w = typeof watariNotaHoy==='function' ? watariNotaHoy() : '';
  if(w) return w;
  const d=diaDelAnio();
  const prox=FECHAS_MUNDO.map(f=>({ ...f, n:diasHasta(f.iso) })).filter(f=>f.n>=0).sort((a,b)=>a.n-b.n)[0];
  if(prox && (prox.n<=7 || (prox.n<=30 && d%2===0))) return prox.txt(prox.n);
  const vivas=CHISPAS.filter(c=>c.estado==='viva').length;
  if(vivas>=3 && d%3!==0) return `Tiene ${vivas} chispas vivas. Alguna ya está pidiendo volverse obra.`;
  const A=['Nada urgente. Buen día para que algo le vuele la cabeza.',
           'Lo que aprenda hoy puede ser el episodio de mañana.',
           'Una de las setenta piezas espera nombre.',
           'Hoy no hay nada que medir. Hay algo que hacer bien.',
           'Lo que no se anota se lo lleva la noche. Una chispa basta.'];
  return A[d%A.length];
}
function pistaDelDia(){
  const n=CHISPAS.length;
  if(n<3){
    let dots=''; for(let i=0;i<3;i++) dots+=`<i class="ry-dot${i<n?' on':''}"></i>`;
    return `<p class="ry-body" style="font-size:16px;margin:0">Todavía no hay pista. Con tres chispas, Watari empieza a ver lo que se repite sin que lo notes.</p>
      <div style="display:flex;align-items:center;gap:14px;margin-top:auto"><span class="ry-dots lg">${dots}</span><span class="ry-small ry-muted">${n} de 3 chispas</span></div>`;
  }
  const top=palabraQueSeRepite();
  if(!top) return `<p class="ry-body" style="font-size:16px;margin:0">Tus chispas todavía no se tocan entre sí. Eso también es una pista: estás abriendo frentes.</p>`;
  return `<div class="ry-pista"><span class="w ry-ink">${esc(top.w)}</span><span class="ry-small ry-muted">aparece en ${top.n} de tus ${n} chispas</span></div>
    <p class="ry-body" style="font-size:16px;margin:0">Algo te está diciendo. ¿Episodio, canción o artículo?</p>`;
}
function medicionDelDia(){
  if(diaDelAnio()%2===0) return `<section class="card stack" style="flex:2 1 520px">
      <div class="ry-head">${ryLabel('Una medición · patrimonio neto','negocios')}${ryStatus('Cifra de ejemplo')}</div>
      ${ryFig(PATRIMONIO.total,'lg')}
      ${ryLineChart(PATRIMONIO.serie, mesesAtras(12), 'Patrimonio neto de ejemplo, últimos doce meses', 160)}
    </section>`;
  const mejor=RACHAS.reduce((a,b)=>b.dias>a.dias?b:a);
  return `<section class="card stack" style="flex:2 1 520px">
      <div class="ry-head">${ryLabel('Una medición · rachas','salud')}${ryStatus('Cifra de ejemplo')}</div>
      <div style="display:flex;align-items:center;gap:20px">${ryMedal(mejor.dias, mejor.dias>=mejor.record?'Récord':'Racha')}<span class="ry-body" style="font-size:16px">días seguidos de ${mejor.label.toLowerCase()}.</span></div>
      <div class="stack" style="gap:10px;border-top:1px solid var(--outline-variant);padding-top:14px">${RACHAS.slice(0,4).map(r=>ryDotRow(r.label,r.dias,14,r.hoy)).join('')}</div>
    </section>`;
}
/* textos de dominio público para cerrar el día, hasta que haya chispas tuyas */
const CIERRES = [
  ['Nos hiciste, Señor, para ti, y nuestro corazón está inquieto hasta que descanse en ti.','San Agustín · Confesiones, I, 1'],
  ['El corazón tiene razones que la razón no conoce.','Blaise Pascal · Pensamientos'],
  ['Bello es aquello cuya sola contemplación agrada.','Tomás de Aquino · Suma teológica'],
  ['La vida solo puede comprenderse hacia atrás, pero hay que vivirla hacia adelante.','Søren Kierkegaard · Diarios'],
  ['Caminante, no hay camino, se hace camino al andar.','Antonio Machado · Proverbios y cantares'],
];
function cierreDelDia(){
  const c=CHISPAS[0];
  if(c) return `${ryLabel('Lo último que anotaste','u')}
    <figure style="margin:0"><blockquote class="quote" style="font-size:clamp(20px,2vw,26px)">${esc(recorte(c.texto,180))}</blockquote><figcaption class="quote-by">${fechaCorta(c.created_at||new Date().toISOString())}${c.fuente?' · '+esc(c.fuente):''}</figcaption></figure>`;
  const q=CIERRES[diaDelAnio()%CIERRES.length];
  return `${ryLabel('Para cerrar','hoy')}
    <figure style="margin:0"><blockquote class="quote" style="font-size:clamp(20px,2vw,26px)">${q[0]}</blockquote><figcaption class="quote-by">${q[1]}</figcaption></figure>`;
}
function lPage(l){
  const ch=chispasDe(l.id), obras=ch.filter(c=>c.estado==='obra'), vivas=ch.filter(c=>c.estado!=='obra');
  const acts=[];
  if(l.enlace) acts.push(`<a class="btn" href="${l.enlace[1]}" target="_blank" rel="noopener">${l.enlace[0]} ↗</a>`);
  acts.push(`<button class="btn accent" onclick="nuevaChispaPara('${l.id}')">+ Chispa para este L</button>`);
  const tab=[l.tablero,l.tablero2].filter(Boolean);
  return `
  ${head(l.grupo, lName(l.nombre), l.mision, acts)}
  <div class="ry-row">
    <section class="card featured stack" style="flex:3 1 460px">
      <div class="ry-head">${ryLabel('Próximo paso','ele')}${l.escena?ryStatus('En escena','vivo'):ryStatus('En la guarida')}</div>
      <h2 class="ry-headline ry-ink">${esc(l.paso)}</h2>
      <span class="ry-small ry-muted" style="margin-top:auto">Sugerencia de Watari. Cámbiala cuando quieras.</span>
    </section>
    <section class="card stack" style="flex:2 1 300px">
      ${ryLabel('Lo que ya existe','ele')}
      ${l.acervo.length?`<div class="ry-specs">${l.acervo.map(a=>`<div><span>${a[0]}</span><span>${a[1]}</span></div>`).join('')}</div>`
        :emptyState('Por contar','Lo que ya tienes hecho en este rol lo anotamos juntos.')}
      ${l.propuesta?'<span class="ry-small ry-muted" style="margin-top:auto">El nombre lo propuso Watari. Falta tu sí.</span>':''}
    </section>
  </div>
  ${rySec('La obra',['ele'])}
  <div class="ry-row">
    <section class="card stack" style="flex:2 1 340px">
      <div class="ry-head">${ryLabel('Obras terminadas','ele')}${ryFig(String(obras.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
      <div class="chips">${l.obras.map(o=>`<span class="ry-chip">${o}</span>`).join('')}</div>
      ${obras.length?obras.map(c=>chispaItem(c)).join(''):emptyState('Ninguna todavía','Cuando una chispa de este L se vuelva obra, queda aquí junto a la chispa de donde salió.')}
    </section>
    <section class="card stack" style="flex:3 1 460px">
      <div class="ry-head">${ryLabel('Chispas para este L','u')}${ryFig(String(vivas.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
      ${vivas.length?vivas.map(c=>chispaItem(c,{acciones:true})).join(''):emptyState('Sin chispas asignadas',`Cuando una chispa diga «esto es para ${l.nombre}», aparece aquí.`)}
    </section>
  </div>
  ${tab.length?`<div class="ry-quiet">${sq(tab[0][1].startsWith('lic-')?'u':'sistema')}<span class="k">${tab[0][1].startsWith('lic-')?'En la U':'Tablero'}</span><span class="t">${tab[0][1].startsWith('lic-')?'Tu carrera: malla, ramos, horas y exámenes.':'Cifras de ejemplo, hasta conectar las tuyas.'}</span>${tab.map(t=>`<a href="#" onclick="go('${t[1]}');return false">${t[0]} →</a>`).join('')}</div>`:''}`;
}
function facPage(fid){
  const f=facById(fid), ch=CHISPAS.filter(c=>c.facultad===fid), conv=CONVENIOS.filter(c=>c.fac===fid);
  const ls=lsDe(f);
  return `
  ${roomHead(f.glyph, f.nombre+'.', f.desc||f.lineas, [`<button class="btn accent" onclick="nuevaChispaPara('','${fid}')">+ Chispa de esta facultad</button>`], 'Facultad')}
  <div class="ry-row">
    <section class="card stack" style="flex:2 1 340px">
      ${ryLabel(f.ramos?'Cátedras':'Programa','u')}
      ${f.ramos?`<div class="ry-ramos">${f.ramos.map((r,i)=>`<div class="ry-place"><span class="n">${String(i+1).padStart(2,'0')}</span><div><div class="t">${r}</div><div class="d">De por vida</div></div></div>`).join('')}</div>`
        :emptyState('Por armar','Lo armamos juntos: los temas, las fuentes y el orden en que te tinca recorrerlos.')}
      ${ls.length?`<div class="ry-small ry-muted">De aquí ${ls.length>1?'salen':'sale'} ${listaY(ls.map(l=>`<a class="ry-link" href="#" onclick="go('${l.id}');return false">${l.nombre}</a>`))}.</div>`:''}
    </section>
    <section class="card stack" style="flex:3 1 460px">
      <div class="ry-head">${ryLabel('Chispas de esta facultad','u')}${ryFig(String(ch.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
      ${ch.length?ch.map(c=>chispaItem(c,{acciones:true})).join(''):emptyState('Ninguna todavía','La primera puede salir de lo próximo que veas en YouTube.')}
    </section>
  </div>
  ${conv.length?`${rySec('Convenio',['u'],['Todos los convenios →','convenios'])}<div class="ry-grid-2">${conv.map(c=>convCard(c)).join('')}</div>`:''}
  ${typeof inLecturasDe==='function'&&inLecturasDe(fid).length?`<div class="ry-quiet">${sq('ingles')}<span class="k">En inglés</span><span class="t">${inLecturasDe(fid).map(l=>l.titulo).join(' · ')}</span><a href="#" onclick="inVerLecturas('${fid}');return false">Leer →</a></div>`:''}
  ${f.practica?`<div class="ry-quiet">${sq('u')}<span class="k">Práctica</span><span class="t">Técnica, repertorio y horas al instrumento. Cifras de ejemplo.</span><a href="#" onclick="go('${f.practica[1]}');return false">${f.practica[0]} →</a></div>`:''}`;
}
function saludCard(t, d, estado='Sin registrar'){
  return `<section class="card stack">
    <div class="ry-head">${ryLabel(t,'salud')}${ryStatus(estado)}</div>
    <p class="ry-body" style="font-size:16px;margin:0">${d}</p>
    <div class="ry-ghostrows" aria-hidden="true"><i></i><i></i><i></i></div>
  </section>`;
}
/* tus guaridas: lugares y cosas. Sin direcciones ni nombres: el repo es público */
const GUARIDAS = [
  ['El búnker','Lugar · en construcción'], ['Los halls de hotel','Lugar'], ['Las cafeterías','Lugar'],
  ['La moto','Máquina · por llegar'], ['El piano','Instrumento'], ['La música y los CD','Sonido'],
  ['Matemáticas, física y filosofía','Mente'], ['La familia','Los tuyos'],
];

Object.assign(PAGES, {
  /* ---------------- 02 · LA U ---------------- */
  u:()=>{
    const tot=CHISPAS.length, con=CHISPAS.filter(c=>c.conexion||ecos(c).length).length;
    const cos=CHISPAS.filter(c=>c.estado==='cosechada').length, obra=CHISPAS.filter(c=>c.estado==='obra').length;
    const pasos=[['01','Chispa','Lo que te voló la cabeza, dicho en treinta segundos.',tot],
                 ['02','Conexión','Con qué se toca de lo que ya sabías y de tus otras chispas.',con],
                 ['03','Cosecha','Cuando tú quieras, eliges cuál pasa a un L.',cos],
                 ['04','Obra','El episodio, la canción o el artículo que salió de ahí.',obra]];
    return `
    ${roomHead('libro','La U.','Tu universidad, de una sola persona. Lo que aprendes no se archiva: se conecta y se vuelve obra.')}
    ${chispasAvisoCard()}
    <section class="card featured ry-motor-card">
      <div class="ry-head" style="padding:22px 24px 0">${ryLabel('El motor','u')}<span class="ry-small ry-muted">Sin plazos: avanza cuando algo te mueve.</span></div>
      <div class="ry-motor">${pasos.map(p=>`<div class="ry-motor-step"><span class="n">${p[0]}</span><span class="t">${p[1]}</span>${ryFig(String(p[3]),'md',{mx:true})}<span class="d">${p[2]}</span></div>`).join('')}</div>
    </section>
    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card stack" style="flex:3 1 460px">${ryLabel('Una chispa','u')}${chispaForm('uc-')}</section>
      <section class="card stack" style="flex:2 1 320px">
        <div class="ry-head">${ryLabel('Las últimas','u')}<a class="ry-link" href="#" onclick="go('chispas');return false">Todas →</a></div>
        ${tot?CHISPAS.slice(0,3).map(c=>chispaItem(c)).join(''):emptyState('Sin chispas todavía','La primera puede ser lo próximo que veas en YouTube esta noche.')}
      </section>
    </div>
    ${typeof uLicResumenHtml==='function'?uLicResumenHtml():''}
    ${rySec('Facultades',['u'],['Ver todas →','facultades'])}
    <section class="ry-grid-5">${FACULTADES.map(facCard).join('')}</section>
    ${rySec('Convenios',['u'],['Ver detalle →','convenios'])}
    <section class="ry-grid-2">${CONVENIOS.map(c=>convCard(c,true)).join('')}</section>`;
  },

  chispas:()=>{
    const pre=chispaPreset; chispaPreset={};
    return `
    ${head('La U','Chispas','Lo que te voló la cabeza. Watari lo conecta; tú decides cuándo y en qué L se vuelve obra.',[])}
    ${chispasAvisoCard()}
    <div class="ry-row">
      <section class="card featured stack" style="flex:2 1 400px;align-self:flex-start">${ryLabel('Nueva chispa','u')}${chispaForm('ch-',{full:true,l:pre.l,fac:pre.fac})}</section>
      <section class="card" style="flex:3 1 460px">
        <div class="ry-head" style="margin-bottom:4px">${ryLabel('Todas','u')}${ryFig(String(CHISPAS.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${CHISPAS.length?CHISPAS.map(c=>chispaItem(c,{acciones:true})).join(''):emptyState('Sin chispas todavía','Cuando guardes la primera, aparece aquí. Con tres, Watari empieza a buscar lo que se repite.')}
      </section>
    </div>`;
  },

  facultades:()=>`
    ${head('La U','Facultades','Lo que amas estudiar, ordenado como una universidad de verdad.',[])}
    <section class="stack" style="gap:var(--gap)">${FACULTADES.map(f=>{
      const n=CHISPAS.filter(c=>c.facultad===f.id).length, conv=CONVENIOS.find(c=>c.fac===f.id), ls=lsDe(f);
      return `<a class="card ry-facrow" href="#" onclick="go('${f.ruta}');return false">
        ${ryGlyph(f.glyph,64)}
        <div class="meta"><span class="ry-fac-n">${f.nombre}</span><span class="ry-lgrupo">${n} ${n===1?'chispa':'chispas'}${ls.length?' · '+ls.map(l=>l.nombre).join(', '):''}</span></div>
        <div class="ry-small ry-soft" style="line-height:1.55">${f.lineas}${conv?`<br><span class="ry-muted">Convenio posible: ${conv.prog}</span>`:''}</div>
        <span class="arr">→</span>
      </a>`; }).join('')}</section>
    <div class="ry-quiet">${sq('u')}<span class="k">Fuera de la U</span><span class="t">Lo que estudiaste por obligación queda afuera. Solo finanzas y economía entran, por su cruce con la geopolítica.</span></div>`,

  convenios:()=>`
    ${head('La U','Convenios','Programas de afuera que la U podría usar. Se deciden después de armarla.',[])}
    <div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',40)}<span>Tu regla: primero se construye la U. Si sale fabulosa, no hace falta matricularse; si le falta algo, sí.</span></div>
    <section class="ry-grid-2">${CONVENIOS.map(c=>convCard(c)).join('')}</section>
    <div class="ry-quiet">${sq('u')}<span class="k">Fechas</span><span class="t">Revisadas el 28.11.2026. Confírmalas en la página de cada universidad antes de decidir.</span></div>`,

  matematicas:()=>facPage('matematicas'),
  'fac-musica':()=>facPage('musica'),
  historia:()=>facPage('historia'),

  /* ---------------- 03 · LOS L ---------------- */
  ele:()=>{
    const esc_=LS.filter(l=>l.escena).length, obras=CHISPAS.filter(c=>c.estado==='obra'&&c.l_id).length;
    return `
    ${roomHead('L','Los L.','Cada versión de ti, con su obra. Aquí no se cuenta el esfuerzo: se cuenta lo que existe.')}
    <div class="ry-minis">${ryMini('En escena',String(esc_))}${ryMini('En la guarida',String(LS.length-esc_))}${ryMini('Obras',String(obras))}</div>
    ${L_GRUPOS.map(([g,a])=>`${rySec(g,[a])}<section class="ry-grid-4">${LS.filter(l=>l.grupo===g).map(l=>lCard(l)).join('')}</section>`).join('')}
    <div class="ry-quiet">${sq('ele')}<span class="k">Propuestas</span><span class="t">Los nombres y los próximos pasos los sugirió Watari. Se ajustan contigo.</span></div>`;
  },

  /* ---------------- 04 · SALUD ---------------- */
  salud:()=>`
    ${roomHead('corazon','Salud.','Lo más privado de Ryuzaki. Vive solo en tu base de datos, nunca en el código.')}
    <section class="ry-grid-2">
      ${saludCard('Medicamentos','Qué tomas, en qué dosis y desde cuándo.')}
      ${saludCard('Horas médicas','Las que vienen y las que ya pasaron, con su médico.')}
      ${saludCard('Exámenes','Resultados y fechas, para compararlos en el tiempo.')}
      ${saludCard('Cuerpo','Los pasos de Apple Health; el sueño, la recuperación y la variabilidad cardíaca del Oura.','Sin conectar')}
    </section>
    <div class="ry-aviso" style="margin-top:var(--gap)">${ryGlyph('corazon',40)}<span>Para encender Salud faltan sus tablas en la base y, para Apple Health y el Oura, un puente que los traiga. Lo diseñamos juntos.</span></div>
    <div class="ry-quiet">${sq('salud')}<span class="k">Mediciones</span><span class="t">Rachas, horas al instrumento e inglés. Cifras de ejemplo.</span><a href="#" onclick="go('manos-obra');return false">Abrir →</a></div>`,

  /* ---------------- 05 · LEGADO ---------------- */
  legado:()=>{
    const v=MAO_VIETNAM.slice(0,3), c=MAO_COMPROMISOS, obras=CHISPAS.filter(x=>x.estado==='obra');
    return `
    ${roomHead('sello','Legado.','Lo que queda: las líneas que no vuelves a cruzar, lo que sostienes, lo que dejas ordenado y tu obra.')}
    <div class="ry-row">
      <section class="card" style="flex:1 1 380px">
        <div class="ry-head" style="margin-bottom:10px">${ryLabel('No te olvides de Vietnam','legado')}${ryFig(String(MAO_VIETNAM.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${v.length?v.map((x,i)=>`<button type="button" class="ry-redline${i===0?' first':''}" onclick="maoDetail(${i})">
          <span class="ry-redline-n" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
          <span class="ry-redline-b"><span class="ry-redline-t">${x.decision||x.titulo||''}</span><span class="ry-redline-d">${[x.area,x.fecha].filter(Boolean).join(' · ')}</span></span>
          ${ryStatus(x.firmeza==='ABSOLUTO'?'Absoluto':'Condicional', x.firmeza==='ABSOLUTO'?'firme':'neutral')}
        </button>`).join(''):emptyState('Sin registrar todavía','Las líneas rojas aparecen aquí.')}
        <a class="ry-link" href="#" onclick="go('compromisos');return false" style="display:inline-block;margin-top:14px">Ver el registro completo →</a>
      </section>
      <section class="card" style="flex:1 1 380px">
        <div class="ry-head" style="margin-bottom:10px">${ryLabel('Lo que sostienes','legado')}${ryFig(String(c.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${c.slice(0,5).map(x=>`<div class="ry-check"><span class="ry-check-box" style="background:var(--ink);box-shadow:none" aria-hidden="true"></span><span class="ry-check-l">${x.titulo}</span>${x.area?ryStatus(x.area):''}</div>`).join('')}
        <a class="ry-link" href="#" onclick="go('compromisos');maoTab('compromisos');return false" style="display:inline-block;margin-top:14px">Ver todos →</a>
      </section>
    </div>
    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card" style="flex:1 1 380px" role="list">
        <div class="ry-head" style="margin-bottom:10px">${ryLabel('Testamento','legado')}${ryFig(TESTAMENTO.filter(t=>t.hecho).length+'/'+TESTAMENTO.length,'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${TESTAMENTO.map(t=>ryCheck(t.parte,t.estado,t.tone,t.hecho)).join('')}
        <a class="ry-link" href="#" onclick="go('testamento');return false" style="display:inline-block;margin-top:14px">Abrir el borrador →</a>
      </section>
      <section class="card stack" style="flex:1 1 380px">
        <div class="ry-head">${ryLabel('La obra','legado')}${ryFig(String(obras.length),'sm',{mx:true,tone:'tenue',style:'font-size:16px'})}</div>
        ${obras.length?obras.slice(0,4).map(x=>chispaItem(x)).join(''):emptyState('Todavía nada publicado','Cada obra que salga de un L queda aquí, con la chispa de donde nació. Es lo que dejas.')}
      </section>
    </div>`;
  },

  /* ---------------- 06 · GUARIDA ---------------- */
  guarida:()=>{
    const reg=EQUIPO.filter(e=>!e.nombre.startsWith('[')).length;
    const tesoros=[['perilla','equipo','Equipo',`${reg} registrado · ${EQUIPO.length-reg} por registrar`],
                   ['libro','biblioteca','Biblioteca','Sin registrar'],
                   ['disco','discos','Discos','Sin registrar']];
    return `
    ${roomHead('guarida','Guarida.','Los lugares y las cosas donde eres tú. Aquí se guardan los tesoros.')}
    <section class="card"><div class="ry-places">${GUARIDAS.map((g,i)=>`<div class="ry-place"><span class="n">${String(i+1).padStart(2,'0')}</span><div><div class="t">${g[0]}</div><div class="d">${g[1]}</div></div></div>`).join('')}</div></section>
    ${rySec('Tesoros',['guarida'])}
    <section class="ry-grid-3">${tesoros.map(t=>`<a class="card ry-fac" href="#" onclick="go('${t[1]}');return false">${ryGlyph(t[0],52)}<div class="ry-fac-n">${t[2]}</div><div class="ry-small ry-muted" style="flex:1">${t[3]}</div><div class="ry-lfoot"><span>Abrir</span><span class="arr">→</span></div></a>`).join('')}</section>
    <div style="margin-top:var(--gap)">${ryProduct(eqItem(EQUIPO[0]))}</div>`;
  },

  biblioteca:()=>`
    ${head('Guarida','Biblioteca','Los libros que tienes y los que quieres tener, como en una librería.',['<button class="btn" disabled title="Falta su tabla en la base">+ Libro</button>'])}
    <section class="card stack">
      <div class="ry-estante" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="height:${62+((i*37)%34)}%"></i>`).join('')}</div>
      ${emptyState('Estante vacío','Cuando esté su tabla en la base, aquí van tus libros: portada, autor y dónde está cada uno.')}
    </section>`,

  discos:()=>`
    ${head('Guarida','Discos','Tus CD y tus discos, con su ficha.',['<button class="btn" disabled title="Falta su tabla en la base">+ Disco</button>'])}
    <section class="ry-grid-5">${Array.from({length:5},()=>`<div class="card ry-cd"><div class="ry-stage vacio" style="aspect-ratio:1">${ryGlyph('disco',72)}</div><div class="ry-small ry-muted">Sin registrar</div></div>`).join('')}</section>
    <section class="card stack" style="margin-top:var(--gap)">${emptyState('Sin discos todavía','Cuando esté su tabla en la base, cada disco tendrá portada, artista, año y lo que significa para ti.')}</section>`,
});
LS.forEach(l=>{ PAGES[l.id]=()=>lPage(l); });

/* ============================================================
   NAV + ROUTING
   ============================================================ */
function buildNav(){
  const nav=$('#nav'); nav.innerHTML='';
  const tecla=(node,fn)=>node.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); e.stopPropagation(); fn(); } });
  ROOMS.forEach(r=>{
    const m=NAV_META[r.id], kids=r.kids||[];
    const item=el(`<div class="nav-item room${kids.length?' has-kids':''}" data-nav="${r.id}" data-room="${r.id}" role="link" tabindex="0"><span class="ni-ix">${m.ix}</span><i class="ni-sq${r.area==='hoy'?' led':''}" style="background:${AREA[r.area]}"></i><span class="ni-label">${r.label}</span>${kids.length?'<span class="ni-caret">▸</span>':''}</div>`);
    item.addEventListener('click',()=>go(r.id)); tecla(item,()=>go(r.id));
    nav.appendChild(item);
    if(!kids.length) return;
    const wrap=el(`<div class="nav-children" data-kids="${r.id}"></div>`);
    kids.forEach(k=>{
      if(k.sub){ wrap.appendChild(el(`<div class="nav-sub"><i style="background:${AREA[k.area||r.area]}"></i>${k.sub}</div>`)); return; }
      const ci=el(`<div class="nav-item child" data-nav="${k.id}" role="link" tabindex="0"><span class="ni-dash">—</span><span class="ni-label">${k.label}</span></div>`);
      ci.addEventListener('click',e=>{ e.stopPropagation(); go(k.id); }); tecla(ci,()=>go(k.id));
      wrap.appendChild(ci);
    });
    nav.appendChild(wrap);
  });
}

/* El menú avisa con un degradado cuando queda más arriba o abajo */
function navFade(){
  const n=$('#nav'); if(!n) return;
  n.classList.toggle('mas-arriba', n.scrollTop>2);
  n.classList.toggle('mas-abajo', n.scrollTop+n.clientHeight < n.scrollHeight-2);
}

function go(id, o={}){
  const page=PAGES[id]; if(!page) return;
  currentPage=id;
  const m=NAV_META[id]||{};
  /* la pieza activa (o la que contiene a la sección oculta) se enciende; solo su habitación se abre */
  document.querySelectorAll('.nav-item').forEach(x=>{
    const n=x.dataset.nav, r=x.dataset.room;
    x.classList.toggle('active', n===id || (!!m.parent && n===m.parent));
    if(r){ x.classList.toggle('here', r===m.room); x.classList.toggle('open', r===m.room); }
  });
  document.querySelectorAll('.nav-children').forEach(w=>w.classList.toggle('open', w.dataset.kids===m.room));
  setTimeout(navFade,320);
  $('#crumb-section').innerHTML = m.ix ? `<b>${m.ix}</b> · ${m.crumb||m.label}` : (m.crumb||m.label||id);
  const view=$('#view'), y=view.scrollTop;
  const aviso = EJEMPLO.has(id) ? `<div class="ry-ejemplo">${RY_LED}<span>Tablero de ejemplo · estas cifras todavía no son tuyas</span></div>` : '';
  view.innerHTML = `<div class="view-in${o.quieto?'':' fade'}" style="--area:${AREA[m.area]||AREA.sistema}">${aviso}${page()}</div>`;
  view.scrollTop = o.quieto ? y : 0;
  if(!o.quieto && window.innerWidth<=820) $('.sidebar').classList.remove('open');
  pulsoPintar();
  if(id==='configuracion'){
    getDb()?.auth.getUser().then(({data})=>{
      const c=document.getElementById('cfg-correo');
      if(c) c.textContent = data?.user?.email || 'sin sesión';
    }).catch(()=>{});
  }
}
/* vuelve a dibujar la sección actual sin saltar arriba (al guardar o cosechar una chispa) */
function rerender(){ go(currentPage,{ quieto:true }); }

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
/* ============================================================
   EN VIVO · la cinta de abajo y la barra de arriba, solo con datos reales
   - Mercado: mindicador.cl (dólar, euro, cobre y bitcoin) y la UF oficial del SII
     (función uf de Supabase, porque el SII no deja leer su página desde el navegador), cada 30 min.
   - Clima: donde estés. La ubicación del navegador se redondea a 1 decimal
     (unos 10 km) antes de mandarla a Open-Meteo. Sin permiso: Puerto Varas.
   - Tu pulso: datos de la app (Inglés, La U, chispas) y las becas de la UAI.
   Mientras algo carga se ve "—". Si una fuente falla, la app sigue igual.
   ============================================================ */
const VIVO_ITEMS = [
  ['dolar','DÓLAR'],['euro','EURO'],['uf','UF'],['cobre','COBRE'],['btc','BITCOIN'],
  ['racha','RACHA INGLÉS'],['tarjetas','TARJETAS HOY'],['min','INGLÉS 7 DÍAS'],['creditos','LA U'],['chispas','CHISPAS VIVAS'],['becas','BECAS UAI'],
];
function ticker(){
  const t=$('#ticker'); if(!t) return;
  const html=VIVO_ITEMS.map(([k,l])=>`<span data-k="${k}">${l} <b>—</b> <span class="c"></span></span>`).join('');
  t.innerHTML=html+html;   // dos veces: así la cinta da la vuelta sin salto
}
/* cambia un dato en las dos copias de la cinta, sin reiniciar la animación */
function vivoSet(k, valor, cambio='', dir='', titulo=''){
  document.querySelectorAll(`#ticker [data-k="${k}"]`).forEach(x=>{
    const b=x.querySelector('b'), c=x.querySelector('.c');
    if(b) b.textContent=valor;
    if(c){ c.textContent=cambio; c.className='c'+(dir?' '+dir:''); }
    if(titulo) x.title=titulo;
  });
}
const vivoNum=(n,d=0)=>Number(n).toLocaleString('es-CL',{ minimumFractionDigits:d, maximumFractionDigits:d });
const vivoFecha=f=>`${f.slice(8,10)}-${f.slice(5,7)}-${f.slice(0,4)}`;
async function vivoJson(url, ms=9000){
  const ac=new AbortController(), to=setTimeout(()=>ac.abort(), ms);
  try{ const r=await fetch(url,{ signal:ac.signal, cache:'no-store' }); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ clearTimeout(to); }
}

/* ---------- mercado ---------- */
/* mindicador.cl es lento (a veces 10 a 30 s): se espera hasta 45 s y el último
   valor real queda guardado con su fecha, para mostrarlo al tiro la próxima vez */
const MERCADO_FUENTES=[['dolar','dolar'],['euro','euro'],['cobre','libra_cobre'],['btc','bitcoin']];   // la UF viene del SII
const MERCADO = (()=>{ try{ return JSON.parse(localStorage.getItem('ryu-mercado')||'{}')||{}; }catch(e){ return {}; } })();
function mercadoPintar(k){
  const m=MERCADO[k]; if(!m || !isFinite(m.v)) return;
  let cambio='', dir='';
  if(m.p){ const x=Math.round((m.v-m.p)/m.p*1000)/10; cambio=(x>0?'+':'')+vivoNum(x,1)+'%'; dir=x>0?'up':x<0?'dn':''; }
  const val = k==='cobre' ? `US$ ${vivoNum(m.v,2)}/lb` : k==='btc' ? `US$ ${vivoNum(m.v,0)}` : `$ ${vivoNum(m.v,2)}`;
  vivoSet(k, val, cambio, dir, `Fuente: ${m.s||'mindicador.cl'} · valor del ${vivoFecha(m.f)}${m.p?(m.s==='SII'?' · cambio contra el día anterior':' · cambio contra el dato anterior'):''}`);
  if(k==='dolar'){ const u=document.getElementById('ro-usd'); if(u){ u.textContent='$ '+vivoNum(m.v,2); u.parentElement.title=`Fuente: mindicador.cl · valor del ${vivoFecha(m.f)}`; } }
}
/* la UF del día, del SII */
async function ufSii(){
  const db=getDb(); if(!db) throw new Error('la librería de Supabase no cargó');
  const { data, error }=await db.functions.invoke('uf',{ method:'GET' });
  if(error) throw error;
  if(!data || !isFinite(+data.valor) || !/^\d{4}-\d{2}-\d{2}$/.test(data.fecha||'')) throw new Error(data?.error||'sin datos');
  return data;
}
async function mercadoLoad(reintento){
  const guardar=()=>{ try{ localStorage.setItem('ryu-mercado', JSON.stringify(MERCADO)); }catch(e){} };
  const ufP=Promise.race([ufSii(), new Promise((_,no)=>setTimeout(()=>no(new Error('el SII no respondió a tiempo')),25000))]).then(v=>{
    MERCADO.uf={ v:+v.valor, p:isFinite(+v.anterior)&&+v.anterior>0 ? +v.anterior : null, f:v.fecha, s:'SII' }; mercadoPintar('uf'); guardar(); return 0;
  }, e=>{ console.warn('mercado uf (SII):', e?.message||e); return 1; });
  const res=await Promise.allSettled(MERCADO_FUENTES.map(([,c])=>vivoJson('https://mindicador.cl/api/'+c, 45000)));
  let fallas=0;
  res.forEach((r,i)=>{
    const k=MERCADO_FUENTES[i][0], serie=r.status==='fulfilled' ? r.value?.serie : null;
    if(!Array.isArray(serie) || !serie.length || !isFinite(+serie[0].valor)){ fallas++; console.warn('mercado '+k+':', r.reason?.message||'sin datos'); return; }
    MERCADO[k]={ v:+serie[0].valor, p:serie[1]&&isFinite(+serie[1].valor) ? +serie[1].valor : null, f:String(serie[0].fecha).slice(0,10) };
    mercadoPintar(k);
  });
  guardar();
  fallas+=await ufP;
  if(fallas && !reintento) setTimeout(()=>mercadoLoad(true), 2*60*1000);   // un segundo intento a los 2 minutos
}

/* ---------- clima donde estés ---------- */
const CLIMA = { u:null, pidiendo:false };
const CLIMA_RESPALDO = { lat:-41.3, lon:-73.0, nombre:'P. Varas · respaldo' };
function climaGuardada(){ try{ const g=JSON.parse(localStorage.getItem('ryu-ubicacion')||'null'); return g && isFinite(g.lat) && isFinite(g.lon) ? g : null; }catch(e){ return null; } }
function climaTxt(w){
  if(w===0) return 'despejado'; if(w===1) return 'casi despejado'; if(w===2) return 'nubosidad parcial'; if(w===3) return 'nublado';
  if(w<=48) return 'niebla'; if(w<=57) return 'llovizna'; if(w<=67) return 'lluvia'; if(w<=77) return 'nieve';
  if(w<=82) return 'chubascos'; if(w<=86) return 'nieve'; return 'tormenta';
}
async function climaPintar(u){
  CLIMA.u=u;
  const lbl=document.getElementById('ro-weather-l'), el=document.getElementById('ro-weather');
  if(lbl) lbl.textContent=u.nombre;
  try{
    const d=await vivoJson(`https://api.open-meteo.com/v1/forecast?latitude=${u.lat}&longitude=${u.lon}&current=temperature_2m,weather_code&timezone=auto`);
    const c=d?.current; if(!c || !isFinite(c.temperature_2m)) throw new Error('sin datos');
    if(el){ el.textContent=`${Math.round(c.temperature_2m)}° ${climaTxt(c.weather_code)}`; el.parentElement.title=`Fuente: Open-Meteo · ${u.nombre}`; }
  }catch(e){ console.warn('clima:', e?.message||e); }
}
function climaLoad(){
  if(CLIMA.pidiendo) return; CLIMA.pidiendo=true;
  const fin=u=>{ CLIMA.pidiendo=false; clearTimeout(espera); climaPintar(u); };
  // si nadie contesta el permiso en 12 s, se muestra el respaldo (y se corrige si después llega la ubicación)
  const espera=setTimeout(()=>{ if(!CLIMA.u) climaPintar(CLIMA_RESPALDO); }, 12000);
  if(!('geolocation' in navigator)) return fin(CLIMA_RESPALDO);
  navigator.geolocation.getCurrentPosition(p=>{
    const u={ lat:Math.round(p.coords.latitude*10)/10, lon:Math.round(p.coords.longitude*10)/10 };
    try{ localStorage.setItem('ryu-ubicacion', JSON.stringify({ ...u, t:Date.now() })); }catch(e){}
    fin({ ...u, nombre:'Aquí' });
  }, err=>{
    // negaste el permiso: Puerto Varas. Si solo falló la señal: la última ubicación conocida
    const g=err && err.code===1 ? null : climaGuardada();
    fin(g ? { lat:g.lat, lon:g.lon, nombre:'Última ubicación' } : CLIMA_RESPALDO);
  }, { timeout:10000, maximumAge:30*60*1000, enableHighAccuracy:false });
}

/* ---------- tu pulso ---------- */
function pulsoPintar(){
  try{
    if(typeof IN!=='undefined' && IN.estado==='ok' && typeof inRacha==='function'){
      const r=inRacha();
      vivoSet('racha', `${r.n} ${r.n===1?'día':'días'}`, r.n&&!r.hoy?'hoy pendiente':'', '', 'Tu racha de estudio en la habitación Inglés');
      vivoSet('tarjetas', String(inTarjetasPendientes()), '', '', 'Tarjetas de vocabulario que tocan hoy');
      vivoSet('min', `${inMinutos(-6)} min`, '', '', 'Minutos de inglés en los últimos 7 días');
    }
    if(typeof U!=='undefined' && U.estado==='ok' && typeof uCarrera==='function'){
      let ap=0, n=0, h=0; Object.keys(CARRERAS).forEach(c=>{ const x=uCarrera(c); ap+=x.ap; n+=x.n; h+=x.horas; });
      vivoSet('creditos', `${ap}/${n} ramos`, `${uH(h)} h`, '', 'Ramos aprobados y horas anotadas en tus tres licenciaturas');
    }
    if(CHISPAS_ESTADO==='ok') vivoSet('chispas', String(CHISPAS.filter(c=>c.estado==='viva').length), '', '', 'Chispas que todavía no se cosechan');
    const b=FECHAS_MUNDO.find(f=>/becas/i.test(f.txt(2)));
    if(b){ const n=diasHasta(b.iso); vivoSet('becas', n>1?`${n} días`:n===1?'mañana':n===0?'hoy':'cerradas', '', '', `Cierre de las becas de la UAI: ${vivoFecha(b.iso)}`); }
  }catch(e){ console.warn('pulso:', e?.message||e); }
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
/* en modo demo, ?demo=u abre directo esa sección (para revisar el diseño) */
const ryDemoPag = RYU_DEMO && new URLSearchParams(location.search).get('demo');
go(ryDemoPag && PAGES[ryDemoPag] ? ryDemoPag : 'dashboard');
arrancarSesion(); // muestra la pantalla de acceso o entra si hay sesión
/* BORDE VIVO: en pantallas grandes el menú no se ve. Aparece al llevar el mouse
   al borde izquierdo, como el Dock del Mac, y se va al alejarse. En el iPad
   (sin mouse) lo abre el logo de la barra de arriba. */
const BORDE = { sb:document.querySelector('.sidebar'), t:null,
  tactil: matchMedia('(hover: none)').matches, grande:()=>window.innerWidth>820,
  poner(abierto, ms){ clearTimeout(this.t); this.t=setTimeout(()=>this.sb.classList.toggle('abierto',abierto), ms); } };
(function(){
  const { sb }=BORDE, borde=document.getElementById('borde'), logo=document.getElementById('top-logo');
  if(borde && !BORDE.tactil) borde.addEventListener('mouseenter',()=>{ if(BORDE.grande()) BORDE.poner(true,60); });
  if(borde) borde.addEventListener('mouseleave',()=>{ if(!sb.classList.contains('abierto')) clearTimeout(BORDE.t); });
  if(!BORDE.tactil){
    sb.addEventListener('mouseenter',()=>clearTimeout(BORDE.t));
    sb.addEventListener('mouseleave',()=>BORDE.poner(false,260));
  }
  // con el teclado (Tab) también aparece, y se va al salir
  sb.addEventListener('focusin',e=>{ if(BORDE.grande() && e.target.matches(':focus-visible')) BORDE.poner(true,0); });
  sb.addEventListener('focusout',e=>{ if(!sb.contains(e.relatedTarget)) BORDE.poner(false,120); });
  // en el iPad: elegir una habitación lo cierra
  sb.addEventListener('click',e=>{ if(BORDE.tactil && e.target.closest('.nav-item')) BORDE.poner(false,0); });
  if(logo) logo.addEventListener('click',e=>{
    e.stopPropagation();
    if(BORDE.tactil && BORDE.grande()){ sb.classList.toggle('abierto'); return; }
    go('dashboard');
  });
  document.querySelector('.logo').addEventListener('click',()=>{ go('dashboard'); if(BORDE.tactil) BORDE.poner(false,0); });
  document.addEventListener('click',e=>{ if(BORDE.grande() && !sb.contains(e.target)) BORDE.poner(false,0); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && sb.classList.contains('abierto')) BORDE.poner(false,0); });
  window.addEventListener('resize',()=>{ if(!BORDE.grande()) sb.classList.remove('abierto'); });
})();
$('#settings-btn').addEventListener('click',()=>go('configuracion'));
$('#logout-btn').addEventListener('click',authSalir);
boot();
clock(); setInterval(clock,1000);
ticker(); pulsoPintar();
[...MERCADO_FUENTES.map(([k])=>k),'uf'].forEach(k=>mercadoPintar(k));   // el último valor real guardado, mientras llega el nuevo
mercadoLoad(); setInterval(()=>mercadoLoad(), 30*60*1000);
setInterval(()=>{ if(CLIMA.u) climaLoad(); pulsoPintar(); }, 20*60*1000);
if(RYU_DEMO) climaLoad();
