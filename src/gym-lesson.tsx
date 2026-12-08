import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { levelsForModule, modules } from './content';
import { GymAnimation } from './gym-animation';
import { gymExercises, gymSources, type GymExercise } from './gym-content';
import { gymExerciseById } from './gym-training';
import { useProgress } from './progress';
import { Action, BackLink, colors, Icon, PageTitle, SectionTitle, styles } from './ui';

const levels = levelsForModule(modules.find(module => module.id === 'gimnasio')!);

export function GymLesson({ exercise }: { exercise: GymExercise }) {
  const { completed, completeSession, ready } = useProgress();
  const [linkFailed, setLinkFailed] = useState(false);
  const router = useRouter();
  const level = levels.find(item => item.id === exercise.level)!;
  const plyo = exercise.family === 'Aterrizaje y salto';
  const group = gymExercises.filter(item => (item.family === 'Aterrizaje y salto') === plyo && item.level === exercise.level);
  const next = group[group.indexOf(exercise) + 1];
  const done = completed.has(exercise.id);
  const source = gymSources[exercise.source];

  return (
    <View style={lesson.page}>
      <BackLink href={{ pathname: '/modulos/[id]', params: { id: 'gimnasio', nivel: level.id, seccion: plyo ? 'pliometria' : 'fuerza' } }}>
        {plyo ? 'Volver a Pliometría' : 'Volver a Gimnasio'}
      </BackLink>
      <Text style={styles.eyebrow}>{level.name} · {exercise.family}</Text>
      <PageTitle title={exercise.title} description={exercise.intro} />
      <GymAnimation exercise={exercise} />
      <View style={[styles.card, lesson.details]}>
        <SectionTitle>Antes de practicar</SectionTitle>
        <Text style={styles.label}>Equipo</Text>
        <Text style={styles.description}>{exercise.equipment}</Text>
        {exercise.prerequisite && <>
          <Text style={styles.label}>Para progresar</Text>
          <Text style={styles.description}>{exercise.prerequisite}</Text>
        </>}
      </View>
      <View style={lesson.actions}>
        {done ? (
          <View accessibilityLiveRegion="polite" style={lesson.reviewed}>
            <Icon name="check" color={colors.green} size={19} />
            <Text style={lesson.done}>Ejercicio revisado</Text>
          </View>
        ) : <Action label="Marcar como revisado" icon="check" disabled={!ready} onPress={() => completeSession(exercise.id)} />}
        {gymExerciseById.has(exercise.id) && (
          <Link href={{ pathname: '/modulos/[id]', params: { id: 'gimnasio', seccion: 'fuerza', registro: exercise.id } }} asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.button, styles.secondary])}>
              <Text style={styles.buttonText}>Registrar series</Text>
            </Pressable>
          </Link>
        )}
        {done && next && <Action label="Siguiente ejercicio" secondary icon="right"
          onPress={() => router.replace(`/sesiones/${next.id}`)} />}
      </View>
      <View style={lesson.details}>
        <Text style={styles.label}>Lectura de apoyo</Text>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(source.url).catch(() => setLinkFailed(true))}>
          <Text style={styles.backText}>{source.title}</Text>
        </Pressable>
        {linkFailed && <Text accessibilityLiveRegion="polite" style={styles.description}>El enlace no se pudo abrir.</Text>}
      </View>
    </View>
  );
}

const lesson = StyleSheet.create({
  page: { gap: 14, width: '100%', maxWidth: 660 },
  details: { gap: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  reviewed: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 48 },
  done: { color: colors.green, fontWeight: '700', fontSize: 15 },
});
