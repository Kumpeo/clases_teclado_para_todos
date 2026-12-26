/* Contenido del Taller PSR-E360: cancionero (dominio público), Ruta Peques (5+) y Ruta Completa. */
const NOTE_COLORS = ['#e53935', '#9e9e9e', '#fb8c00', '#9e9e9e', '#f9c80e', '#43a047', '#9e9e9e', '#29b6f6', '#9e9e9e', '#3949ab', '#9e9e9e', '#8e24aa'];

// Cada nota: [midi, tiempos]. fing: dedo por nota (null si la canción exige mover la mano).
const SONGS = [
 {id:'tres', t:'Mi, Re, Do', nivel:1, bpm:80, meter:4, hand:'R',
  n:[[64,1],[62,1],[60,2],[64,1],[62,1],[60,2],[60,.5],[60,.5],[60,.5],[60,.5],[62,.5],[62,.5],[62,.5],[62,.5],[64,1],[62,1],[60,2]],
  fing:[3,2,1,3,2,1,1,1,1,1,2,2,2,2,3,2,1], desc:'Solo tres notas y tres dedos. La canción infantil inglesa “Hot Cross Buns”.'},
 {id:'maria', t:'María tenía un corderito', nivel:1, bpm:90, meter:4, hand:'R',
  n:[[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,2],[62,1],[62,1],[62,2],[64,1],[67,1],[67,2],[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,1],[64,1],[62,1],[62,1],[64,1],[62,1],[60,4]],
  fing:[3,2,1,2,3,3,3,2,2,2,3,5,5,3,2,1,2,3,3,3,3,2,2,3,2,1], desc:'Canción tradicional (1830). Cinco dedos sin mover la mano.'},
 {id:'oda', t:'Oda a la alegría', nivel:2, bpm:90, meter:4, hand:'R',
  n:[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2],
     [64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[62,1.5],[60,.5],[60,2]],
  fing:[3,3,4,5,5,4,3,2,1,1,2,3,3,2,2,3,3,4,5,5,4,3,2,1,1,2,3,2,1,1], desc:'Beethoven, Novena Sinfonía (1824).'},
 {id:'cascabel', t:'Cascabeles (Jingle Bells)', nivel:2, bpm:100, meter:4, hand:'R',
  n:[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],
     [65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2]],
  fing:[3,3,3,3,3,3,3,5,1,2,3,4,4,4,4,4,3,3,3,3,3,2,2,3,2,5], desc:'James Lord Pierpont (1857). Perfecta para diciembre.'},
 {id:'estrellita', t:'Estrellita', nivel:2, bpm:90, meter:4, hand:'R',
  n:[[60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],[65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2],
     [67,1],[67,1],[65,1],[65,1],[64,1],[64,1],[62,2],[67,1],[67,1],[65,1],[65,1],[64,1],[64,1],[62,2],
     [60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],[65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2]],
  fing:[1,1,4,4,5,5,4,3,3,2,2,1,1,1, 4,4,3,3,2,2,1,4,4,3,3,2,2,1, 1,1,4,4,5,5,4,3,3,2,2,1,1,1],
  desc:'Melodía francesa del siglo XVIII. En el La la mano se estira un poco; en el último Do el pulgar se desliza.'},
 {id:'martinillo', t:'Martinillo', nivel:3, bpm:100, meter:4, hand:'R',
  n:[[60,1],[62,1],[64,1],[60,1],[60,1],[62,1],[64,1],[60,1],[64,1],[65,1],[67,2],[64,1],[65,1],[67,2],
     [67,.5],[69,.5],[67,.5],[65,.5],[64,1],[60,1],[67,.5],[69,.5],[67,.5],[65,.5],[64,1],[60,1],[60,1],[55,1],[60,2],[60,1],[55,1],[60,2]],
  fing:null, desc:'Canción tradicional francesa (Frère Jacques). Hay que mover la mano: sigue los colores.'},
 {id:'cumple', t:'Cumpleaños feliz', nivel:3, bpm:100, meter:3, pickup:1, hand:'R',
  n:[[55,.75],[55,.25],[57,1],[55,1],[60,1],[59,2],[55,.75],[55,.25],[57,1],[55,1],[62,1],[60,2],
     [55,.75],[55,.25],[67,1],[64,1],[60,1],[59,1],[57,1],[65,.75],[65,.25],[64,1],[60,1],[62,1],[60,3]],
  fing:null, desc:'Mildred y Patty Hill (1893). En compás de 3, como un vals. Abarca más de cinco notas: sigue los colores.'}
];
const SONG = Object.fromEntries(SONGS.map(s => [s.id, s]));

