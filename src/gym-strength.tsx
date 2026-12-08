import { Link } from 'expo-router';
import { useContext, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ExerciseSelect, GymChoices, gymUI } from './gym-controls';
import { GymSetLog, SetDetails } from './gym-set-log';
import { useGymTraining } from './gym-training-store';
import {
  bestSet, formatKg, goals, gymLevels, routineDays, shortDate, strengthWeek, trainingDate,
  type Routine, type StrengthId, type TrainingSet,
} from './gym-training';
import { ScrollToScreenTop } from './screen-scroll';
import { Action, colors, SectionTitle, styles } from './ui';

const views = [
  { id: 'rutina', label: '1. Mi rutina' },
  { id: 'registro', label: '2. Registro' },
  { id: 'marcas', label: '3. Mis marcas' },
] as const;
const frequencies = [{ id: 2, label: '2 días' }, { id: 3, label: '3 días' }] as const;
type DayPlan = ReturnType<typeof routineDays>[number];
type OrderedExercise = DayPlan[number] & { logged: number };

export function GymStrength({ initialExercise }: { initialExercise?: StrengthId }) {
  const { data, error, saving, saveTraining, retry } = useGymTraining();
  const scrollToTop = useContext(ScrollToScreenTop);
  const [view, setView] = useState<(typeof views)[number]['id']>(initialExercise ? 'registro' : 'rutina');
  const [exercise, setExercise] = useState<StrengthId>(initialExercise ?? 'sentadilla-goblet');
  const [date, setDate] = useState(trainingDate);
  const [comparison, setComparison] = useState(-1);
  const [selectedDay, setSelectedDay] = useState(0);
  const [guided, setGuided] = useState(false);

  if (!data) {
    return error
      ? <View style={[styles.card, gymUI.card]}>
        <Text accessibilityRole="alert" style={gymUI.error}>No se pudo abrir tu registro en este dispositivo.</Text>
        <Action label="Reintentar" onPress={retry} />
      </View>
      : <Text accessibilityLiveRegion="polite" style={styles.description}>Cargando tu entrenamiento…</Text>;
  }

  const today = trainingDate();
  const plan = data.routine ? routineDays(data.routine) : [];
  const order = (plan[selectedDay] ?? []).map(item => ({
    ...item, logged: data.sets.filter(set => set.exercise === item.exercise.id && set.date === today && set.reps > 0).length,
  }));
  const pending = order.find(item => item.logged < item.sets);
  const position = guided && date === today ? order.findIndex(item => item.exercise.id === exercise) : -1;
  const current = order[position];

  function openView(next: typeof view) {
    setView(next);
    scrollToTop();
  }

  function recordInOrder(id: StrengthId) {
    setExercise(id);
    setDate(today);
    setGuided(true);
    openView('registro');
  }

  return (
    <View style={gymUI.page}>
      <GymChoices label="Herramientas de fuerza" options={views} selected={view} onSelect={openView} />
      {error === 'write' && <View style={[styles.card, gymUI.card]}>
        <Text accessibilityRole="alert" style={gymUI.error}>Tus cambios siguen aquí. No se pudieron guardar en este dispositivo.</Text>
        <Action label="Reintentar guardado" onPress={retry} />
      </View>}
      {view === 'rutina' ? (
        <RoutinePanel routine={data.routine} plan={plan} day={selectedDay} exercises={order}
          onDay={setSelectedDay} onGenerate={routine => {
            setSelectedDay(0);
            setGuided(false);
            saveTraining(current => ({ ...current, routine }));
            scrollToTop();
          }}
          onRecord={recordInOrder} onMarks={() => openView('marcas')} />
      ) : (
        <>
          <ExerciseSelect selected={exercise} onSelect={id => { setExercise(id); setGuided(false); }} customExercises={data.customExercises}
            onAdd={title => {
              const id = `personal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
              saveTraining(current => ({ ...current, customExercises: [...current.customExercises, { id, title }] }));
              setExercise(id);
              setGuided(false);
            }} />
          {view === 'registro' ? (
            <>
              {current && (
                <View style={[styles.card, gymUI.card]}>
                  <Text style={styles.eyebrow}>Día {selectedDay + 1} · Ejercicio {position + 1} de {order.length}</Text>
                  <Text style={styles.label}>{current.logged} de {current.sets} series previstas registradas</Text>
                  {pending && current.logged >= current.sets && <>
                    <Text style={styles.description}>Sigue con {pending.exercise.title}.</Text>
                    <Action label="Siguiente ejercicio" icon="right" onPress={() => recordInOrder(pending.exercise.id)} />
                  </>}
                  {!pending && <Action label="Revisar mis marcas" icon="right" onPress={() => openView('marcas')} />}
                  <Action label="Volver al orden del día" secondary onPress={() => openView('rutina')} />
                </View>
              )}
              <GymSetLog key={exercise} exercise={exercise} date={date} onDateChange={setDate}
                sets={data.sets.filter(set => set.exercise === exercise)} onSave={set => {
                  saveTraining(current => ({
                    ...current,
                    sets: current.sets.some(item => item.id === set.id)
                      ? current.sets.map(item => item.id === set.id ? set : item)
                      : [...current.sets, set],
                  }));
                }} />
            </>
          ) : (
            <GymMarks sets={data.sets.filter(set => set.exercise === exercise)} today={today} comparison={comparison} onCompare={setComparison} />
          )}
        </>
      )}
      <Text accessibilityLiveRegion="polite" style={styles.description}>
        {saving ? 'Guardando en este dispositivo…' : 'Tu rutina y tus marcas se guardan en este dispositivo.'}
      </Text>
    </View>
  );
}

function RoutinePanel({ routine, plan, day, exercises, onDay, onGenerate, onRecord, onMarks }: {
  routine: Routine | null;
  plan: DayPlan[];
  day: number;
  exercises: OrderedExercise[];
  onDay: (day: number) => void;
  onGenerate: (routine: Routine) => void;
  onRecord: (id: StrengthId) => void;
  onMarks: () => void;
}) {
  const [options, setOptions] = useState<Routine>(routine ?? { level: 'basico', goal: 'base', frequency: 2 });
  const [editing, setEditing] = useState(!routine);
  const pending = exercises.find(item => item.logged < item.sets);
  const started = exercises.some(item => item.logged > 0);

  return (
    <>
      {editing && (
        <View style={[styles.card, gymUI.card]}>
          <SectionTitle>Generar rutina</SectionTitle>
          <Text style={styles.label}>Nivel</Text>
          <GymChoices label="Nivel de la rutina" options={gymLevels} selected={options.level}
            onSelect={level => setOptions(current => ({ ...current, level }))} />
          <Text style={styles.label}>Objetivo</Text>
          <GymChoices label="Objetivo de la rutina" options={goals} selected={options.goal}
            onSelect={goal => setOptions(current => ({ ...current, goal }))} />
          <Text style={styles.label}>Sesiones por semana</Text>
          <GymChoices label="Días de fuerza" options={frequencies} selected={options.frequency}
            onSelect={frequency => setOptions(current => ({ ...current, frequency }))} />
          <View style={gymUI.row}>
            <Action label="Generar rutina" onPress={() => {
              onGenerate(options);
              setEditing(false);
            }} icon="gimnasio" />
            {routine && <Action label="Cancelar" secondary onPress={() => {
              setOptions(routine);
              setEditing(false);
            }} />}
          </View>
        </View>
      )}
      {routine && (
        <View style={[styles.card, gymUI.card]}>
          <View style={strength.heading}>
            <View style={gymUI.field}>
              <SectionTitle>Tu semana de fuerza</SectionTitle>
              <Text style={styles.description}>
                {gymLevels.find(level => level.id === routine.level)?.label} · {goals.find(goal => goal.id === routine.goal)?.label} · {routine.frequency} días
              </Text>
            </View>
            {!editing && <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={strength.smallAction}>
              <Text style={styles.backText}>Cambiar rutina</Text>
            </Pressable>}
          </View>
          <GymChoices label="Día de la rutina" options={plan.map((_, id) => ({ id, label: `Día ${id + 1}` }))}
            selected={day} onSelect={onDay} />
          <Text style={styles.description}>Calienta primero. Luego sigue los ejercicios en este orden y registra las series de trabajo.</Text>
          {pending ? (
            <Action label={`${started ? 'Retomar' : 'Empezar'} día ${day + 1}`} icon="play" onPress={() => onRecord(pending.exercise.id)} />
          ) : (
            <Action label="Revisar mis marcas" icon="right" onPress={onMarks} />
          )}
          <Text style={styles.label}>Orden de ejercicios</Text>
          {exercises.map(({ exercise, sets, reps, rir, logged }, index) => (
            <View key={exercise.id} style={strength.exercise}>
              <View style={strength.orderBadge} aria-hidden>
                <Text style={strength.orderNumber}>{index + 1}</Text>
              </View>
              <View style={strength.exerciseText}>
                <Link href={`/sesiones/${exercise.id}`} asChild>
                  <Pressable accessibilityRole="link" accessibilityHint={`Ejercicio ${index + 1} de ${exercises.length}`} style={strength.exerciseLink}>
                    <Text style={styles.label}>{exercise.title}</Text>
                  </Pressable>
                </Link>
                <Text style={strength.detail}>{sets} series × {reps} reps · RIR objetivo {rir}</Text>
                {logged > 0 && <Text style={gymUI.success}>{logged} de {sets} series registradas hoy</Text>}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Registrar ${exercise.title}`}
                onPress={() => onRecord(exercise.id)} style={strength.smallAction}>
                <Text style={styles.backText}>Registrar</Text>
              </Pressable>
            </View>
          ))}
          <Text style={styles.description}>Deja descanso entre tus días de fuerza y elige una carga que te permita mantener la técnica.</Text>
        </View>
      )}
    </>
  );
}

