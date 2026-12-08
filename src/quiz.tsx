import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Question } from './content';
import { Action, colors, Icon, SectionTitle, styles } from './ui';

export function QuizCard({ question, label, continueLabel, onContinue, onReview, onCorrect }: {
  question: Question;
  label: string;
  continueLabel: string;
  onContinue: () => void;
  onReview?: () => void;
  onCorrect?: () => void;
}) {
  const [selection, setSelection] = useState<number | null>(null);
  const correct = selection === question.correct;

  return (
    <View style={[styles.card, quiz.card]}>
      <Text style={styles.eyebrow}>{label}</Text>
      <SectionTitle>{question.prompt}</SectionTitle>
      {question.options.map((option, index) => (
        <Pressable
          key={option} accessibilityRole="button" accessibilityState={{ selected: selection === index, disabled: correct }}
          disabled={correct} onPress={() => {
            setSelection(index);
            if (index === question.correct) onCorrect?.();
          }}
          style={({ pressed }) => [quiz.option, selection === index && (correct ? quiz.chosen : quiz.incorrect), pressed && styles.pressed]}
        >
          <Text style={[styles.label, quiz.optionLabel]}>{option}</Text>
          {selection === index && correct && <Icon name="check" color={colors.green} />}
        </Pressable>
      ))}
      {selection !== null && (
        <Text accessibilityLiveRegion="polite" style={correct ? quiz.feedbackCorrect : quiz.feedbackRetry}>
          {correct ? question.success : question.retry}
        </Text>
      )}
      {(correct || onReview) && (
        <View style={quiz.actions}>
          {correct && <Action label={continueLabel} onPress={onContinue} />}
          {onReview && <Action label="Repasar el video" onPress={onReview} secondary />}
        </View>
      )}
    </View>
  );
}

const quiz = StyleSheet.create({
  card: { gap: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 49, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: colors.canvas,
    borderColor: colors.border, borderWidth: 1, borderRadius: 11,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
  },
  optionLabel: { flex: 1 },
  chosen: { borderColor: colors.green, backgroundColor: colors.greenLight },
  incorrect: { borderColor: colors.burnt, backgroundColor: '#FFF0E3' },
  feedbackCorrect: { color: colors.green, lineHeight: 22, fontWeight: '600' },
  feedbackRetry: { color: colors.burnt, lineHeight: 22, fontWeight: '600' },
});