const RUTA_PEQUES = [
 {m:'¡Hola, teclado!', l:[
  {id:'k-postura', t:'Siéntate como pianista', type:'look', art:['postura'],
   th:'<p>Siéntate derechito, con los pies en el suelo. Los codos quedan a la altura del teclado. ¡Como un pianista de verdad!</p>',
   steps:['Espalda derecha','Pies en el suelo (o en un cajón si no llegas)','Codos a la altura del teclado'],
   tip:'<b>Para el adulto:</b> si los pies cuelgan, ponle un cajón o unos libros como apoyo. La altura correcta evita que suba los hombros.'},
  {id:'k-dedos', t:'Tus dedos tienen número', type:'fingers', art:['mano'], rounds:6,
   th:'<p>Cada dedo tiene un número. El pulgar es el 1 y el meñique es el 5. Toca en la pantalla el dedo que te pido.</p>',
   tip:'<b>Para el adulto:</b> pídele que levante el dedo de su propia mano antes de tocarlo en la pantalla.'},
  {id:'k-mano', t:'La mano redondita', type:'look', art:['mano-curva'],
   th:'<p>Pon la mano redondita, como si tuvieras una naranja adentro. Tocas con la puntita de los dedos.</p>',
   steps:['Haz como que sostienes una naranja','Apoya la puntita de los dedos en las teclas','La muñeca no se cae'],
   tip:'<b>Para el adulto:</b> los dedos planos son el error más común. Una pelotita de goma bajo la palma ayuda a sentir la forma.'},
  {id:'k-teclas', t:'Encuentra el Do', type:'tapkeys', targets:[0,0,2,4,0], 
   th:'<p>Mira las teclas negras: vienen de a dos y de a tres. El Do es la tecla blanca justo a la izquierda de las dos negras. ¡Encuéntralo en la pantalla!</p>',
   tip:'<b>Para el adulto:</b> si quieren, pongan stickers de colores en las teclas del teclado con los mismos colores de la pantalla: Do rojo, Re naranjo, Mi amarillo, Fa verde, Sol celeste.'},
  {id:'k-do', t:'Toca el Do del medio', type:'notes', seq:[60,60,60], fing:[1,1,1], hand:'R',
   th:'<p>Busca el Do del medio de tu teclado. Tócalo 3 veces con el dedo 1 (el pulgar).</p>',
   tip:'<b>Para el adulto:</b> activa el micrófono arriba antes de empezar. Este ejercicio también sirve para probar que la tablet escucha bien.'}
 ]},
 {m:'Mis primeras notas', l:[
  {id:'k-dore', t:'Do, Re, Mi', type:'notes', seq:[60,62,64,62,60], fing:[1,2,3,2,1], hand:'R',
   th:'<p>Pon el pulgar en el Do. Ahora toca Do, Re, Mi y vuelve: Mi, Re, Do.</p>', tip:'<b>Truco:</b> cada dedo vive en su tecla y no se cambia de casa.'},
  {id:'k-cinco', t:'Los cinco deditos', type:'notes', seq:[60,62,64,65,67,65,64,62,60], fing:[1,2,3,4,5,4,3,2,1], hand:'R',
   th:'<p>Sube con los cinco dedos: Do, Re, Mi, Fa, Sol. Y baja otra vez.</p>', tip:'<b>Para el adulto:</b> el dedo 4 es el más flojito. Si cuesta, que lo practique solo un rato.'},
  {id:'k-sube', t:'¿Sube o baja?', type:'highlow', rounds:6,
   th:'<p>Escucha dos notas. Si la segunda es más aguda (más finita), toca la flecha que sube. Si es más grave (más gruesa), la que baja.</p>',
   tip:'<b>Para el adulto:</b> el oído se entrena jugando. Pueden cantar las dos notas juntos.'},
  {id:'k-pulso', t:'Toca con la pelotita', type:'rhythm', bpm:60, beats:6, ball:true, lenient:true,
   th:'<p>Mira la pelotita. Cada vez que toca el suelo, toca tú el Do. ¡Pum, pum, pum!</p>',
   tip:'<b>Para el adulto:</b> para el micrófono, baja el volumen del click o usa audífonos. También funciona solo mirando la pelotita.'}
 ]},
 {m:'Mis canciones', l: ['tres','maria','oda','cascabel','estrellita','martinillo','cumple'].map(id => ({id:'k-s-' + id, t:SONG[id].t, type:'song', song:id,
   th:'<p>' + (SONG[id].fing ? 'Primero mira y escucha. Después practica: la canción te espera hasta que toques la nota correcta.' : 'Esta canción es más larga. Mira y escucha varias veces, y sigue los colores.') + '</p>',
   tip:'<b>Para el adulto:</b> ' + SONG[id].desc}))},
 {m:'Juegos', l:[
  {id:'k-g-tres', t:'Notas que caen: Mi, Re, Do', type:'game', song:'tres', speed:0.6,
   th:'<p>Las notas caen. Tócalas en tu teclado justo cuando llegan a la línea.</p>', tip:'<b>Para el adulto:</b> en Ajustes puedes calibrar el retraso del micrófono si siente que el juego va desfasado.'},
  {id:'k-g-maria', t:'Notas que caen: María', type:'game', song:'maria', speed:0.7,
   th:'<p>¡Ahora con cinco notas! Mira el color de cada nota que cae.</p>', tip:'<b>Para el adulto:</b> tres estrellas es un buen desafío para varios días.'},
  {id:'k-oido', t:'Escucha y repite', type:'ear', pool:[60,62,64,65,67], rounds:5,
   th:'<p>Escucha una nota y búscala en tu teclado. ¡Adivina cuál es!</p>', tip:'<b>Para el adulto:</b> partir siempre desde el Do ayuda a medir la distancia.'}
 ]},
 {m:'La otra mano', l:[
  {id:'k-izq', t:'La mano izquierda', type:'notes', seq:[48,50,52,50,48], fing:[5,4,3,4,5], hand:'L', art:['mano-izq'],
   th:'<p>En la mano izquierda el meñique es el 5. Ponlo en el Do de abajo y toca Do, Re, Mi y de vuelta.</p>', tip:'<b>Para el adulto:</b> en la mano izquierda los números van al revés que en la derecha. Es normal que confunda al principio.'},
  {id:'k-acorde', t:'Mi primer acorde', type:'chords', seq:['C','C'], hand:'L',
   th:'<p>Un acorde son tres notas juntas. Con la mano izquierda toca Do, Mi y Sol a la vez, con los dedos 5, 3 y 1. ¡Mantenlo apretado!</p>', tip:'<b>Para el adulto:</b> que salten una tecla entre cada dedo: Do, (Re), Mi, (Fa), Sol.'}
 ]}
];