function GymMarks({ sets, today, comparison, onCompare }: {
  sets: TrainingSet[];
  today: string;
  comparison: number;
  onCompare: (offset: number) => void;
}) {
  const thisWeek = strengthWeek(today);
  const otherWeek = strengthWeek(today, comparison);
  const recent = sets.filter(set => set.date >= thisWeek.start && set.date <= thisWeek.end).sort(recentFirst);
  const earlier = sets.filter(set => set.date >= otherWeek.start && set.date <= otherWeek.end).sort(recentFirst);
  const bestThisWeek = bestSet(recent);
  const bestOtherWeek = bestSet(earlier);
  const delta = bestThisWeek && bestOtherWeek
    ? Math.round((bestThisWeek.kg - bestOtherWeek.kg) * 1000) / 1000
    : undefined;

  return (
    <>
      <View style={[styles.card, gymUI.card]}>
        <SectionTitle>Marcas del ejercicio</SectionTitle>
        <View style={gymUI.twoColumns}>
          <Mark label="Máximo registrado" set={bestSet(sets)} />
          <Mark label="Mejor serie de 1 repetición" set={bestSet(sets.filter(set => set.reps === 1))} />
        </View>
      </View>
      <View style={[styles.card, gymUI.card]}>
        <SectionTitle>Comparar semanas</SectionTitle>
        <View style={gymUI.row}>
          <Action label="Semana anterior" icon="left" onPress={() => onCompare(comparison - 1)} secondary />
          <Action label="Semana siguiente" icon="right" onPress={() => onCompare(comparison + 1)} disabled={comparison === -1} secondary />
        </View>
        <View style={gymUI.twoColumns}>
          <Mark label="Esta semana" time={`${shortDate(thisWeek.start)} al ${shortDate(thisWeek.end)}`} set={bestThisWeek} />
          <Mark label="Semana comparada" time={`${shortDate(otherWeek.start)} al ${shortDate(otherWeek.end)}`} set={bestOtherWeek} />
        </View>
        {delta !== undefined && <Text style={styles.description}>
          {delta === 0 ? 'La mejor carga fue la misma en ambas semanas.' : `${formatKg(Math.abs(delta))} ${delta > 0 ? 'más' : 'menos'} esta semana.`}
        </Text>}
      </View>
      <View style={[styles.card, gymUI.card]}>
        <SectionTitle>Historial de series</SectionTitle>
        <SetHistory label="Esta semana" sets={recent} />
        <SetHistory label="Semana comparada" sets={earlier} />
      </View>
    </>
  );
}

