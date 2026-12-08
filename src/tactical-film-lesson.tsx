import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CoachCard } from './coach-card';
import { tacticalFilmSessions, type TacticalFilmSession } from './content';
import { useProgress } from './progress';
import { LessonVideo } from './rule-video';
import { tacticalCoaching } from './tactical-coaching';
import { Action, BackLink, colors, Icon, PageTitle, styles } from './ui';

export function TacticalFilmLesson({ session, fromLibrary = false }: {
  session: TacticalFilmSession;
  fromLibrary?: boolean;
}) {
  const { completed, completeSession, ready } = useProgress();
  const done = completed.has(session.id);
  const next = tacticalFilmSessions[tacticalFilmSessions.indexOf(session) + 1];
  const showNext = next && (fromLibrary || next.level === session.level);
  const advice = tacticalCoaching[session.id];

  return (
    <View style={lesson.page}>
      {fromLibrary
        ? <BackLink href={{ pathname: '/jugadas', params: { nivel: session.levelName } }}>Análisis de jugadas</BackLink>
        : <BackLink href={{ pathname: '/modulos/[id]', params: { id: 'tactica', nivel: session.level } }}>Volver a Táctica</BackLink>}
      <Text style={styles.eyebrow}>{session.levelName} · {session.format}</Text>
      <PageTitle title={session.title} description={session.intro} />
      <CoachCard
        message={done ? 'Antes de seguir, explica en una frase qué movimiento creó la ventaja. Así te será más fácil reconocerla en un partido.' : advice.question}
        hint={done ? undefined : advice.hint}
        talk="Consultar la guía"
      />
      <View style={lesson.video}>
        <LessonVideo asset={session.asset} title={session.title} aspectRatio={9 / 16} />
      </View>
      <View style={lesson.actions}>
        {done ? (
          <View accessibilityLiveRegion="polite" style={lesson.actions}>
            <Icon name="check" color={colors.green} size={19} />
            <Text style={lesson.done}>Jugada completada</Text>
          </View>
        ) : (
          <Action label="Marcar como completada" icon="check" disabled={!ready} onPress={() => completeSession(session.id)} />
        )}
        {showNext && (
          <Link href={fromLibrary ? `/jugadas/${next.id}` : `/sesiones/${next.id}`} replace asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.button, styles.secondary])}>
              <Icon name="right" size={16} />
              <Text style={styles.buttonText}>Siguiente: {next.title}</Text>
            </Pressable>
          </Link>
        )}
      </View>
      <Link href={session.reference} target="_blank" asChild>
        <Pressable accessibilityRole="link" style={styles.back}>
          <Text style={styles.backText}>Referencia técnica FIBA/WABC</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const lesson = StyleSheet.create({
  page: { width: '100%', maxWidth: 660, gap: 14 },
  video: { width: '100%', maxWidth: 375 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  done: { color: colors.green, fontSize: 15, fontWeight: '700' },
});
