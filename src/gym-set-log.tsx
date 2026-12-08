import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GymChoices, GymField, gymUI } from './gym-controls';
import {
  controls, endings, formatKg, isTrainingDate, parseTrainingNumber, shortDate, trainingDate, type StrengthId, type TrainingSet,
} from './gym-training';
import { Action, colors, SectionTitle, styles } from './ui';

export function GymSetLog({ exercise, date, onDateChange, sets, onSave }: {
  exercise: StrengthId;
  date: string;
  onDateChange: (value: string) => void;
  sets: TrainingSet[];
  onSave: (set: TrainingSet) => void;
}) {
  const [editing, setEditing] = useState<string>();
  const [kg, setKg] = useState('');
  const [reps, setReps] = useState('');
  const [rir, setRir] = useState('');
  const [ending, setEnding] = useState<TrainingSet['ending']>('normal');
  const [control, setControl] = useState<TrainingSet['control']>('estable');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ error?: string; saved?: string }>({});
  const todaySets = sets.filter(set => set.date === date);

  function stopEditing() {
    setEditing(undefined);
    setEnding('normal');
    setControl('estable');
    setNote('');
  }

  function edit(set: TrainingSet) {
    setEditing(set.id);
    setKg(String(set.kg));
    setReps(String(set.reps));
    setRir(set.rir === null ? '' : String(set.rir));
    setEnding(set.ending);
    setControl(set.control);
    setNote(set.note);
    setFeedback({});
  }

  function submit() {
    const weight = parseTrainingNumber(kg);
    const repetitions = parseTrainingNumber(reps, true);
    const reserve = ending === 'muscular' ? 0 : rir.trim() ? parseTrainingNumber(rir, true) : null;
    if (!isTrainingDate(date) || date > trainingDate()) {
      setFeedback({ error: 'Ingresa una fecha válida, de hoy o anterior, en formato AAAA-MM-DD.' });
      return;
    }
    if (weight === undefined || repetitions === undefined || (!repetitions && ending === 'normal') || reserve === undefined) {
      setFeedback({ error: 'Revisa la carga, las repeticiones y el RIR. Puedes usar 0 kg para peso corporal y 0 repeticiones si registras un fallo.' });
      return;
    }
    const id = editing ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    onSave({ id, exercise, date, kg: weight, reps: repetitions, rir: reserve, ending, control, note: note.trim() });
    setFeedback({ saved: editing ? 'Serie actualizada.' : 'Serie registrada.' });
    stopEditing();
  }

  return (
    <>
      <View style={[styles.card, gymUI.card]}>
        <SectionTitle>{editing ? 'Editar serie' : `Registrar serie ${todaySets.length + 1}`}</SectionTitle>
        <GymField label="Fecha de entrenamiento" value={date} onChangeText={onDateChange} maxLength={10}
          placeholder="AAAA-MM-DD" autoCorrect={false} />
        <View style={gymUI.twoColumns}>
          <View style={gymUI.column}><GymField label="Carga (kg)" value={kg} onChangeText={setKg} inputMode="decimal" maxLength={8} placeholder="0" /></View>
          <View style={gymUI.column}><GymField label="Repeticiones" value={reps} onChangeText={setReps} inputMode="numeric" maxLength={3} placeholder="8" /></View>
          <View style={gymUI.column}><GymField label="RIR" value={ending === 'muscular' ? '0' : rir} onChangeText={setRir}
            editable={ending !== 'muscular'} inputMode="numeric" maxLength={2} placeholder="Opcional" /></View>
        </View>
        <Text style={styles.description}>Usa 0 kg para peso corporal. RIR es cuántas repeticiones más creías poder completar.</Text>
        <Text style={styles.label}>Cómo terminó la serie</Text>
        <GymChoices label="Cómo terminó la serie" options={endings} selected={ending} onSelect={value => {
          setEnding(value);
          if (value === 'tecnico') setControl('perdido');
        }} />
        {ending !== 'normal' && <Text style={styles.description}>{ending === 'tecnico'
          ? 'Fallo técnico significa que la ejecución perdió el control.'
          : 'Fallo muscular significa que no pudiste completar otra repetición.'}</Text>}
        <Text style={styles.label}>Control del movimiento</Text>
        <GymChoices label="Control del movimiento" options={controls} selected={control} onSelect={setControl} />
        <GymField label="Notas" value={note} onChangeText={setNote} maxLength={180} placeholder="Ej. tempo, descanso o ajustes" />
        <View style={gymUI.row}>
          <Action label={editing ? 'Guardar cambios' : 'Guardar serie'} onPress={submit} icon="check" />
          {editing && <Action label="Cancelar edición" onPress={stopEditing} secondary />}
        </View>
        {feedback.error && <Text accessibilityRole="alert" style={gymUI.error}>{feedback.error}</Text>}
        {feedback.saved && <Text accessibilityLiveRegion="polite" style={gymUI.success}>{feedback.saved}</Text>}
      </View>
      <View style={[styles.card, gymUI.card]}>
        <SectionTitle>Series del día</SectionTitle>
        {todaySets.length ? todaySets.map((set, index) => (
          <View key={set.id} style={history.item}>
            <View style={history.summary}>
              <Text style={styles.label}>Serie {index + 1} · {formatKg(set.kg)} × {set.reps}</Text>
              <SetDetails set={set} />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Editar serie ${index + 1}`}
              onPress={() => edit(set)} style={history.edit}>
              <Text style={styles.backText}>Editar</Text>
            </Pressable>
          </View>
        )) : <Text style={styles.description}>Todavía no hay series para este ejercicio en esta fecha.</Text>}
      </View>
    </>
  );
}

export function SetDetails({ set, showDate = false }: { set: TrainingSet; showDate?: boolean }) {
  const condition = endings.find(option => option.id === set.ending)?.label;
  const quality = controls.find(option => option.id === set.control)?.label;
  return (
    <>
      <Text style={history.small}>
        {[showDate ? shortDate(set.date) : null, set.rir === null ? null : `RIR ${set.rir}`, condition, `Control ${quality?.toLowerCase()}`]
          .filter(Boolean).join(' · ')}
      </Text>
      {set.note !== '' && <Text style={history.small}>{set.note}</Text>}
    </>
  );
}

const history = StyleSheet.create({
  item: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  summary: { flex: 1, gap: 3 },
  edit: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  small: { color: colors.muted, fontSize: 13, lineHeight: 18 },
});
