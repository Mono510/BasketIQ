import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { ModuleId } from './content';

export const colors = {
  canvas: '#FCF8F2',
  surface: '#FFFFFF',
  coffee: '#2B1C15',
  ink: '#1F1916',
  muted: '#66564C',
  subtle: '#765E4D',
  border: '#E9DED1',
  sand: '#F3E9DD',
  orange: '#F48A55',
  burnt: '#9D391D',
  wood: '#E3B585',
  green: '#306442',
  greenLight: '#E7F1E7',
};

export type IconName = ModuleId | 'inicio' | 'modulos' | 'sesiones' | 'right' | 'left' | 'play' | 'check' | 'download'
  | 'move' | 'cut' | 'pass' | 'bounce' | 'screen' | 'shot' | 'pause' | 'close' | 'restart';

const paths: Record<IconName, string> = {
  inicio: 'M3 10l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z',
  modulos: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  sesiones: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  reglas: 'M12 6a6 6 0 0 0-4-2H3v15h5a6 6 0 0 1 4 2 6 6 0 0 1 4-2h5V4h-5a6 6 0 0 0-4 2zm0 0v15',
  tecnica: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-4 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  gimnasio: 'M2 10v4m4-6v8m4-4h4m4-4v8m4-6v4',
  tactica: 'M3 19h4m-2 2v-4m8-12h7v7m0-7-9 9m-4-4 3 3m0-3-3 3',
  psicologia: 'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H10l-5 2v-4a7.5 7.5 0 1 1 15-5.5z M9 12h6',
  right: 'm9 18 6-6-6-6',
  left: 'm15 18-6-6 6-6',
  play: 'm8 5 12 7-12 7z',
  check: 'm5 12 4 4L19 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  move: 'M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3',
  cut: 'M4 19l6-7 7 1 3-8m-5 2 5-2 2 5',
  pass: 'M4 17l2-2m3-2 2-2m3-2 5-4m-5 0h5v5',
  bounce: 'M3 6c3 0 3 10 6 10s3-10 6-10 3 10 6 10',
  screen: 'M4 19L17 6M12 3l9 9',
  shot: 'M3 18C7 2 16 2 20 12m-4 0h6m-5 0 1 6h3l1-6',
  pause: 'M9 5v14m6-14v14',
  close: 'M6 6l12 12M18 6 6 18',
  restart: 'M4 8a8 8 0 1 1 0 8M4 3v5h5',
};

export function Icon({ name, size = 20, color = colors.coffee }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path d={paths[name]} stroke={color} fill="none" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Mark() {
  return (
    <Svg width={40} height={40} viewBox="0 0 64 64" aria-hidden>
      <Rect width={64} height={64} rx={18} fill="#BE4928" />
      <G fill="none" stroke="#FFF8ED" strokeWidth={2.9} strokeLinecap="round" transform="rotate(-31 32 32)">
        <Circle cx={32} cy={32} r={18} />
        <Ellipse cx={32} cy={32} rx={7.5} ry={17.45} />
        <Path d="M14 32h36" />
      </G>
    </Svg>
  );
}

export function PageTitle({ title, description }: { title: string; description: string }) {
  return (
    <View style={styles.pageTitle}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.sectionTitle}>{children}</Text>;
}

export function Action({
  label, onPress, icon, secondary = false, disabled = false, style,
}: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {icon && <Icon name={icon} size={18} />}
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function BackLink({ href, children }: { href: Href; children: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={styles.back}>
        <Icon name="left" color={colors.burnt} size={17} />
        <Text style={styles.backText}>{children}</Text>
      </Pressable>
    </Link>
  );
}

const progressLabels = {
  puntos: ['punto completado', 'puntos completados'],
  sesiones: ['sesión completada', 'sesiones completadas'],
  ejercicios: ['ejercicio revisado', 'ejercicios revisados'],
  actividades: ['actividad completada', 'actividades completadas'],
} as const;

export function ProgressCard({
  label, value, total, done, unit = 'sesiones',
}: { label: string; value: number; total: number; done: number; unit?: keyof typeof progressLabels }) {
  const countLabel = progressLabels[unit][total === 1 ? 0 : 1];
  return (
    <View style={styles.progressCard}>
      <Text style={styles.progressLabel}>{label}</Text>
      <Text style={styles.progressValue}>{value}%</Text>
      <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} style={styles.track}>
        <View style={[styles.filled, { width: `${value}%` }]} />
      </View>
      <Text style={styles.description}>{done} de {total} {countLabel}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  pageTitle: { gap: 7 },
  title: { color: colors.ink, fontSize: 37, lineHeight: 41, fontWeight: '800', letterSpacing: -1.7 },
  sectionTitle: { color: colors.ink, fontSize: 23, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  description: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  eyebrow: { color: colors.burnt, fontSize: 12, lineHeight: 17, fontWeight: '700', letterSpacing: 0.8 },
  label: { color: colors.coffee, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  button: {
    backgroundColor: colors.orange, minHeight: 48, alignSelf: 'flex-start', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 11, paddingHorizontal: 16, paddingVertical: 10,
  },
  secondary: { backgroundColor: colors.sand },
  pressed: { opacity: 0.73 },
  disabled: { opacity: 0.48 },
  buttonText: { color: colors.coffee, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, minHeight: 42 },
  backText: { color: colors.burnt, fontSize: 14, fontWeight: '700' },
  progressCard: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 22, gap: 9,
  },
  progressLabel: { color: colors.coffee, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  progressValue: { color: colors.coffee, fontSize: 38, lineHeight: 44, letterSpacing: -1.6, fontWeight: '800' },
  track: { height: 7, borderRadius: 8, backgroundColor: colors.sand, overflow: 'hidden', marginVertical: 2 },
  filled: { height: 7, borderRadius: 8, backgroundColor: colors.burnt },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
});
