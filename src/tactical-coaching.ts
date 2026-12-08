import type { LevelId, Question, TacticalFilmSession } from './content';

export const tacticalLevelAdvice: Partial<Record<LevelId, string>> = {
  basico: 'En tu primera pasada, sigue solo a quien tiene el balón. En la repetición, mira qué hace su compañero para darle una salida.',
  intermedio: 'Cuando aparezca la pausa, elige una opción antes de ver la repetición. ¿Atacarías, pasarías o esperarías?',
  avanzado: 'Sigue al defensor más lejos del balón. Su primer paso suele decirte dónde se abre la siguiente opción.',
};

type Advice = { question: string; hint: string };

export const tacticalCoaching: Record<TacticalFilmSession['id'], Advice> = {
  'pantalla-directa-3x3': {
    question: 'Tras la pantalla, ¿hacia dónde debería moverse quien bloqueó?',
    hint: 'Sigue sus primeros dos pasos. Si la defensa se queda con el base, puede avanzar hacia el aro y mostrar las manos.',
  },
  'pase-y-corte-5x5': {
    question: 'Después de pasar al ala, ¿cuándo conviene cortar al aro?',
    hint: 'Mira la cabeza del defensor. Cuando gira hacia el balón, el pasador puede ganar un paso por su espalda.',
  },
  'puerta-atras-3x3': {
    question: 'El defensor se adelanta para cortar el pase. ¿Qué espacio te está dejando?',
    hint: 'Fíjate en el lado que queda entre su espalda y el aro. El corte y el pase tienen que llegar juntos a ese espacio.',
  },
  'corte-y-reemplazo-3x3': {
    question: 'El base corta al aro. ¿Quién puede volver a darle una opción de pase al equipo?',
    hint: 'Sigue al atacante del lado contrario. Puede ocupar el lugar que quedó arriba y recibir de frente.',
  },
  'penetra-y-encuentra-esquina-3x3': {
    question: '¿Qué paso del defensor te indica que la esquina quedó abierta?',
    hint: 'Mira al defensor del tirador. Cuando se mete hacia la penetración para tapar el aro, el pase a la esquina gana tiempo.',
  },
  'mano-a-mano-basico-3x3': {
    question: 'En el mano a mano, ¿por qué importa lo cerca que pasan los dos atacantes?',
    hint: 'El receptor puede tomar el balón en movimiento mientras su defensor tiene que rodear a quien lo entrega.',
  },
  'inversion-de-balon-5x5': {
    question: 'Mira al equipo que defiende. ¿Qué tiene que hacer cada vez que el balón cruza al otro lado?',
    hint: 'La defensa tiene que recolocarse. Un pase rápido puede dejar al tirador del lado opuesto listo para recibir antes de que cierren.',
  },
  'bloqueo-al-lado-opuesto-5x5': {
    question: 'Después del pase, ¿a quién puede ayudar el pasador mientras el balón está en otra parte?',
    hint: 'Sigue al pasador cuando cruza hacia el lado opuesto. Su pantalla puede liberar a un compañero que todavía no tocó el balón.',
  },
  'corte-al-poste-alto-5x5': {
    question: '¿Dónde puede ofrecerse un interior para que el ala tenga un pase hacia el centro?',
    hint: 'Busca el espacio cerca de la línea de tiros libres. El interior puede mostrar las manos ahí si queda una línea de pase limpia.',
  },
  'recibe-y-ataca-cierre-5x5': {
    question: '¿Qué te dice la forma en que el defensor corre hacia el tirador?',
    hint: 'Si llega lanzado para tapar el tiro, fíjate qué lado le cuesta cubrir al frenar. Por ahí puede salir el primer bote.',
  },
  'cubrir-la-continuacion-3x3': {
    question: 'Dos defensores reaccionan a la pantalla. ¿Quién termina siguiendo al jugador que corta?',
    hint: 'Sigue a ambos defensores después del bloqueo. Si los dos persiguen al base, alguien tiene que cerrar la continuación.',
  },
  'leer-la-ayuda-5x5': {
    question: 'Cuando el base penetra, ¿de qué jugador sale la ayuda?',
    hint: 'Sigue al defensor de la esquina. Si da un paso claro hacia el aro, el tirador puede quedar con tiempo para recibir.',
  },
  'pantalla-y-apertura-3x3': {
    question: 'El defensor del bloqueador se queda abajo. ¿Qué opción queda libre por fuera?',
    hint: 'El bloqueador puede abrirse. Mira si el base conserva un ángulo de pase hacia él a pesar de la presión.',
  },
  'rechazar-pantalla-3x3': {
    question: '¿Qué detalle te avisa que puedes salir por el lado contrario a la pantalla?',
    hint: 'Mira el primer paso del defensor. Si se adelanta hacia el bloqueo, el otro lado queda disponible para cambiar de ritmo.',
  },
  'bloqueo-indirecto-3x3': {
    question: 'El tirador está en la esquina. ¿Cuándo debería iniciar su recorrido?',
    hint: 'Espera a que el bloqueador esté fijo. Salir cerca de él obliga al defensor a cambiar su trayectoria.',
  },
  'corte-anticipado-3x3': {
    question: 'El defensor sube antes de que se fije la pantalla. ¿Qué puede hacer el bloqueador?',
    hint: 'Puede salir temprano hacia el aro. Sigue el espacio que queda entre el defensor adelantado y la canasta.',
  },
  'ayuda-y-recuperacion-5x5': {
    question: 'El defensor del ala ayuda a frenar el bote. ¿Cuándo puede volver con su jugador?',
    hint: 'Busca el momento en que su compañero recupera la posición delante del base. Ya puede salir a cerrar el pase al ala.',
  },
  'corte-curvo-5x5': {
    question: '¿Te conviene seguir hacia afuera o doblar al aro si tu defensor viene detrás?',
    hint: 'Fíjate en la espalda del bloqueador. Si el defensor te persigue por ahí, doblar hacia adentro te permite proteger la recepción.',
  },
  'saque-de-fondo-en-caja-5x5': {
    question: 'Antes del saque, ¿qué movimiento abre el primer pase corto?',
    hint: 'Mira al jugador que cruza por la zona. El bloqueo le da un instante de ventaja para aparecer cerca del aro.',
  },
  'juego-alto-bajo-5x5': {
    question: 'El defensor niega el pase al poste bajo. ¿Desde dónde puedes cambiarle el ángulo?',
    hint: 'Mueve el balón al poste alto. Desde el centro puedes buscar al interior del lado del aro, lejos de las manos del defensor.',
  },
  'spain-pick-and-roll-3x3': {
    question: '¿A qué defensor intenta retrasar el segundo bloqueo?',
    hint: 'Sigue a quien debe marcar al jugador que va al aro. Si queda atrapado detrás del segundo bloqueo, el base tiene una ventana para pasar.',
  },
  'horns-segunda-pantalla-5x5': {
    question: 'Cuando el base cambia de pantalla, ¿qué defensor te conviene mirar primero?',
    hint: 'Busca al defensor de la esquina opuesta. Si se mete a cubrir el corte, se abre un pase al perímetro.',
  },
  'bloqueo-ciego-desde-mano-a-mano-3x3': {
    question: 'Ya ocurrió el mano a mano. ¿Qué hace después el primer pasador?',
    hint: 'Fíjate en cuándo corta al aro. El tercer atacante bloquea a la espalda del defensor mientras este mira el balón.',
  },
  'pase-corto-ante-trampa-3x3': {
    question: 'Dos defensores cierran al base. Tras el pase corto, ¿a quién tienes que leer?',
    hint: 'Sigue al último defensor. Si se acerca al receptor, mira al tirador de la esquina. Si se queda afuera, aparece el camino al aro.',
  },
  'castigar-cambio-en-el-poste-3x3': {
    question: 'El cambio deja una ventaja en el poste. ¿Desde dónde conviene pasar?',
    hint: 'Mira el ángulo del ala. Con el balón ahí, el interior puede sellar a su defensor y recibir del lado del aro.',
  },
  'repetir-pantalla-3x3': {
    question: 'El defensor pasa por debajo del primer bloqueo. ¿Qué cambia en el segundo?',
    hint: 'El mismo bloqueador se coloca con otro ángulo. El base puede regresar por el lado contrario antes de que el defensor vuelva a orientarse.',
  },
  'zoom-corte-y-mano-a-mano-5x5': {
    question: 'Si el tirador frena antes del mano a mano, ¿qué tiempo le regala a la defensa?',
    hint: 'El defensor puede recuperar entre las dos acciones. El receptor gana ventaja cuando sale del bloqueo y recibe el balón sin detenerse.',
  },
  'doble-bloqueo-escalonado-5x5': {
    question: '¿En qué momento conviene pasarle el balón al tirador?',
    hint: 'Sigue su salida del segundo bloqueo. Ahí aparece la brecha para recibir equilibrado antes de que llegue el defensor.',
  },
  'lado-fuerte-contra-zona-5x5': {
    question: '¿Qué espacio deja el defensor central cuando sube al poste alto?',
    hint: 'Mira detrás de él, cerca de la línea de fondo. Si el otro interior se ofrece ahí, el receptor tiene un pase corto.',
  },
  'bloquea-al-bloqueador-5x5': {
    question: 'Después del primer corte, ¿quién se vuelve opción de tiro?',
    hint: 'Sigue al jugador que hizo el primer bloqueo. Con la segunda pantalla puede salir al perímetro mientras la defensa mira el corte al aro.',
  },
};

