import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { askGemini, coachHasServer, type GeminiReply } from './coach-api';
import { MentalCoachSpeaker } from './mental-coach-portraits';
import { additionalMentalPractices, mentalPracticeTopics, type MentalPracticeLesson, type MentalPracticeResponse, type MentalPracticeSituation } from './mental-practice-catalog';
import { Action, colors, Icon, SectionTitle, styles } from './ui';

const situations: MentalPracticeSituation[] = [
  {
    id: 'siguiente-jugada',
    lesson: 'siguiente-jugada',
    title: 'Me quedo pensando en un error',
    question: '¿Qué te cuesta más en la jugada siguiente?',
    responses: [
      {
        label: 'Volver a defender',
        cue: '«Vuelvo y marco»',
        exercise: 'En un ejercicio con un compañero, simulen tres pérdidas de balón. Cada vez que cambie la posesión, usa tu frase y vuelve a ubicar a un rival.',
        check: '¿Empezaste a volver apenas cambió la posesión?',
      },
      {
        label: 'Volver a pedir el balón',
        cue: '«Me muestro para el pase»',
        exercise: 'Simula un pase fallado. En la siguiente posesión de tu equipo, busca una línea de pase libre, muestra las manos y pídele el balón a tu compañero.',
        check: '¿Volviste a ofrecer una opción de pase en la siguiente posesión?',
      },
    ],
  },
  {
    id: 'rutina-tiro-presion',
    lesson: 'rutina-tiro-presion',
    title: 'Me pongo nervioso en el tiro libre',
    question: '¿Qué notas justo antes de tirar?',
    responses: [
      {
        label: 'Pienso en el marcador',
        cue: '«Miro el aro»',
        exercise: 'Simula que tu equipo va perdiendo por un punto. En tres tiros libres, dirige la vista al mismo lugar del aro antes de lanzar.',
        check: '¿Pudiste volver a mirar el aro cada vez que pensaste en el marcador?',
      },
      {
        label: 'Me apuro y salto mi rutina',
        cue: '«Un bote, miro y lanzo»',
        exercise: 'Ensaya esa secuencia tres veces desde la línea. Luego repítela con un compañero esperando el rebote, respetando el tiempo de lanzamiento.',
        check: '¿Mantuviste el orden cuando tu compañero esperaba?',
      },
    ],
  },
  {
    id: 'recibir-correccion',
    lesson: 'recibir-correccion',
    title: 'Me cuesta recibir una corrección',
    question: '¿Qué te pasa cuando el entrenador te corrige?',
    responses: [
      {
        label: 'No entiendo qué cambiar',
        cue: '«¿Qué señal me indica cuándo moverme?»',
        exercise: 'En la próxima pausa, pídele al entrenador una señal que puedas ver. Por ejemplo, si te dice que llegas tarde al tirador, pregúntale si debes salir cuando viaja el pase.',
        check: '¿Identificaste la señal y la probaste en la siguiente repetición?',
      },
      {
        label: 'Me frustro y me desconcentro',
        cue: '«Una cosa para la próxima»',
        exercise: 'En la pausa, repite con tus palabras la instrucción que escuchaste y elige una acción pequeña para la próxima repetición. Después, revisa si pudiste hacerla.',
        check: '¿Puedes decir en una frase qué acción probaste?',
      },
    ],
  },
  ...additionalMentalPractices,
];

const practiceGroups = mentalPracticeTopics.map(topic => ({
  ...topic,
  items: situations.filter(situation => situation.lesson === topic.lesson),
}));
const topicOptions = [{ lesson: 'todas', label: 'Todas' }, ...mentalPracticeTopics] as const;

