import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { realPlays } from '../../real-plays';
import { videoTime } from '../../rule-video';
import { tacticalFilmAssets, tacticalFilmLevels, tacticalFilms } from '../../tactical-films';
import { BackLink, colors, Icon, PageTitle, SectionTitle, styles } from '../../ui';

export default function RealPlaysIndex() {
  const { nivel } = useLocalSearchParams<{ nivel?: string }>();
  const router = useRouter();
  const selected = tacticalFilmLevels.find(level => level === nivel) ?? tacticalFilmLevels[0];
  const films = tacticalFilms.filter(film => film.level === selected);

  return (
    <View style={library.page}>
      <BackLink href="/modulos/tactica">Táctica</BackLink>
      <PageTitle title="Análisis de jugadas" description="Aprende desde la pantalla directa hasta las jugadas con varias lecturas defensivas." />
      <View style={library.levels} accessibilityRole="tablist" accessibilityLabel="Nivel de las jugadas">
        {tacticalFilmLevels.map(level => {
          const active = selected === level;
          const count = tacticalFilms.filter(film => film.level === level).length;
          return (
            <Pressable key={level} accessibilityRole="tab" accessibilityLabel={`${level}, ${count} jugadas`}
              aria-selected={active} onPress={() => router.setParams({ nivel: level })}
              style={[library.levelButton, active && library.activeLevel]}>
              <Text style={[styles.label, active && library.activeText]}>{level}</Text>
              <Text style={[library.match, active && library.activeText]}>{count} jugadas</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={library.level}>
        {films.map(film => {
          const asset = tacticalFilmAssets[film.id];
          return (
            <Link key={film.id} href={`/jugadas/${film.id}`} asChild>
              <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.card, library.entry])}>
                <Image source={asset.poster} style={library.poster} resizeMode="cover" aria-hidden />
                <View style={library.detail}>
                  <Text style={styles.eyebrow}>{film.format} · {videoTime(asset.seconds)}</Text>
                  <Text style={styles.label}>{film.title}</Text>
                  <Text style={library.match}>{film.description}</Text>
                </View>
                <Icon name="play" color={colors.burnt} size={19} />
              </Pressable>
            </Link>
          );
        })}
      </View>
      <SectionTitle>Cierres de partido</SectionTitle>
      {realPlays.map(play => (
        <Link key={play.id} href={`/jugadas/${play.id}`} asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.card, library.entry])}>
            <View style={library.format}><Text style={styles.eyebrow}>{play.format}</Text></View>
            <View style={library.detail}>
              <Text style={styles.label}>{play.title}</Text>
              <Text style={library.match}>{play.match}</Text>
            </View>
            <Icon name="right" color={colors.subtle} size={18} />
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const library = StyleSheet.create({
  page: { width: '100%', maxWidth: 660, gap: 13 },
  levels: { flexDirection: 'row', gap: 6 },
  levelButton: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 11, borderRadius: 12, backgroundColor: colors.sand },
  activeLevel: { backgroundColor: colors.coffee },
  activeText: { color: colors.surface },
  level: { gap: 9 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  poster: { width: 62, height: 74, borderRadius: 8, backgroundColor: colors.coffee },
  format: { backgroundColor: colors.sand, padding: 8, borderRadius: 8 },
  detail: { flex: 1, gap: 3 },
  match: { color: colors.muted, fontSize: 13 },
});
