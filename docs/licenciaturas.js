/* ============================================================
   RYUZAKI — licenciaturas.js
   La U en serio: una licenciatura por facultad, con malla de 8 semestres,
   ramos con prerrequisitos, unidades con lectura obligatoria, guía,
   quiz, problemas de demostración y prueba, notas de 1 a 7 y créditos.
   En paralelo, "El borde": lo avanzado, con un medidor de cuánto te falta.
   Las mallas son una propuesta de Watari: se ajustan contigo.
   Tu historia académica vive en Supabase (migrations/006_licenciaturas.sql).
   ============================================================ */
const UP = (q,sol) => ({ t:'prob', q, sol });

/* ---------- la biblioteca: solo libros reales ---------- */
const U_LIBROS = {
  velleman:['Daniel J. Velleman','How to Prove It: A Structured Approach','Cambridge · 3ª ed.',''],
  hammack:['Richard Hammack','Book of Proof','3ª ed.','Gratis en línea'],
  spivak:['Michael Spivak','Calculus','4ª ed.',''],
  strang:['Gilbert Strang','Introduction to Linear Algebra','',''],
  axler:['Sheldon Axler','Linear Algebra Done Right','Springer · 4ª ed.','Gratis en línea'],
  blitzstein:['Joseph K. Blitzstein y Jessica Hwang','Introduction to Probability','2ª ed.','Gratis en línea'],
  abbott:['Stephen Abbott','Understanding Analysis','',''],
  rosen:['Kenneth H. Rosen','Discrete Mathematics and Its Applications','',''],
  boyce:['William E. Boyce y Richard C. DiPrima','Elementary Differential Equations','',''],
  rudin:['Walter Rudin','Principles of Mathematical Analysis','',''],
  pinter:['Charles C. Pinter','A Book of Abstract Algebra','',''],
  dummit:['David S. Dummit y Richard M. Foote','Abstract Algebra','',''],
  hubbard:['John H. Hubbard y Barbara Burke Hubbard','Vector Calculus, Linear Algebra, and Differential Forms','',''],
  needham:['Tristan Needham','Visual Complex Analysis','',''],
  niven:['Ivan Niven, Herbert Zuckerman y Hugh Montgomery','An Introduction to the Theory of Numbers','',''],
  munkres:['James Munkres','Topology','',''],
  enderton:['Herbert Enderton','A Mathematical Introduction to Logic','',''],
  casella:['George Casella y Roger Berger','Statistical Inference','',''],
  docarmo:['Manfredo do Carmo','Differential Geometry of Curves and Surfaces','',''],
  kreyszig:['Erwin Kreyszig','Introductory Functional Analysis with Applications','',''],
  endertonset:['Herbert Enderton','Elements of Set Theory','',''],
  apostol:['Tom M. Apostol','Introduction to Analytic Number Theory','',''],
  kenny:['Anthony Kenny','A New History of Western Philosophy','',''],
  copi:['Irving M. Copi','Introducción a la lógica','',''],
  copleston:['Frederick Copleston','Historia de la filosofía','',''],
  platon:['Platón','Apología · Fedón · República','',''],
  aristoteles:['Aristóteles','Ética a Nicómaco · Metafísica','',''],
  estoicos:['Epicteto, Séneca y Marco Aurelio','Enquiridión · Cartas a Lucilio · Meditaciones','',''],
  agustin:['Agustín de Hipona','Confesiones · La ciudad de Dios','',''],
  aquino:['Tomás de Aquino','Suma teológica (selección)','',''],
  macintyre:['Alasdair MacIntyre','Tras la virtud','',''],
  racionalistas:['Descartes, Spinoza y Leibniz','Meditaciones · Ética · Monadología','',''],
  empiristas:['Locke, Berkeley y Hume','Ensayo · Principios · Investigación sobre el entendimiento humano','',''],
  politica:['Hobbes, Locke y Rousseau','Leviatán · Segundo tratado · El contrato social','',''],
  kant:['Immanuel Kant','Crítica de la razón pura','',''],
  hegel:['G. W. F. Hegel','Fenomenología del espíritu','',''],
  plantinga:['Alvin Plantinga','God, Freedom, and Evil','',''],
  fenomenologia:['Edmund Husserl y Martin Heidegger','Ideas I · Ser y tiempo','',''],
  existencia:['Kierkegaard, Nietzsche y Sartre','Temor y temblor · Así habló Zaratustra · El existencialismo es un humanismo','',''],
  analitica:['Frege, Russell y Wittgenstein','Sobre sentido y referencia · Sobre la denotación · Tractatus','',''],
  mente:['Thomas Nagel y David Chalmers','What Is It Like to Be a Bat? · The Conscious Mind','',''],
  hermeneutica:['Hans-Georg Gadamer y Paul Ricoeur','Verdad y método · Tiempo y narración','',''],
  aldwell:['Edward Aldwell y Carl Schachter','Harmony and Voice Leading','',''],
  kostkapayne:['Stefan Kostka y Dorothy Payne','Tonal Harmony','',''],
  fux:['Johann Joseph Fux (trad. Alfred Mann)','The Study of Counterpoint · Gradus ad Parnassum','',''],
  bach:['J. S. Bach','Corales a cuatro voces · Invenciones · El clave bien temperado','',''],
  burkholder:['J. Peter Burkholder, Donald J. Grout y Claude V. Palisca','A History of Western Music','',''],
  caplin:['William E. Caplin','Classical Form','',''],
  levine:['Mark Levine','The Jazz Theory Book','',''],
  adler:['Samuel Adler','The Study of Orchestration','',''],
  forte:['Allen Forte y Steven E. Gilbert','Introduction to Schenkerian Analysis','',''],
  kostka20:['Stefan Kostka','Materials and Techniques of Post-Tonal Music','',''],
  owsinski:['Bobby Owsinski',"The Mixing Engineer's Handbook",'',''],
};

