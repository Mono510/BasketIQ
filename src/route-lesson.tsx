import { useRouter } from 'expo-router';
import { useContext, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { levelsForModule, modules, videoSessions, type VideoSession } from './content';
import { TacticsScene } from './court';
import { useProgress } from './progress';
import { QuizCard } from './quiz';
import { routeVideos } from './route-videos.generated';
import { LessonVideo } from './rule-video';
import { ScrollToScreenTop } from './screen-scroll';
import { Action, BackLink, colors, Icon, PageTitle, SectionTitle, styles } from './ui';

const wabc = { title: 'Material de formación FIBA y WABC', url: 'https://about.fiba.basketball/en/wabc-documents' };
const selfTalk = { title: 'Estudio sobre frases de apoyo en el tiro libre', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9247139/' };

export function RouteLesson({ session }: { session: VideoSession }) {
  const { completed, completeSession, ready } = useProgress();
  const router = useRouter();
  const top = useContext(ScrollToScreenTop);
  const [stage, setStage] = useState<'video' | 'quiz' | 'done'>('video');
  const [reading, setReading] = useState(false);
  const [court, setCourt] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);
  const module = modules.find(item => item.id === session.module)!;
  const level = levelsForModule(module).find(item => item.id === session.level)!;
  const asset = routeVideos[session.id]!;
  const route = videoSessions.filter(item => item.module === session.module);
  const next = route[route.indexOf(session) + 1];
  const source = session.module !== 'psicologia' ? wabc
    : session.id === 'rutina-tiro-presion' || session.id === 'siguiente-jugada' ? selfTalk : undefined;

  function openStage(value: typeof stage) {
    setStage(value);
    top();
  }

  return (
    <View style={lesson.page}>
      <BackLink href={{ pathname: '/modulos/[id]', params: { id: session.module, nivel: session.level } }}>Volver a la ruta</BackLink>
      <Text style={styles.eyebrow}>{level.name} · {session.format}</Text>
      <PageTitle title={session.title} description={session.intro} />
      {stage === 'video' && <>
        <LessonVideo asset={asset} title={session.title} />
        <View style={lesson.actions}>
          <Action label={completed.has(session.id) ? 'Repetir quiz' : 'Hacer quiz'} disabled={!ready} onPress={() => openStage('quiz')} />
          {session.id === 'pase-y-corte' && <Action label={court ? 'Cerrar pizarra' : 'Practicar en la pizarra'} secondary onPress={() => setCourt(value => !value)} />}
        </View>
        {session.id === 'pase-y-corte' && court && <TacticsScene />}
        <View style={[styles.card, lesson.details]}>
          <Pressable accessibilityRole="button" aria-expanded={reading} onPress={() => setReading(value => !value)} style={lesson.heading}>
            <Text style={styles.label}>Leer el contenido del video</Text>
            <Text style={styles.backText}>{reading ? '−' : '+'}</Text>
          </Pressable>
          {reading && session.scenes.map(scene => <View key={scene.title} style={lesson.details}>
            <Text style={styles.label}>{scene.title}</Text>
            <Text style={styles.description}>{scene.narration}</Text>
          </View>)}
        </View>
        {source && <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(source.url).catch(() => setLinkFailed(true))}>
          <Text style={styles.backText}>{source.title}</Text>
        </Pressable>}
        {linkFailed && <Text accessibilityRole="alert" style={styles.description}>No se pudo abrir la referencia.</Text>}
      </>}
      {stage === 'quiz' && <QuizCard question={session.quiz} label="Quiz de la sesión" continueLabel="Completar sesión" onReview={() => openStage('video')}
        onContinue={() => { completeSession(session.id); openStage('done'); }} />}
      {stage === 'done' && <View style={[styles.card, lesson.details]}>
        <View style={lesson.actions}>
          <Icon name="check" color={colors.green} size={23} />
          <SectionTitle>Sesión completada</SectionTitle>
        </View>
        <Text style={styles.description}>{session.takeaway}</Text>
        <View style={lesson.actions}>
          {next && <Action label="Siguiente sesión" icon="right" onPress={() => router.replace(`/sesiones/${next.id}`)} />}
          <Action label="Volver al video" secondary onPress={() => openStage('video')} />
        </View>
      </View>}
    </View>
  );
}

const lesson = StyleSheet.create({
  page: { gap: 14, width: '100%', maxWidth: 680 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  details: { gap: 11 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 26 },
});
