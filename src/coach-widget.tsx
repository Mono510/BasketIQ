import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoachConversation, useCoachConversation } from './coach-conversation';
import { coachName } from './coach-guide';
import { specialistCoaches, type CoachSpecialty } from './coach-specialists';
import { learningItems, levelsForModule, modules } from './content';
import mentalCoach from './mental-coach.json';
import { useProgress } from './progress';
import { colors, Icon, styles } from './ui';

const portrait = require('../assets/coach-vega.png');
const mentalPortrait = require('../assets/coach-vale.png');
const OpenCoachContext = createContext(() => {});
const tactics = learningItems.filter(item => item.module === 'tactica');
const tacticalLevels = levelsForModule(modules.find(module => module.id === 'tactica')!);

export function useOpenCoach() {
  return useContext(OpenCoachContext);
}

export function CoachWidget({ children, onScrollToTop }: { children: ReactNode; onScrollToTop: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { nivel, guia } = useGlobalSearchParams<{ nivel?: string; guia?: string }>();
  const { completed } = useProgress();
  const [open, setOpen] = useState(false);
  const jugada = /^\/(?:sesiones|jugadas)\/([^/]+)$/.exec(pathname)?.[1];
  const session = pathname.startsWith('/sesiones/') ? learningItems.find(item => item.id === jugada) : undefined;
  const defaultLevel = tacticalLevels.find(level => tactics.some(item => item.level === level.id && !completed.has(item.id)));
  const inTacticalModule = pathname === '/modulos/tactica';
  const tactical = inTacticalModule || pathname === '/crea-tus-jugadas' || pathname === '/jugadas'
    || pathname.startsWith('/jugadas/') || tactics.some(item => item.id === jugada);
  const inPsychologyModule = pathname === '/modulos/psicologia';
  const psychology = inPsychologyModule || session?.module === 'psicologia';
  const specialty = pathname === '/modulos/tecnica' || pathname === '/analizar-tiro' || session?.module === 'tecnica' ? 'tecnica'
    : pathname === '/modulos/gimnasio' || session?.module === 'gimnasio' ? 'gimnasio' : undefined;
  const specialist = specialty ? specialistCoaches[specialty] : undefined;
  const enabled = pathname !== '/coach';
  const launcherLabel = psychology ? `Abrir chat con ${mentalCoach.name}`
    : tactical ? `Abrir la guía de ${coachName}` : `Abrir chat con ${specialist?.name ?? coachName}`;

  function openCoach() {
    if (inPsychologyModule) {
      router.setParams({ guia: 'abierta' });
      onScrollToTop();
    } else if (psychology) {
      router.push({ pathname: '/modulos/[id]', params: { id: 'psicologia', guia: 'abierta' } });
    } else {
      setOpen(true);
    }
  }

  function close() {
    Keyboard.dismiss();
    setOpen(false);
  }

  return (
    <OpenCoachContext.Provider value={openCoach}>
      <View style={widget.body}>
        {children}
        {enabled && (
          <Pressable accessibilityRole="button" accessibilityLabel={launcherLabel}
            aria-haspopup={psychology ? undefined : 'dialog'} aria-expanded={inPsychologyModule ? guia === 'abierta' : psychology ? undefined : open}
            onPress={openCoach}
            style={({ pressed }) => [widget.launcher, pressed && styles.pressed]}>
            <View style={widget.avatar}>
              <Image source={psychology ? mentalPortrait : specialist?.portrait ?? portrait} resizeMode="contain" style={widget.image} aria-hidden />
            </View>
            <View style={widget.badge} aria-hidden>
              <Icon name={specialty ?? 'psicologia'} size={15} color={colors.surface} />
            </View>
          </Pressable>
        )}
      </View>
      <CoachDialog key={specialty ?? (tactical ? 'tactica' : 'general')} visible={enabled && !psychology && open} onClose={close}
        jugada={jugada} nivel={inTacticalModule ? nivel ?? defaultLevel?.id ?? 'basico' : undefined} tactical={tactical} specialty={specialty} />
    </OpenCoachContext.Provider>
  );
}

function CoachDialog({ visible, onClose, jugada, nivel, tactical, specialty }: {
  visible: boolean; onClose: () => void; jugada?: string; nivel?: string; tactical: boolean; specialty?: CoachSpecialty;
}) {
  const insets = useSafeAreaInsets();
  const chat = useCoachConversation({ jugada, nivel, tactical, specialty });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={[widget.overlay, {
        paddingTop: insets.top + 12, paddingBottom: insets.bottom + 14,
        paddingLeft: Math.max(12, insets.left + 6), paddingRight: Math.max(14, insets.right + 6),
      }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessible={false} focusable={false} onPress={onClose} style={widget.backdrop} />
        <View accessibilityViewIsModal style={widget.panel}>
          <CoachConversation chat={chat} onClose={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const widget = StyleSheet.create({
  body: { flex: 1 },
  launcher: {
    position: 'absolute', right: 16, bottom: 14, width: 62, height: 62, borderRadius: 31,
    backgroundColor: colors.orange, padding: 3, boxShadow: '0px 4px 15px rgba(43, 28, 21, 0.30)',
  },
  avatar: { flex: 1, borderRadius: 30, overflow: 'hidden', backgroundColor: colors.sand },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute', bottom: -1, right: -1, width: 24, height: 24, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.surface, backgroundColor: colors.burnt,
    alignItems: 'center', justifyContent: 'center',
  },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(31, 25, 22, 0.24)' },
  panel: {
    width: '100%', maxWidth: 420, maxHeight: '100%', flexShrink: 1, borderRadius: 20,
    boxShadow: '0px 10px 34px rgba(43, 28, 21, 0.24)',
  },
});
