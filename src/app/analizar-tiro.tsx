import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ShotAnalysisPanel } from '../shot-analysis-panel';
import { BackLink, Icon, PageTitle, SectionTitle, colors, styles } from '../ui';

const curryVideos = [
  { title: 'Calentamiento de los Warriors', time: '0:11–0:13 · Brazo de tiro', url: 'https://www.youtube.com/watch?v=90dLrbZVy20&t=11s' },
  { title: 'Tiro en cámara lenta', time: '0:55–1:01 · Salida del balón', url: 'https://www.youtube.com/watch?v=jIdbJFpYrzQ&t=55s' },
  { title: 'Calentamiento completo', time: '2:34–2:37 · Plano abierto', url: 'https://www.youtube.com/watch?v=LMJSpM-eRCc&t=154s' },
];

export default function ShotAnalysisScreen() {
  return (
    <View style={screen.page}>
      <BackLink href="/modulos/tecnica">Técnica</BackLink>
      <PageTitle title="Analiza tu tiro" description="Coach Malik te muestra cómo se mueve tu brazo en el video." />
      <ShotAnalysisPanel />
      <SectionTitle>Videos de Stephen Curry</SectionTitle>
      {curryVideos.map(clip => (
        <Pressable key={clip.url} accessibilityRole="link" onPress={() => void Linking.openURL(clip.url)}
          style={({ pressed }) => [styles.card, screen.reference, pressed && styles.pressed]}>
          <Icon name="play" color={colors.burnt} />
          <View style={screen.referenceText}>
            <Text style={styles.label}>{clip.title}</Text>
            <Text style={styles.description}>{clip.time}</Text>
          </View>
          <Icon name="right" color={colors.burnt} />
        </Pressable>
      ))}
    </View>
  );
}

const screen = StyleSheet.create({
  page: { gap: 14, width: '100%', maxWidth: 660 },
  reference: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  referenceText: { flex: 1 },
});
