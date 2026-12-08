import { useLocalSearchParams } from 'expo-router';
import { ruleThemes, tacticalFilmSessions, themeForPoint, videoSessions } from '../../content';
import { gymExercises } from '../../gym-content';
import { GymLesson } from '../../gym-lesson';
import { RouteLesson } from '../../route-lesson';
import { RuleThemeLesson } from '../../rule-theme';
import { TacticalFilmLesson } from '../../tactical-film-lesson';
import { BackLink, SectionTitle } from '../../ui';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = ruleThemes.find(item => item.id === id) ?? themeForPoint(id);

  if (theme) {
    return <RuleThemeLesson key={id} theme={theme} initialVideoId={id === theme.id ? undefined : id} />;
  }

  const exercise = gymExercises.find(item => item.id === id);
  if (exercise) return <GymLesson key={id} exercise={exercise} />;

  const film = tacticalFilmSessions.find(item => item.id === id);
  if (film) return <TacticalFilmLesson key={id} session={film} />;

  const session = videoSessions.find(item => item.id === id);
  if (session) return <RouteLesson key={id} session={session} />;

  return <><BackLink href="/sesiones">Sesiones</BackLink><SectionTitle>Sesión no encontrada</SectionTitle></>;
}