/* ---------- MATEMÁTICAS · primer año completo ---------- */
const MAT_U = {
MAT101:[
  { t:'Lógica proposicional', lect:'Velleman, cap. 1 (Sentential Logic). Apoyo: Hammack, cap. 2.', guia:'Todos los ejercicios impares de cada sección del capítulo 1. Después, vuelve a los que fallaste.',
    quiz:[M('¿Cuál es la negación de "P y Q"?',['no P o no Q','no P y no Q','P o Q'],0,'Ley de De Morgan: ¬(P ∧ Q) ≡ ¬P ∨ ¬Q.'),
          M('La implicación P → Q es falsa solo cuando…',['P es verdadera y Q es falsa','P es falsa y Q es verdadera','ambas son falsas'],0,'Una implicación solo falla si la hipótesis se cumple y la conclusión no.'),
          M('¿Cuál es la contrapositiva de "si llueve, el suelo está mojado"?',['Si el suelo no está mojado, no llueve','Si el suelo está mojado, llueve','Si no llueve, el suelo no está mojado'],0,'La contrapositiva de P → Q es ¬Q → ¬P y es equivalente. Las otras son la recíproca y la inversa, que no lo son.'),
          M('P → Q es lógicamente equivalente a…',['¬P ∨ Q','P ∨ ¬Q','¬P ∧ Q'],0,'O la hipótesis falla, o la conclusión se cumple.')],
    prob:[UP('Demuestra con una tabla de verdad que ¬(P ∨ Q) ≡ ¬P ∧ ¬Q.','En las cuatro filas (V,V), (V,F), (F,V), (F,F), ¬(P ∨ Q) vale F, F, F, V y ¬P ∧ ¬Q también vale F, F, F, V. Coinciden fila por fila: son equivalentes (ley de De Morgan).'),
          UP('¿Es (P → Q) ∧ (Q → P) lo mismo que P ↔ Q? Justifica.','Sí. P ↔ Q es verdadera exactamente cuando P y Q tienen el mismo valor. Si coinciden, las dos implicaciones son verdaderas; si difieren, una de ellas tiene hipótesis verdadera y conclusión falsa.')] },
  { t:'Cuantificadores', lect:'Velleman, cap. 2 (Quantificational Logic). Apoyo: Hammack, cap. 2.', guia:'Ejercicios impares del capítulo 2. Escribe cada negación en palabras antes de hacerlo en símbolos.',
    quiz:[M('La negación de "∀x, P(x)" es…',['∃x tal que ¬P(x)','∀x, ¬P(x)','∃x tal que P(x)'],0,'Negar "para todo" es afirmar que existe un contraejemplo.'),
          M('"Todo número real tiene un cuadrado no negativo" se escribe:',['∀x ∈ ℝ, x² ≥ 0','∃x ∈ ℝ, x² ≥ 0','∀x ∈ ℝ, x² > 0'],0,'Para todo x real, x² ≥ 0 (0² = 0, por eso es ≥ y no >).'),
          M('¿Qué afirmación es verdadera en ℕ = {1, 2, 3, …}?',['∀x ∃y (y > x)','∃y ∀x (y > x)','∃x ∀y (y > x)'],0,'Para cada número hay uno mayor, pero no hay un número mayor que todos. El orden de los cuantificadores cambia el significado.'),
          M('La negación de "∀ε > 0 ∃δ > 0 tal que P(ε, δ)" es…',['∃ε > 0 tal que ∀δ > 0, ¬P(ε, δ)','∀ε > 0 ∃δ > 0, ¬P(ε, δ)','∃ε > 0 ∃δ > 0, ¬P(ε, δ)'],0,'Se invierte cada cuantificador y se niega lo de adentro. Es lo que harás en Cálculo al negar la definición de límite.')],
    prob:[UP('Escribe en símbolos y niega: "Hay un estudiante que leyó todos los libros".','∃e ∀l Leyó(e, l). Negación: ∀e ∃l ¬Leyó(e, l): "todo estudiante dejó al menos un libro sin leer".'),
          UP('Demuestra que ∃x ∀y P(x, y) implica ∀y ∃x P(x, y). ¿Vale la recíproca?','Si un x₀ cumple P(x₀, y) para todo y, entonces para cada y basta tomar x = x₀. La recíproca es falsa: en ℕ, ∀y ∃x (x > y) es verdadera, pero ∃x ∀y (x > y) es falsa.')] },
  { t:'Técnicas de demostración', lect:'Velleman, cap. 3 (Proofs). Apoyo: Hammack, caps. 4 a 6.', guia:'Capítulo 3 completo: es el corazón del ramo. Escribe cada demostración en limpio, como si fuera para otro.',
    quiz:[M('Para demostrar "si n² es par, entonces n es par", lo más directo es…',['probar la contrapositiva: si n es impar, n² es impar','suponer n par y calcular n²','dar ejemplos con n = 2, 4, 6'],0,'La contrapositiva es equivalente y más fácil: (2k + 1)² = 2(2k² + 2k) + 1, que es impar.'),
          M('Una demostración por contradicción empieza…',['suponiendo que la conclusión es falsa','suponiendo que la hipótesis es falsa','probando casos particulares'],0,'Se supone la negación de lo que quieres probar y se llega a algo imposible.'),
          M('Para refutar "todo primo es impar" basta…',['un contraejemplo: el 2','una demostración general','probar que hay infinitos primos impares'],0,'Una afirmación universal cae con un solo contraejemplo.'),
          M('Para probar P ↔ Q hay que probar…',['P → Q y Q → P','solo P → Q','P y Q por separado'],0,'Un "si y solo si" son dos implicaciones.')],
    prob:[UP('Demuestra que la suma de dos números pares es par.','Sean a = 2m y b = 2n con m, n enteros. Entonces a + b = 2m + 2n = 2(m + n), y m + n es entero: a + b es par.'),
          UP('Demuestra que √2 es irracional.','Supón √2 = p/q con p, q enteros sin factores comunes. Entonces p² = 2q²: p² es par, así que p es par, p = 2k. Luego 4k² = 2q², es decir q² = 2k², y q también es par. Ambos comparten el factor 2: contradicción.')] },
  { t:'Conjuntos y relaciones', lect:'Velleman, secciones 1.3–1.4 (conjuntos) y cap. 4 (Relations).', guia:'Ejercicios de las secciones 1.3, 1.4 y del capítulo 4. Dibuja diagramas de Venn y grafos de relaciones.',
    quiz:[M('Si A = {1, 2, 3} y B = {2, 3, 4}, entonces A ∩ B es…',['{2, 3}','{1, 2, 3, 4}','{1, 4}'],0,'La intersección son los elementos comunes.'),
          M('¿Cuántos subconjuntos tiene un conjunto de 3 elementos?',['8','6','3'],0,'Cada elemento está o no está: 2³ = 8, incluyendo ∅ y el propio conjunto.'),
          M('Una relación de equivalencia es…',['reflexiva, simétrica y transitiva','reflexiva, antisimétrica y transitiva','simétrica y total'],0,'Con antisimétrica en vez de simétrica, sería un orden parcial.'),
          M('Si A = {a, b} y B = {1, 2, 3}, A × B tiene…',['6 elementos','5 elementos','8 elementos'],0,'|A × B| = |A|·|B| = 2·3 = 6 pares ordenados.')],
    prob:[UP('Demuestra que A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C).','⊆: si x ∈ A y x ∈ B ∪ C, entonces x ∈ B o x ∈ C; en el primer caso x ∈ A ∩ B y en el segundo x ∈ A ∩ C. ⊇: si x ∈ A ∩ B, entonces x ∈ A y x ∈ B ⊆ B ∪ C; igual con A ∩ C. Por doble inclusión, son iguales.'),
          UP('En ℤ, define a ~ b si a − b es múltiplo de 3. Demuestra que es una relación de equivalencia.','Reflexiva: a − a = 0 = 3·0. Simétrica: si a − b = 3k, entonces b − a = 3(−k). Transitiva: si a − b = 3k y b − c = 3m, entonces a − c = 3(k + m). Sus clases son los restos 0, 1 y 2 módulo 3.')] },
  { t:'Funciones', lect:'Velleman, cap. 5 (Functions). Apoyo: Hammack, cap. 12.', guia:'Ejercicios impares del capítulo 5. Para cada función, decide si es inyectiva, sobreyectiva o biyectiva, y demuéstralo.',
    quiz:[M('f: ℝ → ℝ, f(x) = x², es…',['ni inyectiva ni sobreyectiva','biyectiva','inyectiva pero no sobreyectiva'],0,'f(−1) = f(1), así que no es inyectiva; ningún x da −1, así que no es sobreyectiva.'),
          M('Una función tiene inversa si y solo si es…',['biyectiva','inyectiva','sobreyectiva'],0,'Inyectiva para volver sin ambigüedad, sobreyectiva para que todo tenga preimagen.'),
          M('Si f(x) = 2x + 1 y g(x) = x², entonces (g ∘ f)(1) es…',['9','3','5'],0,'Primero f: f(1) = 3. Después g: g(3) = 9.'),
          M('La composición de dos funciones inyectivas es…',['siempre inyectiva','inyectiva solo si son iguales','nunca inyectiva'],0,'Si g(f(x)) = g(f(y)), por la inyectividad de g, f(x) = f(y), y por la de f, x = y.')],
    prob:[UP('Demuestra que f: ℝ → ℝ, f(x) = 3x − 5, es biyectiva y encuentra su inversa.','Inyectiva: 3x − 5 = 3y − 5 ⇒ x = y. Sobreyectiva: dado y, x = (y + 5)/3 cumple f(x) = y. Inversa: f⁻¹(y) = (y + 5)/3.'),
          UP('Demuestra que si g ∘ f es inyectiva, entonces f es inyectiva.','Si f(x) = f(y), aplicando g queda g(f(x)) = g(f(y)); como g ∘ f es inyectiva, x = y.')] },
  { t:'Inducción', lect:'Velleman, cap. 6 (Mathematical Induction). Apoyo: Hammack, cap. 10.', guia:'Ejercicios impares del capítulo 6. En cada uno, escribe por separado el caso base, la hipótesis y el paso.',
    quiz:[M('Una demostración por inducción necesita…',['caso base y paso inductivo','solo el paso inductivo','probar muchos casos'],0,'Base: vale para el primero. Paso: si vale para n, vale para n + 1.'),
          M('1 + 2 + … + n es igual a…',['n(n + 1)/2','n²','n(n − 1)/2'],0,'La fórmula de Gauss. Para n = 4: 1 + 2 + 3 + 4 = 10 = 4·5/2.'),
          M('En el paso inductivo, la hipótesis de inducción es…',['suponer que vale para n','suponer que vale para n + 1','probar el caso n = 1'],0,'Se supone P(n) y con eso se demuestra P(n + 1).'),
          M('1 + 3 + 5 + … + (2n − 1) es igual a…',['n²','2n²','n(n + 1)'],0,'La suma de los primeros n impares es n². Para n = 3: 1 + 3 + 5 = 9.')],
    prob:[UP('Demuestra por inducción que 1 + 2 + … + n = n(n + 1)/2.','Base: n = 1, 1 = 1·2/2. Paso: si 1 + … + n = n(n + 1)/2, entonces 1 + … + n + (n + 1) = n(n + 1)/2 + (n + 1) = (n + 1)(n + 2)/2, que es la fórmula para n + 1.'),
          UP('Demuestra que 2ⁿ > n para todo n ≥ 1.','Base: 2¹ = 2 > 1. Paso: si 2ⁿ > n, entonces 2ⁿ⁺¹ = 2·2ⁿ > 2n = n + n ≥ n + 1, porque n ≥ 1.')] },
],
MAT102:[
  { t:'Las propiedades de los números', lect:'Spivak, cap. 1 (Basic Properties of Numbers).', guia:'Problemas del capítulo 1: haz al menos los primeros diez. Spivak no tiene relleno: cada problema enseña algo.',
    quiz:[M('¿Cuál es la desigualdad triangular?',['|a + b| ≤ |a| + |b|','|a + b| ≥ |a| + |b|','|a·b| ≤ |a| + |b|'],0,'La herramienta más usada de todo el curso.'),
          M('Si a < b y c < 0, entonces…',['ac > bc','ac < bc','ac = bc'],0,'Multiplicar por un negativo invierte la desigualdad.'),
          M('|x − 3| < 2 equivale a…',['1 < x < 5','x < 5','−2 < x < 2'],0,'|x − 3| < 2 ⇔ −2 < x − 3 < 2 ⇔ 1 < x < 5: los x a menos de 2 del 3.'),
          M('¿Por qué no se puede dividir por cero, según los axiomas?',['0 no tiene inverso multiplicativo','porque da infinito','es una convención arbitraria'],0,'Los axiomas dan inverso solo a a ≠ 0. Si 0 tuviera inverso, 1 = 0·0⁻¹ = 0.')],
    prob:[UP('Demuestra a partir de los axiomas que a·0 = 0.','a·0 = a·(0 + 0) = a·0 + a·0. Sumando −(a·0) a ambos lados: 0 = a·0.'),
          UP('Demuestra que si 0 < a < b, entonces a² < b².','Como a > 0 y a < b, multiplicando: a·a < a·b. Como b > 0 y a < b: a·b < b·b. Por transitividad, a² < b².')] },
  { t:'Inducción y tipos de números', lect:'Spivak, cap. 2 (Numbers of Various Sorts).', guia:'Problemas del capítulo 2, sobre todo los de inducción y los de irracionalidad.',
    quiz:[M('¿Cuál de estos números es irracional?',['√3','0,333…','22/7'],0,'0,333… = 1/3 y 22/7 son racionales; √3 no es cociente de enteros.'),
          M('La suma de un racional y un irracional es…',['siempre irracional','siempre racional','puede ser cualquiera'],0,'Si r + x = s con r y s racionales, x = s − r sería racional: contradicción.'),
          M('El principio del buen orden dice que…',['todo subconjunto no vacío de ℕ tiene un mínimo','todo conjunto tiene un mínimo','ℕ tiene un máximo'],0,'Es equivalente a la inducción.'),
          M('¿Cuánto vale el binomial (5 sobre 2)?',['10','20','5'],0,'5!/(2!·3!) = 120/12 = 10.')],
    prob:[UP('Demuestra por inducción que 1 + r + … + rⁿ = (1 − rⁿ⁺¹)/(1 − r) si r ≠ 1.','Base n = 0: 1 = (1 − r)/(1 − r). Paso: (1 − rⁿ⁺¹)/(1 − r) + rⁿ⁺¹ = (1 − rⁿ⁺¹ + rⁿ⁺¹ − rⁿ⁺²)/(1 − r) = (1 − rⁿ⁺²)/(1 − r).'),
          UP('Demuestra que √6 es irracional.','Supón √6 = p/q en mínimos términos. Entonces p² = 6q², así que p es par: p = 2k. Queda 4k² = 6q², es decir 2k² = 3q²; entonces 3q² es par y q también lo es. Ambos pares: contradicción.')] },
  { t:'Funciones y gráficos', lect:'Spivak, caps. 3 y 4 (Functions; Graphs).', guia:'Problemas de los capítulos 3 y 4. Dibuja cada gráfico a mano antes de mirar cualquier software.',
    quiz:[M('El dominio de f(x) = 1/(x − 2) es…',['ℝ sin el 2','ℝ','x > 2'],0,'Solo falla donde se anula el denominador.'),
          M('f es par si…',['f(−x) = f(x)','f(−x) = −f(x)','f(x) ≥ 0'],0,'Simétrica respecto al eje y, como x² o cos x.'),
          M('El gráfico de f(x − 3) es el de f…',['desplazado 3 a la derecha','desplazado 3 a la izquierda','subido 3'],0,'f(x − 3) alcanza en x = 3 lo que f alcanzaba en 0.'),
          M('f(x) = x³ es…',['impar','par','ni par ni impar'],0,'(−x)³ = −x³.')],
    prob:[UP('Demuestra que toda función f: ℝ → ℝ es suma de una función par y una impar.','f(x) = [f(x) + f(−x)]/2 + [f(x) − f(−x)]/2. La primera es par y la segunda impar: cámbiales x por −x y compruébalo.'),
          UP('Si f y g son crecientes, ¿es f + g creciente? ¿Y f·g?','f + g sí: si x < y, f(x) ≤ f(y) y g(x) ≤ g(y), y se suman. f·g no siempre: f(x) = g(x) = x son crecientes, pero x² decrece en los negativos.')] },
  { t:'Límites', lect:'Spivak, cap. 5 (Limits).', guia:'El capítulo más importante del primer año. Problemas del capítulo 5: escribe cada δ explícitamente.',
    quiz:[M('lím x→2 de (x² − 4)/(x − 2) es…',['4','0','no existe'],0,'Para x ≠ 2 la expresión es x + 2, que tiende a 4.'),
          M('En la definición ε-δ de lím x→a f(x) = L, ¿qué se elige primero?',['ε, cualquiera; después se busca δ','δ, y después ε','los dos a la vez'],0,'Para todo ε > 0 existe δ > 0 tal que 0 < |x − a| < δ ⇒ |f(x) − L| < ε.'),
          M('lím x→0 de sen(x)/x es…',['1','0','no existe'],0,'El límite fundamental de la trigonometría.'),
          M('lím x→0 de sen(1/x)…',['no existe','es 0','es 1'],0,'Oscila entre −1 y 1 infinitas veces cerca de 0.')],
    prob:[UP('Demuestra con ε-δ que lím x→3 de (2x + 1) = 7.','Dado ε > 0, toma δ = ε/2. Si 0 < |x − 3| < δ, entonces |(2x + 1) − 7| = 2|x − 3| < 2δ = ε.'),
          UP('Demuestra con ε-δ que lím x→2 de x² = 4.','|x² − 4| = |x − 2|·|x + 2|. Si |x − 2| < 1, entonces 1 < x < 3 y |x + 2| < 5. Dado ε, toma δ = mín(1, ε/5): |x² − 4| < 5δ ≤ ε.')] },
  { t:'Continuidad y los tres teoremas difíciles', lect:'Spivak, caps. 6 y 7 (Continuous Functions; Three Hard Theorems).', guia:'Problemas de los capítulos 6 y 7. Los "tres teoremas difíciles" se demuestran recién en el capítulo 8: aquí apréndelos y úsalos.',
    quiz:[M('Si f es continua en [a, b] y f(a) < 0 < f(b), el teorema del valor intermedio asegura que…',['existe c en (a, b) con f(c) = 0','f es creciente','f tiene un máximo en c'],0,'Una función continua no salta: para cambiar de signo tiene que pasar por cero.'),
          M('Toda función continua en un intervalo cerrado [a, b]…',['alcanza un máximo y un mínimo','es derivable','es acotada solo si es creciente'],0,'Es el teorema de los valores extremos.'),
          M('f(x) = 1/x en (0, 1] es…',['continua pero no acotada','acotada','discontinua'],0,'El intervalo no es cerrado: el teorema no aplica.'),
          M('¿Tiene x⁵ + x − 1 = 0 alguna raíz entre 0 y 1?',['Sí, por el valor intermedio','No','Solo si el grado es par'],0,'f(0) = −1 < 0 y f(1) = 1 > 0, y f es continua.')],
    prob:[UP('Demuestra que todo polinomio de grado impar tiene una raíz real.','Si el coeficiente principal es positivo, p(x) → +∞ cuando x → +∞ y p(x) → −∞ cuando x → −∞: hay a con p(a) < 0 y b con p(b) > 0. Por el valor intermedio existe c con p(c) = 0. Si es negativo, aplica lo mismo a −p.'),
          UP('Demuestra que si f es continua en a y f(a) > 0, entonces f > 0 en todo un intervalo alrededor de a.','Toma ε = f(a)/2. Existe δ tal que |x − a| < δ ⇒ |f(x) − f(a)| < f(a)/2, y entonces f(x) > f(a)/2 > 0.')] },
  { t:'El supremo', lect:'Spivak, cap. 8 (Least Upper Bounds).', guia:'Problemas del capítulo 8. Aquí se demuestran por fin los tres teoremas difíciles: reescribe esas demostraciones con tus palabras.',
    quiz:[M('El supremo de {1 − 1/n : n ∈ ℕ} es…',['1','0','no tiene'],0,'Los términos se acercan a 1 sin alcanzarlo: 1 es la menor cota superior.'),
          M('El axioma de completitud dice que…',['todo conjunto no vacío y acotado superiormente tiene supremo','todo conjunto tiene máximo','ℝ es numerable'],0,'Es lo que distingue a ℝ de ℚ.'),
          M('El conjunto {x ∈ ℚ : x² < 2}, ¿tiene supremo en ℚ?',['No','Sí, 1,5','Sí, 2'],0,'Su supremo en ℝ es √2, que no es racional. Por eso ℚ no es completo.'),
          M('Si s = sup A, entonces para todo ε > 0…',['existe a ∈ A con a > s − ε','todos los a cumplen a > s − ε','s − ε es cota superior'],0,'s − ε ya no es cota superior, así que algún elemento lo supera.')],
    prob:[UP('Demuestra que el supremo, si existe, es único.','Si s y t son supremos, ambos son cotas superiores y cada uno es la menor: s ≤ t y t ≤ s, luego s = t.'),
          UP('Demuestra la propiedad arquimediana: ℕ no está acotado superiormente en ℝ.','Si lo estuviera, tendría supremo s. Entonces s − 1 no es cota: existe n ∈ ℕ con n > s − 1, y así n + 1 > s con n + 1 ∈ ℕ. Contradicción.')] },
],
MAT103:[
  { t:'Vectores y sistemas lineales', lect:'Strang, caps. 1 y 2 (vectores; resolver ecuaciones lineales).', guia:'Problemas de las secciones 1.1–1.3 y 2.1–2.3. Resuelve cada sistema por eliminación, sin calculadora.',
    quiz:[M('El producto punto de (1, 2, 3) y (4, −5, 6) es…',['12','0','32'],0,'4 − 10 + 18 = 12.'),
          M('Dos vectores son ortogonales si…',['su producto punto es 0','tienen el mismo largo','son paralelos'],0,'v · w = 0.'),
          M('El sistema x + y = 2, x − y = 0 tiene…',['una solución: (1, 1)','infinitas soluciones','ninguna solución'],0,'Sumando: 2x = 2, x = 1, y = 1.'),
          M('Un sistema lineal puede tener…',['0, 1 o infinitas soluciones','exactamente 2 soluciones','solo una solución'],0,'Si tiene dos, tiene toda la recta que las une.')],
    prob:[UP('Resuelve por eliminación: x + 2y + z = 2, 3x + 8y + z = 12, 4y + z = 2.','Restando 3 veces la primera a la segunda: 2y − 2z = 6. Restando 2 veces esa a la tercera: 5z = −10, z = −2. Entonces y = 1 y x = 2.'),
          UP('¿Para qué valor de c tiene solución el sistema x + y = 1, 2x + 2y = c?','Solo si c = 2: entonces la segunda ecuación es el doble de la primera y hay infinitas soluciones (la recta x + y = 1). Si c ≠ 2, no hay ninguna.')] },
  { t:'Matrices', lect:'Strang, cap. 2 (eliminación con matrices, inversas, A = LU).', guia:'Problemas de las secciones 2.4 a 2.6. Multiplica matrices a mano hasta que sea automático.',
    quiz:[M('Si A es 2×3 y B es 3×4, AB es…',['2×4','3×3','no se puede multiplicar'],0,'(2×3)(3×4) = 2×4: las dimensiones de adentro deben coincidir.'),
          M('En general, AB y BA…',['no son iguales','son iguales','son inversas'],0,'El producto de matrices no es conmutativo.'),
          M('La inversa de diag(2, 4) es…',['diag(1/2, 1/4)','diag(−2, −4)','diag(4, 2)'],0,'En una diagonal se invierte cada entrada.'),
          M('(AB)⁻¹ es igual a…',['B⁻¹A⁻¹','A⁻¹B⁻¹','AB'],0,'Se invierte el orden: (AB)(B⁻¹A⁻¹) = I.')],
    prob:[UP('Calcula la inversa de A = [[1, 2], [3, 4]].','det A = 1·4 − 2·3 = −2. A⁻¹ = (1/−2)·[[4, −2], [−3, 1]] = [[−2, 1], [3/2, −1/2]]. Compruébalo multiplicando: da la identidad.'),
          UP('Demuestra que si A y B son invertibles, (AB)⁻¹ = B⁻¹A⁻¹.','(AB)(B⁻¹A⁻¹) = A(BB⁻¹)A⁻¹ = AA⁻¹ = I, y del mismo modo (B⁻¹A⁻¹)(AB) = I.')] },
  { t:'Espacios vectoriales', lect:'Axler, cap. 1 (Vector Spaces).', guia:'Ejercicios de las secciones 1B y 1C. Axler es abstracto a propósito: tradúcelo siempre a ℝ² y ℝ³.',
    quiz:[M('¿Cuál es un subespacio de ℝ²?',['la recta y = 3x','la recta y = 3x + 1','el primer cuadrante'],0,'Debe contener al 0 y ser cerrado bajo suma y escalares. y = 3x + 1 no pasa por el origen.'),
          M('Todo subespacio contiene…',['al vector cero','a la base canónica','vectores de largo 1'],0,'Si v está, 0·v = 0 también.'),
          M('La intersección de dos subespacios es…',['siempre un subespacio','nunca un subespacio','un subespacio solo si son iguales'],0,'Hereda el cero y la cerradura de ambos.'),
          M('La unión de dos subespacios es subespacio…',['solo si uno contiene al otro','siempre','nunca'],0,'Dos rectas distintas por el origen: su unión no es cerrada bajo suma.')],
    prob:[UP('Demuestra que {(x, y, z) ∈ ℝ³ : x + y + z = 0} es un subespacio.','Contiene a (0, 0, 0). Si u y v cumplen la ecuación, u + v también: (u₁ + v₁) + (u₂ + v₂) + (u₃ + v₃) = 0 + 0. Y c·u cumple c(u₁ + u₂ + u₃) = 0.'),
          UP('Demuestra que en un espacio vectorial 0·v = 0 para todo v.','0·v = (0 + 0)·v = 0·v + 0·v. Sumando el inverso aditivo de 0·v a ambos lados: 0 = 0·v.')] },
  { t:'Independencia, bases y dimensión', lect:'Axler, cap. 2 (Finite-Dimensional Vector Spaces).', guia:'Ejercicios del capítulo 2. Para cada lista, decide si es independiente y si genera, y demuéstralo.',
    quiz:[M('¿Son linealmente independientes (1, 2) y (2, 4)?',['No','Sí'],0,'(2, 4) = 2·(1, 2).'),
          M('La dimensión de ℝ³ es…',['3','1','infinita'],0,'Su base canónica tiene tres vectores.'),
          M('En ℝ³, cuatro vectores siempre son…',['linealmente dependientes','una base','independientes'],0,'En dimensión n, más de n vectores son dependientes.'),
          M('La dimensión del espacio de polinomios de grado ≤ 3 es…',['4','3','infinita'],0,'Base: 1, x, x², x³.')],
    prob:[UP('Demuestra que (1, 1, 0), (0, 1, 1) y (1, 0, 1) forman una base de ℝ³.','Si a(1, 1, 0) + b(0, 1, 1) + c(1, 0, 1) = 0: a + c = 0, a + b = 0, b + c = 0. Entonces a = −c, b = −a = c, y b + c = 2c = 0: a = b = c = 0. Son tres vectores independientes en un espacio de dimensión 3: forman base.'),
          UP('Demuestra que si v₁, …, vₙ son independientes y v no está en su span, entonces v₁, …, vₙ, v son independientes.','Si a₁v₁ + … + aₙvₙ + a·v = 0 con a ≠ 0, despejando, v quedaría en el span: contradicción. Así a = 0, y por la independencia original todos los aᵢ = 0.')] },
  { t:'Aplicaciones lineales', lect:'Axler, cap. 3, secciones 3A y 3B (núcleo e imagen).', guia:'Ejercicios de 3A y 3B. Para cada aplicación, calcula núcleo e imagen y verifica el teorema de la dimensión.',
    quiz:[M('¿Cuál de estas es lineal de ℝ en ℝ?',['T(x) = 5x','T(x) = x + 1','T(x) = x²'],0,'Lineal: T(x + y) = T(x) + T(y) y T(cx) = cT(x). x + 1 no envía 0 a 0.'),
          M('El núcleo de T es…',['los vectores que T envía a 0','la imagen de T','los vectores fijos'],0,'null T = {v : Tv = 0}.'),
          M('T es inyectiva si y solo si…',['su núcleo es {0}','su imagen es todo el espacio','es la identidad'],0,'Si Tu = Tv, T(u − v) = 0, y u − v está en el núcleo.'),
          M('El teorema de la dimensión dice que dim V es igual a…',['dim null T + dim range T','dim range T − dim null T','dim null T · dim range T'],0,'Es el teorema fundamental de las aplicaciones lineales.')],
    prob:[UP('Encuentra el núcleo de T(x, y, z) = (x + y, y + z).','x + y = 0 y y + z = 0 ⇒ x = −y, z = −y. Núcleo = {t(1, −1, 1)}, de dimensión 1. Por el teorema de la dimensión, la imagen tiene dimensión 2: es todo ℝ².'),
          UP('Demuestra que T es inyectiva si y solo si null T = {0}.','Si T es inyectiva y Tv = 0 = T0, entonces v = 0. Al revés: si Tu = Tv, T(u − v) = 0, luego u − v = 0.')] },
  { t:'Matrices de una aplicación y rango', lect:'Axler, cap. 3, secciones 3C y 3D. Apoyo: Strang, cap. 3.', guia:'Ejercicios de 3C y 3D. Escribe la matriz de cada aplicación en la base canónica y en otra base.',
    quiz:[M('La matriz de T(x, y) = (2x, 3y) en la base canónica es…',['[[2, 0], [0, 3]]','[[0, 2], [3, 0]]','[[2, 3], [0, 0]]'],0,'Las columnas son T(1, 0) = (2, 0) y T(0, 1) = (0, 3).'),
          M('Una matriz cuadrada es invertible si y solo si…',['sus columnas son independientes','tiene un cero en la diagonal','es simétrica'],0,'Equivale a tener rango completo y determinante distinto de 0.'),
          M('El rango de [[1, 2], [2, 4]] es…',['1','2','0'],0,'La segunda fila es el doble de la primera.'),
          M('Componer aplicaciones lineales corresponde a…',['multiplicar sus matrices','sumar sus matrices','transponerlas'],0,'M(ST) = M(S)·M(T). Por eso el producto de matrices se define como se define.')],
    prob:[UP('Encuentra la matriz de la rotación de 90° antihoraria de ℝ².','R(1, 0) = (0, 1) y R(0, 1) = (−1, 0). Matriz: [[0, −1], [1, 0]].'),
          UP('Demuestra que si A es n×n y Ax = 0 solo tiene la solución x = 0, entonces A es invertible.','La aplicación x ↦ Ax es inyectiva (su núcleo es {0}). Por el teorema de la dimensión su imagen tiene dimensión n: es sobreyectiva. Es biyectiva, así que tiene inversa.')] },
],
MAT104:[
  { t:'La derivada', lect:'Spivak, caps. 9 y 10 (Derivatives; Differentiation).', guia:'Problemas de los capítulos 9 y 10. Deriva con la definición al menos cinco funciones antes de usar las reglas.',
    quiz:[M('La derivada de x³ es…',['3x²','x²','3x'],0,'Regla de la potencia.'),
          M('Si f(x) = sen(x²), entonces f′(x) es…',['2x·cos(x²)','cos(x²)','2x·sen(x²)'],0,'Regla de la cadena: derivada de afuera por derivada de adentro.'),
          M('f(x) = |x| en x = 0 es…',['continua pero no derivable','derivable','discontinua'],0,'Las pendientes por la izquierda (−1) y por la derecha (1) no coinciden.'),
          M('(f·g)′ es igual a…',['f′g + fg′','f′g′','f′g − fg′'],0,'Regla del producto (Leibniz).')],
    prob:[UP('Calcula con la definición la derivada de f(x) = x² en a.','[f(a + h) − f(a)]/h = (2ah + h²)/h = 2a + h, que tiende a 2a cuando h → 0.'),
          UP('Demuestra que si f es derivable en a, entonces es continua en a.','f(a + h) − f(a) = h·[f(a + h) − f(a)]/h → 0·f′(a) = 0 cuando h → 0.')] },
  { t:'El teorema del valor medio', lect:'Spivak, cap. 11 (Significance of the Derivative).', guia:'Problemas del capítulo 11, sobre todo los de máximos y mínimos y los de desigualdades.',
    quiz:[M('El teorema de Rolle pide f(a) = f(b) y concluye que…',['existe c con f′(c) = 0','f es constante','f′(a) = f′(b)'],0,'En algún punto intermedio la tangente es horizontal.'),
          M('Si f′(x) = 0 en todo un intervalo, entonces f es…',['constante','creciente','cero'],0,'Consecuencia directa del valor medio.'),
          M('Un punto crítico de f es donde…',['f′(x) = 0 o no existe','f(x) = 0','f″(x) = 0'],0,'Los extremos locales interiores ocurren en puntos críticos.'),
          M('Si f′(c) = 0 y f″(c) > 0, en c hay…',['un mínimo local','un máximo local','un punto de inflexión'],0,'Criterio de la segunda derivada: cóncava hacia arriba.')],
    prob:[UP('Demuestra que |sen a − sen b| ≤ |a − b|.','Por el valor medio, sen a − sen b = cos(c)·(a − b) para algún c, y |cos c| ≤ 1.'),
          UP('Encuentra el rectángulo de mayor área con perímetro 20.','Lados x y 10 − x. A(x) = 10x − x², A′(x) = 10 − 2x = 0 en x = 5, y A″ = −2 < 0: máximo. Es el cuadrado de lado 5, con área 25.')] },
  { t:'La integral y el teorema fundamental', lect:'Spivak, caps. 13 y 14 (Integrals; The Fundamental Theorem of Calculus).', guia:'Problemas de los capítulos 13 y 14. Calcula al menos una integral con sumas de Riemann, a mano.',
    quiz:[M('∫₀¹ x² dx es…',['1/3','1/2','1'],0,'Una primitiva es x³/3; evaluada da 1/3.'),
          M('El teorema fundamental dice que si F(x) = ∫ₐˣ f, entonces…',['F′(x) = f(x)','F(x) = f′(x)','F es constante'],0,'Derivar e integrar son operaciones inversas.'),
          M('∫₀^π sen x dx es…',['2','0','1'],0,'[−cos x] de 0 a π = 1 + 1 = 2.'),
          M('Si f ≥ 0 en [a, b], la integral mide…',['el área bajo la curva','la pendiente','el largo de la curva'],0,'El área entre el gráfico y el eje.')],
    prob:[UP('Calcula ∫₁² (3x² + 2x) dx.','Primitiva: x³ + x². Evaluada: (8 + 4) − (1 + 1) = 10.'),
          UP('Calcula la derivada de F(x) = ∫₀^{x²} cos t dt.','Por el teorema fundamental y la regla de la cadena: F′(x) = cos(x²)·2x.')] },
  { t:'Logaritmo y exponencial', lect:'Spivak, cap. 18 (The Logarithm and Exponential Functions).', guia:'Problemas del capítulo 18. Fíjate cómo Spivak define ln como una integral: es una idea preciosa.',
    quiz:[M('La derivada de eˣ es…',['eˣ','x·eˣ⁻¹','1/x'],0,'Es la función igual a su propia derivada.'),
          M('La derivada de ln x es…',['1/x','ln x','eˣ'],0,'Spivak define ln x = ∫₁ˣ dt/t, así que esto es la definición.'),
          M('ln(ab) es igual a…',['ln a + ln b','ln a · ln b','ln a − ln b'],0,'El logaritmo convierte productos en sumas.'),
          M('lím x→∞ de ln(x)/x es…',['0','1','∞'],0,'El logaritmo crece más lento que cualquier potencia.')],
    prob:[UP('Deriva f(x) = x·ln x − x.','f′(x) = ln x + x·(1/x) − 1 = ln x. Por eso x·ln x − x es una primitiva de ln x.'),
          UP('Demuestra que eˣ ≥ 1 + x para todo x.','g(x) = eˣ − 1 − x tiene g′(x) = eˣ − 1, negativa si x < 0 y positiva si x > 0. Su mínimo está en 0, donde g(0) = 0. Luego g ≥ 0.')] },
  { t:'Sucesiones', lect:'Spivak, cap. 22 (Infinite Sequences).', guia:'Problemas del capítulo 22. Para cada límite, escribe el N en función de ε.',
    quiz:[M('lím n→∞ de 1/n es…',['0','1','no existe'],0,'Por la propiedad arquimediana.'),
          M('Toda sucesión monótona y acotada…',['converge','diverge','es constante'],0,'Consecuencia del axioma del supremo.'),
          M('La sucesión (−1)ⁿ…',['no converge','converge a 0','converge a 1'],0,'Salta entre −1 y 1.'),
          M('lím n→∞ de (1 + 1/n)ⁿ es…',['e','1','∞'],0,'Una de las definiciones de e ≈ 2,718.')],
    prob:[UP('Demuestra con ε-N que lím 1/n = 0.','Dado ε > 0, por la propiedad arquimediana hay N con N > 1/ε. Si n > N, entonces 0 < 1/n < 1/N < ε.'),
          UP('Demuestra que toda sucesión convergente es acotada.','Si aₙ → L, con ε = 1 hay N tal que |aₙ − L| < 1 para n > N; ahí |aₙ| < |L| + 1. La cota es el máximo entre |L| + 1 y |a₁|, …, |a_N|.')] },
  { t:'Series', lect:'Spivak, cap. 23 (Infinite Series).', guia:'Problemas del capítulo 23. Clasifica cada serie con el criterio adecuado y explica por qué ese.',
    quiz:[M('La serie geométrica Σ (1/2)ⁿ, desde n = 0, suma…',['2','1','∞'],0,'Σ rⁿ = 1/(1 − r) si |r| < 1.'),
          M('La serie armónica Σ 1/n…',['diverge','converge a 2','converge a e'],0,'Crece como ln n: lento, pero sin límite.'),
          M('Σ 1/n²…',['converge','diverge','vale 1'],0,'Converge, y a π²/6: el problema de Basilea, que resolvió Euler.'),
          M('Si Σ aₙ converge, entonces aₙ…',['tiende a 0','es decreciente','es positiva'],0,'Condición necesaria, pero no suficiente: mira la armónica.')],
    prob:[UP('Demuestra que la serie armónica diverge agrupando términos.','1 + 1/2 + (1/3 + 1/4) + (1/5 + … + 1/8) + … Cada grupo suma al menos 1/2, y hay infinitos grupos.'),
          UP('Calcula Σ desde n = 1 de 1/(n(n + 1)).','1/(n(n + 1)) = 1/n − 1/(n + 1). La suma parcial es telescópica: 1 − 1/(N + 1), que tiende a 1.')] },
],
MAT105:[
  { t:'Valores y vectores propios', lect:'Axler, cap. 5 (Eigenvalues and Eigenvectors), sección 5A.', guia:'Ejercicios de 5A. Calcula valores propios a mano para matrices de 2×2 hasta que salga solo.',
    quiz:[M('v es vector propio de T con valor propio λ si…',['Tv = λv y v ≠ 0','Tv = 0','Tv = v + λ'],0,'T solo estira (o invierte) a v.'),
          M('Los valores propios de diag(2, 5) son…',['2 y 5','0 y 7','10'],0,'En una diagonal, son las entradas de la diagonal.'),
          M('Vectores propios de valores propios distintos son…',['linealmente independientes','ortogonales, siempre','iguales'],0,'Un teorema clave de Axler. Ortogonales lo son en el caso autoadjunto.'),
          M('La rotación de 90° en ℝ² tiene valores propios reales…',['ninguno','1 y −1','0'],0,'Ningún vector no nulo queda en su dirección. Sus valores propios son ±i.')],
    prob:[UP('Encuentra los valores propios de A = [[4, 1], [2, 3]].','det(A − λI) = (4 − λ)(3 − λ) − 2 = λ² − 7λ + 10 = (λ − 2)(λ − 5). Valores propios: 2 y 5.'),
          UP('Demuestra que si λ es valor propio de T invertible, entonces 1/λ es valor propio de T⁻¹.','Tv = λv con v ≠ 0, y λ ≠ 0 porque T es invertible. Aplicando T⁻¹: v = λT⁻¹v, luego T⁻¹v = (1/λ)v.')] },
  { t:'Diagonalización', lect:'Axler, cap. 5, secciones 5B a 5D.', guia:'Ejercicios de 5D. Diagonaliza tres matrices y usa la diagonalización para calcular una potencia alta.',
    quiz:[M('Una matriz n×n con n valores propios distintos es…',['diagonalizable','siempre simétrica','no invertible'],0,'Tiene n vectores propios independientes.'),
          M('[[1, 1], [0, 1]] es…',['no diagonalizable','diagonalizable','la identidad'],0,'Su único valor propio es 1 y tiene una sola dirección propia.'),
          M('Si A = PDP⁻¹, entonces A¹⁰ es…',['PD¹⁰P⁻¹','P¹⁰DP⁻¹','10·PDP⁻¹'],0,'Los P⁻¹P del medio se cancelan.'),
          M('La traza de una matriz es igual a…',['la suma de sus valores propios','su producto','el mayor valor propio'],0,'Contando multiplicidades, en ℂ.')],
    prob:[UP('Diagonaliza A = [[4, 1], [2, 3]] (sus valores propios son 5 y 2).','Para λ = 5, (A − 5I)v = 0 da v = (1, 1). Para λ = 2 da v = (1, −2). Con P = [[1, 1], [1, −2]] y D = diag(5, 2): A = PDP⁻¹.'),
          UP('Explica con diagonalización por qué los números de Fibonacci crecen como φⁿ.','(Fₙ₊₁, Fₙ) = Aⁿ(1, 0) con A = [[1, 1], [1, 0]]. Sus valores propios son φ = (1 + √5)/2 y ψ = (1 − √5)/2. Como |ψ| < 1, en Aⁿ = PDⁿP⁻¹ domina φⁿ.')] },
  { t:'Producto interno', lect:'Axler, cap. 6 (Inner Product Spaces), sección 6A.', guia:'Ejercicios de 6A. Demuestra Cauchy-Schwarz sin mirar, dos veces en días distintos.',
    quiz:[M('La desigualdad de Cauchy-Schwarz dice que…',['|⟨u, v⟩| ≤ ‖u‖·‖v‖','⟨u, v⟩ ≥ ‖u‖·‖v‖','‖u + v‖ = ‖u‖ + ‖v‖'],0,'La madre de muchas desigualdades.'),
          M('‖v‖ se define como…',['√⟨v, v⟩','⟨v, v⟩','|v₁| + … + |vₙ|'],0,'La norma inducida por el producto interno.'),
          M('El teorema de Pitágoras dice que si u ⟂ v…',['‖u + v‖² = ‖u‖² + ‖v‖²','‖u + v‖ = ‖u‖ + ‖v‖','u + v = 0'],0,'Vale en cualquier espacio con producto interno.'),
          M('⟨f, g⟩ = ∫₀¹ f·g en los polinomios reales es…',['un producto interno','no es producto interno','solo una norma'],0,'Es lineal, simétrico y positivo.')],
    prob:[UP('Demuestra Pitágoras: si ⟨u, v⟩ = 0, entonces ‖u + v‖² = ‖u‖² + ‖v‖².','‖u + v‖² = ⟨u + v, u + v⟩ = ‖u‖² + 2⟨u, v⟩ + ‖v‖² (caso real) = ‖u‖² + ‖v‖².'),
          UP('Demuestra la desigualdad triangular usando Cauchy-Schwarz.','‖u + v‖² = ‖u‖² + 2⟨u, v⟩ + ‖v‖² ≤ ‖u‖² + 2‖u‖·‖v‖ + ‖v‖² = (‖u‖ + ‖v‖)².')] },
  { t:'Bases ortonormales', lect:'Axler, cap. 6, secciones 6B y 6C.', guia:'Ejercicios de 6B y 6C. Aplica Gram-Schmidt a tres listas distintas, a mano.',
    quiz:[M('Gram-Schmidt transforma una lista independiente en…',['una lista ortonormal con el mismo span','la base canónica','vectores propios'],0,'Ortogonaliza paso a paso y normaliza.'),
          M('En una base ortonormal e₁, …, eₙ, v es igual a…',['⟨v, e₁⟩e₁ + … + ⟨v, eₙ⟩eₙ','e₁ + … + eₙ','‖v‖e₁'],0,'Los coeficientes son simplemente productos internos.'),
          M('La proyección ortogonal de v sobre la recta de u (u ≠ 0) es…',['(⟨v, u⟩/‖u‖²)·u','⟨v, u⟩','u'],0,'Es el punto de la recta más cercano a v.'),
          M('Una matriz Q con columnas ortonormales cumple…',['QᵀQ = I','Q = Qᵀ','det Q = 0'],0,'Por eso preserva largos y ángulos.')],
    prob:[UP('Aplica Gram-Schmidt a (1, 1, 0) y (1, 0, 1).','e₁ = (1, 1, 0)/√2. Resto: (1, 0, 1) − ⟨(1, 0, 1), e₁⟩e₁ = (1, 0, 1) − ½(1, 1, 0) = (½, −½, 1). Normalizando: e₂ = (1, −1, 2)/√6.'),
          UP('Demuestra que toda lista ortonormal es linealmente independiente.','Si a₁e₁ + … + aₙeₙ = 0, haciendo producto interno con eⱼ queda aⱼ = 0 para cada j.')] },
  { t:'El teorema espectral', lect:'Axler, cap. 7 (Operators on Inner Product Spaces), secciones 7A y 7B.', guia:'Ejercicios de 7A y 7B. Encuentra bases ortonormales de vectores propios para tres matrices simétricas.',
    quiz:[M('Una matriz real simétrica tiene valores propios…',['reales','imaginarios puros','iguales'],0,'Es la primera parte del teorema espectral.'),
          M('El teorema espectral real dice que T es autoadjunto si y solo si…',['tiene una base ortonormal de vectores propios','es invertible','es diagonal en la base canónica'],0,'Es ortogonalmente diagonalizable.'),
          M('Vectores propios de una matriz simétrica con valores propios distintos son…',['ortogonales','paralelos','iguales'],0,'Lo que en general es solo independencia, aquí es ortogonalidad.'),
          M('[[0, 1], [1, 0]] tiene valores propios…',['1 y −1','0 y 1','solo 1'],0,'Vectores propios (1, 1) y (1, −1), ortogonales.')],
    prob:[UP('Encuentra una base ortonormal de vectores propios de [[2, 1], [1, 2]].','Valores propios 3 y 1. Vectores: (1, 1)/√2 para 3 y (1, −1)/√2 para 1. Son ortonormales, como predice el teorema.'),
          UP('Demuestra que los valores propios de una matriz real simétrica A son reales.','Si Av = λv con v ∈ ℂⁿ no nulo, v̄ᵀAv = λ‖v‖². Conjugando y usando que A es real y simétrica, v̄ᵀAv también es λ̄‖v‖². Así λ = λ̄.')] },
  { t:'Determinantes', lect:'Strang, cap. 5 (Determinants). Apoyo: Axler, cap. 9 (4ª ed.).', guia:'Problemas del capítulo 5 de Strang. Calcula determinantes de 3×3 por cofactores y por eliminación.',
    quiz:[M('El determinante de [[a, b], [c, d]] es…',['ad − bc','ab − cd','ad + bc'],0,'Es el área, con signo, del paralelogramo de las columnas.'),
          M('det(AB) es igual a…',['det A · det B','det A + det B','det A / det B'],0,'El determinante es multiplicativo.'),
          M('Si se intercambian dos filas, el determinante…',['cambia de signo','no cambia','se duplica'],0,'Es alternante.'),
          M('det A = 0 significa que A…',['no es invertible','es la identidad','es simétrica'],0,'Las columnas son dependientes: el volumen colapsa.')],
    prob:[UP('Calcula el determinante de [[2, 0, 1], [1, 3, 2], [1, 1, 1]].','Por la primera fila: 2·(3·1 − 2·1) − 0 + 1·(1·1 − 3·1) = 2 − 2 = 0. No es invertible: la tercera columna es el promedio de las dos primeras.'),
          UP('Demuestra que si A es invertible, det(A⁻¹) = 1/det A.','det A · det(A⁻¹) = det(AA⁻¹) = det I = 1.')] },
],
MAT106:[
  { t:'Conteo', lect:'Blitzstein y Hwang, cap. 1 (Probability and Counting).', guia:'Ejercicios del capítulo 1. Para cada problema, decide primero si importa el orden y si hay reposición.',
    quiz:[M('¿De cuántas formas se ordenan 5 libros en un estante?',['120','25','5'],0,'5! = 120.'),
          M('¿Cuántos comités de 3 se forman con 10 personas?',['120','720','30'],0,'(10 sobre 3) = 10·9·8/6 = 120. No importa el orden.'),
          M('La probabilidad de dos caras en dos lanzamientos de una moneda justa es…',['1/4','1/2','1/3'],0,'Cuatro resultados igual de probables, uno favorable.'),
          M('P(A ∪ B) es igual a…',['P(A) + P(B) − P(A ∩ B)','P(A) + P(B)','P(A)·P(B)'],0,'Inclusión-exclusión: no contar dos veces la intersección.')],
    prob:[UP('¿Qué es más probable: al menos un 6 en 4 lanzamientos de un dado, o al menos un doble 6 en 24 lanzamientos de dos dados?','1 − (5/6)⁴ ≈ 0,518 contra 1 − (35/36)²⁴ ≈ 0,491: es más probable lo primero. Es el problema del Chevalier de Méré, que dio origen a la correspondencia entre Pascal y Fermat.'),
          UP('El problema del cumpleaños: ¿con cuántas personas la probabilidad de que dos compartan cumpleaños supera 1/2?','P(todos distintos) = 365·364·…·(365 − n + 1)/365ⁿ. Con n = 23 baja de 1/2: la probabilidad de una coincidencia es ≈ 0,507.')] },
  { t:'Probabilidad condicional y Bayes', lect:'Blitzstein y Hwang, cap. 2 (Conditional Probability).', guia:'Ejercicios del capítulo 2. Dibuja un árbol para cada problema de Bayes.',
    quiz:[M('P(A | B) se define como…',['P(A ∩ B)/P(B)','P(A)·P(B)','P(B | A)'],0,'Se restringe el universo a B.'),
          M('A y B son independientes si…',['P(A ∩ B) = P(A)·P(B)','P(A ∩ B) = 0','P(A) = P(B)'],0,'Saber B no cambia la probabilidad de A.'),
          M('El teorema de Bayes permite…',['invertir la condición: de P(B | A) a P(A | B)','sumar probabilidades','contar permutaciones'],0,'P(A | B) = P(B | A)·P(A)/P(B).'),
          M('Un test con 99 % de acierto da positivo para una enfermedad que tiene 1 de cada 10.000 personas. ¿Probabilidad de estar enfermo?',['menos del 1 %','99 %','50 %'],0,'Por cada enfermo detectado hay unas cien falsas alarmas: 0,0001·0,99/(0,0001·0,99 + 0,9999·0,01) ≈ 0,98 %.')],
    prob:[UP('Monty Hall: eliges una puerta y el presentador abre otra con una cabra. ¿Conviene cambiar?','Sí: cambiando ganas con probabilidad 2/3. Tu primera elección acierta con 1/3; si fallaste (2/3), el presentador te deja el auto en la otra puerta.'),
          UP('Demuestra que si A y B son independientes, también lo son A y Bᶜ.','P(A ∩ Bᶜ) = P(A) − P(A ∩ B) = P(A) − P(A)P(B) = P(A)(1 − P(B)) = P(A)·P(Bᶜ).')] },
  { t:'Variables aleatorias', lect:'Blitzstein y Hwang, cap. 3 (Random Variables and Their Distributions).', guia:'Ejercicios del capítulo 3. Identifica la distribución de cada situación antes de calcular.',
    quiz:[M('Una Binomial(n, p) cuenta…',['éxitos en n ensayos independientes','el tiempo hasta un éxito','resultados igualmente probables'],0,'Cada ensayo tiene probabilidad p de éxito.'),
          M('Si X ~ Binomial(4, 1/2), P(X = 2) es…',['6/16','4/16','1/4'],0,'(4 sobre 2)·(1/2)⁴ = 6/16.'),
          M('La suma de las probabilidades de una variable discreta es…',['1','0','depende'],0,'Toda la probabilidad se reparte entre sus valores.'),
          M('Una Bernoulli(p) toma los valores…',['0 y 1','1 a n','cualquier real'],0,'Fracaso o éxito.')],
    prob:[UP('Lanzas un dado hasta obtener un 6. ¿Probabilidad de necesitar exactamente 3 lanzamientos?','(5/6)²·(1/6) = 25/216 ≈ 0,116. Es una distribución geométrica.'),
          UP('Si X ~ Binomial(n, p), ¿qué distribución tiene n − X?','Binomial(n, 1 − p): cuenta los fracasos, que ocurren con probabilidad 1 − p en cada ensayo.')] },
  { t:'Esperanza', lect:'Blitzstein y Hwang, cap. 4 (Expectation).', guia:'Ejercicios del capítulo 4. Usa indicadores y linealidad en vez de calcular distribuciones completas.',
    quiz:[M('La esperanza de un dado justo es…',['3,5','3','6'],0,'(1 + 2 + 3 + 4 + 5 + 6)/6 = 3,5.'),
          M('E[X + Y] es igual a…',['E[X] + E[Y], siempre','E[X] + E[Y] solo si son independientes','E[X]·E[Y]'],0,'La linealidad no necesita independencia: es su superpoder.'),
          M('La esperanza de una Binomial(n, p) es…',['np','p','n/p'],0,'Suma de n Bernoulli, cada una con esperanza p.'),
          M('Var(X) es igual a…',['E[X²] − (E[X])²','(E[X])²','E[X − 1]'],0,'Mide la dispersión alrededor de la media.')],
    prob:[UP('n personas dejan sus sombreros y los recuperan al azar. ¿Cuántas, en promedio, recuperan el suyo?','Sea Iⱼ = 1 si la persona j recupera el suyo; E[Iⱼ] = 1/n. Por linealidad, E[Σ Iⱼ] = n·(1/n) = 1, sin importar n.'),
          UP('¿Cuántos lanzamientos de un dado se necesitan, en promedio, para ver las seis caras?','El problema del coleccionista: 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 14,7.')] },
  { t:'Variables continuas', lect:'Blitzstein y Hwang, cap. 5 (Continuous Random Variables).', guia:'Ejercicios del capítulo 5. Grafica cada densidad y su función de distribución.',
    quiz:[M('Para una variable continua, P(X = a) es…',['0','la densidad en a','1'],0,'La probabilidad está en los intervalos, no en los puntos.'),
          M('La densidad de una Uniforme(0, 1) es…',['1 en [0, 1]','x','1/2'],0,'Constante en el intervalo e integra 1.'),
          M('La Normal estándar tiene media y varianza…',['0 y 1','1 y 0','0 y 0'],0,'N(0, 1).'),
          M('¿Qué porcentaje de una Normal cae a menos de 2 desviaciones de la media, aproximadamente?',['95 %','68 %','99,7 %'],0,'La regla 68-95-99,7.')],
    prob:[UP('Si X ~ Uniforme(0, 1), ¿cuánto vale P(X² < 1/4)?','X² < 1/4 ⇔ X < 1/2, porque X ≥ 0. La probabilidad es 1/2.'),
          UP('Si X ~ Exponencial(λ), demuestra que P(X > s + t | X > s) = P(X > t).','P(X > x) = e^(−λx). Entonces e^(−λ(s + t))/e^(−λs) = e^(−λt): la exponencial no tiene memoria.')] },
  { t:'Teoremas límite', lect:'Blitzstein y Hwang, cap. 10 (Inequalities and Limit Theorems).', guia:'Ejercicios del capítulo 10. Simula una moneda 1.000 veces (aunque sea en una planilla) y mira la ley de los grandes números.',
    quiz:[M('La ley de los grandes números dice que el promedio de muchas variables i.i.d.…',['se acerca a la esperanza','se vuelve normal','crece sin límite'],0,'Por eso los casinos ganan en el largo plazo.'),
          M('El teorema central del límite dice que la suma de muchas i.i.d. con varianza finita…',['se aproxima a una Normal','es exactamente Normal','es Uniforme'],0,'Estandarizada, tiende a N(0, 1). Explica por qué la Normal está en todas partes.'),
          M('La desigualdad de Markov dice que, si X ≥ 0, P(X ≥ a) ≤ …',['E[X]/a','a·E[X]','Var(X)/a²'],0,'La de Chebyshev es la versión con varianza.'),
          M('Si lanzas una moneda justa 10.000 veces, la proporción de caras estará casi seguro…',['muy cerca de 0,5','exactamente en 0,5','lejos de 0,5'],0,'Error típico: √(0,25/10.000) = 0,005.')],
    prob:[UP('Demuestra la desigualdad de Markov.','Si X ≥ 0, entonces a·1{X ≥ a} ≤ X. Tomando esperanza: a·P(X ≥ a) ≤ E[X].'),
          UP('Usa Chebyshev para acotar la probabilidad de alejarse más de 3 desviaciones de la media.','P(|X − μ| ≥ 3σ) ≤ σ²/(3σ)² = 1/9 ≈ 0,11. Para una Normal es mucho menor (≈ 0,003): Chebyshev vale para todas, por eso es conservadora.')] },
],
};