function Mark({ label, set, time }: { label: string; set?: TrainingSet; time?: string }) {
  return (
    <View style={strength.mark}>
      <Text style={styles.label}>{label}</Text>
      {time && <Text style={strength.detail}>{time}</Text>}
      <Text style={strength.weight}>{set ? formatKg(set.kg) : '—'}</Text>
      <Text style={strength.detail}>{set ? `${set.reps} ${set.reps === 1 ? 'rep' : 'reps'} · ${shortDate(set.date)}` : 'Sin marca registrada'}</Text>
    </View>
  );
}

function SetHistory({ label, sets }: { label: string; sets: TrainingSet[] }) {
  return (
    <View style={gymUI.field}>
      <Text style={styles.label}>{label}</Text>
      {sets.length ? sets.map(set => (
        <View key={set.id} style={strength.exerciseText}>
          <Text style={styles.label}>{formatKg(set.kg)} × {set.reps}</Text>
          <SetDetails set={set} showDate />
        </View>
      )) : <Text style={strength.detail}>Sin series registradas en esta semana.</Text>}
    </View>
  );
}

function recentFirst(first: TrainingSet, second: TrainingSet) {
  return second.date.localeCompare(first.date) || second.id.localeCompare(first.id);
}

const strength = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 9, borderTopWidth: 1, borderColor: colors.border },
  orderBadge: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' },
  orderNumber: { color: colors.burnt, fontSize: 13, fontWeight: '800' },
  exerciseText: { flex: 1, gap: 4 },
  exerciseLink: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
  smallAction: { minHeight: 44, minWidth: 44, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center' },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  mark: { flex: 1, minWidth: 115, backgroundColor: colors.sand, borderRadius: 12, padding: 11, gap: 4 },
  weight: { color: colors.coffee, fontWeight: '800', fontSize: 27, lineHeight: 32 },
});
