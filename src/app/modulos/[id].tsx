import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { RuleThemeCard, SessionCard } from '../../catalog';
import { CoachCard } from '../../coach-card';
import { specialistCoaches } from '../../coach-specialists';
import { learningItems, levelsForModule, measureProgress, modules, ruleThemes, tacticalFilmSessions, videoSessions, type LevelId } from '../../content';
import { gymSources } from '../../gym-content';
import { GymModule } from '../../gym-module';
import { MentalConversation } from '../../mental-conversation';
import { MentalPractice } from '../../mental-practice';
import { useProgress } from '../../progress';
import { RulesGuideButton } from '../../rules-guide';
import { tacticalLevelAdvice } from '../../tactical-coaching';
import { BackLink, colors, Icon, PageTitle, ProgressCard, SectionTitle, styles } from '../../ui';

export default function ModuleScreen() {
  const { id, nivel, seccion, registro, guia } = useLocalSearchParams<{
    id: string; nivel?: string; seccion?: string; registro?: string; guia?: string;
  }>();
  if (id === 'gimnasio') return <GymModule seccion={seccion} nivel={nivel} registro={registro}><GymSelectionNotes /></GymModule>;
  return <ModuleRoute key={`${id}:${nivel ?? ''}`} id={id} initialLevel={nivel} mentalGuideOpen={guia === 'abierta'} />;
}

function ModuleRoute({ id, initialLevel, mentalGuideOpen }: { id: string; initialLevel?: string; mentalGuideOpen: boolean }) {
  const { completed } = useProgress();
  const router = useRouter();
  const [selected, setSelected] = useState<LevelId>();
  const module = modules.find(item => item.id === id);

  if (!module) return <><BackLink href="/modulos">Módulos</BackLink><SectionTitle>Módulo no encontrado</SectionTitle></>;

  const available = learningItems.filter(item => item.module === module.id);
  const progress = measureProgress(completed, available);
  const levels = levelsForModule(module);
  const isRules = module.id === 'reglas';
  const isTactics = module.id === 'tactica';
  const unit = isRules ? 'puntos' : 'sesiones';
  const requestedLevel = levels.find(level => level.id === initialLevel)?.id;
  const pendingLevel = levels.find(level => available.some(item => item.level === level.id && !completed.has(item.id)));
  const openLevel = selected ?? requestedLevel ?? pendingLevel?.id ?? levels[0].id;
  const currentLevel = levels.find(level => level.id === openLevel);
  const coachAdvice = isTactics ? tacticalLevelAdvice[openLevel] : undefined;
  const levelSessions = (isTactics ? videoSessions.filter(item => item.module === 'tactica') : available)
    .filter(item => item.level === openLevel);

  return (
    <View style={moduleScreen.page}>
      <BackLink href="/modulos">Módulos</BackLink>
      {isRules && <Text style={styles.eyebrow}>Reglamento FIBA</Text>}
      <PageTitle title={module.name} description={module.description} />
      {module.id === 'tecnica' && <>
        <CoachCard specialty="tecnica" message={specialistCoaches.tecnica.intro} talk />
        <Link href="/analizar-tiro" asChild>
          <Pressable accessibilityRole="link" style={styles.button}>
            <Icon name="tecnica" size={18} />
            <Text style={styles.buttonText}>Analizar un video con Malik</Text>
          </Pressable>
        </Link>
      </>}
      {module.id === 'psicologia' && <>
        <MentalConversation open={mentalGuideOpen} onOpen={() => router.setParams({ guia: 'abierta' })} />
        <MentalPractice />
      </>}
      {isTactics && (
        <Link href="/crea-tus-jugadas" asChild>
          <Pressable accessibilityRole="link" style={styles.button}>
            <Icon name="tactica" size={18} />
            <Text style={styles.buttonText}>Crea tus jugadas</Text>
          </Pressable>
        </Link>
      )}
      {isRules && <RulesGuideButton />}
      {available.length > 0 && (
        <ProgressCard label="Progreso del módulo" value={progress.percent} done={progress.done} total={progress.total} unit={unit} />
      )}
      {available.length ? (
        <>
          <View accessibilityRole="tablist" accessibilityLabel="Niveles" style={moduleScreen.levelPicker}>
            {levels.map(level => {
              const state = measureProgress(completed, available.filter(session => session.level === level.id));
              const active = level.id === openLevel;
              return (
                <Pressable
                  key={level.id}
                  accessibilityRole="tab" aria-selected={active}
                  onPress={() => {
                    if (isTactics) router.setParams({ nivel: level.id });
                    else setSelected(level.id);
                  }}
                  style={({ pressed }) => [moduleScreen.levelButton, active && moduleScreen.activeButton, pressed && styles.pressed]}
                >
                  <Text style={moduleScreen.levelName}>{level.name}</Text>
                  <Text style={moduleScreen.percent}>{state.percent}%</Text>
                  <Text style={moduleScreen.levelCount}>{state.done} de {state.total} {unit}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.description}>{currentLevel?.description}</Text>
          {coachAdvice && <CoachCard message={coachAdvice} talk="Consultar la guía" />}
          {isTactics && <>
            <SectionTitle>Jugadas animadas</SectionTitle>
            {tacticalFilmSessions.filter(item => item.level === openLevel)
              .map(item => <SessionCard key={item.id} session={item} />)}
            <SectionTitle>Lecciones con quiz</SectionTitle>
          </>}
          {isRules
            ? ruleThemes.filter(theme => theme.level === openLevel).map((theme, index) => (
              <RuleThemeCard key={theme.id} theme={theme} number={index + 1} />
            ))
            : levelSessions.map(item => <SessionCard key={item.id} session={item} />)}
        </>
      ) : levels.map(level => {
        const group = available.filter(session => session.level === level.id);
        const state = measureProgress(completed, group);
        return (
          <View key={level.id} style={[styles.card, moduleScreen.level]}>
            <View style={moduleScreen.heading}>
              <SectionTitle>{level.name}</SectionTitle>
              <Text style={group.length ? moduleScreen.percent : styles.description}>
                {group.length ? `${state.percent}%` : 'Próximamente'}
              </Text>
            </View>
            <Text style={styles.description}>{level.description}</Text>
            {group.map(session => <SessionCard key={session.id} session={session} />)}
          </View>
        );
      })}
      {isTactics && (
        <Link href="/jugadas" asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.button, styles.secondary])}>
            <Icon name="tactica" size={18} />
            <Text style={styles.buttonText}>Biblioteca de jugadas y cierres de partido</Text>
          </Pressable>
        </Link>
      )}
    </View>
  );
}

