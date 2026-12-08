import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tacticalFilmSessions } from '../../content';
import { RealPlayReplay } from '../../real-play-replay';
import { realPlays } from '../../real-plays';
import { TacticalFilmLesson } from '../../tactical-film-lesson';
import { BackLink, Icon, PageTitle, SectionTitle, styles } from '../../ui';

export default function RealPlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const film = tacticalFilmSessions.find(item => item.id === id);
  const play = realPlays.find(item => item.id === id);

  if (film) return <TacticalFilmLesson key={id} session={film} fromLibrary />;

  if (!play) return <><BackLink href="/jugadas">Análisis de jugadas</BackLink><SectionTitle>Jugada no encontrada</SectionTitle></>;

  return (
    <View style={detail.page}>
      <BackLink href="/jugadas">Análisis de jugadas</BackLink>
      <Text style={styles.eyebrow}>{play.format} · {play.event}</Text>
      <PageTitle title={play.title} description={play.description} />
      <RealPlayReplay key={id} play={play} />
      <Text style={styles.description}>Reconstrucción esquemática. Las posiciones y los tiempos en la pizarra son aproximados.</Text>
      <View style={detail.sources}>
        <Link href={play.video} target="_blank" asChild>
          <Pressable accessibilityRole="link" style={styles.button}>
            <Icon name="play" size={17} />
            <Text style={styles.buttonText}>Ver video original · {play.videoPublisher}</Text>
          </Pressable>
        </Link>
        <Link href={play.report} target="_blank" asChild>
          <Pressable accessibilityRole="link" style={styles.back}>
            <Text style={styles.backText}>Crónica oficial</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const detail = StyleSheet.create({
  page: { width: '100%', maxWidth: 660, gap: 14 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
});
