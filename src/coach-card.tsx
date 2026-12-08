import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { coachName } from './coach-guide';
import { specialistCoaches, type CoachSpecialty } from './coach-specialists';
import { useOpenCoach } from './coach-widget';
import { colors, styles } from './ui';

const portrait = require('../assets/coach-vega.png');

export function CoachCard({ message, hint, talk = false, specialty }: {
  message: string; hint?: string; talk?: boolean | string; specialty?: CoachSpecialty;
}) {
  const [open, setOpen] = useState(false);
  const openCoach = useOpenCoach();
  const specialist = specialty ? specialistCoaches[specialty] : undefined;

  return (
    <View style={coach.card}>
      <View style={[coach.portrait, specialist && { backgroundColor: specialist.background }]}>
        <Image source={specialist?.portrait ?? portrait} resizeMode="contain" style={coach.image} aria-hidden />
      </View>
      <View style={coach.body}>
        <Text style={coach.name}>{specialist?.name ?? coachName}</Text>
        <Text style={coach.message}>{message}</Text>
        {(hint || talk) && <View style={coach.actions}>
          {hint && (
            <Pressable accessibilityRole="button" aria-expanded={open}
              onPress={() => setOpen(!open)} style={({ pressed }) => [coach.hintButton, pressed && styles.pressed]}>
              <Text style={coach.hintLabel}>{open ? 'Ocultar pista' : 'Ver pista'}</Text>
            </Pressable>
          )}
          {talk && (
            <Pressable accessibilityRole="button" onPress={openCoach} style={coach.hintButton}>
                <Text style={coach.hintLabel}>{typeof talk === 'string' ? talk : specialist ? `Hablar con ${specialist.name}` : 'Hablar con el coach'}</Text>
            </Pressable>
          )}
        </View>}
        {hint && open && <Text accessibilityLiveRegion="polite" style={coach.hint}>{hint}</Text>}
      </View>
    </View>
  );
}

const coach = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 98,
    backgroundColor: colors.sand, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 10, paddingVertical: 10,
  },
  portrait: { width: 78, height: 78, borderRadius: 14, backgroundColor: '#EBD3BC', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  body: { flex: 1, gap: 3 },
  name: { color: colors.burnt, fontWeight: '800', fontSize: 13 },
  message: { color: colors.coffee, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9 },
  hintButton: { alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 3, minHeight: 44 },
  hintLabel: { color: colors.burnt, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20 },
});
