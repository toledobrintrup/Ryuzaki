/* ============================================================
   RYUZAKI — licenciaturas.js
   La U en serio: tres licenciaturas en cinco Partes (0, IA, IB, II y III),
   con la columna de Cambridge y las mejores escuelas. Los datos de las mallas
   viven en u-mallas.js; aquí van las unidades ya escritas, el borde,
   el avance y las páginas.
   Cada ramo: horas (la vara, no un plazo), práctica, trabajo semanal,
   un producto y un examen propio (Distinción, Aprobado o No aprobado).
   Tu historia académica vive en Supabase (migrations/006_licenciaturas.sql).
   ============================================================ */
const UP = (q,sol) => ({ t:'prob', q, sol });

/* ---------- unidades ya escritas (banco) ----------
   Vienen de la malla de noviembre; U_UNI_MAPA las reparte en los ramos nuevos. */
const U_BANCO = {
logica:[
  { t:'Lógica proposicional', lect:'Velleman, secciones 1.1, 1.2 y 1.5 (conectivos, tablas de verdad, condicional y bicondicional). Apoyo: Hammack, cap. 2.', guia:'Ejercicios impares de las secciones 1.1, 1.2 y 1.5. Después, vuelve a los que fallaste.',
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
calculo1:[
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
lineal1:[
  { t:'Vectores y sistemas lineales', lect:'Strang, 5.ª ed., caps. 1 y 2 (vectores; resolver ecuaciones lineales).', guia:'Problemas de las secciones 1.1–1.3 y 2.1–2.3. Resuelve cada sistema por eliminación, sin calculadora.',
    quiz:[M('El producto punto de (1, 2, 3) y (4, −5, 6) es…',['12','0','32'],0,'4 − 10 + 18 = 12.'),
          M('Dos vectores son ortogonales si…',['su producto punto es 0','tienen el mismo largo','son paralelos'],0,'v · w = 0.'),
          M('El sistema x + y = 2, x − y = 0 tiene…',['una solución: (1, 1)','infinitas soluciones','ninguna solución'],0,'Sumando: 2x = 2, x = 1, y = 1.'),
          M('Un sistema lineal puede tener…',['0, 1 o infinitas soluciones','exactamente 2 soluciones','siempre exactamente una solución'],0,'Si tiene dos, tiene toda la recta que las une.')],
    prob:[UP('Resuelve por eliminación: x + 2y + z = 2, 3x + 8y + z = 12, 4y + z = 2.','Restando 3 veces la primera a la segunda: 2y − 2z = 6. Restando 2 veces esa a la tercera: 5z = −10, z = −2. Entonces y = 1 y x = 2.'),
          UP('¿Para qué valor de c tiene solución el sistema x + y = 1, 2x + 2y = c?','Solo si c = 2: entonces la segunda ecuación es el doble de la primera y hay infinitas soluciones (la recta x + y = 1). Si c ≠ 2, no hay ninguna.')] },
  { t:'Matrices', lect:'Strang, 5.ª ed., secciones 2.4 a 2.6 (operaciones con matrices, inversas, A = LU).', guia:'Problemas de las secciones 2.4 a 2.6. Multiplica matrices a mano hasta que sea automático.',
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
  { t:'Matrices de una aplicación y rango', lect:'Axler, cap. 3, secciones 3C y 3D. Apoyo: Strang, 5.ª ed., cap. 3.', guia:'Ejercicios de 3C y 3D. Escribe la matriz de cada aplicación en la base canónica y en otra base.',
    quiz:[M('La matriz de T(x, y) = (2x, 3y) en la base canónica es…',['[[2, 0], [0, 3]]','[[0, 2], [3, 0]]','[[2, 3], [0, 0]]'],0,'Las columnas son T(1, 0) = (2, 0) y T(0, 1) = (0, 3).'),
          M('Una matriz cuadrada es invertible si y solo si…',['sus columnas son independientes','tiene un cero en la diagonal','es simétrica'],0,'Equivale a tener rango completo y determinante distinto de 0.'),
          M('El rango de [[1, 2], [2, 4]] es…',['1','2','0'],0,'La segunda fila es el doble de la primera.'),
          M('Componer aplicaciones lineales corresponde a…',['multiplicar sus matrices','sumar sus matrices','transponerlas'],0,'M(ST) = M(S)·M(T). Por eso el producto de matrices se define como se define.')],
    prob:[UP('Encuentra la matriz de la rotación de 90° antihoraria de ℝ².','R(1, 0) = (0, 1) y R(0, 1) = (−1, 0). Matriz: [[0, −1], [1, 0]].'),
          UP('Demuestra que si A es n×n y Ax = 0 solo tiene la solución x = 0, entonces A es invertible.','La aplicación x ↦ Ax es inyectiva (su núcleo es {0}). Por el teorema de la dimensión su imagen tiene dimensión n: es sobreyectiva. Es biyectiva, así que tiene inversa.')] },
],
calculo2:[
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
          M('Para Spivak, un punto crítico de f es donde…',['f′(x) = 0','f(x) = 0','f″(x) = 0'],0,'En un extremo local interior donde f es derivable, f′ = 0. Los puntos donde f no es derivable se revisan aparte.'),
          M('Si f′(c) = 0 y f″(c) > 0, en c hay…',['un mínimo local','un máximo local','un punto de inflexión'],0,'Criterio de la segunda derivada: cóncava hacia arriba.')],
    prob:[UP('Demuestra que |sen a − sen b| ≤ |a − b|.','Por el valor medio, sen a − sen b = cos(c)·(a − b) para algún c, y |cos c| ≤ 1.'),
          UP('Encuentra el rectángulo de mayor área con perímetro 20.','Lados x y 10 − x. A(x) = 10x − x², A′(x) = 10 − 2x = 0 en x = 5, y A″ = −2 < 0: máximo. Es el cuadrado de lado 5, con área 25.')] },
  { t:'La integral y el teorema fundamental', lect:'Spivak, caps. 13 y 14 (Integrals; The Fundamental Theorem of Calculus).', guia:'Problemas de los capítulos 13 y 14. Calcula al menos una integral con sumas de Riemann, a mano.',
    quiz:[M('∫₀¹ x² dx es…',['1/3','1/2','1'],0,'Una primitiva es x³/3; evaluada da 1/3.'),
          M('El teorema fundamental dice que si f es continua y F(x) = ∫ₐˣ f, entonces…',['F′(x) = f(x)','F(x) = f′(x)','F es constante'],0,'Derivar e integrar son operaciones inversas.'),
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
lineal2:[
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
          UP('Demuestra la desigualdad triangular usando Cauchy-Schwarz (caso real).','‖u + v‖² = ‖u‖² + 2⟨u, v⟩ + ‖v‖² ≤ ‖u‖² + 2|⟨u, v⟩| + ‖v‖² ≤ ‖u‖² + 2‖u‖·‖v‖ + ‖v‖² = (‖u‖ + ‖v‖)². Los dos lados son ≥ 0: sacando raíz, ‖u + v‖ ≤ ‖u‖ + ‖v‖. En el caso complejo el término cruzado es 2·Re⟨u, v⟩ ≤ 2|⟨u, v⟩| y el argumento es el mismo.')] },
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
  { t:'Determinantes', lect:'Strang, 5.ª ed., cap. 5 (Determinants). Apoyo: Axler, cap. 9 (4ª ed.).', guia:'Problemas del capítulo 5 de Strang. Calcula determinantes de 3×3 por cofactores y por eliminación.',
    quiz:[M('El determinante de [[a, b], [c, d]] es…',['ad − bc','ab − cd','ad + bc'],0,'Es el área, con signo, del paralelogramo de las columnas.'),
          M('det(AB) es igual a…',['det A · det B','det A + det B','det A / det B'],0,'El determinante es multiplicativo.'),
          M('Si se intercambian dos filas, el determinante…',['cambia de signo','no cambia','se duplica'],0,'Es alternante.'),
          M('det A = 0 significa que A…',['no es invertible','es la identidad','es simétrica'],0,'Las columnas son dependientes: el volumen colapsa.')],
    prob:[UP('Calcula el determinante de [[2, 0, 1], [1, 3, 2], [1, 1, 1]].','Por la primera fila: 2·(3·1 − 2·1) − 0 + 1·(1·1 − 3·1) = 2 − 2 = 0. No es invertible: la tercera columna es el promedio de las dos primeras.'),
          UP('Demuestra que si A es invertible, det(A⁻¹) = 1/det A.','det A · det(A⁻¹) = det(AA⁻¹) = det I = 1.')] },
],
proba:[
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
    prob:[UP('Monty Hall: hay tres puertas, un auto y dos cabras. Eliges una; el presentador, que sabe dónde está el auto, siempre abre una de las otras dos con una cabra y te ofrece cambiar. ¿Conviene?','Sí: cambiando ganas con probabilidad 2/3. Tu primera elección acierta con 1/3; si fallaste (2/3), el presentador te deja el auto en la otra puerta.'),
          UP('Demuestra que si A y B son independientes, también lo son A y Bᶜ.','P(A ∩ Bᶜ) = P(A) − P(A ∩ B) = P(A) − P(A)P(B) = P(A)(1 − P(B)) = P(A)·P(Bᶜ).')] },
  { t:'Variables aleatorias', lect:'Blitzstein y Hwang, cap. 3 (Random Variables and Their Distributions).', guia:'Ejercicios del capítulo 3. Identifica la distribución de cada situación antes de calcular.',
    quiz:[M('Una Binomial(n, p) cuenta…',['éxitos en n ensayos independientes','el tiempo hasta un éxito','resultados igualmente probables'],0,'Cada ensayo tiene probabilidad p de éxito.'),
          M('Si X ~ Binomial(4, 1/2), P(X = 2) es…',['6/16','4/16','1/16'],0,'(4 sobre 2)·(1/2)⁴ = 6/16.'),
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

/* ---------- en qué ramo nuevo va cada unidad ya escrita ----------
   [banco, unidad, título nuevo]. Análisis I sigue el orden de Spivak (como sus lecturas);
   en Vectores y matrices, los determinantes van antes de los valores propios. */
const U_UNI_MAPA = {
  MAT001:[['calculo1',0],['calculo1',2]],
  MAT101:[['logica',0],['logica',1],['logica',2],['logica',3],['logica',4],['logica',5],['calculo1',1,'Más inducción y tipos de números']],
  MAT103:[['lineal1',0],['lineal1',1],['lineal1',2],['lineal1',3],['lineal1',4],['lineal1',5],['lineal2',5],['lineal2',0],['lineal2',1],['lineal2',4]],
  MAT104:[['calculo1',3],['calculo1',4],['calculo1',5],['calculo2',0],['calculo2',1],['calculo2',2],['calculo2',3],['calculo2',4],['calculo2',5]],
  MAT106:[['proba',0],['proba',1],['proba',2],['proba',3],['proba',4],['proba',5]],
  MAT201:[['lineal2',2],['lineal2',3]],
};

/* ---------- el borde: lo avanzado, en paralelo, para no perder la pasión ---------- */
const U_BORDES = {
  mat:[
    { t:'Σ 1/n² = π²/6', g:'Euler sumó los inversos de los cuadrados y le dio π. Se demuestra con lo que aprendes en Análisis I.', req:['MAT104'], lee:'Spivak, cap. 23; después, la demostración de Euler.' },
    { t:'Hay infinitos más grandes que otros', g:'Cantor demostró que los reales no se pueden poner en lista: hay más reales que naturales. El argumento cabe en una página.', req:['MAT101'], lee:'Velleman, el capítulo de conjuntos infinitos.' },
    { t:'e^(iπ) + 1 = 0', g:'La identidad de Euler une los cinco números más importantes. Entenderla de verdad pide series y números complejos.', req:['MAT104','MAT205'], lee:'Needham, Visual Complex Analysis, cap. 1.' },
    { t:'Los teoremas de Gödel', g:'Todo sistema formal suficientemente rico tiene verdades que no puede demostrar. La lógica mirándose al espejo.', req:['MAT101','FIL101'], lee:'Nagel y Newman, Gödel’s Proof · Hofstadter, Gödel, Escher, Bach.' },
    { t:'P contra NP', g:'¿Todo lo que se verifica rápido se resuelve rápido? Vale un millón de dólares y nadie sabe.', req:['MAT101'], lee:'Lance Fortnow, The Golden Ticket. En el horizonte: Automata and Formal Languages.' },
    { t:'El último teorema de Fermat', g:'Fermat lo anotó en un margen; Andrew Wiles lo demostró 358 años después.', req:['MAT203','MAT301'], lee:'Simon Singh, Fermat’s Last Theorem.' },
    { t:'La conjetura de Poincaré', g:'Perelman la demostró y rechazó la medalla Fields y el millón de dólares.', req:['MAT304','MAT305'], lee:'Donal O’Shea, The Poincaré Conjecture.' },
    { t:'La hipótesis de Riemann', g:'Dónde caen los ceros de la función zeta decide cómo se reparten los primos. No es la meta de la carrera: es el problema abierto más famoso, para mirarlo de lejos.', req:['MAT205'], lee:'John Derbyshire, Prime Obsession · Marcus du Sautoy, The Music of the Primes.' },
  ],
  fil:[
    { t:'El argumento ontológico, de Anselmo a Gödel', g:'Anselmo lo formuló en el siglo XI; Gödel lo escribió en lógica modal. La filosofía y la matemática se dan la mano.', req:['FIL101','FIL203'], lee:'Anselmo, Proslogion, caps. 2–4.' },
    { t:'El tiempo, de Agustín a Heidegger', g:'Si nadie me pregunta qué es el tiempo, lo sé. Quince siglos dándole vueltas.', req:['FIL102','FIL203'], lee:'Agustín, Confesiones, libro XI · Heidegger, Ser y tiempo.' },
    { t:'El problema difícil de la conciencia', g:'¿Por qué hay algo que se siente ser tú? Ninguna explicación física lo ha respondido.', req:['FIL305'], lee:'Nagel, What Is It Like to Be a Bat?' },
    { t:'¿Puede pensar una máquina?', g:'Turing propuso su prueba en 1950. Hoy la pregunta tiene otra urgencia.', req:['FIL101','FIL305'], lee:'Alan Turing, Computing Machinery and Intelligence (1950).' },
    { t:'Los límites del lenguaje', g:'"De lo que no se puede hablar, hay que callar." Wittgenstein cerró el Tractatus así, y después cambió de idea.', req:['FIL201'], lee:'Wittgenstein, Tractatus Logico-Philosophicus.' },
    { t:'La pregunta por el ser', g:'Heidegger dice que olvidamos la pregunta más importante. Ser y tiempo intenta recuperarla.', req:['FIL102','FIL301'], lee:'Heidegger, Ser y tiempo, introducción.' },
  ],
  mus:[
    { t:'Giant Steps', g:'Coltrane divide la octava en tres terceras mayores y improvisa encima a toda velocidad.', req:['MUS321'], lee:'Levine, The Jazz Theory Book: los ciclos de Coltrane.' },
    { t:'El arte de la fuga', g:'La última gran obra de Bach: un solo tema, todas las formas posibles del contrapunto.', req:['MUS311'], lee:'Bach, El arte de la fuga, con la partitura delante.' },
    { t:'Los modos de Messiaen', g:'Escalas que se repiten al transportarlas: un color armónico que no se parece a nada.', req:['MUS211'], lee:'Olivier Messiaen, Técnica de mi lenguaje musical.' },
    { t:'La consagración de la primavera', g:'1913: el estreno terminó en escándalo y la música no volvió a ser la misma.', req:['MUS411','MUS412'], lee:'Stravinsky, La consagración, con la partitura.' },
    { t:'La música espectral', g:'Grisey y Murail componen a partir del espectro físico de un sonido.', req:['MUS412'], lee:'Gérard Grisey, Partiels.' },
  ],
};

/* ---------- las tres carreras, armadas desde u-mallas.js ---------- */
const U_DOC = 'https://claude.ai/artifact/7B9MbrQLdadWKaBv6mvnGk';   // documento completo, con fuentes y supuestos
const U_META = {
  mat:{ fac:'matematicas', pagina:'lic-mat', glyph:'pi' },
  fil:{ fac:'filosofia',   pagina:'lic-fil', glyph:'libro' },
  mus:{ fac:'musica',      pagina:'lic-mus', glyph:'nota' },
};
const U_PARTE = { '0':'Parte 0', IA:'Parte IA', IB:'Parte IB', II:'Parte II', III:'Parte III' };
const U_IDX = {};          // los códigos no se repiten entre carreras
const CARRERAS = {};
const U_MALLAS_OK = typeof U_MALLAS!=='undefined' && !!U_MALLAS;
try{
Object.entries(U_MALLAS_OK?U_MALLAS:{}).forEach(([id,m])=>{
  const ramos=[];
  m.partes.forEach(p=>p.ramos.forEach(r=>{ r.parte=p.id; r.cid=id; r.uni=null; ramos.push(r); U_IDX[r.cod]=r; }));
  CARRERAS[id]={ id, ...U_META[id], nombre:m.carrera, titulo:'Licenciatura en '+m.carrera, lema:m.lema, partes:m.partes, ramos,
    hilos:m.hilos, horizonte:m.horizonte, puentes:m.puentes, referentes:m.referentes, solo:m.solo, pendientes:m.pendientes, borde:U_BORDES[id]||[] };
});
Object.entries(U_UNI_MAPA).forEach(([cod,lista])=>{ const r=U_IDX[cod]; if(r) r.uni=lista.map(([b,i,t])=>({ ...U_BANCO[b][i], ...(t?{ t }:{}) })); });
}catch(e){ console.error('La U: no se pudieron armar las mallas:', e); }
const uSinMallas = () => `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>No cargó el archivo de las mallas. Recarga la página; si sigue igual en Safari, abre una ventana privada.</span></div>`;
const uRamo = (cid,cod) => U_IDX[cod];
const uH = h => { h=+h||0; return h===0 ? '0' : h<10 ? String(Math.round(h*10)/10).replace('.',',') : Math.round(h).toLocaleString('es-CL'); };
const uSinParte = n => String(n).replace(/^Parte [0IVAB]+ · /,'');

/* ---------- tu historia académica ---------- */
const U = { estado:(typeof RYU_DEMO!=='undefined' && RYU_DEMO)?'demo':'sin-cargar', err:'', reg:[] };
let U_VER = null;   // { c, r, u } lo que se está mirando: carrera, ramo y unidad
async function uLoad(){
  if(U.estado==='demo') return {};
  const db=getDb(); if(!db){ U.estado='error'; U.err='La librería de Supabase no cargó'; return { error:U.err }; }
  const filas=[];
  for(let desde=0;;desde+=1000){   // de a mil: Supabase no entrega más por consulta
    const { data, error }=await db.from('u_registro').select('*').order('created_at').order('id').range(desde, desde+999);
    if(error){ console.error('uLoad:',error); U.estado=esSinTabla(error)?'sin-tabla':'error'; U.err=error.message; return { error:error.message }; }
    filas.push(...(data||[]));
    if(!data || data.length<1000) break;
  }
  U.reg=filas; U.estado='ok'; return {};
}
function uAviso(){
  if(U.estado==='sin-tabla') return `<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Falta un paso para guardar tu avance: crear la tabla de la U en Supabase. El SQL está en <b>supabase/migrations/006_licenciaturas.sql</b>. Puedes estudiar igual, pero no queda registro.</span></div>`;
  if(U.estado==='error') return `<div class="ry-aviso due" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>No se pudo leer tu historia académica: ${esc(U.err)}</span></div>`;
  return '';
}
async function uGuardar(row){
  row={ dia:inDia(), aciertos:0, total:0, minutos:0, nota:null, detalle:null, unidad:null, ...row };
  if(U.estado==='demo'){ U.reg.push({ ...row, id:'demo-'+Math.random(), created_at:new Date().toISOString() }); return true; }
  if(U.estado!=='ok'){ showToast(U.estado==='sin-tabla'?'Falta crear la tabla de la U en Supabase':'No se pudo guardar: '+(U.err||'la U no cargó')); return false; }
  const { data, error }=await getDb().from('u_registro').insert(row).select('*').single();
  if(error){ console.error('uGuardar:',error); showToast('No se guardó: '+error.message); return false; }
  U.reg.push(data); return true;
}

/* ---------- cómo vas: unidades, ramos y carrera ----------
   Un ramo se aprueba con su examen (Distinción, Aprobado o No aprobado, con pauta escrita antes).
   Las horas son la vara del ramo, no un plazo. Los quizzes de las unidades son práctica. */
const U_RES = { distincion:['Distinción',4], aprobado:['Aprobado',3], convalidado:['Convalidado',2], no:['No aprobado',1] };
const U_OK = new Set(['distincion','aprobado','convalidado']);   // cuentan como aprobado
const U_PRACT = new Set(['practica','quiz','problemas','prueba']);
let U_CACHE = { n:-1, por:{} };
function uRegsRamo(cod){
  if(U_CACHE.n!==U.reg.length || U_CACHE.ref!==U.reg){ U_CACHE={ n:U.reg.length, ref:U.reg, por:{} }; U.reg.forEach(x=>{ (U_CACHE.por[x.ramo] ||= []).push(x); }); }
  return U_CACHE.por[cod]||[];
}
const uRegDe = (cid,cod,u) => uRegsRamo(cod).filter(x=>u===undefined || x.unidad===u);
function uMejorPct(regs){ const v=regs.filter(x=>x.total>0).map(x=>Math.round(x.aciertos/x.total*100)); return v.length?Math.max(...v):null; }
function uUnidad(cid,cod,u){
  const regs=uRegDe(cid,cod,u), q=uMejorPct(regs.filter(x=>x.tipo==='quiz'));
  const st={ lectura:regs.some(x=>x.tipo==='lectura'), guia:regs.some(x=>x.tipo==='guia'), quiz:q, problemas:regs.some(x=>x.tipo==='problemas') };
  st.lista = st.lectura && q!==null && q>=60;
  return st;
}
function uExamenDe(cod){ let m=null; uRegsRamo(cod).forEach(x=>{ if(x.tipo==='examen' && U_RES[x.detalle] && (!m || U_RES[x.detalle][1]>U_RES[m][1])) m=x.detalle; }); return m; }
const uAprobado = cod => U_OK.has(uExamenDe(cod));
function uRamoEstado(cid,r){
  const regs=uRegsRamo(r.cod), min=t=>regs.filter(t).reduce((a,x)=>a+(+x.minutos||0),0);
  const examen=uExamenDe(r.cod), aprobado=U_OK.has(examen);
  const n=r.uni?r.uni.length:0, listas=r.uni?r.uni.filter((_,i)=>uUnidad(cid,r.cod,i).lista).length:0;
  const faltan=r.pre.filter(p=>U_IDX[p] && !uAprobado(p)), tocado=regs.length>0;
  return { horas:min(()=>true)/60, hpract:min(x=>U_PRACT.has(x.tipo))/60, examen, aprobado, entrega:regs.some(x=>x.tipo==='entrega'),
    n, listas, tocado, faltan, base:!faltan.length, estado: aprobado?'aprobado':tocado?'curso':!faltan.length?'disponible':'sinbase' };
}
function uCarrera(cid){
  const c=CARRERAS[cid], est=c.ramos.map(r=>({ r, e:uRamoEstado(cid,r) }));
  const ap=est.filter(x=>x.e.aprobado).length, horas=est.reduce((a,x)=>a+x.e.horas,0), horasTot=c.partes.reduce((a,p)=>a+p.horas,0);
  const parte=(c.partes.find(p=>p.ramos.some(r=>!uAprobado(r.cod)))||c.partes[c.partes.length-1]).id;
  const siguiente = est.find(x=>x.e.estado==='curso') || est.find(x=>x.e.estado==='disponible' && x.r.uni) || est.find(x=>x.e.estado==='disponible');
  return { est, ap, n:c.ramos.length, horas, horasTot, parte, siguiente };
}

/* ---------- acciones ---------- */
function uAbrir(cid, cod, u=null){
  U_VER={ c:cid, r:cod, u };
  const c=CARRERAS[cid];
  NAV_META.ramo.crumb = `La U · ${c.nombre} · ${cod}${u!==null?' · Unidad '+(u+1):''}`;
  if(IN_RUN && IN_RUN.pagina==='ramo') IN_RUN=null;
  go('ramo');
}
async function uMarcar(cid, cod, u, tipo){
  const ok=await uGuardar({ carrera:cid, ramo:cod, unidad:u, tipo });
  if(ok){ rerender(); showToast(tipo==='lectura'?'Lectura marcada':'Guía marcada'); }
}
async function uAnotar(cid, cod){
  const min=parseInt(document.getElementById('u-min')?.value,10), tipo=document.getElementById('u-tipo')?.value==='practica'?'practica':'estudio';
  const det=(document.getElementById('u-det')?.value||'').trim().slice(0,300);
  if(!(min>0 && min<=720)){ showToast('Anota los minutos: entre 1 y 720'); return; }
  const ok=await uGuardar({ carrera:cid, ramo:cod, tipo, minutos:min, detalle:det||null });
  if(ok){ rerender(); showToast(`${min} min de ${tipo==='practica'?'práctica':'estudio'} en ${cod}`); }
}
async function uEntrega(cid, cod){
  if(!confirm(`¿Marcar el producto de ${cod} como entregado?`)) return;
  const ok=await uGuardar({ carrera:cid, ramo:cod, tipo:'entrega' });
  if(ok){ rerender(); showToast('Producto entregado'); }
}
async function uExamen(cid, cod, res){
  const r=uRamo(cid,cod);
  if(!U_RES[res] || !confirm(`¿Anotar «${U_RES[res][0]}» en el examen de ${cod} ${r.nom}?`)) return;
  const min=parseInt(document.getElementById('u-exmin')?.value,10);
  const ok=await uGuardar({ carrera:cid, ramo:cod, tipo:'examen', detalle:res, minutos:min>0&&min<=720?min:0 });
  if(ok){ rerender(); showToast(res==='no'?'Anotado. Se rinde de nuevo cuando quieras.':`${cod} ${U_RES[res][0].toLowerCase()}`); }
}
/* los quizzes y simulacros son práctica: se guardan aciertos y minutos, sin nota; lo no respondido cuenta como malo */
const uOpts = (cid,cod,u,tipo) => ({ area:'u', nota:false, completa:true, u, tipo,
  finAcc: tipo==='quiz' && u!==null && typeof lecRepasarLibroBtn==='function' ? ()=>lecRepasarLibroBtn(cod,u) : null,
  antes: tipo==='quiz' && u!==null && typeof lecLibroCerradoHtml==='function' ? ()=>lecLibroCerradoHtml(cod,u) : null,
  guardar: async s => uGuardar({ carrera:cid, ramo:cod, unidad:u, tipo, aciertos:s.ok, total:s.total, minutos:s.min }) });
function uQuiz(cid,cod,u){ const r=uRamo(cid,cod); inIniciar('ramo', `${cod} · Unidad ${u+1} · quiz`, r.uni[u].quiz.map(x=>({ ...x, m:'u' })), ()=>uQuiz(cid,cod,u), uOpts(cid,cod,u,'quiz')); }
function uProblemas(cid,cod,u){ const r=uRamo(cid,cod); inIniciar('ramo', `${cod} · Unidad ${u+1} · problemas`, r.uni[u].prob.map(x=>({ ...x, m:'u' })), ()=>uProblemas(cid,cod,u), uOpts(cid,cod,u,'problemas')); }
function uPrueba(cid,cod){ const r=uRamo(cid,cod); const pool=r.uni.flatMap(un=>un.quiz); inIniciar('ramo', `${cod} · Simulacro con las unidades`, inTomar(pool,Math.min(15,pool.length)).map(x=>({ ...x, m:'u' })), ()=>uPrueba(cid,cod), uOpts(cid,cod,null,'prueba')); }

/* ---------- piezas ---------- */
const U_ESTADO = { aprobado:['Aprobado','ok'], curso:['En curso','vivo'], disponible:['Disponible','neutral'], sinbase:['Falta base','neutral'] };
const uLink = cod => { const r=U_IDX[cod]; return r ? `<a class="ry-link" href="#" onclick="uAbrir('${r.cid}','${cod}');return false">${cod}</a>` : cod; };
function uTile(cid,r){
  const e=uRamoEstado(cid,r);
  const pie = e.aprobado ? `<b>${U_RES[e.examen][0]}</b>` : e.estado==='curso' ? `${uH(e.horas)} / ${r.horas} h` : `${r.horas} h${r.uni?` · ${r.uni.length} unid.`:''}`;
  return `<a href="#" class="u-ramo ${e.estado}${r.uni?' con':''}" onclick="uAbrir('${cid}','${r.cod}');return false" title="${esc(r.desc)}"><span class="cod">${r.cod}</span><span class="nom">${esc(r.nom)}</span><span class="pie">${pie}</span></a>`;
}
function uParteHtml(cid,p){
  const ap=p.ramos.filter(r=>uAprobado(r.cod)).length;
  return `<section class="card u-parte">
    <div class="u-parte-head"><span class="u-parte-id">${p.id}</span><div class="u-parte-t"><b>${esc(uSinParte(p.nombre))}</b><span>${esc(p.proposito)}</span></div><span class="u-parte-h">${p.horas.toLocaleString('es-CL')} h${p.ramos.length?` · ${ap}/${p.ramos.length}`:''}</span></div>
    ${p.ramos.length?`<div class="u-ramos">${p.ramos.map(r=>uTile(cid,r)).join('')}</div>`:`<p class="ry-small ry-muted" style="margin:0">Se diseña cuando llegue el momento, con lo que muestre la Parte anterior.</p>`}
    <details class="u-det"><summary><span>Cómo se cierra la ${U_PARTE[p.id]}</span><i aria-hidden="true">+</i></summary>
      <div class="u-cierre"><div><span class="k">Examen</span><p>${esc(p.examen)}</p></div><div><span class="k">Obra</span><p>${esc(p.obra)}</p></div></div></details>
  </section>`;
}
function uBordeHtml(cid){
  const c=CARRERAS[cid];
  return `<section class="ry-grid-2">${c.borde.map(b=>{ const ok=b.req.filter(p=>uAprobado(p)).length, falta=b.req.length-ok;
    let dots=''; b.req.forEach((p,i)=>{ dots+=`<i class="ry-dot${i<ok?' on':''}"></i>`; });
    return `<article class="card stack u-borde">
      <div class="ry-head"><span class="ry-lgrupo">El borde</span>${falta?ryStatus(`A ${falta} ${falta===1?'ramo':'ramos'}`,'wait'):ryStatus('Al alcance','vivo')}</div>
      <div class="ry-fac-n">${b.t}</div><p class="ry-small ry-soft" style="margin:0;line-height:1.55">${b.g}</p>
      <div class="u-req"><span class="ry-dots">${dots}</span><span class="ry-small ry-muted">Necesitas: ${b.req.map(uLink).join(' · ')}</span></div>
      <span class="ry-small ry-muted">Para leer: ${b.lee}</span></article>`; }).join('')}</section>`;
}
/* un bloque plegable para lo que acompaña a la malla */
const uPliegue = (titulo, n, cuerpo, abierto) => `<details class="card u-pliegue"${abierto?' open':''}><summary><span class="ry-label">${sq('u')}${titulo}</span><span class="u-n">${n}</span><i aria-hidden="true">+</i></summary><div class="u-pliegue-c">${cuerpo}</div></details>`;
function uTextoHtml(t,i,cod){
  return `<div class="u-libro"><span class="a">${i===0?'Principal':'También'} · ${t.acceso==='comprar'?'Comprar':'En línea'}</span><b>${esc(t.obra)}</b><span class="u-libro-acc">${t.url?`<a class="ry-link" href="${esc(t.url)}" target="_blank" rel="noopener">Abrir →</a>`:''}${cod && typeof lecDesdeRamo==='function'?`<a class="ry-link" href="#" onclick="lecDesdeRamo('${cod}',${i});return false">Leer con Watari →</a>`:''}</span></div>`;
}
function uBibliotecaHtml(c){
  const vistos=new Map();
  c.ramos.forEach(r=>{ const t=r.textos[0]; if(!t) return; const k=t.obra.split(' (')[0].trim(); if(!vistos.has(k)) vistos.set(k,{ t, cods:[] }); vistos.get(k).cods.push(r.cod); });
  return `<p class="ry-small ry-muted" style="margin:0 0 6px">El texto principal de cada ramo. La lista completa, con los de consulta, está en la ficha de cada ramo.</p>
    <div class="u-libros">${[...vistos.values()].map(({t,cods})=>`<div class="u-libro"><span class="a">${cods.join(' · ')} · ${t.acceso==='comprar'?'Comprar':'En línea'}</span><b>${esc(t.obra)}</b>${t.url?`<a class="ry-link" href="${esc(t.url)}" target="_blank" rel="noopener">Abrir →</a>`:''}</div>`).join('')}</div>`;
}
function licPagina(cid){
  if(!CARRERAS[cid]) return uSinMallas();
  const c=CARRERAS[cid], s=uCarrera(cid), sig=s.siguiente;
  const hor = c.partes.filter(p=>c.horizonte.some(h=>h.parte===p.id));
  return `
  ${roomHead(c.glyph, c.nombre+'.', c.lema, [], 'Licenciatura')}
  ${uAviso()}
  <div class="ry-minis">${ryMini('Horas',`${uH(s.horas)} / ${uH(s.horasTot)}`)}${ryMini('Ramos aprobados',`${s.ap} / ${s.n}`)}${ryMini('Vas en',U_PARTE[s.parte])}${ryMini('Partes',String(c.partes.length))}</div>
  ${sig?`<section class="card featured u-sig" style="margin-top:var(--gap)">
    <div class="ry-head">${ryLabel(sig.e.estado==='curso'?'Sigues en':'Para empezar','u')}${ryStatus(U_ESTADO[sig.e.estado][0],U_ESTADO[sig.e.estado][1])}</div>
    <div class="u-sig-main"><span class="cod">${sig.r.cod}</span><div><div class="ry-headline ry-ink">${esc(sig.r.nom)}</div><p class="ry-small ry-soft" style="margin:6px 0 0">${esc(sig.r.desc)}</p></div><button class="btn accent" onclick="uAbrir('${cid}','${sig.r.cod}')">Entrar al ramo</button></div>
  </section>`:''}
  ${rySec('La malla · de la nivelación a la frontera',['u'])}
  <div class="u-partes">${c.partes.map(p=>uParteHtml(cid,p)).join('')}</div>
  <div class="u-leyenda"><span class="u-ramo aprobado mini"></span>Aprobado<span class="u-ramo curso mini"></span>En curso<span class="u-ramo disponible con mini"></span>Disponible, con unidades<span class="u-ramo disponible mini"></span>Disponible<span class="u-ramo sinbase mini"></span>Falta la base</div>
  ${rySec('Lo que corre siempre',['u'])}
  <section class="card u-hilos">${c.hilos.map(h=>`<div class="u-hilo"><b>${esc(h.nombre)}</b><p>${esc(h.descripcion)}</p></div>`).join('')}</section>
  ${rySec('El borde · en paralelo, para no perder la pasión',['u'])}
  ${uBordeHtml(cid)}
  ${rySec('Todo lo demás de la carrera',['u'])}
  <div class="u-pliegues">
    ${uPliegue('El horizonte · ramos que pueden entrar', c.horizonte.length, hor.map(p=>`<div class="u-hor"><span class="k">${U_PARTE[p.id]}</span><div>${c.horizonte.filter(h=>h.parte===p.id).map(h=>`<p><b>${esc(h.nombre)}.</b> ${esc(h.por_que)}</p>`).join('')}</div></div>`).join(''))}
    ${uPliegue('Puentes con las otras carreras', c.puentes.length, c.puentes.map(b=>`<div class="u-item"><span class="k">Con ${esc(b.con)} · ${esc(b.ramo)}</span><p>${esc(b.idea)}</p></div>`).join(''))}
    ${uPliegue('La biblioteca', c.ramos.filter(r=>r.textos.length).length+' ramos', uBibliotecaHtml(c))}
    ${uPliegue('De dónde sale cada cosa', c.referentes.length, c.referentes.map(f=>`<div class="u-item"><span class="k">${esc(f.institucion)}</span><p>${esc(f.que_tomamos)}${f.url?` <a class="ry-link" href="${esc(f.url)}" target="_blank" rel="noopener">Fuente →</a>`:''}</p></div>`).join(''))}
    ${uPliegue('Lo que no se puede solo', c.solo.length, c.solo.map(x=>`<div class="u-item"><p>${esc(x)}</p></div>`).join(''))}
    ${c.pendientes.length?uPliegue('Decisiones pendientes', c.pendientes.length, c.pendientes.map(d=>`<div class="u-item"><span class="k">Por decidir</span><p><b>${esc(d.pregunta)}</b></p><ul class="u-ops">${d.opciones.map(o=>`<li>${esc(o)}</li>`).join('')}</ul><p class="ry-small ry-soft">Watari recomienda: ${esc(d.recomendacion)}</p></div>`).join('')+`<p class="ry-small" style="margin:12px 0 0"><a class="ry-link" href="${U_DOC}" target="_blank" rel="noopener">Responder en el documento de las mallas →</a></p>`):''}
  </div>
  <div class="ry-quiet">${sq('u')}<span class="k">Malla</span><span class="t">Diseñada con Watari sobre las mallas reales de las mejores escuelas. Sin horarios ni plazos: las horas son la vara, no el reloj.</span><a href="${U_DOC}" target="_blank" rel="noopener">Documento completo →</a></div>`;
}

function uRamoPagina(){
  if(!U_VER) return emptyState('Elige un ramo','Entra desde la malla de una licenciatura.');
  const { c:cid, r:cod, u }=U_VER, c=CARRERAS[cid], r=uRamo(cid,cod);
  if(!c || !r) return emptyState('Ese ramo ya no está','La malla cambió. Entra de nuevo desde la licenciatura.');
  const e=uRamoEstado(cid,r);
  const volver=`<a class="ry-link in-volver" href="#" onclick="${u!==null?`uAbrir('${cid}','${cod}')`:`go('${c.pagina}')`};return false">← ${u!==null?cod+' · '+esc(r.nom):c.nombre}</a>`;
  if(u!==null && r.uni && r.uni[u]){
    const un=r.uni[u], st=uUnidad(cid,cod,u);
    return `${volver}
    ${head(`${cod} · Unidad ${u+1} de ${r.uni.length}`, un.t, esc(r.nom), [])}
    ${uAviso()}${inRunHtml()}
    <section class="card featured in-etapas u-pasos">${[['Lectura',st.lectura],['Guía',st.guia],['Quiz',st.quiz!==null&&st.quiz>=60],['Problemas',st.problemas]].map(([t,h],i)=>`<div class="in-etapa${h?' hecha':''}"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t">${t}</span>${h?RY_LED:''}</div>`).join('')}</section>
    <div class="ry-row" style="margin-top:var(--gap)">
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('01 · Lectura obligatoria','u')}${st.lectura?ryStatus('Leída','ok'):''}</div>
        <p class="ry-body" style="font-size:17px;margin:0">${un.lect}</p>
        <span class="ry-small ry-muted">Lee con lápiz: cada definición y cada teorema, en tu cuaderno y con tus palabras.</span>
        ${typeof lecUnidadAccHtml==='function'?lecUnidadAccHtml(cid,cod,u,st.lectura):''}
        ${st.lectura?'':typeof lecUnidadAccHtml==='function'?`<a class="ry-link ry-small" href="#" style="margin-top:auto" onclick="uMarcar('${cid}','${cod}',${u},'lectura');return false">Marcar como leída sin Watari</a>`:`<button class="btn" style="margin-top:auto" onclick="uMarcar('${cid}','${cod}',${u},'lectura')">Marcar como leída</button>`}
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
        <div class="ry-head">${ryLabel('03 · Quiz','u')}${st.quiz===null?ryStatus('Sin rendir'):ryStatus(`Mejor: ${st.quiz} %`,st.quiz>=60?'ok':'due')}</div>
        <p class="ry-small ry-soft" style="margin:0">${un.quiz.length} preguntas corregidas al tiro, con explicación. Es práctica: la unidad queda lista con la lectura y un quiz con 60 % o más. Vale tu mejor intento.</p>
        <div class="ry-row" style="gap:8px;margin-top:auto"><button class="btn accent" onclick="uQuiz('${cid}','${cod}',${u})">${st.quiz===null?'Rendir el quiz':'Rendir de nuevo'}</button>${typeof watariQuiz==='function'?`<button class="btn anc-btn" onclick="watariQuiz('${cid}','${cod}',${u},'quiz')">Quiz nuevo de Watari</button>`:''}</div>
      </section>
      <section class="card stack" style="flex:1 1 360px">
        <div class="ry-head">${ryLabel('04 · Problemas de demostración','u')}${st.problemas?ryStatus('Trabajados','ok'):''}</div>
        <p class="ry-small ry-soft" style="margin:0">${un.prob.length} problemas: escribes tu demostración, ves la solución modelo y te calificas, o dejas que Watari te corrija. Aquí está el músculo de la carrera.</p>
        <button class="btn" style="margin-top:auto" onclick="uProblemas('${cid}','${cod}',${u})">Resolver</button>
      </section>
    </div>
    <div class="ry-quiet">${sq('u')}<span class="k">Siguiente</span><span class="t">${u+1<r.uni.length?`Unidad ${u+2}: ${r.uni[u+1].t}`:'Volver al ramo: el examen y el producto'}</span><a href="#" onclick="${u+1<r.uni.length?`uAbrir('${cid}','${cod}',${u+1})`:`uAbrir('${cid}','${cod}')`};return false">Ir →</a></div>`;
  }
  const acc = r.uni ? [...(typeof watariQuiz==='function'?[`<button class="btn anc-btn" onclick="watariQuiz('${cid}','${cod}',null,'prueba')">Simulacro nuevo de Watari</button>`]:[]),`<button class="btn" onclick="uPrueba('${cid}','${cod}')">Simulacro con las unidades</button>`] : [];
  return `${volver}
  ${head(`${cod} · ${U_PARTE[r.parte]} · ${r.horas} h · ${esc(r.area)}`, esc(r.nom), esc(r.desc), acc)}
  ${uAviso()}
  ${e.faltan.length?`<div class="ry-aviso" style="margin-bottom:var(--gap)">${ryGlyph('sello',36)}<span>Watari te recomienda aprobar primero ${e.faltan.map(p=>`<b>${p} ${esc(U_IDX[p].nom)}</b>`).join(', ')}. Puedes entrar igual: es un consejo, no un candado.</span></div>`:''}
  ${inRunHtml()}
  ${typeof lecRamoHtml==='function'?lecRamoHtml(cid,cod):''}
  <div class="ry-row">
    <section class="card stack" style="flex:3 1 460px">
      <div class="ry-head">${ryLabel('Cómo vas','u')}${ryStatus(e.aprobado?U_RES[e.examen][0]:U_ESTADO[e.estado][0],U_ESTADO[e.estado][1])}</div>
      <div class="u-barras">
        <div><span class="k">Horas</span>${ryDotProgress(Math.round(e.horas/r.horas*100),20)}<span class="v">${uH(e.horas)} / ${r.horas} h</span></div>
        <div><span class="k">Práctica</span>${ryDotProgress(r.hpract?Math.round(e.hpract/r.hpract*100):0,20)}<span class="v">${uH(e.hpract)} / ${r.hpract} h</span></div>
      </div>
      <div class="ry-specs"><div><span>Producto</span><span>${e.entrega?'Entregado':'Pendiente'}</span></div><div><span>Examen</span><span>${e.examen?U_RES[e.examen][0]:'Sin rendir'}</span></div>${r.uni?`<div><span>Unidades listas</span><span>${e.listas} / ${e.n}</span></div>`:''}</div>
      <div class="u-anotar"><input id="u-min" type="number" inputmode="numeric" min="1" max="720" placeholder="Minutos" aria-label="Minutos"><select id="u-tipo" aria-label="Tipo"><option value="estudio">Estudio</option><option value="practica">Práctica</option></select><input id="u-det" type="text" maxlength="300" placeholder="Qué hiciste (opcional)" aria-label="Qué hiciste"><button class="btn accent" onclick="uAnotar('${cid}','${cod}')">Anotar</button></div>
    </section>
    <section class="card stack" style="flex:2 1 320px">
      <div class="ry-head">${ryLabel('El examen','u')}${e.examen?ryStatus(U_RES[e.examen][0],e.aprobado?'ok':'due'):''}</div>
      <p class="ry-body" style="margin:0">${esc(r.examen)}</p>
      <span class="ry-small ry-muted">Cuando quieras, con reloj y sin apuntes. La pauta se escribe antes; el resultado lo anotas tú. Vale el mejor intento.</span>
      <div class="u-res"><input id="u-exmin" type="number" inputmode="numeric" min="1" max="720" placeholder="Min" aria-label="Minutos del examen">${['distincion','aprobado','no'].map(k=>`<button class="btn sm" onclick="uExamen('${cid}','${cod}','${k}')">${U_RES[k][0]}</button>`).join('')}</div>
      ${r.parte==='0'?`<div class="u-res"><button class="btn sm" onclick="uExamen('${cid}','${cod}','convalidado')">Convalidado por diagnóstico</button><span class="ry-small ry-muted">En la Parte 0, el diagnóstico decide qué se cursa y qué se salta.</span></div>`:''}
    </section>
  </div>
  <section class="ry-grid-3" style="margin-top:var(--gap)">
    <article class="card stack">${ryLabel('Trabajo de cada semana','u')}<p class="ry-small ry-soft" style="margin:0;line-height:1.6">${esc(r.semanal)}</p></article>
    <article class="card stack">${ryLabel(`Práctica y repetición · ${r.hpract} h`,'u')}<p class="ry-small ry-soft" style="margin:0;line-height:1.6">${esc(r.practica)}</p></article>
    <article class="card stack"><div class="ry-head">${ryLabel('El producto','u')}${e.entrega?ryStatus('Entregado','ok'):''}</div><p class="ry-small ry-soft" style="margin:0;line-height:1.6">${esc(r.producto)}</p>${e.entrega?'':`<button class="btn sm" style="margin-top:auto" onclick="uEntrega('${cid}','${cod}')">Marcar entregado</button>`}</article>
  </section>
  ${r.uni?`${rySec('Unidades con práctica',['u'])}
  <section class="card in-temario">${r.uni.map((un,i)=>{ const st=uUnidad(cid,cod,i);
    return `<a class="in-tema u-uni" href="#" onclick="uAbrir('${cid}','${cod}',${i});return false"><span class="n">${String(i+1).padStart(2,'0')}</span><span class="t"><b>${un.t}</b><span>${un.lect}</span></span><span class="u-checks"><i class="${st.lectura?'on':''}" title="Lectura"></i><i class="${st.guia?'on':''}" title="Guía"></i><i class="${st.quiz!==null&&st.quiz>=60?'on':st.quiz!==null?'mal':''}" title="Quiz"></i><i class="${st.problemas?'on':''}" title="Problemas"></i></span><span class="p">${st.quiz===null?'—':st.quiz+' %'}</span><span class="arr">→</span></a>`; }).join('')}</section>`:''}
  ${rySec('Textos',['u'])}
  <section class="card">${r.textos.length?`<div class="u-libros">${r.textos.map((t,i)=>uTextoHtml(t,i,r.cod)).join('')}</div>`:emptyState('Sin lista fija','Los textos salen del tema que elijas.')}</section>
  ${r.mit.length?`${rySec('MIT OpenCourseWare · para practicar',['u'])}
  <section class="card"><div class="u-libros">${r.mit.map(m=>`<div class="u-libro"><span class="a">${esc(m.calce)}${m.materiales?.length?' · '+esc(m.materiales.join(', ')):''}</span><b>${esc(m.curso)}</b><span class="m">${esc(m.nota)}</span><a class="ry-link" href="${esc(m.url)}" target="_blank" rel="noopener">Abrir →</a></div>`).join('')}</div></section>`:''}
  ${r.pre.length?`<div class="ry-quiet">${sq('u')}<span class="k">Pide antes</span><span class="t">${r.pre.map(p=>U_IDX[p]?`${uLink(p)} ${esc(U_IDX[p].nom)}`:p).join(' · ')}</span></div>`:''}
  <div class="ry-quiet" style="${r.pre.length?'margin-top:12px':''}">${sq('u')}<span class="k">Espejo</span><span class="t">${esc(r.espejo)}${r.peso?` · ${esc(r.peso)}`:''}</span></div>`;
}

/* resumen para la portada de La U */
function uLicResumenHtml(){
  if(!Object.keys(CARRERAS).length) return `${rySec('Licenciaturas',['u'])}${uSinMallas()}`;
  return `${rySec('Licenciaturas',['u'])}<section class="ry-grid-3 in-g3">${Object.values(CARRERAS).map(c=>{ const s=uCarrera(c.id), sig=s.siguiente;
    return `<a class="card ry-fac" href="#" onclick="go('${c.pagina}');return false">
      <div class="ry-head" style="align-items:flex-start">${ryGlyph(c.glyph,52)}<span class="ry-lgrupo">${c.partes.length} Partes · ${s.n} ramos</span></div>
      <div class="ry-fac-n">${c.nombre}</div>
      <div class="u-cred">${ryDotProgress(Math.round(s.ap/s.n*100),24)}<span class="ry-small ry-muted">${s.ap} de ${s.n} ramos · ${uH(s.horas)} h de ${uH(s.horasTot)}</span></div>
      <div class="ry-small ry-soft" style="flex:1">${sig?`${sig.e.estado==='curso'?'Sigues en':'Empieza por'} <b>${sig.r.cod} ${esc(sig.r.nom)}</b>`:'Carrera completa.'}</div>
      <div class="ry-lfoot"><span>Vas en ${U_PARTE[s.parte]}</span><span class="arr">→</span></div></a>`; }).join('')}</section>`;
}

Object.assign(PAGES, {
  'lic-mat':()=>licPagina('mat'),
  'lic-fil':()=>licPagina('fil'),
  'lic-mus':()=>licPagina('mus'),
  ramo:()=>uRamoPagina(),
});
/* si llegaste con ?demo=lic-… la página aún no existía cuando app.js arrancó */
if(typeof ryDemoPag!=='undefined' && ryDemoPag && PAGES[ryDemoPag] && currentPage!==ryDemoPag) go(ryDemoPag);
