export const mentalPracticeTopics = [
  { lesson: 'siguiente-jugada', label: 'Recuperarse de un error' },
  { lesson: 'rutina-tiro-presion', label: 'Jugar bajo presión' },
  { lesson: 'pedir-y-dar-informacion', label: 'Comunicación' },
  { lesson: 'recibir-correccion', label: 'Recibir correcciones' },
  { lesson: 'roles-cierre-partido', label: 'Cierres de partido' },
  { lesson: 'desacuerdo-en-equipo', label: 'Desacuerdos' },
] as const;

export type MentalPracticeLesson = (typeof mentalPracticeTopics)[number]['lesson'];

export type MentalPracticeResponse = {
  label: string;
  cue: string;
  exercise: string;
  check: string;
};

export type MentalPracticeSituation = {
  id: string;
  lesson: MentalPracticeLesson;
  title: string;
  question: string;
  responses: [MentalPracticeResponse, MentalPracticeResponse];
};

export const additionalMentalPractices: MentalPracticeSituation[] = [
  {
    id: 'dos-tiros-fallados',
    lesson: 'siguiente-jugada',
    title: 'Fallo dos tiros seguidos',
    question: '¿Qué cambia en tu siguiente lanzamiento?',
    responses: [
      {
        label: 'Empiezo a tirar más rápido',
        cue: '«Recibo, veo y lanzo»',
        exercise: 'Pide cuatro pases al mismo lugar. Antes de cada tiro, recibe con equilibrio y localiza el aro. Repite esa preparación en el siguiente intento después de cada fallo.',
        check: '¿Repetiste la misma preparación después de fallar?',
      },
      {
        label: 'Dejo pasar un tiro cómodo',
        cue: '«Si estoy libre, tomo mi tiro»',
        exercise: 'En un 2 contra 2 de práctica, acuerda antes desde qué lugar te sientes cómodo tirando. Si recibes allí con espacio, toma esa decisión aunque hayas fallado antes.',
        check: '¿Reconociste la oportunidad cuando volvió a aparecer?',
      },
    ],
  },
  {
    id: 'me-anota-mi-marca',
    lesson: 'siguiente-jugada',
    title: 'El jugador que marco me anota',
    question: '¿Qué te cuesta hacer después de la canasta?',
    responses: [
      {
        label: 'Me quedo pensando en cómo me superó',
        cue: '«Primero ofrezco salida»',
        exercise: 'En un ejercicio con saque después de canasta, practica abrir una línea de pase apenas anoten. En la pausa, nombra una señal defensiva que quieras mirar la próxima vez.',
        check: '¿Volviste a participar antes de revisar lo que pasó?',
      },
      {
        label: 'Quiero recuperar el balón de inmediato',
        cue: '«Primero recupero mi posición»',
        exercise: 'En tres posesiones defensivas, haz que tu compañero cambie de dirección. Si pierdes un paso, vuelve a colocarte entre él y el aro según la consigna del entrenador.',
        check: '¿Buscaste recuperar la posición antes de intentar tocar el balón?',
      },
    ],
  },
  {
    id: 'volver-desde-la-banca',
    lesson: 'siguiente-jugada',
    title: 'Vuelvo a entrar tras un error',
    question: '¿Qué te ayudaría a reengancharte desde la banca?',
    responses: [
      {
        label: 'Entro pensando en la jugada anterior',
        cue: '«Una tarea para mi entrada»',
        exercise: 'Antes de entrar a un partido de práctica, elige con el entrenador una tarea para tu primera posesión, como ubicar tu marca. Al salir, confirma si llegaste a cumplirla.',
        check: '¿Puedes nombrar qué hiciste en tu primera posesión?',
      },
      {
        label: 'Entro sin saber qué está pasando',
        cue: '«Miro una posesión desde la banca»',
        exercise: 'Sigue a quien ocupa tu posición durante una posesión completa. Antes de entrar, confirma con un compañero a quién te toca marcar o dónde comienza tu rol.',
        check: '¿Entraste sabiendo cuál era tu primera tarea?',
      },
    ],
  },
  {
    id: 'reaccion-al-cobro',
    lesson: 'siguiente-jugada',
    title: 'Un cobro me saca de la jugada',
    question: '¿Qué haces justo después del silbato?',
    responses: [
      {
        label: 'Sigo mirando al árbitro cuando se reanuda',
        cue: '«Ubico balón y marca»',
        exercise: 'En un partido de práctica, pide al entrenador que pare y reanude algunas jugadas. Antes de cada reinicio, ubica el balón y señala a quién vas a marcar.',
        check: '¿Estabas listo antes de que volviera a moverse el balón?',
      },
      {
        label: 'Quiero aclararlo mientras el juego sigue',
        cue: '«Lo reviso en la pausa»',
        exercise: 'Después de un cobro simulado, colócate para la reposición. En la próxima pausa, resume al entrenador qué viste y pregúntale qué debes ajustar en la siguiente jugada.',
        check: '¿Pudiste esperar a la pausa y hacer una pregunta concreta?',
      },
    ],
  },
  {
    id: 'segundo-tiro-libre',
    lesson: 'rutina-tiro-presion',
    title: 'Fallo el primero de dos tiros libres',
    question: '¿Dónde se va tu atención antes del segundo?',
    responses: [
      {
        label: 'Sigo mirando dónde pegó el primer tiro',
        cue: '«Vuelvo a mi punto del aro»',
        exercise: 'Tira tres parejas de libres. Justo antes de cada segundo tiro, vuelve a fijar la vista en el punto del aro que elegiste, cualquiera haya sido el resultado del primero.',
        check: '¿Pudiste fijar la vista en el mismo punto en los tres segundos tiros?',
      },
      {
        label: 'Cambio toda mi rutina para corregirlo',
        cue: '«Mismo orden en el segundo»',
        exercise: 'Elige una secuencia corta para dos tiros libres. Haz tres parejas y apunta si mantuviste la secuencia. Revisa los cambios que quieras hacer al terminar la serie.',
        check: '¿Mantuviste la secuencia del primer tiro al segundo?',
      },
    ],
  },
  {
    id: 'ruido-desde-la-banca',
    lesson: 'rutina-tiro-presion',
    title: 'El ruido de la banca me distrae',
    question: '¿En qué momento te desconcentras?',
    responses: [
      {
        label: 'Antes de recibir el balón',
        cue: '«Apoyos listos»',
        exercise: 'Pide a dos compañeros que hablen entre sí durante una serie corta de tiros libres. Acomoda tus apoyos antes de cada recepción y sigue con tu rutina habitual.',
        check: '¿Llegaste a la recepción con los apoyos listos?',
      },
      {
        label: 'Cuando ya estoy por lanzar',
        cue: '«Miro un punto»',
        exercise: 'Tira dos series de tres libres, una en silencio y otra con conversación de fondo. Antes de cada tiro, vuelve al mismo punto del aro.',
        check: '¿Pudiste repetir tu señal de atención en las dos series?',
      },
    ],
  },
  {
    id: 'primer-balon-con-presion',
    lesson: 'rutina-tiro-presion',
    title: 'Me acelero con mi primer balón del partido',
    question: '¿Qué haces al recibir esa primera vez?',
    responses: [
      {
        label: 'Boto de inmediato sin mirar',
        cue: '«Recibo y miro una opción»',
        exercise: 'Simula tres inicios de partido en media cancha. En tu primera recepción de cada inicio, mira una salida hacia un compañero antes de decidir entre pasar o botar.',
        check: '¿Identificaste una salida antes de iniciar el bote?',
      },
      {
        label: 'Me quedo quieto tratando de decidir',
        cue: '«Tengo una salida acordada»',
        exercise: 'Antes de cada inicio simulado, acuerda una salida sencilla con un compañero. Si recibes y la primera opción está cerrada, usa la salida que prepararon.',
        check: '¿Pudiste tomar una decisión cuando se cerró la primera opción?',
      },
    ],
  },
  {
    id: 'ultimo-tiro-entrenamiento',
    lesson: 'rutina-tiro-presion',
    title: 'El último tiro de la práctica me pone tenso',
    question: '¿Qué te pesa más cuando todos miran?',
    responses: [
      {
        label: 'Me imagino lo que van a decir si fallo',
        cue: '«Una pista dentro de mi control»',
        exercise: 'Acuerda con un compañero que observe tres libres. Antes de tirar, elige una sola pista, como mirar el aro. Al final, pídele que te pregunte por esa pista.',
        check: '¿Pudiste volver a tu pista cuando pensaste en el resultado?',
      },
      {
        label: 'Quiero terminar rápido para salir del foco',
        cue: '«Uso mi secuencia habitual»',
        exercise: 'Haz dos libres en silencio y dos con el equipo mirando. Usa el mismo orden de preparación en los cuatro, dentro del tiempo que marque el entrenador.',
        check: '¿Tu preparación mantuvo el mismo orden con gente mirando?',
      },
    ],
  },
  {
    id: 'aviso-bloqueo',
    lesson: 'pedir-y-dar-informacion',
    title: 'Mi compañero no ve un bloqueo',
    question: '¿Qué falla en el aviso?',
    responses: [
      {
        label: 'Lo aviso cuando ya ocurrió',
        cue: '«Aviso apenas veo acercarse el bloqueo»',
        exercise: 'En un 2 contra 2 controlado, avisa desde tu posición antes de que el bloqueador llegue a tu compañero. Alternen quién avisa después de tres intentos.',
        check: '¿Tu compañero escuchó el aviso antes de llegar al bloqueo?',
      },
      {
        label: 'Aviso, pero no digo de qué lado',
        cue: '«Bloqueo a tu izquierda»',
        exercise: 'Pide al ataque que alterne el lado del bloqueo. Di el lado desde la perspectiva del compañero y revisen juntos qué escuchó en cada repetición.',
        check: '¿Pudo identificar el lado sin mirar atrás?',
      },
    ],
  },
  {
    id: 'avisar-ayuda',
    lesson: 'pedir-y-dar-informacion',
    title: 'Nos cuesta pedir ayuda en defensa',
    question: '¿En qué parte se pierde la comunicación?',
    responses: [
      {
        label: 'Pido ayuda cuando ya me superaron',
        cue: '«Pido apoyo cuando veo el carril»',
        exercise: 'En un 2 contra 2, acuerda con el compañero una palabra para pedir ayuda. Úsala cuando veas abrirse el carril y pregúntale si la oyó a tiempo.',
        check: '¿Tu compañero pudo responder tras escuchar la palabra?',
      },
      {
        label: 'Voy a ayudar y mi compañero no lo sabe',
        cue: '«Aviso al salir»',
        exercise: 'Practiquen una ayuda acordada por el entrenador. En tres repeticiones, anuncia tu salida con la palabra que definieron y pide que el otro defensor confirme lo que hará.',
        check: '¿Los dos supieron quién tomaba cada responsabilidad?',
      },
    ],
  },
  {
    id: 'acompanar-error',
    lesson: 'pedir-y-dar-informacion',
    title: 'Un compañero se frustra después de fallar',
    question: '¿En qué momento quieres ayudarlo?',
    responses: [
      {
        label: 'La jugada sigue',
        cue: '«Doy una señal para esta jugada»',
        exercise: 'En un ejercicio de transición, prueba decir algo que sirva de inmediato, como «yo tengo balón». Después, pregunta si esa información le ayudó a ubicarse.',
        check: '¿El comentario le indicó una acción útil en la jugada?',
      },
      {
        label: 'Estamos en una pausa',
        cue: '«¿Qué señal te ayudaría?»',
        exercise: 'En una pausa de entrenamiento, pregunta qué necesita escuchar si vuelve a ocurrir. Acuerden una frase corta y pruébenla en la siguiente posesión.',
        check: '¿La frase acordada le resultó clara cuando la escuchó?',
      },
    ],
  },
  {
    id: 'muchas-correcciones',
    lesson: 'recibir-correccion',
    title: 'Me dan varias correcciones a la vez',
    question: '¿Qué te impide ponerlas en práctica?',
    responses: [
      {
        label: 'No sé cuál va primero',
        cue: '«¿Qué corrijo en esta repetición?»',
        exercise: 'Pide al entrenador que elija una prioridad para los siguientes tres intentos. Repite la indicación en una frase y dedícate a practicar solo esa acción.',
        check: '¿Puedes explicar qué ajuste trabajaste en los tres intentos?',
      },
      {
        label: 'Recuerdo la lista pero la pierdo al jugar',
        cue: '«Una señal breve»',
        exercise: 'Convierte la corrección prioritaria en dos o tres palabras, como «sal con el pase». Repítelas antes de empezar la siguiente serie y comprueba si te guían al moverte.',
        check: '¿Recordaste la señal durante la jugada?',
      },
    ],
  },
  {
    id: 'comprobar-ajuste',
    lesson: 'recibir-correccion',
    title: 'No sé si logré aplicar el ajuste',
    question: '¿Qué información te falta para comprobarlo?',
    responses: [
      {
        label: 'No sé qué debería verse distinto',
        cue: '«¿En qué te vas a fijar?»',
        exercise: 'Antes del próximo intento, acuerda con el entrenador una señal observable, por ejemplo arrancar cuando sale el pase. Pídele que mire esa señal en dos repeticiones.',
        check: '¿La otra persona pudo decir en cuál intento vio el ajuste?',
      },
      {
        label: 'Me guío solo por si terminé anotando',
        cue: '«Reviso la acción que elegí»',
        exercise: 'En tres intentos, marca si hiciste el ajuste acordado, además del resultado. Al final, compara esas dos observaciones con tu entrenador.',
        check: '¿Identificaste un intento en que se vio el ajuste, aunque no anotaras?',
      },
    ],
  },
  {
    id: 'pedir-feedback',
    lesson: 'recibir-correccion',
    title: 'Quiero pedir feedback después del partido',
    question: '¿Cómo te cuesta empezar la conversación?',
    responses: [
      {
        label: 'Pregunto cómo jugué y me dan una respuesta general',
        cue: '«Pregunto por una jugada»',
        exercise: 'Elige una posesión que recuerdes y descríbela en una frase. Pregunta qué señal podrías mirar la próxima vez que se repita esa situación.',
        check: '¿Te llevaste una indicación que puedas probar en cancha?',
      },
      {
        label: 'No sé qué hacer con lo que me dijeron',
        cue: '«Lo llevo al próximo entrenamiento»',
        exercise: 'Anota una indicación concreta al terminar. En el siguiente entrenamiento, pide que te vean aplicarla en dos repeticiones y revisen qué ajuste queda por probar.',
        check: '¿Pudiste probar la indicación en las dos repeticiones?',
      },
    ],
  },
  {
    id: 'salir-del-tiempo-muerto',
    lesson: 'roles-cierre-partido',
    title: 'Salgo del tiempo muerto sin recordar mi rol',
    question: '¿Qué necesitas confirmar antes de volver?',
    responses: [
      {
        label: 'Desde dónde salgo y adónde voy',
        cue: '«Parto aquí y termino allá»',
        exercise: 'En un cierre simulado, ubica tu punto de partida y señala tu destino antes de salir del tiempo muerto. Dile esa trayectoria al compañero con el que más vas a coordinar.',
        check: '¿Los dos recordaron el mismo recorrido al reanudar?',
      },
      {
        label: 'En qué momento tengo que moverme',
        cue: '«Confirmo mi señal de inicio»',
        exercise: 'Pregúntale al entrenador qué movimiento activa tu acción. En dos repeticiones, espera esa señal en vez de arrancar contando segundos por tu cuenta.',
        check: '¿Empezaste al ver la señal acordada?',
      },
    ],
  },
  {
    id: 'cierre-plan-alternativo',
    lesson: 'roles-cierre-partido',
    title: 'La defensa cierra la primera opción del saque',
    question: '¿Qué te cuesta hacer cuando se corta el plan?',
    responses: [
      {
        label: 'Sigo intentando llegar al mismo lugar',
        cue: '«Veo el cierre y abro mi espacio»',
        exercise: 'Ensayen el saque con la alternativa indicada por su entrenador. Pidan a la defensa que cierre el primer corte en una de tres repeticiones y activen la salida acordada.',
        check: '¿Cambiaste de recorrido cuando viste que el corte estaba cerrado?',
      },
      {
        label: 'Cambio de lugar y mi compañero no lo espera',
        cue: '«Confirmamos la segunda opción»',
        exercise: 'Antes de un saque de práctica, hagan que quien repone y quien se mueve repitan la misma alternativa. Ensayen primero con la salida abierta y luego con ella cerrada.',
        check: '¿Quien repuso supo dónde mirar al cerrarse la primera opción?',
      },
    ],
  },
  {
    id: 'rol-sin-balon-cierre',
    lesson: 'roles-cierre-partido',
    title: 'Quedan pocos segundos y yo juego sin balón',
    question: '¿Qué te desordena en esa posesión?',
    responses: [
      {
        label: 'Me acerco al balón sin un motivo claro',
        cue: '«Conservo el espacio acordado»',
        exercise: 'Simulen tres cierres y acuerden dónde debes esperar mientras se ejecuta la primera opción. Después de cada posesión, pídele al base que te diga si fuiste una salida visible.',
        check: '¿Mantuviste espacio para que el base pudiera decidir?',
      },
      {
        label: 'Espero y pierdo la señal para moverme',
        cue: '«Sigo la señal de mi compañero»',
        exercise: 'Acuerda qué movimiento del base inicia tu corte o reemplazo. En dos repeticiones, sigue esa señal aunque el marcador simulado cambie.',
        check: '¿Te moviste en el momento acordado en las dos repeticiones?',
      },
    ],
  },
  {
    id: 'confusion-cobertura',
    lesson: 'desacuerdo-en-equipo',
    title: 'Dos defensores seguimos al mismo jugador',
    question: '¿Qué quieren aclarar en la pausa?',
    responses: [
      {
        label: 'Escuchamos palabras distintas',
        cue: '«Confirmemos la palabra»',
        exercise: 'Cada uno dice qué aviso escuchó. Revisen la cobertura indicada por el entrenador, elijan una palabra y repitan el bloqueo usando esa confirmación en voz alta.',
        check: '¿Los dos escucharon y entendieron el mismo aviso al repetir?',
      },
      {
        label: 'Nos avisamos pero repartimos mal las marcas',
        cue: '«Yo tomo a este jugador»',
        exercise: 'Recreen el inicio del bloqueo a ritmo controlado. Tras la señal de cobertura, cada defensor indica a quién toma y juegan la posesión desde ahí.',
        check: '¿Quedó claro quién tomaba al base y quién al bloqueador?',
      },
    ],
  },
  {
    id: 'reclamo-por-pase',
    lesson: 'desacuerdo-en-equipo',
    title: 'Un compañero me reclama un pase',
    question: '¿Qué necesitan entender antes de repetir la acción?',
    responses: [
      {
        label: 'Vimos el corte en momentos distintos',
        cue: '«¿Cuándo esperabas el pase?»',
        exercise: 'Durante una pausa, cada uno describe en qué momento vio abrirse la línea. Acuerden una señal para repetir la recepción, como que el receptor muestre las manos.',
        check: '¿La señal les permitió coordinar el momento del pase?',
      },
      {
        label: 'Yo veía al defensor tapando la línea',
        cue: '«Te muestro lo que vi»',
        exercise: 'Parados en sus posiciones, indica dónde estaba el defensor y escucha qué veía tu compañero. Acuerden una segunda opción si se vuelve a cerrar el primer pase.',
        check: '¿Los dos pudieron nombrar la misma segunda opción?',
      },
    ],
  },
  {
    id: 'discusion-posesion',
    lesson: 'desacuerdo-en-equipo',
    title: 'Seguimos discutiendo cuando vuelve el juego',
    question: '¿Qué necesitan acordar para retomar?',
    responses: [
      {
        label: 'Nos cuesta cortar la conversación',
        cue: '«Lo vemos en la próxima pausa»',
        exercise: 'En un partido de práctica, acuerden una frase breve para cerrar el intercambio al reanudarse el juego. En la siguiente pausa, vuelvan al hecho concreto que quieren revisar.',
        check: '¿Cada uno retomó su tarea al comenzar la posesión?',
      },
      {
        label: 'Cada uno quiere aplicar una cobertura distinta',
        cue: '«Para esta posesión, seguimos el plan acordado»',
        exercise: 'Confirmen la cobertura que indicó el entrenador para la siguiente jugada. Una vez terminada, revisen qué vio cada uno y qué señal faltó.',
        check: '¿Pudieron jugar la posesión con el mismo acuerdo?',
      },
    ],
  },
];