export function MentalPractice() {
  const [started, setStarted] = useState(false);
  const [topic, setTopic] = useState<MentalPracticeLesson | 'todas'>('todas');
  const [situation, setSituation] = useState<MentalPracticeSituation>();
  const [response, setResponse] = useState<MentalPracticeResponse>();
  const visibleGroups = topic === 'todas' ? practiceGroups : practiceGroups.filter(group => group.lesson === topic);

  function chooseSituation() {
    setSituation(undefined);
    setResponse(undefined);
  }

  return (
    <View style={[styles.card, practice.card]}>
      <View style={practice.heading}>
        <View style={practice.badge} aria-hidden><Icon name="psicologia" color={colors.burnt} /></View>
        <SectionTitle>Práctica de cancha</SectionTitle>
      </View>
      {!started ? (
        <>
          <Text style={styles.description}>{situations.length} prácticas guiadas para situaciones de entrenamiento y partido.</Text>
          <Action label="Probar práctica guiada" onPress={() => setStarted(true)} />
        </>
      ) : !situation ? (
        <>
          <Text accessibilityRole="header" style={styles.label}>¿Qué quieres practicar hoy?</Text>
          <View accessibilityRole="tablist" accessibilityLabel="Temas de práctica" style={practice.actions}>
            {topicOptions.map(option => (
              <Pressable key={option.lesson} accessibilityRole="tab" aria-selected={topic === option.lesson}
                onPress={() => setTopic(option.lesson)}
                style={({ pressed }) => [practice.filter, topic === option.lesson && practice.filterSelected, pressed && styles.pressed]}>
                <Text style={practice.filterLabel}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          {visibleGroups.map(group => (
            <View key={group.lesson} style={practice.group}>
              <Text accessibilityRole="header" style={styles.label}>{group.label}</Text>
              {group.items.map(item => (
                <Action key={item.id} label={item.title} onPress={() => setSituation(item)} secondary style={practice.option} />
              ))}
            </View>
          ))}
        </>
      ) : !response ? (
        <>
          <Text style={styles.eyebrow}>{situation.title}</Text>
          <Text accessibilityRole="header" style={styles.label}>{situation.question}</Text>
          {situation.responses.map(item => (
            <Action key={item.label} label={item.label} onPress={() => setResponse(item)} secondary style={practice.option} />
          ))}
          <Action label="Cambiar situación" onPress={chooseSituation} secondary />
        </>
      ) : (
        <>
          <View style={practice.result} accessibilityLiveRegion="polite">
            <Text accessibilityRole="header" style={styles.label}>Tu señal para la próxima jugada</Text>
            <Text style={practice.cue}>{response.cue}</Text>
            <Text style={styles.description}>{response.exercise}</Text>
            <Text style={styles.label}>{response.check}</Text>
          </View>
          <MentalPracticeExample key={`${situation.id}:${response.label}`} situation={situation} response={response} />
          <Link href={`/sesiones/${situation.lesson}`} asChild>
            <Pressable accessibilityRole="link" style={styles.back}>
              <Text style={styles.backText}>Ver la lección y hacer el quiz</Text>
              <Icon name="right" size={16} color={colors.burnt} />
            </Pressable>
          </Link>
          <View style={practice.actions}>
            <Action label="Cambiar respuesta" onPress={() => setResponse(undefined)} secondary />
            <Action label="Probar otra situación" onPress={chooseSituation} secondary />
          </View>
        </>
      )}
    </View>
  );
}

function MentalPracticeExample({ situation, response }: { situation: MentalPracticeSituation; response: MentalPracticeResponse }) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [example, setExample] = useState<GeminiReply>();
  const [failed, setFailed] = useState(false);

  async function generateExample() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setFailed(false);
    try {
      const message = [
        `Caso ficticio. La situación es «${situation.title}» y el jugador elige «${response.label}».`,
        `El ejercicio de la práctica es este. ${response.exercise}`,
        '¿Cómo podría ensayarlo en el próximo entrenamiento?',
      ].join(' ');
      const answer = await askGemini({
        profile: 'psicologia',
        contextId: situation.lesson,
        message,
        history: [],
      });
      setExample(answer);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <View style={practice.example}>
      {!example && <Action label={pending ? 'Generando ejemplo…' : 'Probar ejemplo con Gemini'}
        onPress={() => void generateExample()} disabled={pending || !coachHasServer} secondary />}
      {!coachHasServer && <Text style={styles.description}>Para probar Gemini, conecta el servidor de BasketIQ.</Text>}
      {failed && <Text accessibilityLiveRegion="polite" style={styles.description}>Gemini no respondió. Puedes volver a intentar o usar el ejercicio de la guía.</Text>}
      {example && <View accessibilityLiveRegion="polite" style={practice.result}>
        <MentalCoachSpeaker pose={example.pose} />
        <Text style={styles.description}>{example.text}</Text>
      </View>}
    </View>
  );
}

const practice = StyleSheet.create({
  card: { gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  badge: { padding: 8, borderRadius: 10, backgroundColor: colors.sand },
  option: { alignSelf: 'stretch', justifyContent: 'flex-start' },
  group: { gap: 7, paddingTop: 6 },
  filter: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 12, minHeight: 44,
    paddingHorizontal: 10, paddingVertical: 6, justifyContent: 'center',
  },
  filterSelected: { backgroundColor: colors.sand, borderColor: colors.burnt },
  filterLabel: { color: colors.coffee, fontSize: 13, fontWeight: '700' },
  result: { gap: 7, backgroundColor: colors.sand, padding: 12, borderRadius: 12 },
  cue: { color: colors.burnt, fontSize: 21, lineHeight: 26, fontWeight: '800' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  example: { gap: 6 },
});
