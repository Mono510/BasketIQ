import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { learningItems, modules, measureProgress, type LearningItem, type RuleTheme } from './content';
import { colors, Icon, styles } from './ui';
import { useProgress } from './progress';

export function ModuleCards() {
  const { completed } = useProgress();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  return (
    <View style={catalog.grid}>
      {modules.map(module => {
        const group = learningItems.filter(item => item.module === module.id);
        const progress = measureProgress(completed, group);
        return (
          <Link href={`/modulos/${module.id}`} key={module.id} asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.card, catalog.module, wide && catalog.wideCard])}>
              <View style={catalog.moduleIcon}><Icon name={module.id} /></View>
              <View style={catalog.moduleDetail}>
                <Text style={styles.label}>{module.name}</Text>
                <Text style={catalog.small}>{module.short}</Text>
              </View>
              <Text style={group.length ? catalog.percent : catalog.small}>
                {group.length ? `${progress.percent}%` : 'Próximamente'}
              </Text>
              <Icon name="right" color={colors.subtle} size={17} />
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

export function SessionCard({ session, number }: { session: LearningItem; number?: number }) {
  const { completed } = useProgress();
  const detail = [session.format, session.duration].filter(Boolean).join(' · ');
  return <CatalogEntry id={session.id} title={session.title} detail={detail}
    done={completed.has(session.id)} doneLabel={session.module === 'gimnasio' ? 'Revisado' : 'Completada'} number={number} />;
}

export function RuleThemeCard({ theme, number }: { theme: RuleTheme; number: number }) {
  const { completed } = useProgress();
  const progress = measureProgress(completed, theme.points);
  const status = progress.done > 0 && progress.done < progress.total
    ? `${progress.done}/${progress.total} respondidas` : undefined;
  return <CatalogEntry id={theme.id} title={theme.title} detail={`${theme.points.length} videos · Quiz del tema`}
    done={progress.done === progress.total} doneLabel="Completado" status={status} number={number} />;
}

function CatalogEntry({ id, title, detail, done, doneLabel, status, number }: {
  id: string; title: string; detail: string; done: boolean; doneLabel: string; status?: string; number?: number;
}) {
  return (
    <Link href={`/sesiones/${id}`} asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.card, catalog.module])}>
        <View style={[catalog.moduleIcon, done && catalog.doneIcon]}>
          {number !== undefined && !done ? <Text style={catalog.number}>{number}</Text> : (
            <Icon name={done ? 'check' : 'play'} color={done ? colors.green : colors.burnt} size={18} />
          )}
        </View>
        <View style={catalog.moduleDetail}>
          <Text style={styles.label}>{title}</Text>
          <Text style={catalog.small}>{detail}</Text>
          {status && <Text style={catalog.small}>{status}</Text>}
        </View>
        {done && <Text style={catalog.done}>{doneLabel}</Text>}
        <Icon name="right" color={colors.subtle} size={17} />
      </Pressable>
    </Link>
  );
}

export const catalog = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  module: { width: '100%', minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  wideCard: { width: '49%' },
  moduleIcon: { width: 39, height: 39, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sand },
  moduleDetail: { flex: 1, gap: 3 },
  small: { fontSize: 12, lineHeight: 17, color: colors.muted },
  percent: { fontSize: 15, fontWeight: '800', color: colors.burnt },
  done: { fontSize: 12, fontWeight: '700', color: colors.green },
  number: { fontSize: 14, fontWeight: '800', color: colors.burnt },
  doneIcon: { backgroundColor: colors.greenLight },
});
