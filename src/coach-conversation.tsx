import { Link } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { askGemini, coachHasServer } from './coach-api';
import { askCoach, coachName, type CoachIntent, type CoachReply } from './coach-guide';
import { specialistCoaches, specialistPortrait, type CoachSpecialty, type SpecialistReplyPose } from './coach-specialists';
import { learningItems, tacticalFilmSessions } from './content';
import { useProgress } from './progress';
import { QuizCard } from './quiz';
import { Action, colors, styles } from './ui';

type Turn = {
  prompt: string;
  reply?: CoachReply;
  source?: 'gemini' | 'biblioteca';
  solved?: boolean;
  specialistPose?: SpecialistReplyPose;
};
type Suggestion = { label: string; intent?: CoachIntent };
const portraits = {
  saludo: require('../assets/coach-vega-saludo.png'),
  explica: require('../assets/coach-vega-explica.png'),
  celebra: require('../assets/coach-vega-celebra.png'),
};

const suggestions: Suggestion[] = [
  { label: '¿Qué practico hoy?', intent: 'plan' },
  { label: 'Quiero mejorar mi tiro' },
  { label: '¿Cómo se puntúa en 3x3?', intent: 'explain' },
  { label: 'Ponme a prueba', intent: 'quiz' },
];
const tacticalSuggestions: Suggestion[] = [
  { label: 'Explícame esta jugada', intent: 'explain' },
  { label: 'Dame un ejercicio', intent: 'practice' },
  { label: 'Ponme a prueba', intent: 'quiz' },
];

export function useCoachConversation({ jugada, nivel, tactical = false, specialty }: {
  jugada?: string; nivel?: string; tactical?: boolean; specialty?: CoachSpecialty;
}) {
  const { completed } = useProgress();
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pose, setPose] = useState<keyof typeof portraits>('saludo');
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const previous = useRef<{ topic: CoachReply['topic']; filmId?: string }>(undefined);
  const film = tacticalFilmSessions.find(item => item.id === jugada);
  const tacticalLesson = learningItems.find(item => item.id === jugada && item.module === 'tactica');
  const specialist = specialty ? specialistCoaches[specialty] : undefined;
  const specialistLesson = specialty ? learningItems.find(item => item.id === jugada && item.module === specialty) : undefined;
  const currentLesson = tacticalLesson ?? specialistLesson;
  const isGuide = tactical || Boolean(tacticalLesson);
  const hasServer = coachHasServer && !isGuide;
  const routeLevel = nivel === 'basico' || nivel === 'intermedio' || nivel === 'avanzado' ? nivel : undefined;
  const level = currentLesson?.level ?? routeLevel;
  const options: Suggestion[] = specialist
    ? [...(specialistLesson ? [{ label: 'Explícame esta sesión', intent: 'explain' as const }] : []), ...specialist.questions.map(label => ({ label }))]
    : tacticalLesson
    ? tacticalSuggestions
    : isGuide
      ? [{ label: '¿Cuándo conviene cortar al aro?' }, { label: '¿Y si dos defensores me cierran?' }, suggestions[3]]
      : suggestions;

  function send(message: string, intent?: CoachIntent) {
    const prompt = message.trim();
    if (!prompt || busy.current) return;
    const filmId = currentLesson?.id;
    const topic = previous.current?.filmId === filmId ? previous.current?.topic : undefined;
    const reply = askCoach(prompt, { filmId, level, previous: topic, completed, tactical: isGuide, specialty }, intent);
    if (reply.topic) previous.current = { topic: reply.topic, filmId };
    setPose('explica');
    setDraft('');
    if (!hasServer || reply.quiz || intent === 'plan') {
      setTurns(current => [...current, { prompt, reply }]);
      return;
    }

    const history = turns.slice(-4).flatMap(turn => turn.reply ? [
      { role: 'user' as const, text: turn.prompt },
      { role: 'coach' as const, text: turn.reply.text.slice(0, 1100) },
    ] : []);
    busy.current = true;
    setPending(true);
    setTurns(current => [...current, { prompt }]);

    function complete(answer: CoachReply, source: Turn['source'], specialistPose?: SpecialistReplyPose) {
      setTurns(current => [...current.slice(0, -1), { prompt, reply: answer, source, specialistPose }]);
    }

    void askGemini({ message: prompt, history, profile: specialty, contextId: specialistLesson?.id ?? film?.id, suggestedLessonId: reply.lesson?.id, level })
      .then(answer => complete({
        text: answer.text, lesson: learningItems.find(item => item.id === answer.lessonId),
      }, 'gemini', answer.specialistPose))
      .catch(() => complete(reply, 'biblioteca'))
      .finally(() => {
        busy.current = false;
        setPending(false);
      });
  }

  function solve(index: number) {
    setTurns(current => current.map((turn, turnIndex) => turnIndex === index ? { ...turn, solved: true } : turn));
  }

  return { draft, setDraft, turns, film, currentLesson, specialist, specialty, isGuide, hasServer, options, send, solve, pose, pending, celebrate: () => setPose('celebra') };
}