const RUTA_COMPLETA = [
 {m:'Conoce tu PSR‑E360', l:[
  {id:'panel', t:'El panel, la postura y la voz de piano', type:'check', art:['postura','mano'],
   th:'<p>Antes de tocar, deja el instrumento listo. La sensibilidad al toque hace que el volumen dependa de la fuerza con que pulsas: sin ella el piano suena plano y no aprendes a controlar dinámicas.</p><p>Siéntate con los antebrazos paralelos al suelo, las muñecas a la altura del teclado y los dedos curvos, como si sostuvieras una naranja. Los dedos se numeran del 1 (pulgar) al 5 (meñique).</p>',
   tip:'<b>En tu PSR‑E360:</b> pulsa VOICE y gira el dial hasta la 001 Grand Piano. Luego entra a FUNCTION, busca Touch Response y elige 2 (Medium).',
   items:['Encendí el teclado y elegí la voz 001 Grand Piano','Activé Touch Response (sensibilidad al toque) en FUNCTION','Encontré el botón del metrónomo y el ajuste de TEMPO','Conecté el pedal de sustain en la entrada SUSTAIN de atrás (si lo tengo)','Me senté con las muñecas a la altura del teclado y los dedos curvos']},
  {id:'calib', t:'Calibra el micrófono con el Do central', type:'notes', seq:[60,60,60],
   th:'<p>El Do central (Do4) es la tecla blanca justo a la izquierda del grupo de dos teclas negras que queda más al centro del teclado. Es tu punto de referencia para todo el curso.</p><p>Activa la entrada arriba y toca el Do central tres veces, separando cada golpe. Si la plataforma no lo detecta, acerca el micrófono, sube el volumen del teclado o baja el umbral en “Ajustes de detección”.</p>',
   tip:'<b>Consejo:</b> en la sala debe haber silencio, sin música ni ventiladores fuertes. El volumen del teclado a la mitad suele bastar.'},
  {id:'teclas', t:'Geografía del teclado', type:'quiz',
   th:'<p>Las teclas negras vienen en grupos de 2 y de 3, y ese patrón se repite cada octava. Gracias a él encuentras cualquier nota sin contar teclas.</p>',
   tip:'<b>Ejercicio sin sonido:</b> recorre el teclado y toca todos los Do, después todos los Fa.',
   qs:[['¿Qué nota está justo a la izquierda del grupo de dos teclas negras?',['Do','Re','Fa','Si'],0],
       ['¿Qué nota está justo a la izquierda del grupo de tres teclas negras?',['Mi','Fa','Sol','La'],1],
       ['¿Cuántas teclas (blancas y negras) tiene una octava?',['7','8','12','14'],2],
       ['¿Cuántas notas puede sonar a la vez como máximo el PSR‑E360 (polifonía)?',['16','32','64','128'],1]]}
 ]},
 {m:'Mano derecha', l:[
  {id:'posdo', t:'Posición de Do: cinco dedos, cinco notas', art:['mano'], type:'notes', hand:'R', seq:[60,62,64,65,67,65,64,62,60], fing:[1,2,3,4,5,4,3,2,1],
   th:'<p>Pon el dedo 1 en Do4 y cada dedo sobre una tecla blanca consecutiva: Do‑Re‑Mi‑Fa‑Sol. Sube y baja sin mover la mano.</p><p>Toca cada nota con el mismo volumen y deja que termine de sonar antes de la siguiente (legato).</p>',
   tip:'<b>Meta:</b> sin errores y sin mirar las manos. Repite hasta que te salga dos veces seguidas.'},
  {id:'oda', hand:'R', t:'Tu primera melodía: Oda a la alegría', type:'notes', seq:[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62], fing:[3,3,4,5,5,4,3,2,1,1,2,3,3,2,2],
   th:'<p>El tema de la Novena Sinfonía de Beethoven cabe entero en la posición de Do. Las notas repetidas se cuentan: separa un poco cada golpe para que la plataforma escuche el nuevo ataque.</p>',
   tip:'<b>En tu PSR‑E360:</b> prueba también con la voz 004 Mellow Piano y fíjate en cómo cambia el carácter.'},
  {id:'pulso60', t:'Pulso estable a 60', type:'rhythm', bpm:60, beats:8,
   th:'<p>Sin pulso no hay música. Escucharás 4 clicks de entrada y luego tocarás el Do central en cada tiempo, 8 veces.</p><p>La plataforma mide qué tan parejos son los intervalos entre tus golpes, sin importar el retraso del micrófono.</p>',
   tip:'<b>Importante:</b> si usas micrófono, escucha el click con audífonos conectados al computador, o apágalo en Ajustes y sigue las luces. Si no, el micrófono capta el click.'},
  {id:'figuras', t:'Figuras y compases', type:'quiz',
   th:'<p>Las figuras indican cuánto dura cada nota medida en tiempos: redonda 4, blanca 2, negra 1 y corchea ½. El compás indica cuántos tiempos tiene cada grupo: 4/4 tiene cuatro negras y 3/4 tiene tres (es el vals).</p>',
   tip:'<b>Práctica:</b> pon el metrónomo del teclado a 60 y cuenta en voz alta “1‑2‑3‑4” mientras tocas redondas, blancas y negras.',
   qs:[['¿Cuántos tiempos dura una blanca en 4/4?',['1','2','3','4'],1],
       ['¿Cuántas negras caben en un compás de 3/4?',['2','3','4','6'],1],
       ['Una redonda dura lo mismo que…',['dos negras','cuatro negras','dos corcheas','una blanca'],1]]}
 ]},
 {m:'Acordes con la mano izquierda', l:[
  {id:'mayores', t:'Tríadas mayores: Do, Fa y Sol', type:'chords', seq:['C','F','G'],
   th:'<p>Un acorde mayor se arma con la fundamental, la tercera mayor (4 semitonos arriba) y la quinta (3 semitonos más). Do mayor es Do‑Mi‑Sol: tecla por medio, con los dedos 5‑3‑1 de la mano izquierda.</p><p>Mantén cada acorde hasta que la plataforma lo valide (más o menos medio segundo).</p>',
   tip:'<b>Toca en la octava baja</b> (Do3 a Do4). Con el piano 001 el reconocimiento es más confiable que con voces de sintetizador.'},
  {id:'menores', t:'Tríadas menores: La, Re y Mi', type:'chords', seq:['Am','Dm','Em'],
   th:'<p>El acorde menor baja la tercera un semitono: La menor es La‑Do‑Mi. Suena más oscuro o melancólico. Fíjate que La menor y Do mayor comparten dos notas.</p>',
   tip:'<b>Escucha:</b> toca Do mayor y luego La menor, y nota cómo cambia el color con una sola nota distinta.'},
  {id:'prog', t:'La progresión de las mil canciones', type:'chords', seq:['C','G','Am','F'],
   th:'<p>I–V–vi–IV en Do: Do, Sol, La menor y Fa. Está detrás de cientos de canciones pop. Busca moverte lo menos posible entre acordes usando inversiones: Sol como Si‑Re‑Sol, Fa como Do‑Fa‑La.</p>',
   tip:'<b>Reto:</b> cuando te salga sin cortes, repítela cuatro veces seguidas con el metrónomo a 70.'},
  {id:'construye', t:'Construye acordes', type:'quiz',
   th:'<p>Mayor = 4 + 3 semitonos. Menor = 3 + 4. Una inversión es el mismo acorde con otra nota en el bajo: Mi‑Sol‑Do sigue siendo Do mayor.</p>',
   tip:'<b>Truco:</b> si sabes un acorde mayor, para hacerlo menor solo bajas la nota del medio.',
   qs:[['¿Qué notas forman La menor?',['La‑Do#‑Mi','La‑Do‑Mi','La‑Re‑Mi','La‑Do‑Fa'],1],
       ['¿Qué notas forman Sol mayor?',['Sol‑Si‑Re','Sol‑Sib‑Re','Sol‑Do‑Mi','Sol‑Si‑Mi'],0],
       ['Mi‑Sol‑Do es…',['Mi menor','Do mayor invertido','La menor','Sol mayor'],1]]}
 ]},
 {m:'Acompañamiento automático', l:[
  {id:'style', t:'Estilos, ACMP y punto de división', type:'check',
   th:'<p>Con el acompañamiento automático, el teclado toca batería, bajo y arreglo siguiendo los acordes que haces con la mano izquierda, a la izquierda del punto de división. La derecha queda libre para la melodía.</p><p>En “Single Finger” bastan una o dos teclas para indicar el acorde; en “Multi Finger” tocas el acorde completo, que es lo que te conviene para aprender.</p>',
   tip:'<b>En tu PSR‑E360:</b> pulsa STYLE, elige un estilo pop o bossa y activa ACMP. Pulsa START/STOP o activa SYNC START para que arranque al tocar.',
   items:['Elegí un estilo con el botón STYLE','Activé ACMP y comprobé que el acompañamiento sigue mis acordes','Identifiqué dónde está el punto de división','Usé INTRO/ENDING (o MAIN/AUTO FILL) para empezar y terminar','Toqué una melodía simple con la derecha sobre el acompañamiento']},
  {id:'styleprog', t:'Progresión con el estilo sonando', type:'chords', seq:['C','Am','F','G'],
   th:'<p>Ahora haz la progresión Do, La menor, Fa, Sol con el estilo activado. Como el acompañamiento suena los mismos acordes que tocas, el reconocimiento funciona igual o mejor.</p>',
   tip:'<b>Ojo:</b> el acompañamiento gasta polifonía. Si se cortan notas, simplifica la mano derecha.'}
 ]},
 {m:'Escalas y oído', l:[
  {id:'escdo', t:'Escala de Do mayor con paso del pulgar', art:['pulgar'], type:'notes', hand:'R', seq:[60,62,64,65,67,69,71,72,71,69,67,65,64,62,60], fing:[1,2,3,1,2,3,4,5,4,3,2,1,3,2,1],
   th:'<p>Para tocar más de cinco notas, el pulgar pasa por debajo de la mano después del Mi (1‑2‑3, pulgar al Fa, 1‑2‑3‑4‑5). Al bajar, el dedo 3 cruza por encima del pulgar.</p>',
   tip:'<b>Lento primero:</b> la plataforma valida el orden, no la velocidad. La velocidad llega sola.'},
  {id:'escsol', hand:'R', t:'Escala de Sol mayor: el primer sostenido', type:'notes', seq:[67,69,71,72,74,76,78,79], fing:[1,2,3,1,2,3,4,5],
   th:'<p>Sol mayor tiene un sostenido: Fa#. Tiene la misma digitación que Do, pero en la séptima nota tocas la tecla negra.</p>',
   tip:'<b>Desafío:</b> súbela y bájala de memoria.'},
  {id:'pulso80', t:'Pulso a 80, dieciséis tiempos', type:'rhythm', bpm:80, beats:16,
   th:'<p>El mismo ejercicio de pulso, más rápido y más largo. Toca cualquier nota (o un acorde) en cada tiempo.</p>',
   tip:'<b>Respira:</b> la tensión acelera. Relaja los hombros.'},
  {id:'oido', t:'Escucha y repite', type:'ear', pool:[60,62,64,65,67,69,71], rounds:5,
   th:'<p>La plataforma toca una nota entre Do4 y Si4. Búscala en tu teclado y tócala. Necesitas 4 de 5 para aprobar. Para entrenar el oído no importa la octava.</p>',
   tip:'<b>Método:</b> canta la nota antes de buscarla. Partir siempre desde Do te ayuda a medir la distancia.'}
 ]},
 {m:'Expresión y armonía jazz', l:[
  {id:'septimas', t:'Acordes con séptima', type:'chords', seq:['Cmaj7','Am7','Dm7','G7'],
   th:'<p>Agregar la séptima abre el sonido hacia el jazz. Cmaj7 es Do‑Mi‑Sol‑Si. Am7 es La‑Do‑Mi‑Sol. G7 es Sol‑Si‑Re‑Fa: la séptima dominante, que “pide” volver a Do. Puedes omitir la quinta.</p>',
   tip:'<b>Pedal:</b> cambia el pedal en cada acorde para que no se mezclen.'},
  {id:'add9', t:'Colores abiertos: add9 y sus', type:'chords', seq:['Cadd9','Fmaj7','Gsus4','G'],
   th:'<p>Cadd9 (Do‑Re‑Mi‑Sol) suena luminoso y amplio. Gsus4 (Sol‑Do‑Re) deja la tercera en suspenso y la resuelve al pasar a Sol mayor. Son la base del sonido “de paisaje”.</p>',
   tip:'<b>Reparte:</b> la izquierda hace Do‑Sol (quinta abierta) y la derecha Re‑Mi‑Sol.'},
  {id:'pedal', t:'Pedal y polifonía', type:'quiz',
   th:'<p>En el pedal sincopado tocas el acorde nuevo y justo después levantas y vuelves a pisar el pedal. Así no queda un hueco ni se ensucia el sonido. Recuerda que el PSR‑E360 tiene 32 notas de polifonía: con el pedal pisado y la voz Dual activada se gastan rápido.</p>',
   tip:'<b>Práctica:</b> Do mayor y luego Fa mayor, lento, cambiando el pedal sin que se escuche el corte.',
   qs:[['En el pedal sincopado, ¿cuándo vuelves a pisar?',['Antes de tocar el acorde nuevo','Justo después de tocar el acorde nuevo','Al final del compás','Nunca se levanta'],1],
       ['¿Por qué con Dual conviene tocar acordes de 3 o 4 notas?',['Porque Dual baja el volumen','Porque cada nota usa dos voces de polifonía','Porque Dual desactiva el pedal','No importa'],1]]}
 ]},
 {m:'El sonido Metheny y Gabin', l:[
  {id:'metheny', t:'Configura el piano de “Dream of the Return”', type:'check',
   th:'<p>Lyle Mays, el tecladista del Pat Metheny Group, combinaba el piano acústico con capas de sintetizador. Con el PSR‑E360 te puedes acercar mezclando un piano con un pad suave por debajo.</p>',
   tip:'<b>Atajo:</b> prueba también la 007 Dream y la 006 Piano Strings, que ya vienen como capas de piano.',
   items:['Elegí 001 Grand Piano (o 004 Mellow si lo siento muy brillante)','Activé Dual y elegí un pad o cuerdas suaves como segunda voz','Bajé el volumen de la voz Dual hasta la mitad del piano, más o menos','Elegí una reverb tipo Hall y subí un poco su nivel','Toqué con pedal y voicings abiertos de 3 o 4 notas']},
  {id:'voicing', t:'Voicings abiertos estilo Lyle Mays', type:'chords', seq:['Cadd9','Am7','Fmaj7','Gsus4'],
   th:'<p>Con tu configuración Metheny, toca esta progresión con la izquierda en quintas abiertas y la derecha con las tensiones arriba. Cada acorde debe sonar completo.</p>',
   tip:'<b>Con Dual activo</b> el pad también entra al análisis. Si cuesta validar, bájale el volumen al pad mientras practicas.'},
  {id:'brillo', t:'Mide el brillo: Bright contra Mellow', type:'bright',
   th:'<p>Para el sonido lounge de “La Maison” (Gabin) conviene un piano más opaco. Aquí lo compruebas midiendo el sonido. Primero toca un acorde de Do mayor con la 003 Bright Piano y captura (A). Después cambia a la 004 Mellow Piano y captura (B). La plataforma calcula el centroide espectral, que mide cuánto “brillo” tiene el sonido.</p>',
   tip:'<b>Toca igual</b> las dos veces: mismo acorde, misma fuerza y misma distancia al micrófono.'},
  {id:'gabin', t:'Configura el piano de “La Maison”', type:'check',
   th:'<p>Gabin es un dúo italiano de nu‑jazz. Su piano suena cercano, opaco y medio vintage, como sampleado. Busca un piano solo, seco y rítmico.</p>',
   tip:'<b>Prueba:</b> la 002 Mono Grand Piano le da un aire de disco antiguo.',
   items:['Elegí 002 Mono Grand o 004 Mellow Piano','Dejé Dual desactivado (piano solo)','Elegí una reverb corta tipo Room','Si el Master EQ tiene una opción más opaca, la usé','Toqué acordes cortos y rítmicos sobre un estilo bossa o lounge con ACMP']}
 ]},
 {m:'Cancionero', l: SONGS.map(s => ({id:'s-' + s.id, t:s.t, type:'song', song:s.id,
   th:'<p>' + s.desc + ' Usa “Mira y escucha” para ver cómo va, “Practica” para tocarla a tu ritmo y “Juego” para tocarla a tiempo.</p>',
   tip:'<b>Para mejorar:</b> graba tu versión y compárala con el modelo.'})).concat([{id:'s-juego', t:'Juego: Oda a la alegría', type:'game', song:'oda', speed:0.85,
   th:'<p>Toca las notas justo cuando llegan a la línea.</p>', tip:'<b>Retraso:</b> si el juego se siente desfasado, calibra el retraso del micrófono en Ajustes.'}])}
];

const RUTAS = {peques:{t:'Ruta Peques', sub:'Desde 5 años', mods:RUTA_PEQUES}, completa:{t:'Ruta Completa', sub:'Desde 9 años y adultos', mods:RUTA_COMPLETA}};
for (const [k, r] of Object.entries(RUTAS)) r.all = r.mods.flatMap((mod, mi) => mod.l.map(l => Object.assign(l, {mod: mod.m, mi, ruta: k})));
