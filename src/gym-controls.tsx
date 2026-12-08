import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { strengthExercises, type CustomExercise, type StrengthId } from './gym-training';
import { Action, colors, styles } from './ui';

export function GymChoices<T extends string | number>({ label, options, selected, onSelect }: {
  label: string;
  options: readonly { id: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View accessibilityLabel={label} accessibilityRole="tablist" style={gymUI.row}>
      {options.map(option => {
        const active = selected === option.id;
        return <Pressable key={option.id} accessibilityRole="tab" aria-selected={active} onPress={() => onSelect(option.id)}
          style={({ pressed }) => [gymUI.choice, active && gymUI.active, pressed && styles.pressed]}>
          <Text style={[gymUI.choiceText, active && gymUI.activeText]}>{option.label}</Text>
        </Pressable>;
      })}
    </View>
  );
}

export function GymField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={gymUI.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? label} placeholderTextColor={colors.subtle}
        style={[gymUI.input, props.editable === false && styles.disabled, props.style]} />
    </View>
  );
}

export function ExerciseSelect({ selected, onSelect, customExercises, onAdd }: {
  selected: StrengthId;
  onSelect: (id: StrengthId) => void;
  customExercises: CustomExercise[];
  onAdd: (title: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const search = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const exercises = [...strengthExercises, ...customExercises];
  const text = search(query.trim());
  const matches = exercises.filter(item => search(item.title).includes(text));
  const canAdd = text.length >= 2 && !matches.some(item => search(item.title) === text);
  return (
    <View style={gymUI.field}>
      <Text style={styles.label}>Ejercicio</Text>
      <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(value => !value)} style={gymUI.exerciseSelect}>
        <Text style={[styles.label, gymUI.exerciseTitle]}>{exercises.find(item => item.id === selected)?.title}</Text>
        <Text style={styles.backText}>{open ? 'Cerrar' : 'Cambiar'}</Text>
      </Pressable>
      {open && (
        <View style={gymUI.field}>
          <GymField label="Buscar o agregar ejercicio" value={query} onChangeText={setQuery} maxLength={48} placeholder="Ej. press banca" />
          {matches.length === 0 && <Text style={styles.description}>No hay ejercicios con ese nombre.</Text>}
          {matches.map(item => (
            <Pressable key={item.id} accessibilityRole="button" onPress={() => {
              onSelect(item.id);
              setQuery('');
              setOpen(false);
            }} style={gymUI.exerciseSelect}>
              <Text style={styles.label}>{item.title}</Text>
            </Pressable>
          ))}
          {canAdd && <Action label={`Agregar «${query.trim()}»`} onPress={() => {
            onAdd(query.trim());
            setQuery('');
            setOpen(false);
          }} secondary />}
        </View>
      )}
    </View>
  );
}

export const gymUI = StyleSheet.create({
  page: { width: '100%', maxWidth: 660, gap: 15 },
  card: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  field: { gap: 6, minWidth: 0 },
  column: { flex: 1, minWidth: 84 },
  twoColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  choice: {
    alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 10, paddingVertical: 6,
  },
  active: { backgroundColor: colors.coffee, borderColor: colors.coffee },
  choiceText: { color: colors.coffee, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  activeText: { color: colors.surface },
  input: {
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.canvas, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 8, minHeight: 46, color: colors.coffee, fontSize: 16,
  },
  exerciseSelect: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8,
    minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 6,
  },
  exerciseTitle: { flex: 1 },
  error: { color: colors.burnt, fontSize: 14, lineHeight: 20 },
  success: { color: colors.green, fontSize: 14, lineHeight: 20, fontWeight: '700' },
});