// La primera opción de cada jugada es la lectura correcta.
const filmDecisions: Record<TacticalFilmSession['id'], [string, string, string]> = {
  'pantalla-directa-3x3': ['Cortar hacia el aro y ofrecer las manos', 'Seguir al base hacia el perímetro', 'Esperar junto al lugar del bloqueo'],
  'pase-y-corte-5x5': ['Cuando el defensor gira hacia el balón', 'Mientras el defensor todavía le cierra el paso al aro', 'Después de que la defensa se haya recolocado'],
  'puerta-atras-3x3': ['El espacio detrás del defensor, hacia el aro', 'El carril de pase que el defensor ocupa por delante', 'La misma posición donde estaba esperando el pase'],
  'corte-y-reemplazo-3x3': ['El compañero del lado contrario subiendo al espacio libre', 'El que cortó, deteniéndose debajo del aro', 'El receptor, llevando el balón al mismo carril del corte'],
  'penetra-y-encuentra-esquina-3x3': ['El defensor de la esquina se acerca a proteger el aro', 'El defensor de la esquina se queda con el tirador', 'El base pierde el bote en el perímetro'],
  'mano-a-mano-basico-3x3': ['El receptor recoge el balón en movimiento mientras la defensa debe rodear', 'El jugador con balón puede lanzar antes de la entrega', 'Los dos atacantes quedan disponibles para recibir un pase al mismo tiempo'],
  'inversion-de-balon-5x5': ['Cambiar su posición y cerrar otra línea de pase', 'Mantenerse todos en el lado de partida', 'Correr al aro sin mirar al nuevo receptor'],
  'bloqueo-al-lado-opuesto-5x5': ['A un compañero del lado opuesto con un bloqueo indirecto', 'Al receptor, quedándose justo al lado del balón', 'A su defensor, siguiéndolo fuera de la cancha'],
  'corte-al-poste-alto-5x5': ['Cerca de la línea de tiros libres, en el espacio libre', 'Directamente detrás del defensor del ala', 'Junto al propio pasador en el perímetro'],
  'recibe-y-ataca-cierre-5x5': ['Qué carril le cuesta cubrir al defensor cuando frena', 'Cuántos segundos quedan en el cuarto', 'Qué compañero debería subir a hacer una pantalla sin mirar al defensor'],
  'cubrir-la-continuacion-3x3': ['Ninguno de los dos, porque ambos persiguen al base', 'El defensor original del base, que cambia a tiempo', 'El defensor que partió con el bloqueador, que lo sigue todo el camino'],
  'leer-la-ayuda-5x5': ['Del tirador de la esquina', 'Del propio base que penetra', 'Del atacante que ocupa el poste alto'],
  'pantalla-y-apertura-3x3': ['El bloqueador puede abrirse al perímetro para recibir', 'El bloqueador puede esperar debajo de donde está el defensor', 'Los dos atacantes deberían seguir por el mismo carril'],
  'rechazar-pantalla-3x3': ['El defensor da el primer paso hacia la pantalla', 'El defensor cierra el espacio del lado contrario', 'El defensor retrocede al centro y cubre ambos lados'],
  'bloqueo-indirecto-3x3': ['Cuando el compañero que bloquea ya está fijo', 'Antes de que el bloqueador llegue', 'Cuando el defensor ya recuperó la posición'],
  'corte-anticipado-3x3': ['Cortar temprano al aro, a la espalda de la defensa', 'Seguir subiendo hacia el defensor con el base', 'Quedarse esperando en la posición de bloqueo'],
  'ayuda-y-recuperacion-5x5': ['Cuando el defensor del balón recupera su posición', 'Antes de que la penetración se frene', 'Después de que el atacante del ala haya lanzado'],
  'corte-curvo-5x5': ['Doblar hacia el aro y proteger la recepción', 'Salir recto hacia la esquina de partida', 'Esperar quieto a que el defensor lo alcance'],
  'saque-de-fondo-en-caja-5x5': ['Un compañero cruza la zona usando un bloqueo', 'Los cuatro atacantes salen al perímetro a la vez', 'El receptor se queda del mismo lado de su defensor'],
  'juego-alto-bajo-5x5': ['Desde el poste alto, cerca del centro', 'Desde el mismo punto que ya está negado', 'Desde detrás del aro'],
  'spain-pick-and-roll-3x3': ['Al defensor del bloqueador que continúa al aro', 'Al defensor que ya persigue al base por arriba', 'Al defensor que ya quedó libre de la jugada'],
  'horns-segunda-pantalla-5x5': ['Al defensor de la esquina opuesta', 'Al defensor que quedó con el primer bloqueador', 'Al defensor que originalmente marcaba al base'],
  'bloqueo-ciego-desde-mano-a-mano-3x3': ['Corta al aro usando el bloqueo ciego', 'Regresa a pedir otro mano a mano por el mismo lado', 'Se queda junto al nuevo portador para ocupar su carril'],
  'pase-corto-ante-trampa-3x3': ['Al último defensor, que debe elegir entre el receptor y la esquina', 'A los dos defensores que siguen junto al base', 'Al base, para devolverle siempre el balón'],
  'castigar-cambio-en-el-poste-3x3': ['Desde el ala, cuando el interior ya selló a su defensor', 'Desde el punto donde el defensor tapa la línea', 'Desde el centro antes de que el interior esté listo'],
  'repetir-pantalla-3x3': ['Su ángulo, para poder salir hacia el lado contrario', 'El número de defensores, que pasa de tres a dos', 'El objetivo, que pasa a ser retener el balón allí'],
  'zoom-corte-y-mano-a-mano-5x5': ['Tiempo para recuperar entre el bloqueo y la entrega', 'Menos tiempo, porque la pausa retrasa al defensor', 'Tiempo solo para cubrir el otro lado de la cancha'],
  'doble-bloqueo-escalonado-5x5': ['Al salir del segundo bloqueo', 'Antes de pasar por el primero', 'Después de que su defensor vuelva a estar frente a él'],
  'lado-fuerte-contra-zona-5x5': ['La zona a su espalda, cerca de la línea de fondo', 'El espacio arriba, donde ya llegó a defender', 'El mismo punto donde recibe el poste alto'],
  'bloquea-al-bloqueador-5x5': ['El primer bloqueador, al salir de la segunda pantalla', 'El primer pasador, que todavía tiene el balón', 'El defensor que siguió al primer cortador'],
};

export function tacticalChallenge(id: TacticalFilmSession['id']): Question {
  const { question, hint } = tacticalCoaching[id];
  const [answer, first, second] = filmDecisions[id];
  const correct = (id.length + id.charCodeAt(0)) % 3;
  const options = [first, second];
  options.splice(correct, 0, answer);
  return { prompt: question, options, correct, success: hint, retry: 'Vuelve a la situación. ¿Qué movimiento de la defensa te da la pista?' };
}