export function CoachConversation({ chat, onClose }: {
  chat: ReturnType<typeof useCoachConversation>;
  onClose?: () => void;
}) {
  const { draft, setDraft, turns, currentLesson, specialist, specialty, isGuide, hasServer, options, send, solve, pose, celebrate, pending } = chat;
  const speaker = specialist?.name ?? coachName;
  const log = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastContent = useRef('');
  const lastTurn = turns.at(-1);

  function getHeroPortrait() {
    if (!specialty) return portraits[pose];
    if (pending || draft.trim()) return specialistPortrait(specialty, 'observa');
    if (pose === 'celebra') return specialistPortrait(specialty, specialty === 'tecnica' ? 'celebra' : 'anima');
    return specialistPortrait(specialty, lastTurn ? lastTurn.specialistPose ?? 'explica' : 'saluda');
  }

  function scrollAfterReply() {
    const content = `${turns.length}:${Boolean(turns.at(-1)?.reply)}`;
    if (content === lastContent.current) return;
    lastContent.current = content;
    log.current?.scrollToEnd({ animated: false });
  }

  return (
    <View style={[coach.page, onClose && coach.compact]}>
      <View style={[coach.hero, onClose && coach.compactHero, specialist && { backgroundColor: specialist.background }]}>
        <View style={coach.heroText}>
          <Text accessibilityRole="header" style={coach.title}>{speaker}</Text>
          <Text style={coach.subtitle}>{currentLesson
            ? `Veamos «${currentLesson.title}». Elige una explicación o cuéntame qué quieres practicar.`
            : specialist ? specialist.intro
            : isGuide
              ? 'Elige una situación de juego y revisa qué opciones tienes en cancha.'
              : '¿Qué quieres mejorar hoy? Podemos repasar una regla, leer una jugada o preparar tu próxima práctica.'}</Text>
        </View>
        <Image source={getHeroPortrait()} style={coach.portrait} resizeMode="contain" aria-hidden />
        {onClose && (
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar chat del coach"
            onPress={onClose} style={({ pressed }) => [coach.close, pressed && styles.pressed]}>
            <Text style={coach.closeMark} aria-hidden>×</Text>
          </Pressable>
        )}
      </View>

      <View style={[styles.card, coach.chat, onClose && coach.compactChat]}>
        <ScrollView
          ref={log} style={coach.log} contentContainerStyle={coach.logContent} nestedScrollEnabled
          keyboardShouldPersistTaps="handled" onContentSizeChange={scrollAfterReply}
        >
          {turns.map(({ prompt, reply, solved, source, specialistPose }, index) => (
            <View key={index} style={coach.turn}>
              <Text style={[coach.bubble, coach.player]}>{prompt}</Text>
              <View accessibilityLiveRegion="polite" style={coach.reply}>
                <View style={coach.speaker}>
                  {specialty && <Image source={specialistPortrait(specialty, reply ? specialistPose : 'observa')}
                    style={coach.speakerPortrait} resizeMode="contain" aria-hidden />}
                  <Text style={styles.eyebrow}>{speaker}</Text>
                </View>
                <Text style={coach.replyText}>{reply?.text ?? 'Preparando una respuesta…'}</Text>
                {!specialist && source && <Text style={coach.sourceLabel}>{source === 'gemini' ? 'Respuesta generada con Gemini' : 'Respuesta de la biblioteca de BasketIQ'}</Text>}
                {reply?.lesson && (!onClose || reply.lesson.id !== currentLesson?.id) && (
                  <Link href={`/sesiones/${reply.lesson.id}`} onPress={onClose} asChild>
                    <Pressable accessibilityRole="link" style={coach.lessonLink}>
                      <Text style={styles.backText}>Abrir {reply.lesson.title}</Text>
                    </Pressable>
                  </Link>
                )}
              </View>
              {reply?.quiz && (solved
                ? <Text style={coach.solved}>{reply.quiz.success}</Text>
                : <QuizCard question={reply.quiz} label="Reto del coach" continueLabel="Seguir conversando"
                  onCorrect={celebrate} onContinue={() => solve(index)} />)}
            </View>
          ))}
        </ScrollView>
        <View style={coach.prompts}>
          {options.map(({ label, intent }) => (
            <Pressable key={label} accessibilityRole="button" onPress={() => send(label, intent)} disabled={pending}
              style={({ pressed }) => [coach.prompt, pending && styles.disabled, pressed && styles.pressed]}>
              <Text style={coach.promptText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {turns.length > 0 && !currentLesson && (
          <Pressable accessibilityRole="button" onPress={() => send('Dame un ejercicio', 'practice')} disabled={pending}
            style={[coach.lessonLink, pending && styles.disabled]}>
            <Text style={styles.backText}>Dame un ejercicio</Text>
          </Pressable>
        )}
        {hasServer && turns.length === 0 && <Text style={coach.sourceLabel}>Las consultas del chat conectado se envían a Gemini.</Text>}
        <View style={coach.composer}>
          <TextInput
            accessibilityLabel="Tu pregunta para el coach" placeholder="Escribe tu pregunta"
            placeholderTextColor={colors.subtle} value={draft} onChangeText={setDraft} maxLength={500}
            returnKeyType="send" onSubmitEditing={() => send(draft)} style={coach.input}
          />
          <Action label="Enviar" disabled={!draft.trim() || pending} onPress={() => send(draft)} />
        </View>
      </View>
    </View>
  );
}

const coach = StyleSheet.create({
  page: { width: '100%', maxWidth: 660, gap: 14 },
  compact: { gap: 0, flexShrink: 1, borderRadius: 20, overflow: 'hidden' },
  hero: {
    backgroundColor: colors.coffee, borderRadius: 20, minHeight: 142, flexDirection: 'row',
    alignItems: 'center', overflow: 'hidden', paddingLeft: 18,
  },
  compactHero: { borderRadius: 0, minHeight: 138, paddingRight: 16 },
  heroText: { flex: 1, gap: 6, paddingVertical: 14 },
  title: { fontSize: 28, lineHeight: 32, color: '#FFF8EE', fontWeight: '800' },
  subtitle: { fontSize: 14, lineHeight: 20, color: '#F4DCCC' },
  portrait: { width: 109, height: 116, alignSelf: 'flex-end', marginLeft: 7 },
  close: {
    position: 'absolute', top: 4, right: 4, width: 44, height: 44,
    borderRadius: 22, backgroundColor: colors.coffee, alignItems: 'center', justifyContent: 'center',
  },
  closeMark: { color: '#FFF8EE', fontSize: 26, lineHeight: 28 },
  chat: { gap: 11, padding: 12, flexShrink: 1, minHeight: 0 },
  compactChat: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  log: { maxHeight: 370, flexGrow: 0, minHeight: 0 },
  logContent: { gap: 15 },
  turn: { gap: 8 },
  bubble: { borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, maxWidth: '86%' },
  player: { alignSelf: 'flex-end', backgroundColor: colors.coffee, color: '#FFF7EC', fontSize: 14, lineHeight: 20 },
  reply: { alignSelf: 'flex-start', width: '100%', borderRadius: 14, backgroundColor: colors.sand, padding: 12, gap: 4 },
  speaker: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  speakerPortrait: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.canvas },
  replyText: { fontSize: 15, lineHeight: 22, color: colors.coffee },
  sourceLabel: { fontSize: 12, lineHeight: 17, color: colors.muted },
  lessonLink: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
  solved: { color: colors.green, fontSize: 14, lineHeight: 20, paddingHorizontal: 10 },
  prompts: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  prompt: {
    borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas,
    paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, justifyContent: 'center',
  },
  promptText: { color: colors.burnt, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 10, borderRadius: 11, borderWidth: 1,
    borderColor: colors.border, fontSize: 16, color: colors.coffee, backgroundColor: colors.canvas,
  },
});