/* ---------- las tres carreras ----------
   ramos: [código, nombre, libros, prerrequisitos, de qué se trata] */
const R_ = (cod,nom,lib,pre,desc) => ({ cod, nom, lib, pre, desc });
const CARRERAS = {
  mat:{ id:'mat', fac:'matematicas', pagina:'lic-mat', nombre:'Licenciatura en Matemáticas', corto:'Matemáticas', glyph:'pi',
    lema:'De la lógica a la frontera, sin saltarse un peldaño. Aquí se demuestra todo: lo que no se demuestra, no se sabe.',
    ramos:[
      R_('MAT101','Lógica y demostración',['velleman','hammack'],[],'El lenguaje de las matemáticas: lógica, cuantificadores, demostración, conjuntos, funciones e inducción.'),
      R_('MAT102','Cálculo I',['spivak'],[],'Los números reales, funciones, límites con ε-δ, continuidad y el supremo.'),
      R_('MAT103','Álgebra lineal I',['strang','axler'],[],'Sistemas, matrices, espacios vectoriales, bases y aplicaciones lineales.'),
      R_('MAT104','Cálculo II',['spivak'],['MAT102'],'Derivadas, valor medio, integral, teorema fundamental, logaritmo, sucesiones y series.'),
      R_('MAT105','Álgebra lineal II',['axler','strang'],['MAT103'],'Valores propios, diagonalización, producto interno, teorema espectral y determinantes.'),
      R_('MAT106','Probabilidad',['blitzstein'],['MAT102'],'Conteo, probabilidad condicional, variables aleatorias, esperanza y teoremas límite.'),
      R_('MAT201','Análisis real I',['abbott'],['MAT101','MAT104'],'La construcción rigurosa del cálculo: completitud, sucesiones, series, topología de ℝ y continuidad.'),
      R_('MAT202','Matemática discreta',['rosen'],['MAT101'],'Combinatoria, grafos, recurrencias y algoritmos.'),
      R_('MAT203','Ecuaciones diferenciales',['boyce'],['MAT104','MAT105'],'Ecuaciones de primer y segundo orden, sistemas lineales y estabilidad.'),
      R_('MAT204','Análisis real II',['rudin'],['MAT201'],'Convergencia uniforme, series de funciones, integral de Riemann-Stieltjes y espacios métricos.'),
      R_('MAT205','Álgebra abstracta I',['pinter','dummit'],['MAT101','MAT105'],'Grupos, subgrupos, homomorfismos, grupos cociente y acciones.'),
      R_('MAT206','Cálculo en varias variables',['hubbard'],['MAT104','MAT105'],'Derivada como aplicación lineal, integrales múltiples y formas diferenciales.'),
      R_('MAT301','Variable compleja',['needham'],['MAT201'],'Números complejos, funciones analíticas, integración de contorno y residuos.'),
      R_('MAT302','Álgebra abstracta II',['dummit'],['MAT205'],'Anillos, cuerpos, extensiones y teoría de Galois.'),
      R_('MAT303','Teoría de números',['niven'],['MAT205'],'Divisibilidad, congruencias, reciprocidad cuadrática y ecuaciones diofánticas.'),
      R_('MAT304','Topología',['munkres'],['MAT201'],'Espacios topológicos, compacidad, conexidad y el grupo fundamental.'),
      R_('MAT305','Lógica matemática',['enderton'],['MAT101','MAT205'],'Lógica de primer orden, completitud e incompletitud.'),
      R_('MAT306','Estadística',['casella'],['MAT106','MAT201'],'Estimación, intervalos de confianza y pruebas de hipótesis, con rigor.'),
      R_('MAT401','Geometría diferencial',['docarmo'],['MAT206','MAT304'],'Curvas y superficies: curvatura y el Teorema Egregium de Gauss.'),
      R_('MAT402','Análisis funcional',['kreyszig'],['MAT204','MAT105'],'Espacios de Banach y de Hilbert, operadores y teoría espectral.'),
      R_('MAT403','Teoría de conjuntos',['endertonset'],['MAT305'],'Axiomas de Zermelo-Fraenkel, ordinales, cardinales y el axioma de elección.'),
      R_('MAT404','Teoría analítica de números',['apostol'],['MAT301','MAT303'],'Funciones aritméticas, la función zeta y el teorema de los números primos.'),
      R_('MAT405','Seminario de tesina',[],['MAT204','MAT302'],'Un tema elegido contigo, estudiado a fondo y escrito como un artículo.'),
      R_('MAT406','Electivo',[],[],'Por definir contigo: lo que en ese momento te esté quemando la cabeza.'),
    ],
    borde:[
      { t:'Σ 1/n² = π²/6', g:'Euler sumó los inversos de los cuadrados y le dio π. Se demuestra con lo que aprendes en Cálculo II.', req:['MAT104'], lee:'Spivak, cap. 23; después, la demostración de Euler.' },
      { t:'Hay infinitos más grandes que otros', g:'Cantor demostró que los reales no se pueden poner en lista: hay más reales que naturales. El argumento cabe en una página.', req:['MAT101'], lee:'Velleman, el capítulo de conjuntos infinitos.' },
      { t:'e^(iπ) + 1 = 0', g:'La identidad de Euler une los cinco números más importantes. Entenderla de verdad pide series y números complejos.', req:['MAT104','MAT301'], lee:'Needham, Visual Complex Analysis, cap. 1.' },
      { t:'Los teoremas de Gödel', g:'Todo sistema formal suficientemente rico tiene verdades que no puede demostrar. La lógica mirándose al espejo.', req:['MAT101','MAT305'], lee:'Nagel y Newman, Gödel’s Proof · Hofstadter, Gödel, Escher, Bach.' },
      { t:'P contra NP', g:'¿Todo lo que se verifica rápido se resuelve rápido? Vale un millón de dólares y nadie sabe.', req:['MAT202','MAT305'], lee:'Lance Fortnow, The Golden Ticket.' },
      { t:'El último teorema de Fermat', g:'Fermat lo anotó en un margen; Andrew Wiles lo demostró 358 años después.', req:['MAT302','MAT303'], lee:'Simon Singh, Fermat’s Last Theorem.' },
      { t:'La conjetura de Poincaré', g:'Perelman la demostró y rechazó la medalla Fields y el millón de dólares.', req:['MAT304','MAT401'], lee:'Donal O’Shea, The Poincaré Conjecture.' },
      { t:'La hipótesis de Riemann', g:'Dónde caen los ceros de la función zeta decide cómo se reparten los primos. El problema abierto más famoso.', req:['MAT301','MAT303','MAT404'], lee:'John Derbyshire, Prime Obsession · Marcus du Sautoy, The Music of the Primes.' },
    ] },
  fil:{ id:'fil', fac:'filosofia', pagina:'lic-fil', nombre:'Licenciatura en Filosofía', corto:'Filosofía', glyph:'libro',
    lema:'Leer a los grandes en sus propias palabras, en orden, y escribir sobre ellos con rigor. Nada de resúmenes de segunda mano.',
    ramos:[
      R_('FIL101','Introducción a la filosofía',['kenny'],[],'Qué es la filosofía, sus grandes preguntas y cómo se lee un texto filosófico.'),
      R_('FIL102','Lógica',['copi'],[],'Argumentos, falacias, lógica proposicional y silogismo.'),
      R_('FIL103','Platón',['platon'],[],'Sócrates, las Ideas, el alma y la ciudad justa, en los diálogos.'),
      R_('FIL104','Aristóteles',['aristoteles'],['FIL103'],'Causas, sustancia, acto y potencia; la felicidad y la virtud.'),
      R_('FIL105','Filosofía helenística',['estoicos'],['FIL103'],'Estoicos, epicúreos y escépticos: la filosofía como modo de vida.'),
      R_('FIL106','Historia de la filosofía antigua',['copleston'],['FIL101'],'De los presocráticos al neoplatonismo, como un solo relato.'),
      R_('FIL201','Agustín',['agustin'],['FIL104'],'El tiempo, la memoria, el mal y las dos ciudades.'),
      R_('FIL202','Tomás de Aquino',['aquino'],['FIL104'],'Fe y razón, las cinco vías, el ser y la esencia, la ley natural.'),
      R_('FIL203','Ética',['aristoteles','macintyre'],['FIL104'],'Virtud, deber y consecuencias; la crítica de MacIntyre a la ética moderna.'),
      R_('FIL204','Racionalismo',['racionalistas'],['FIL202'],'Descartes, Spinoza y Leibniz: la razón como fundamento.'),
      R_('FIL205','Empirismo',['empiristas'],['FIL204'],'Locke, Berkeley y Hume: la experiencia como límite.'),
      R_('FIL206','Filosofía política',['politica'],['FIL203'],'El contrato social: Hobbes, Locke y Rousseau.'),
      R_('FIL301','Kant',['kant'],['FIL204','FIL205'],'La revolución copernicana: lo que podemos conocer y por qué.'),
      R_('FIL302','Hegel y el idealismo',['hegel'],['FIL301'],'El espíritu, la dialéctica y la historia.'),
      R_('FIL303','Filosofía de la religión',['plantinga'],['FIL202','FIL301'],'Los argumentos sobre Dios, el problema del mal y la fe razonable.'),
      R_('FIL304','Fenomenología',['fenomenologia'],['FIL301'],'Husserl y Heidegger: volver a las cosas mismas y la pregunta por el ser.'),
      R_('FIL305','Existencialismo',['existencia'],['FIL302'],'Kierkegaard, Nietzsche y Sartre: la existencia, la angustia y la libertad.'),
      R_('FIL306','Filosofía analítica',['analitica'],['FIL102','FIL301'],'Frege, Russell y Wittgenstein: el lenguaje y sus límites.'),
      R_('FIL401','Metafísica contemporánea',['kenny'],['FIL306'],'Identidad, causalidad, modalidad y tiempo.'),
      R_('FIL402','Epistemología',['kenny'],['FIL306'],'Conocimiento, justificación y escepticismo.'),
      R_('FIL403','Filosofía de la mente',['mente'],['FIL306'],'La conciencia, el problema difícil y la inteligencia artificial.'),
      R_('FIL404','Hermenéutica',['hermeneutica'],['FIL304'],'Gadamer y Ricoeur: comprender, interpretar y narrar.'),
      R_('FIL405','Seminario de tesina',[],['FIL303','FIL304'],'Un problema elegido contigo, escrito como ensayo académico.'),
      R_('FIL406','Electivo',[],[],'Por definir contigo.'),
    ],
    borde:[
      { t:'El argumento ontológico, de Anselmo a Gödel', g:'Anselmo lo formuló en el siglo XI; Gödel lo escribió en lógica modal. La filosofía y la matemática se dan la mano.', req:['FIL202','FIL303'], lee:'Anselmo, Proslogion, caps. 2–4.' },
      { t:'El tiempo, de Agustín a Heidegger', g:'Si nadie me pregunta qué es el tiempo, lo sé. Quince siglos dándole vueltas.', req:['FIL201','FIL304'], lee:'Agustín, Confesiones, libro XI · Heidegger, Ser y tiempo.' },
      { t:'El problema difícil de la conciencia', g:'¿Por qué hay algo que se siente ser tú? Ninguna explicación física lo ha respondido.', req:['FIL306','FIL403'], lee:'Nagel, What Is It Like to Be a Bat?' },
      { t:'¿Puede pensar una máquina?', g:'Turing propuso su prueba en 1950. Hoy la pregunta tiene otra urgencia.', req:['FIL306','FIL403'], lee:'Alan Turing, Computing Machinery and Intelligence (1950).' },
      { t:'Los límites del lenguaje', g:'"De lo que no se puede hablar, hay que callar." Wittgenstein cerró el Tractatus así, y después cambió de idea.', req:['FIL306'], lee:'Wittgenstein, Tractatus Logico-Philosophicus.' },
      { t:'La pregunta por el ser', g:'Heidegger dice que olvidamos la pregunta más importante. Ser y tiempo intenta recuperarla.', req:['FIL301','FIL304'], lee:'Heidegger, Ser y tiempo, introducción.' },
    ] },
  mus:{ id:'mus', fac:'musica', pagina:'lic-mus', nombre:'Licenciatura en Música', corto:'Música', glyph:'nota',
    lema:'La música se estudia de por vida: la armonía tonal y moderna, el contrapunto, la composición y el arreglo atraviesan toda la malla.',
    ramos:[
      R_('MUS101','Fundamentos',['kostkapayne'],[],'Lectura, intervalos, escalas, tonalidades y acordes.'),
      R_('MUS102','Armonía tonal I',['aldwell'],[],'Conducción de voces, funciones tonales y las primeras cadencias.'),
      R_('MUS103','Entrenamiento auditivo I',[],[],'Intervalos, acordes y dictado melódico.'),
      R_('MUS104','Armonía tonal II',['aldwell'],['MUS102'],'Inversiones, acordes de séptima y dominantes secundarias.'),
      R_('MUS105','Contrapunto de especies',['fux'],['MUS101'],'Las cinco especies de Fux, a dos y tres voces.'),
      R_('MUS106','Entrenamiento auditivo II',[],['MUS103'],'Dictado armónico y a varias voces.'),
      R_('MUS201','Armonía cromática',['aldwell','kostkapayne'],['MUS104'],'Intercambio modal, napolitano, sextas aumentadas y modulación.'),
      R_('MUS202','Contrapunto tonal',['bach'],['MUS105','MUS104'],'Corales e invenciones de Bach.'),
      R_('MUS203','Historia de la música I',['burkholder'],[],'De la Antigüedad al Barroco.'),
      R_('MUS204','Formas musicales',['caplin'],['MUS201'],'Frase, período, sonata, rondó y variación.'),
      R_('MUS205','Fuga',['bach'],['MUS202'],'Sujeto, respuesta, exposición y desarrollo: El clave bien temperado.'),
      R_('MUS206','Historia de la música II',['burkholder'],['MUS203'],'Del Clasicismo al siglo XX.'),
      R_('MUS301','Armonía moderna y jazz',['levine'],['MUS201'],'Tensiones, modos, ii–V–I, reharmonización.'),
      R_('MUS302','Orquestación I',['adler'],['MUS201'],'Los instrumentos, sus registros y sus colores.'),
      R_('MUS303','Arreglo coral',['aldwell'],['MUS202'],'Escribir para coro: voces, textos y texturas.'),
      R_('MUS304','Análisis schenkeriano',['forte'],['MUS204'],'La estructura profunda de la música tonal.'),
      R_('MUS305','Orquestación II',['adler'],['MUS302'],'Orquestar para orquesta completa.'),
      R_('MUS306','Composición I',[],['MUS204','MUS301'],'Obras breves con todo lo aprendido.'),
      R_('MUS401','Técnicas del siglo XX',['kostka20'],['MUS301'],'Atonalidad, serialismo, minimalismo y nuevas texturas.'),
      R_('MUS402','Composición II',[],['MUS306'],'Obras de mayor aliento.'),
      R_('MUS403','Producción y mezcla',['owsinski'],[],'Del micrófono al máster, en tu estudio.'),
      R_('MUS404','Seminario de composición',[],['MUS402'],'Tu lenguaje propio, discutido y pulido.'),
      R_('MUS405','Obra final',[],['MUS404','MUS403'],'Un recital o un disco: la tesis del músico.'),
      R_('MUS406','Electivo',[],[],'Por definir contigo.'),
    ],
    borde:[
      { t:'Giant Steps', g:'Coltrane divide la octava en tres terceras mayores y improvisa encima a toda velocidad.', req:['MUS301'], lee:'Levine, The Jazz Theory Book: los ciclos de Coltrane.' },
      { t:'El arte de la fuga', g:'La última gran obra de Bach: un solo tema, todas las formas posibles del contrapunto.', req:['MUS205'], lee:'Bach, El arte de la fuga, con la partitura delante.' },
      { t:'Los modos de Messiaen', g:'Escalas que se repiten al transportarlas: un color armónico que no se parece a nada.', req:['MUS201'], lee:'Olivier Messiaen, Técnica de mi lenguaje musical.' },
      { t:'La consagración de la primavera', g:'1913: el estreno terminó en escándalo y la música no volvió a ser la misma.', req:['MUS302','MUS401'], lee:'Stravinsky, La consagración, con la partitura.' },
      { t:'La música espectral', g:'Grisey y Murail componen a partir del espectro físico de un sonido.', req:['MUS401'], lee:'Gérard Grisey, Partiels.' },
    ] },
};
Object.values(CARRERAS).forEach(c=>{ c.ramos.forEach((r,i)=>{ r.sem=Math.floor(i/3)+1; r.cred=10; r.uni = MAT_U[r.cod]||null; }); });
const uRamo = (cid,cod) => CARRERAS[cid]?.ramos.find(r=>r.cod===cod);