function GymSelectionNotes() {
  const [open, setOpen] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);
  return (
    <View style={[styles.card, moduleScreen.level]}>
      <Pressable accessibilityRole="button" aria-expanded={open}
        onPress={() => setOpen(value => !value)} style={moduleScreen.heading}>
        <Text style={styles.label}>Cómo se eligieron los ejercicios</Text>
        <Text style={moduleScreen.percent}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && <>
        <Text style={styles.description}>La selección cubre las demandas del juego: producir y absorber fuerza, saltar y aterrizar, acelerar, frenar y reaccionar. Los niveles ordenan el aprendizaje por exigencia de control, carga e impacto. Un preparador físico puede ajustar la selección y la carga al perfil del jugador.</Text>
        {[gymSources.elite, gymSources.jump, gymSources.court, gymSources.reaction].map(source => (
          <Pressable key={source.url} accessibilityRole="link"
            onPress={() => void Linking.openURL(source.url).catch(() => setLinkFailed(true))}>
            <Text style={styles.backText}>{source.title}</Text>
          </Pressable>
        ))}
        {linkFailed && <Text accessibilityLiveRegion="polite" style={styles.description}>El enlace no se pudo abrir.</Text>}
      </>}
    </View>
  );
}

const moduleScreen = StyleSheet.create({
  page: { gap: 14, width: '100%', maxWidth: 660 },
  level: { gap: 9 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  levelPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  levelButton: {
    flexGrow: 1, flexBasis: 86, minHeight: 82, alignItems: 'center', justifyContent: 'center',
    gap: 3, paddingVertical: 9, paddingHorizontal: 5, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  activeButton: { backgroundColor: colors.sand, borderColor: colors.burnt },
  levelName: { color: colors.coffee, fontWeight: '700', fontSize: 13, textAlign: 'center' },
  levelCount: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  percent: { fontSize: 16, fontWeight: '800', color: colors.burnt },
});
