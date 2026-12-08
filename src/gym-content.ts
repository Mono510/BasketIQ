import type { LevelId, LearningItem } from './content';

export type GymFamily = 'Fuerza' | 'Aterrizaje y salto' | 'Velocidad y agilidad' | 'Tren superior y tronco';
export type GymLevel = Exclude<LevelId, 'fundamentos'>;

export const gymSources = {
  elite: {
    title: 'Fuerza y potencia individualizadas en jugadores de élite',
    url: 'https://www.jssm.org/mobile/fulltextmobile.php?id=jssm-23-504.xml',
  },
  jump: {
    title: 'Fuerza, saltos, sprint y cambios de dirección en jugadores de nivel nacional',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13274439/',
  },
  court: {
    title: 'Aceleraciones y frenadas durante partidos y entrenamientos de básquetbol',
    url: 'https://journals.sagepub.com/doi/full/10.1177/17479541251333947',
  },
  reaction: {
    title: 'Agilidad prevista y reactiva en jugadores de básquetbol',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24231129/',
  },
  calf: {
    title: 'Elevaciones de talón de pie y sentado',
    url: 'https://pubmed.ncbi.nlm.nih.gov/38156065/',
  },
  posterior: {
    title: 'Trabajo nórdico y Copenhagen en atletas',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33588644/',
  },
  upper: {
    title: 'Lanzamientos con balón medicinal y potencia del tren superior',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12575259/',
  },
} as const;

type Source = keyof typeof gymSources;

export type GymExercise = LearningItem & {
  module: 'gimnasio';
  level: GymLevel;
  family: GymFamily;
  equipment: string;
  cues: readonly [string, string, string];
  prerequisite?: string;
  source: Source;
};

function exercise(
  level: GymLevel, id: string, title: string, family: GymFamily, equipment: string, intro: string,
  cues: GymExercise['cues'], source: Source, prerequisite?: string,
): GymExercise {
  return { id, title, family, equipment, intro, cues, source, prerequisite, level, module: 'gimnasio', format: family };
}

const strength = 'Fuerza';
const jump = 'Aterrizaje y salto';
const speed = 'Velocidad y agilidad';
const upper = 'Tren superior y tronco';

