import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SessionCard } from './catalog';
import { CoachCard } from './coach-card';
import { specialistCoaches } from './coach-specialists';
import { measureProgress } from './content';
import { gymExercises, type GymLevel } from './gym-content';
import { GymChoices, gymUI } from './gym-controls';
import { GymStrength } from './gym-strength';
import { gymExerciseById, gymLevels, plyometricExercises } from './gym-training';
import { useProgress } from './progress';
import { BackLink, PageTitle, ProgressCard, SectionTitle, styles } from './ui';

const sections = [
  { id: 'fuerza', label: 'Rutinas de fuerza' },
  { id: 'pliometria', label: 'Pliometría' },
] as const;

const jumpNotes: Record<GymLevel, string> = {
  basico: 'Practica aterrizajes estables y rebotes bajos con ambos pies.',
  intermedio: 'Pasa a saltos verticales y laterales cuando puedas controlar la recepción.',
  avanzado: 'Trabaja los apoyos reactivos cuando domines los aterrizajes y los saltos simples.',
};

export function GymModule({ seccion, nivel, registro, children }: {
  seccion?: string;
  nivel?: string;
  registro?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const { completed } = useProgress();
  const section = seccion === 'pliometria' ? 'pliometria' : 'fuerza';
  const level = gymLevels.find(item => item.id === nivel)?.id ?? 'basico';
  const [libraryOpen, setLibraryOpen] = useState(nivel !== undefined && section === 'fuerza' && !registro);
  const progress = measureProgress(completed, gymExercises);
  const plyoProgress = measureProgress(completed, plyometricExercises);
  const logExercise = registro && gymExerciseById.has(registro) ? registro : undefined;
  const gymLibrary = gymExercises.filter(item => item.family !== 'Aterrizaje y salto' && item.level === level);

  return (
    <View style={gymUI.page}>
      <BackLink href="/modulos">Módulos</BackLink>
      <PageTitle title="Gimnasio" description="Organiza tu trabajo de fuerza, lleva un registro y practica los saltos en su propia sección." />
      <GymChoices label="Apartados de Gimnasio" options={sections} selected={section}
        onSelect={next => router.setParams({ seccion: next, registro: undefined })} />
      <CoachCard specialty="gimnasio" message={specialistCoaches.gimnasio.intro} talk />

      {section === 'fuerza' ? (
        <>
          <GymStrength key={logExercise} initialExercise={logExercise} />
          <View style={[styles.card, gymUI.card]}>
            <Pressable accessibilityRole="button" aria-expanded={libraryOpen} onPress={() => setLibraryOpen(value => !value)}>
              <Text style={styles.label}>Ejercicios de fuerza, velocidad y agilidad {libraryOpen ? '−' : '+'}</Text>
            </Pressable>
            {libraryOpen && <>
              <GymChoices label="Nivel de la biblioteca" options={gymLevels} selected={level}
                onSelect={next => router.setParams({ nivel: next })} />
              {gymLibrary.map(item => <SessionCard key={item.id} session={item} />)}
            </>}
          </View>
        </>
      ) : (
        <>
          <SectionTitle>Pliometría</SectionTitle>
          <Text style={styles.description}>Empieza por Básico y avanza a Intermedio y Avanzado cuando controles las recepciones.</Text>
          <ProgressCard label="Progreso de Pliometría" value={plyoProgress.percent} done={plyoProgress.done} total={plyoProgress.total} unit="ejercicios" />
          <GymChoices label="Nivel de Pliometría" options={gymLevels} selected={level}
            onSelect={next => router.setParams({ nivel: next })} />
          <Text style={styles.description}>{jumpNotes[level]}</Text>
          {plyometricExercises.filter(item => item.level === level)
            .map((item, index) => <SessionCard key={item.id} session={item} number={index + 1} />)}
        </>
      )}
      <ProgressCard label="Ejercicios revisados en Gimnasio" value={progress.percent} done={progress.done} total={progress.total} unit="ejercicios" />
      {children}
    </View>
  );
}
