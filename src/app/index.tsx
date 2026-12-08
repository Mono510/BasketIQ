import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ModuleCards } from '../catalog';
import { CoachCard } from '../coach-card';
import { learningItems, measureProgress, themeForPoint } from '../content';
import { HeroCourt } from '../court';
import { useProgress } from '../progress';
import { Action, colors, PageTitle, ProgressCard, SectionTitle, styles } from '../ui';

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 850;
  const { completed } = useProgress();
  const progress = measureProgress(completed);
  const next = learningItems.find(item => !completed.has(item.id));
  const theme = next?.module === 'reglas' ? themeForPoint(next.id) : undefined;
  const version = Constants.expoConfig?.version;

  return (
    <View style={home.page}>
      <PageTitle title="Aprende a jugar" description="De tus primeras reglas a un partido 5 contra 5." />
      <View style={[home.feature, wide && home.featureWide]}>
        <View style={[home.hero, wide && home.heroWide]}>
          <View style={[home.art, !wide && home.artCompact]} pointerEvents="none"><HeroCourt /></View>
          <View style={home.heroText}>
            <Text style={home.heroLabel}>{next ? next.format : 'Tu práctica'}</Text>
            <Text accessibilityRole="header" style={home.heroTitle}>{theme?.title ?? next?.title ?? 'Actividades completadas'}</Text>
            <Text style={home.heroDetail}>{theme?.description ?? next?.intro ?? 'Vuelve a cualquier sesión para practicar de nuevo.'}</Text>
            <Action label={theme ? 'Abrir tema' : next?.module === 'gimnasio' ? 'Ver ejercicio' : next ? 'Empezar sesión' : 'Repasar sesiones'}
              icon={theme ? 'reglas' : next ? 'play' : undefined}
              onPress={() => router.push(next ? `/sesiones/${theme?.id ?? next.id}` : '/sesiones')} />
          </View>
        </View>
        <View style={wide ? home.side : undefined}>
          <ProgressCard label="Tu progreso" value={progress.percent} done={progress.done} total={progress.total} unit="actividades" />
        </View>
      </View>
      <CoachCard talk message={theme
        ? 'Partamos por las reglas. Después de cada video, imagina cómo se vería esa situación en una cancha de verdad.'
        : next
          ? 'Antes de empezar tu siguiente sesión, elige un detalle que quieras aplicar cuando vuelvas a la cancha.'
          : 'Ya completaste la ruta. Elige una jugada que te costó y explícasela a un compañero antes de practicarla.'} />
      <View style={home.modules}>
        <SectionTitle>Módulos</SectionTitle>
        <ModuleCards />
      </View>
      {version && <Text style={styles.description}>Versión {version}</Text>}
    </View>
  );
}

const home = StyleSheet.create({
  page: { gap: 25 },
  feature: { gap: 14 },
  featureWide: { flexDirection: 'row' },
  hero: { borderRadius: 24, backgroundColor: colors.coffee, minHeight: 264, padding: 23, justifyContent: 'center', overflow: 'hidden' },
  heroWide: { flex: 2.4, minHeight: 277, padding: 27 },
  heroText: { gap: 10, maxWidth: 330 },
  heroLabel: { color: '#FFC69D', fontSize: 12, lineHeight: 17, fontWeight: '700', letterSpacing: 0.55 },
  heroTitle: { color: '#FFF8EE', fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -1.1 },
  heroDetail: { color: '#E9D3C0', fontSize: 14, lineHeight: 21, marginBottom: 5 },
  art: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '48%', opacity: 0.9 },
  artCompact: { width: '49%', opacity: 0.24, right: -14 },
  side: { flex: 1, minWidth: 225 },
  modules: { gap: 13 },
});