export const gymExercises = [
  exercise('basico', 'sentadilla-goblet', 'Sentadilla goblet', strength, 'Mancuerna o pesa rusa',
    'Desarrolla fuerza al bajar y subir con ambos apoyos. Es una base para producir fuerza en despegues y recuperar la postura al aterrizar.',
    ['Sostén la carga cerca del pecho con los pies firmes.', 'Baja entre tus apoyos en el rango que controles. Las rodillas siguen la dirección de los pies.', 'Empuja el suelo para subir sin perder el equilibrio.'], 'elite'),
  exercise('basico', 'rumano-con-mancuernas', 'Peso muerto rumano con mancuernas', strength, 'Dos mancuernas',
    'Entrena la bisagra de cadera y la cadena posterior. Ayuda a preparar la fuerza que se usa al impulsar el cuerpo y absorber una frenada.',
    ['Empieza de pie con las mancuernas delante de los muslos.', 'Lleva la cadera atrás, con las rodillas suavemente flexionadas y la carga cerca de las piernas.', 'Empuja la cadera para volver a la posición inicial.'], 'elite'),
  exercise('basico', 'subida-al-cajon', 'Subida a un cajón bajo', strength, 'Cajón estable',
    'Entrena el impulso con un solo apoyo. Sirve como preparación para el despegue unilateral de una entrada.',
    ['Apoya todo el pie en una plataforma baja y firme.', 'Sube con la pierna de arriba y evita empujarte con la de abajo.', 'Baja despacio y recupera ambos apoyos antes de repetir.'], 'elite'),
  exercise('basico', 'talones-de-pie', 'Elevación de talones de pie', strength, 'Suelo firme y apoyo para el equilibrio',
    'Fortalece los músculos que elevan el talón. Trabaja una posición de rodilla más extendida que la variante sentada.',
    ['Apoya ambos antepiés y busca un apoyo para equilibrarte si lo necesitas.', 'Eleva los talones sin cambiar mucho la posición de las rodillas.', 'Baja de forma controlada hasta apoyar los talones.'], 'calf'),
  exercise('basico', 'talones-sentado', 'Elevación de talones sentado', strength, 'Banco estable',
    'Practica la flexión plantar con las rodillas dobladas, una forma de cargar la pantorrilla en otra posición.',
    ['Siéntate con el antepié apoyado y las rodillas flexionadas.', 'Eleva los talones manteniendo el antepié en el suelo.', 'Baja lentamente. Puedes aprender el patrón sin carga.'], 'calf'),
  exercise('basico', 'flexiones-de-brazos', 'Flexiones de brazos', upper, 'Colchoneta o banco para una versión inclinada',
    'Desarrolla fuerza de empuje y control del tronco. Complementa el trabajo del tren superior que se usa al pasar y sostener el balón.',
    ['Alinea hombros, cadera y tobillos. Apoya las manos bajo los hombros.', 'Baja el cuerpo como una unidad, dejando que los codos se flexionen.', 'Empuja para volver arriba; usa un banco si necesitas reducir la dificultad.'], 'upper'),
  exercise('basico', 'remo-sentado', 'Remo sentado en polea', upper, 'Polea baja con agarre y banco',
    'Desarrolla fuerza de tracción y control de los hombros. Añade un patrón de tirón al trabajo de empuje.',
    ['Siéntate estable con los brazos extendidos hacia la polea.', 'Trae el agarre hacia las costillas sin impulsarte con el tronco.', 'Deja que los brazos vuelvan al frente de forma controlada.'], 'elite'),
  exercise('basico', 'press-pallof', 'Press Pallof', upper, 'Banda elástica fijada a la altura del pecho',
    'Entrena la capacidad de sostener el tronco frente a un tirón lateral, como complemento para recibir y cambiar de postura con control.',
    ['Colócate de lado al anclaje y sostén la banda frente al pecho.', 'Extiende los brazos sin dejar que el tronco gire hacia el anclaje.', 'Vuelve al pecho con control y practica del otro lado.'], 'elite'),
  exercise('basico', 'caida-y-estabilizacion', 'Caída rápida y estabilización', jump, 'Espacio libre y piso deportivo',
    'Enseña a bajar a una postura estable antes de agregar saltos. Es una preparación para recibir un rebote y recuperar el equilibrio.',
    ['Empieza alto, con el cuerpo vertical.', 'Baja rápido a una posición atlética flexionando tobillos, rodillas y caderas.', 'Frena en ambos apoyos y mantén la postura sin pasos extra.'], 'jump'),
  exercise('basico', 'pogo-bilateral', 'Rebotes bajos con ambos pies', jump, 'Piso deportivo',
    'Introduce el rebote rápido de tobillo con una amplitud pequeña, útil para preparar saltos repetidos.',
    ['Colócate erguido con ambos pies debajo de la cadera.', 'Haz rebotes bajos y suaves, con poco movimiento de rodilla.', 'Recupera una postura estable para terminar la secuencia.'], 'elite'),
  exercise('intermedio', 'peso-muerto-barra-hexagonal', 'Peso muerto con barra hexagonal', strength, 'Barra hexagonal y discos',
    'Entrena fuerza de piernas y cadera en una posición de carga distinta a la sentadilla. Se usa en programas de fuerza para jugadores competitivos.',
    ['Entra en el centro de la barra y toma las asas.', 'Empuja el suelo para subir, manteniendo el torso y la cadera coordinados.', 'Devuelve la barra al piso con una bajada controlada.'], 'elite', 'Domina primero la bisagra de cadera y aprende el levantamiento con un preparador.'),
  exercise('intermedio', 'sentadilla-bulgara', 'Sentadilla búlgara', strength, 'Banco bajo y estable; mancuernas opcionales',
    'Desarrolla fuerza unilateral para impulsos y posturas asimétricas. La pierna delantera realiza la mayor parte del trabajo.',
    ['Coloca el pie de atrás sobre el banco y busca un apoyo delantero firme.', 'Flexiona la pierna delantera y baja de manera estable.', 'Empuja desde el pie de delante. Repite del otro lado.'], 'elite', 'Empieza con el pie trasero en el suelo si todavía te cuesta equilibrarte.'),
  exercise('intermedio', 'zancada-lateral', 'Zancada lateral', strength, 'Espacio lateral; mancuerna opcional',
    'Entrena fuerza en el plano lateral y control de la postura. Complementa la preparación para una salida defensiva.',
    ['Da un paso lateral y apoya el pie completo.', 'Lleva la cadera hacia ese lado mientras la otra pierna se alarga.', 'Empuja el suelo para volver al centro sin arrastrar el apoyo.'], 'court'),
  exercise('intermedio', 'empuje-de-cadera', 'Empuje de cadera con banco', strength, 'Banco estable; barra acolchada opcional',
    'Fortalece la extensión de la cadera. Complementa el trabajo de impulso de piernas con un patrón horizontal.',
    ['Apoya la parte alta de la espalda en el banco y fija ambos pies.', 'Eleva la cadera hasta alinear tronco y muslos, con las costillas controladas.', 'Baja la cadera sin deslizarte por el banco.'], 'elite'),
  exercise('intermedio', 'nordico-asistido', 'Nórdico de isquiotibiales asistido', strength, 'Colchoneta y anclaje seguro para tobillos',
    'Entrena la capacidad de los isquiotibiales para frenar mientras se alargan. La evidencia específica del ejercicio viene de otros deportes y de muestras multideportivas.',
    ['Arrodíllate con los tobillos sujetos y el tronco alineado con los muslos.', 'Inclínate hacia delante desde las rodillas dentro de un rango controlado.', 'Usa las manos o la asistencia para frenar y volver.'], 'posterior', 'Usa una variante asistida con una persona que supervise el anclaje y el rango.'),
  exercise('intermedio', 'copenhagen-corto', 'Plancha Copenhagen de palanca corta', upper, 'Banco acolchado y estable',
    'Entrena los aductores y la estabilidad lateral del tronco. Es un complemento para sostener apoyos laterales.',
    ['Apoya el antebrazo en el suelo y la rodilla de arriba en el banco.', 'Eleva la cadera hasta alinear hombro, cadera y rodilla superior.', 'Baja con control y cambia de lado.'], 'posterior', 'Empieza con apoyo de rodilla y un rango controlado.'),
  exercise('intermedio', 'press-landmine', 'Press landmine a un brazo', upper, 'Barra con anclaje landmine',
    'Trabaja el empuje en diagonal y la estabilidad del tronco en una postura dividida.',
    ['Coloca un pie adelante y sostén el extremo libre junto al hombro.', 'Empuja la barra en diagonal sin girar la cadera ni arquearte.', 'Devuelve la carga al hombro de forma controlada.'], 'elite', 'Practica con una carga que permita mantener la postura durante todo el recorrido.'),
  exercise('intermedio', 'salto-contramovimiento', 'Salto con contramovimiento', jump, 'Piso deportivo',
    'Practica la transición entre una bajada breve y un despegue vertical, como en un salto para disputar un rebote.',
    ['Empieza erguido y baja brevemente antes de saltar.', 'Cambia de dirección y empuja el suelo para despegar.', 'Aterriza sobre ambos pies y absorbe la caída con control.'], 'jump', 'Antes, aprende a estabilizar una caída con ambos pies.'),
  exercise('intermedio', 'salto-a-cajon', 'Salto a cajón bajo', jump, 'Cajón estable y antideslizante',
    'Entrena el despegue y la llegada a una superficie elevada. La altura sirve al control de la recepción.',
    ['Colócate frente al cajón con espacio para despegar.', 'Salta y recibe con ambos pies completamente sobre la plataforma.', 'Ponte estable y baja dando un paso.'], 'jump', 'Elige una altura que permita aterrizar estable, con todo el pie sobre el cajón.'),
  exercise('intermedio', 'salto-lateral-estable', 'Salto lateral con recepción estable', jump, 'Piso deportivo y espacio lateral',
    'Combina un impulso lateral con la absorción de carga en una pierna. Prepara el control antes de encadenar esfuerzos.',
    ['Carga el peso sobre una pierna.', 'Empuja hacia el lado y aterriza sobre la pierna contraria.', 'Sostén la recepción antes de volver al otro lado.'], 'jump', 'Practica primero una recepción corta y controlada.'),
  exercise('avanzado', 'sentadilla-frontal', 'Sentadilla frontal con barra', strength, 'Barra, discos y rack con topes',
    'Es una opción para cargar el patrón de sentadilla en jugadores con experiencia. Su uso depende de la fuerza y las necesidades de cada jugador.',
    ['Recibe la barra sobre la parte delantera de los hombros y mantén el apoyo firme.', 'Desciende con control manteniendo la carga sobre el centro del pie.', 'Empuja el suelo para subir y vuelve a dejar la barra en el rack.'], 'elite', 'Domina la sentadilla con cargas menores y ajusta la carga con un preparador físico.'),
  exercise('avanzado', 'rumano-a-una-pierna', 'Peso muerto rumano a una pierna', strength, 'Una mancuerna',
    'Combina fuerza de la cadena posterior y control de un apoyo. Complementa la preparación de recepciones y frenadas asimétricas.',
    ['Sujeta la mancuerna y fija el apoyo de una pierna.', 'Lleva la cadera atrás y alarga la pierna libre mientras inclinas el tronco.', 'Regresa a la postura alta manteniendo la pelvis estable.'], 'elite', 'Domina antes la bisagra bilateral y el equilibrio a una pierna.'),
  exercise('avanzado', 'rebotes-a-una-pierna', 'Rebotes reactivos a una pierna', jump, 'Piso deportivo',
    'Progresa el rebote de tobillo hacia tolerar contactos repetidos sobre un solo apoyo.',
    ['Comienza equilibrado sobre una pierna.', 'Haz rebotes bajos y rítmicos conservando el apoyo alineado.', 'Termina con una recepción estable y cambia de lado.'], 'jump', 'Progresa desde rebotes bilaterales y recepciones unilaterales estables.'),
  exercise('avanzado', 'salto-reactivo-desde-cajon', 'Salto reactivo desde cajón bajo', jump, 'Cajón bajo estable y piso deportivo',
    'Entrena la transición rápida entre aterrizar y volver a saltar. Es una tarea exigente que se introduce tras dominar recepciones y saltos simples.',
    ['Da un paso para caer desde una altura baja.', 'Recibe con ambos pies y enlaza un rebote vertical si mantienes el control.', 'Aterriza por segunda vez y recupera la posición de pie.'], 'jump', 'Usa supervisión para decidir altura y volumen después de dominar aterrizajes controlados.'),
  exercise('avanzado', 'lanzamiento-rotacional', 'Lanzamiento rotacional con balón medicinal', upper, 'Balón medicinal y pared apta para impactos',
    'Entrena potencia rotacional al coordinar los apoyos, la cadera, el tronco y los brazos en un lanzamiento.',
    ['Colócate de lado a una pared habilitada y sostiene el balón.', 'Gira desde los apoyos y la cadera para proyectar el balón hacia la pared.', 'Suelta el balón y recupera el equilibrio antes de recogerlo.'], 'upper', 'Practica primero el giro sin soltar el balón y usa una pared adecuada.'),
  exercise('avanzado', 'aceleracion-con-trineo', 'Aceleración corta con trineo', speed, 'Trineo con arnés y tramo libre',
    'Permite trabajar los primeros pasos de aceleración contra resistencia. La carga debe permitir conservar el patrón de carrera.',
    ['Parte con una ligera inclinación y el arnés ajustado.', 'Empuja hacia atrás con pasos activos durante un tramo corto.', 'Reduce la velocidad con espacio antes de detenerte.'], 'court', 'Domina primero las salidas sin carga. Ajusta el trineo con un preparador.'),
  exercise('avanzado', 'frenada-lineal', 'Frenada lineal tras acelerar', speed, 'Piso deportivo y conos',
    'Practica cómo repartir la frenada para detenerse antes de un cambio de ritmo, un pase o un tiro.',
    ['Acelera hasta una velocidad que puedas controlar.', 'Baja ligeramente la cadera y usa varios apoyos para reducir velocidad.', 'Termina detrás de la marca con una base estable.'], 'court', 'Empieza a velocidad moderada y progresa según el control de los apoyos.'),
  exercise('avanzado', 'corte-de-45-grados', 'Corte planificado de 45°', speed, 'Conos y piso deportivo',
    'Vincula una frenada con una salida diagonal. Trabaja la ejecución del cambio de dirección cuando el recorrido ya es conocido.',
    ['Corre hacia el cono sin perder de vista la salida.', 'Reduce velocidad antes del cono y carga el apoyo exterior.', 'Empuja el suelo para salir en diagonal y vuelve a acelerar.'], 'jump', 'Progresa desde frenadas rectas y cortes a menor velocidad.'),
  exercise('avanzado', 'espejo-defensivo', 'Desplazamiento defensivo en espejo', speed, 'Compañero, conos y piso deportivo',
    'Añade una decisión a la movilidad defensiva. El defensor reacciona al movimiento real del compañero en lugar de seguir una ruta memorizada.',
    ['Empieza frente a tu compañero en una postura defensiva.', 'Lee el primer paso y acompaña su salida dentro del espacio marcado.', 'Frena al cambiar de lado y recupera la distancia.'], 'reaction', 'Aprende el desplazamiento y la frenada antes de aumentar velocidad o imprevisibilidad.'),
  exercise('avanzado', 'dominada-estricta', 'Dominada estricta', upper, 'Barra alta estable; banda o máquina de asistencia opcional',
    'Desarrolla tracción vertical y control de hombros y tronco como parte del trabajo complementario del tren superior.',
    ['Sujeta la barra y comienza con una posición estable.', 'Tracciona hasta que el mentón supere la barra, sin impulso de piernas.', 'Desciende controlado. Usa asistencia si el gesto se desarma.'], 'elite', 'Practica una versión asistida y controla el descenso antes de aumentar la carga.'),
] as const;
