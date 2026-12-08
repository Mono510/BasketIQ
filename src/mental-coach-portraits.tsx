import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import type { MentalReplyPose } from './coach-api';
import mentalCoach from './mental-coach.json';
import { colors, styles } from './ui';

export const mentalCoachPortraits = {
  saluda: require('../assets/coach-vale-poses/01-saluda.png'),
  escucha: require('../assets/coach-vale-poses/02-escucha.png'),
  piensa: require('../assets/coach-vale-poses/03-piensa.png'),
  pregunta: require('../assets/coach-vale-poses/04-pregunta.png'),
  explica: require('../assets/coach-vale-poses/05-explica.png'),
  inhala: require('../assets/coach-vale-poses/06-inhala.png'),
  exhala: require('../assets/coach-vale-poses/07-exhala.png'),
  enfoca: require('../assets/coach-vale-poses/08-se-enfoca.png'),
  acompana: require('../assets/coach-vale-poses/09-acompana.png'),
  anima: require('../assets/coach-vale-poses/10-anima.png'),
  celebra: require('../assets/coach-vale-poses/11-celebra.png'),
  despide: require('../assets/coach-vale-poses/12-despide.png'),
} satisfies Record<MentalReplyPose | 'saluda' | 'escucha' | 'piensa', ImageSourcePropType>;

export function MentalCoachSpeaker({ pose = 'explica' }: { pose?: MentalReplyPose }) {
  return (
    <View style={speaker.row}>
      <Image source={mentalCoachPortraits[pose]} resizeMode="contain" style={speaker.portrait} aria-hidden />
      <Text style={styles.eyebrow}>{mentalCoach.name}</Text>
    </View>
  );
}

const speaker = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  portrait: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.canvas },
});