/* ---------- tu historia académica ---------- */
const U = { estado:(typeof RYU_DEMO!=='undefined' && RYU_DEMO)?'demo':'sin-cargar', err:'', reg:[] };
let U_VER = null;   // { c, r, u } lo que se está mirando: carrera, ramo y unidad
async function uLoad(){
  if(U.estado==='demo') return {};
  const db=getDb(); if(!db){ U.estado='error'; U.err='La librería de Supabase no cargó'; return { error:U.err }; }
  const { data, error }=await db.from('u_registro').select('*').order('created_at');
  if(error){ console.error('uLoad:',error); U.estado=esSinTabla(error)?'sin-tabla':'error'; U.err=error.message; return { error:error.message }; }
  U.reg=data||[]; U.estado='ok'; return {};
}
function uAviso(){
  if(U.estado==='sin-tabla') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Falta un paso para guardar tus notas: crear la tabla de la U en Supabase. El SQL está en <b>supabase/migrations/006_licenciaturas.sql</b>. Puedes estudiar igual, pero no queda registro.</span></div>`;
  if(U.estado==='error') return `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>No se pudo leer tu historia académica: ${esc(U.err)}</span></div>`;
  return '';
}
async function uGuardar(row){
  row={ dia:inDia(), aciertos:0, total:0, minutos:0, nota:null, detalle:null, unidad:null, ...row };
  if(U.estado==='demo'){ U.reg.push({ ...row, id:'demo-'+Math.random(), created_at:new Date().toISOString() }); return true; }
  if(U.estado!=='ok'){ showToast(U.estado==='sin-tabla'?'Falta crear la tabla de la U en Supabase':'No se pudo guardar: '+U.err); return false; }
  const { data, error }=await getDb().from('u_registro').insert(row).select('*').single();
  if(error){ console.error('uGuardar:',error); showToast('No se guardó: '+error.message); return false; }
  U.reg.push(data); return true;
}

/* ---------- cómo vas: unidades, ramos y carrera ---------- */
const uRegDe = (cid,cod,u) => U.reg.filter(x=>x.carrera===cid && x.ramo===cod && (u===undefined || x.unidad===u));
function uMejor(regs){ const n=regs.filter(x=>x.nota!=null).map(x=>+x.nota); return n.length?Math.max(...n):null; }
function uUnidad(cid,cod,u){
  const regs=uRegDe(cid,cod,u), q=uMejor(regs.filter(x=>x.tipo==='quiz'));
  const st={ lectura:regs.some(x=>x.tipo==='lectura'), guia:regs.some(x=>x.tipo==='guia'), quiz:q, problemas:regs.some(x=>x.tipo==='problemas') };
  st.lista = st.lectura && q!==null && q>=4;
  return st;
}
function uRamoEstado(cid,r){
  const n=r.uni?r.uni.length:0, notas=r.uni?r.uni.map((_,i)=>uUnidad(cid,r.cod,i).quiz??1):[];
  const pres = n ? Math.round(notas.reduce((a,b)=>a+b,0)/n*10)/10 : null;
  const prueba = uMejor(uRegDe(cid,r.cod).filter(x=>x.tipo==='prueba'));
  const final = pres!==null && prueba!==null ? Math.round((0.6*pres+0.4*prueba)*10)/10 : null;
  const aprobado = final!==null && final>=4;
  const listas = r.uni ? r.uni.filter((_,i)=>uUnidad(cid,r.cod,i).lista).length : 0;
  const tocado = uRegDe(cid,r.cod).length>0;
  const base = r.pre.every(p=>uRamoEstado(cid,uRamo(cid,p)).aprobado);
  return { pres, prueba, final, aprobado, listas, n, tocado, base, estado: aprobado?'aprobado':tocado?'curso':base?'disponible':'sinbase' };
}
function uCarrera(cid){
  const c=CARRERAS[cid], est=c.ramos.map(r=>({ r, e:uRamoEstado(cid,r) }));
  const ap=est.filter(x=>x.e.aprobado), cred=ap.reduce((a,x)=>a+x.r.cred,0);
  const prom = ap.length ? Math.round(ap.reduce((a,x)=>a+x.e.final,0)/ap.length*10)/10 : null;
  const siguiente = est.find(x=>x.e.estado==='curso') || est.find(x=>x.e.estado==='disponible' && x.r.uni) || est.find(x=>x.e.estado==='disponible');
  return { est, ap:ap.length, cred, credTot:c.ramos.length*10, prom, siguiente };
}

/* ---------- acciones ---------- */
function uAbrir(cid, cod, u=null){
  U_VER={ c:cid, r:cod, u };
  const c=CARRERAS[cid], r=uRamo(cid,cod);
  NAV_META.ramo.crumb = `La U · ${c.corto} · ${cod}${u!==null?' · Unidad '+(u+1):''}`;
  if(IN_RUN && IN_RUN.pagina==='ramo') IN_RUN=null;
  go('ramo');
}
async function uMarcar(cid, cod, u, tipo){
  const ok=await uGuardar({ carrera:cid, ramo:cod, unidad:u, tipo });
  if(ok){ rerender(); showToast(tipo==='lectura'?'Lectura marcada':'Guía marcada'); }
}
const uOpts = (cid,cod,u,tipo,nota) => ({ area:'u', nota, guardar: async s => uGuardar({ carrera:cid, ramo:cod, unidad:u, tipo, aciertos:s.ok, total:s.total, nota: nota?notaChilena(s.ok,s.total):null, minutos:s.min }) });
function uQuiz(cid,cod,u){ const r=uRamo(cid,cod); inIniciar('ramo', `${cod} · Unidad ${u+1} · quiz`, r.uni[u].quiz.map(x=>({ ...x, m:'u' })), ()=>uQuiz(cid,cod,u), uOpts(cid,cod,u,'quiz',true)); }
function uProblemas(cid,cod,u){ const r=uRamo(cid,cod); inIniciar('ramo', `${cod} · Unidad ${u+1} · problemas`, r.uni[u].prob.map(x=>({ ...x, m:'u' })), ()=>uProblemas(cid,cod,u), uOpts(cid,cod,u,'problemas',false)); }
function uPrueba(cid,cod){ const r=uRamo(cid,cod); const pool=r.uni.flatMap(un=>un.quiz); inIniciar('ramo', `${cod} · Prueba del ramo`, inTomar(pool,Math.min(15,pool.length)).map(x=>({ ...x, m:'u' })), ()=>uPrueba(cid,cod), uOpts(cid,cod,null,'prueba',true)); }

/* ---------- piezas ---------- */
const U_ESTADO = { aprobado:['Aprobado','ok'], curso:['En curso','vivo'], disponible:['Disponible','neutral'], sinbase:['Falta base','neutral'] };
function uLibro(id){ const b=U_LIBROS[id]; if(!b) return ''; return `<div class="u-libro"><span class="a">${b[0]}</span><b>${b[1]}</b><span class="m">${[b[2],b[3]].filter(Boolean).join(' · ')}</span></div>`; }
function uMallaHtml(cid){
  const c=CARRERAS[cid], sems=[1,2,3,4,5,6,7,8];
  return `<div class="u-malla">${sems.map(s=>`<div class="u-sem"><span class="u-sem-n">${['I','II','III','IV','V','VI','VII','VIII'][s-1]}</span>${c.ramos.filter(r=>r.sem===s).map(r=>{ const e=uRamoEstado(cid,r);
    return `<a href="#" class="u-ramo ${e.estado}${r.uni?' con':''}" onclick="uAbrir('${cid}','${r.cod}');return false" title="${esc(r.desc)}"><span class="cod">${r.cod}</span><span class="nom">${r.nom}</span><span class="pie">${e.aprobado?`<b>${notaTxt(e.final)}</b>`:e.estado==='curso'?`${e.listas}/${e.n} unid.`:r.uni?`${r.uni.length} unid.`:'en preparación'}</span></a>`; }).join('')}</div>`).join('')}</div>
    <div class="u-leyenda"><span class="u-ramo aprobado mini"></span>Aprobado<span class="u-ramo curso mini"></span>En curso<span class="u-ramo disponible con mini"></span>Disponible, con contenido<span class="u-ramo disponible mini"></span>Disponible<span class="u-ramo sinbase mini"></span>Falta la base</div>`;
}
function uBordeHtml(cid){
  const c=CARRERAS[cid];
  return `<section class="ry-grid-2">${c.borde.map(b=>{ const ok=b.req.filter(p=>uRamoEstado(cid,uRamo(cid,p)).aprobado).length, falta=b.req.length-ok;
    let dots=''; b.req.forEach((p,i)=>{ dots+=`<i class="ry-dot${i<ok?' on':''}"></i>`; });
    return `<article class="card stack u-borde">
      <div class="ry-head"><span class="ry-lgrupo">El borde</span>${falta?ryStatus(`A ${falta} ${falta===1?'ramo':'ramos'}`,'wait'):ryStatus('Al alcance','vivo')}</div>
      <div class="ry-fac-n">${b.t}</div><p class="ry-small ry-soft" style="margin:0;line-height:1.55">${b.g}</p>
      <div class="u-req"><span class="ry-dots">${dots}</span><span class="ry-small ry-muted">Necesitas: ${b.req.map(p=>`<a class="ry-link" href="#" onclick="uAbrir('${cid}','${p}');return false">${p}</a>`).join(' · ')}</span></div>
      <span class="ry-small ry-muted">Para leer: ${b.lee}</span></article>`; }).join('')}</section>`;
}
function licPagina(cid){
  const c=CARRERAS[cid], s=uCarrera(cid), sig=s.siguiente;
  const libros=[...new Set(c.ramos.flatMap(r=>r.lib))];
  return `
  ${roomHead(c.glyph, c.nombre+'.', c.lema, [], 'Licenciatura')}
  ${uAviso()}
  <div class="ry-minis">${ryMini('Créditos',`${s.cred} / ${s.credTot}`)}${ryMini('Ramos aprobados',`${s.ap} / ${c.ramos.length}`)}${ryMini('Promedio',s.prom===null?'—':notaTxt(s.prom))}${ryMini('Semestres','8')}</div>
  ${sig?`<section class="card featured u-sig" style="margin-top:var(--gap)">
    <div class="ry-head">${ryLabel(sig.e.estado==='curso'?'Sigues en':'Para empezar','u')}${ryStatus(U_ESTADO[sig.e.estado][0],U_ESTADO[sig.e.estado][1])}</div>
    <div class="u-sig-main"><span class="cod">${sig.r.cod}</span><div><div class="ry-headline ry-ink">${sig.r.nom}</div><p class="ry-small ry-soft" style="margin:6px 0 0">${sig.r.desc}</p></div><button class="btn accent" onclick="uAbrir('${cid}','${sig.r.cod}')">Entrar al ramo</button></div>
  </section>`:''}
  ${rySec('La malla',['u'])}
  <section class="card">${uMallaHtml(cid)}</section>
  ${rySec('El borde · en paralelo, para no perder la pasión',['u'])}
  ${uBordeHtml(cid)}
  ${rySec('La biblioteca de la carrera',['u'])}
  <section class="card"><div class="u-libros">${libros.map(uLibro).join('')}</div></section>
  <div class="ry-quiet">${sq('u')}<span class="k">Malla propuesta</span><span class="t">La armó Watari con libros reales y un orden de universidad seria. Se ajusta contigo: ramos, libros y ritmo.</span></div>`;
}

function uRamoPagina(){
  if(!U_VER) return emptyState('Elige un ramo','Entra desde la malla de una licenciatura.');
  const { c:cid, r:cod, u }=U_VER, c=CARRERAS[cid], r=uRamo(cid,cod), e=uRamoEstado(cid,r);
  const volver=`<a class="ry-link in-volver" href="#" onclick="${u!==null?`uAbrir('${cid}','${cod}')`:`go('${c.pagina}')`};return false">← ${u!==null?cod+' · '+r.nom:c.nombre}</a>`;
  const faltan=r.pre.filter(p=>!uRamoEstado(cid,uRamo(cid,p)).aprobado);
  if(u!==null && r.uni){
    const un=r.uni[u], st=uUnidad(cid,cod,u);
    return `${volver}
    ${head(`${cod} · Unidad ${u+1} de ${r.uni.length}`, un.t, r.nom, [])}
    ${uAviso()}${inRunHtml()}
    <section class="card featured in-etapas u-pasos">${[['Lectura',st.lectura],['Guía',st.guia],['Quiz',st.quiz!==null&&st.quiz>=4],['Problemas',st.problemas]].map(([t,h],i)=>`<div class="in-etapa${h?' hecha':''}"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t">${t}</span>${h?RY_LED:''}</div>`).join('')}</section>
    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('01 · Lectura obligatoria','u')}${st.lectura?ryStatus('Leída','ok'):''}</div>
        <p class="ry-body" style="font-size:17px;margin:0">${un.lect}</p>
        <span class="ry-small ry-muted">Lee con lápiz: cada definición y cada teorema, en tu cuaderno y con tus palabras.</span>
        ${st.lectura?'':`<button class="btn" style="margin-top:auto" onclick="uMarcar('${cid}','${cod}',${u},'lectura')">Marcar como leída</button>`}
      </section>
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('02 · Guía de ejercicios','u')}${st.guia?ryStatus('Hecha','ok'):''}</div>
        <p class="ry-body" style="font-size:17px;margin:0">${un.guia}</p>
        <span class="ry-small ry-muted">En papel. Los que no te salgan, llévaselos a Watari.</span>
        ${typeof watariAbrir==='function'?`<button class="btn sm anc-btn" onclick="watariAbrir()">Preguntarle a Watari</button>`:''}
        ${st.guia?'':`<button class="btn" style="margin-top:auto" onclick="uMarcar('${cid}','${cod}',${u},'guia')">Marcar guía hecha</button>`}
      </section>
    </div>
    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('03 · Quiz','u')}${st.quiz===null?ryStatus('Sin rendir'):ryStatus('Mejor nota '+notaTxt(st.quiz),st.quiz>=4?'ok':'due')}</div>
        <p class="ry-small ry-soft" style="margin:0">${un.quiz.length} preguntas corregidas al tiro, con explicación. Nota de 1 a 7 con 60 % de exigencia; se aprueba con 4,0 y vale tu mejor intento.</p>
        <div class="ry-row" style="gap:8px;margin-top:auto"><button class="btn accent" onclick="uQuiz('${cid}','${cod}',${u})">${st.quiz===null?'Rendir el quiz':'Rendir de nuevo'}</button>${typeof watariQuiz==='function'?`<button class="btn anc-btn" onclick="watariQuiz('${cid}','${cod}',${u},'quiz')">Quiz nuevo de Watari</button>`:''}</div>
      </section>
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('04 · Problemas de demostración','u')}${st.problemas?ryStatus('Trabajados','ok'):''}</div>
        <p class="ry-small ry-soft" style="margin:0">${un.prob.length} problemas: escribes tu demostración, ves la solución modelo y te calificas, o dejas que Watari te corrija con nota. Aquí está el músculo de la carrera.</p>
        <button class="btn" style="margin-top:auto" onclick="uProblemas('${cid}','${cod}',${u})">Resolver</button>
      </section>
    </div>
    <div class="ry-quiet">${sq('u')}<span class="k">Siguiente</span><span class="t">${u+1<r.uni.length?`Unidad ${u+2}: ${r.uni[u+1].t}`:'La prueba del ramo'}</span><a href="#" onclick="${u+1<r.uni.length?`uAbrir('${cid}','${cod}',${u+1})`:`uAbrir('${cid}','${cod}')`};return false">Ir →</a></div>`;
  }
  return `${volver}
  ${head(`${cod} · Semestre ${['I','II','III','IV','V','VI','VII','VIII'][r.sem-1]} · ${r.cred} créditos`, r.nom, r.desc, r.uni?[...(typeof watariQuiz==='function'?[`<button class="btn anc-btn" onclick="watariQuiz('${cid}','${cod}',null,'prueba')">Prueba nueva de Watari</button>`]:[]),`<button class="btn accent" onclick="uPrueba('${cid}','${cod}')">Prueba del ramo</button>`]:[])}
  ${uAviso()}
  ${faltan.length?`<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Watari te recomienda aprobar primero ${faltan.map(p=>`<b>${p} ${uRamo(cid,p).nom}</b>`).join(' y ')}. Puedes entrar igual: es un consejo, no un candado.</span></div>`:''}
  ${inRunHtml()}
  <div class="ry-row">
    <section class="card stack" style="flex:3 1 460px">${ryLabel('Bibliografía obligatoria','u')}${r.lib.length?`<div class="u-libros">${r.lib.map(uLibro).join('')}</div>`:emptyState('Por definir contigo','Este ramo se arma según lo que elijas.')}</section>
    <section class="card stack" style="flex:2 1 300px">${ryLabel('Tu nota','u')}
      <div class="u-nota-big">${e.final===null?ryFig('—','xl'):ryFig(notaTxt(e.final),'xl',{ mx:true })}<span class="ry-small ry-muted">${e.aprobado?'Aprobado':'Nota final'}</span></div>
      <div class="ry-specs"><div><span>Presentación · 60 %</span><span>${e.pres===null?'—':notaTxt(e.pres)}</span></div><div><span>Prueba · 40 %</span><span>${e.prueba===null?'—':notaTxt(e.prueba)}</span></div><div><span>Unidades listas</span><span>${e.listas} / ${e.n||'—'}</span></div></div>
      <span class="ry-small ry-muted">La presentación es el promedio de la mejor nota de cada quiz; las unidades sin rendir cuentan como 1,0.</span>
    </section>
  </div>
  ${rySec('Unidades',['u'])}
  ${r.uni?`<section class="card in-temario">${r.uni.map((un,i)=>{ const st=uUnidad(cid,cod,i);
    return `<a class="in-tema u-uni" href="#" onclick="uAbrir('${cid}','${cod}',${i});return false"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${un.t}</b><span>${un.lect}</span></span><span class="u-checks"><i class="${st.lectura?'on':''}" title="Lectura"></i><i class="${st.guia?'on':''}" title="Guía"></i><i class="${st.quiz!==null&&st.quiz>=4?'on':st.quiz!==null?'mal':''}" title="Quiz"></i><i class="${st.problemas?'on':''}" title="Problemas"></i></span><span class="p">${st.quiz===null?'—':notaTxt(st.quiz)}</span><span class="arr">→</span></a>`; }).join('')}</section>`
    :`<section class="card stack">${emptyState('Unidades en preparación','La bibliografía ya está definida. Las unidades, con sus lecturas por capítulo, quizzes y problemas, las arma Watari a medida que avances en la malla.')}</section>`}`;
}

/* resumen para la portada de La U */
function uLicResumenHtml(){
  return `${rySec('Licenciaturas',['u'])}<section class="ry-grid-3 in-g3">${Object.values(CARRERAS).map(c=>{ const s=uCarrera(c.id), sig=s.siguiente;
    return `<a class="card ry-fac" href="#" onclick="go('${c.pagina}');return false">
      <div class="ry-head" style="align-items:flex-start">${ryGlyph(c.glyph,52)}<span class="ry-lgrupo">8 semestres · ${c.ramos.length} ramos</span></div>
      <div class="ry-fac-n">${c.nombre}</div>
      <div class="u-cred">${ryDotProgress(Math.round(s.cred/s.credTot*100),24)}<span class="ry-small ry-muted">${s.cred} de ${s.credTot} créditos</span></div>
      <div class="ry-small ry-soft" style="flex:1">${sig?`${sig.e.estado==='curso'?'Sigues en':'Empieza por'} <b>${sig.r.cod} ${sig.r.nom}</b>`:'Carrera completa.'}</div>
      <div class="ry-lfoot"><span>${s.prom===null?'Sin notas todavía':'Promedio '+notaTxt(s.prom)}</span><span class="arr">→</span></div></a>`; }).join('')}</section>`;
}

Object.assign(PAGES, {
  'lic-mat':()=>licPagina('mat'),
  'lic-fil':()=>licPagina('fil'),
  'lic-mus':()=>licPagina('mus'),
  ramo:()=>uRamoPagina(),
});
/* si llegaste con ?demo=lic-… la página aún no existía cuando app.js arrancó */
if(typeof ryDemoPag!=='undefined' && ryDemoPag && PAGES[ryDemoPag] && currentPage!==ryDemoPag) go(ryDemoPag);
