import { useRouter } from 'expo-router';
import { useContext, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { measureProgress, ruleThemes, type RulePoint, type RuleTheme } from './content';
import { useProgress } from './progress';
import { QuizCard } from './quiz';
import { RuleVideo, ruleVideoTime } from './rule-video';
import { RulesGuideButton } from './rules-guide';
import { ScrollToScreenTop } from './screen-scroll';
import { Action, BackLink, colors, Icon, PageTitle, SectionTitle, styles } from './ui';

type QuizRun = { points: RulePoint[]; index: number };

export function RuleThemeLesson({ theme, initialVideoId }: { theme: RuleTheme; initialVideoId?: string }) {
  const router = useRouter();
  const top = useContext(ScrollToScreenTop);
  const { width } = useWindowDimensions();
  const wide = width >= 850;
  const { completed, completeSession } = useProgress();
  const [selectedId, setSelectedId] = useState(initialVideoId);
  const [playing, setPlaying] = useState(false);
  const [stage, setStage] = useState<'videos' | 'quiz' | 'done'>('videos');
  const [quiz, setQuiz] = useState<QuizRun>();
  const pending = theme.points.filter(point => !completed.has(point.id));
  const selected = theme.points.find(point => point.id === selectedId) ?? pending[0] ?? theme.points[0];
  const videoNumber = theme.points.indexOf(selected) + 1;
  const nextVideo = theme.points[videoNumber];
  const nextTheme = ruleThemes[ruleThemes.indexOf(theme) + 1];
  const currentQuestion = quiz?.points[quiz.index];

  function chooseVideo(point: RulePoint) {
    setSelectedId(point.id);
    setPlaying(true);
    top();
  }

  function startQuiz() {
    if (!quiz) setQuiz({ points: pending.length ? pending : theme.points, index: 0 });
    setStage('quiz');
    setPlaying(false);
    top();
  }

  function advanceQuestion() {
    if (!quiz || !currentQuestion) return;
    completeSession(currentQuestion.id);
    if (quiz.index + 1 === quiz.points.length) {
      setStage('done');
      setQuiz(undefined);
    } else {
      setQuiz({ ...quiz, index: quiz.index + 1 });
    }
    top();
  }

  return (
    <View style={[themeStyle.page, wide && stage === 'videos' && themeStyle.widePage]}>
      <BackLink href="/modulos/reglas">Volver a la ruta</BackLink>
      <Text style={styles.eyebrow}>{theme.format}</Text>
      {stage === 'done' ? (
        <View style={[styles.card, themeStyle.completion]}>
          <View style={themeStyle.badge}><Icon name="check" color={colors.green} size={25} /></View>
          <PageTitle title="Tema completado" description={`Respondiste ${theme.points.length} de ${theme.points.length} preguntas de «${theme.title}».`} />
          {nextTheme ? (
            <Action label="Siguiente tema" icon="right" onPress={() => router.replace(`/sesiones/${nextTheme.id}`)} />
          ) : <RulesGuideButton />}
          <BackLink href="/modulos/reglas">Ver todos los temas</BackLink>
        </View>
      ) : (
        <>
          <PageTitle title={theme.title} description={theme.description} />
          {stage === 'quiz' && quiz && currentQuestion && (
            <QuizCard
              key={currentQuestion.id} question={currentQuestion.quiz}
              label={`Quiz del tema · ${quiz.index + 1} de ${quiz.points.length}`}
              continueLabel={quiz.index + 1 === quiz.points.length ? 'Completar tema' : 'Siguiente pregunta'}
              onContinue={advanceQuestion}
              onReview={() => {
                setSelectedId(currentQuestion.id);
                setStage('videos');
                top();
              }}
            />
          )}
          {stage === 'videos' && (
            <>
              <View style={[themeStyle.videos, wide && themeStyle.videosWide]}>
                <View style={themeStyle.featured}>
                  <View accessibilityLiveRegion="polite" style={themeStyle.videoHeading}>
                    <Text style={styles.eyebrow}>Video {videoNumber} de {theme.points.length}</Text>
                    <SectionTitle>{selected.title}</SectionTitle>
                  </View>
                  <RuleVideo key={`${selected.id}:${playing}`} id={selected.id} title={selected.title} startPlaying={playing} />
                  {nextVideo && <Action label="Siguiente video" icon="right" onPress={() => chooseVideo(nextVideo)} secondary />}
                </View>
                <View style={[styles.card, themeStyle.playlist, wide && themeStyle.playlistWide]}>
                  <SectionTitle>Videos del tema</SectionTitle>
                  {theme.points.map((point, index) => {
                    const active = point.id === selected.id;
                    const runtime = ruleVideoTime(point.id);
                    return (
                      <Pressable
                        key={point.id} accessibilityRole="button" accessibilityLabel={`Elegir video: ${point.title}`}
                        accessibilityState={{ selected: active }} onPress={() => chooseVideo(point)}
                        style={({ pressed }) => [themeStyle.clip, active && themeStyle.activeClip, pressed && styles.pressed]}
                      >
                        <Text style={[themeStyle.clipNumber, active && themeStyle.activeText]}>{index + 1}</Text>
                        <Text style={[styles.label, themeStyle.clipTitle]}>{point.title}</Text>
                        {runtime && <Text style={themeStyle.runtime}>{runtime}</Text>}
                      </Pressable>
                    );
                  })}
                  <Action
                    label={quiz || (pending.length > 0 && pending.length < theme.points.length) ? 'Continuar quiz' :
                      pending.length ? 'Hacer quiz del tema' : 'Repetir quiz del tema'}
                    onPress={startQuiz}
                  />
                </View>
              </View>
              <ReadingCard key={selected.id} point={selected} />
            </>
          )}
        </>
      )}
    </View>
  );
}

function ReadingCard({ point }: { point: RulePoint }) {
  const { reading } = point;
  const [sourceError, setSourceError] = useState(false);
  return (
    <View style={[styles.card, themeStyle.reading]}>
      <SectionTitle>La regla</SectionTitle>
      <Text style={themeStyle.readingText}>{reading.information}</Text>
      <View style={themeStyle.example}>
        <Text style={styles.label}>En la práctica</Text>
        <Text style={themeStyle.readingText}>{reading.example}</Text>
      </View>
      <Pressable accessibilityRole="link" onPress={() => {
        void Linking.openURL(reading.source).catch(() => setSourceError(true));
      }}>
        <Text style={themeStyle.sourceText}>Reglamento oficial FIBA · {reading.reference}</Text>
      </Pressable>
      {sourceError && <Text accessibilityRole="alert" style={styles.description}>No se pudo abrir el reglamento.</Text>}
    </View>
  );
}

const themeStyle = StyleSheet.create({
  page: { width: '100%', maxWidth: 680, gap: 14 },
  widePage: { maxWidth: 1060 },
  videos: { gap: 14 },
  videosWide: { flexDirection: 'row', alignItems: 'flex-start' },
  featured: { flex: 2.1, minWidth: 0, gap: 11 },
  videoHeading: { gap: 4 },
  playlist: { gap: 8 },
  playlistWide: { flex: 1, minWidth: 255 },
  clip: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 49, paddingVertical: 8, paddingHorizontal: 9,
    borderRadius: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas,
  },
  activeClip: { borderColor: colors.burnt, backgroundColor: colors.sand },
  clipNumber: { width: 18, fontSize: 14, color: colors.subtle, fontWeight: '700', textAlign: 'center' },
  activeText: { color: colors.burnt },
  clipTitle: { flex: 1, fontSize: 14, lineHeight: 19 },
  runtime: { color: colors.muted, fontSize: 12 },
  reading: { gap: 12, padding: 19, maxWidth: 680 },
  readingText: { color: colors.ink, fontSize: 16, lineHeight: 25 },
  example: { borderRadius: 12, backgroundColor: colors.sand, padding: 14, gap: 6 },
  sourceText: { color: colors.burnt, fontWeight: '600', textDecorationLine: 'underline', fontSize: 13 },
  completion: { paddingVertical: 23, gap: 13 },
  badge: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.greenLight, alignItems: 'center', justifyContent: 'center' },
});
