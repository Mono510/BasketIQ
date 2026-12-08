import { Link, Slot, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CoachWidget } from '../coach-widget';
import { ProgressProvider, useProgress } from '../progress';
import { ScrollToScreenTop } from '../screen-scroll';
import { colors, Icon, Mark, type IconName } from '../ui';

const tabs: { name: string; href: '/' | '/modulos' | '/sesiones'; icon: IconName }[] = [
  { name: 'Inicio', href: '/', icon: 'inicio' },
  { name: 'Módulos', href: '/modulos', icon: 'modulos' },
  { name: 'Sesiones', href: '/sesiones', icon: 'sesiones' },
];

function Navigation({ bottom, pathname }: { bottom: boolean; pathname: string }) {
  return (
    <View style={bottom ? layout.mobileTabs : layout.tabs}>
      {tabs.map(tab => {
        const active = pathname === tab.href || (tab.href !== '/' && pathname.startsWith(tab.href + '/'));
        return (
          <Link href={tab.href} asChild key={tab.href}>
            <Pressable
              accessibilityRole="link" accessibilityState={{ selected: active }}
              style={StyleSheet.flatten([layout.tab, bottom && layout.mobileTab, active && layout.activeTab])}
            >
              <Icon name={tab.icon} size={18} color={active ? colors.burnt : colors.muted} />
              <Text style={[layout.tabLabel, active && layout.activeLabel]}>{tab.name}</Text>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

function AppShell() {
  const pathname = usePathname();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { width } = useWindowDimensions();
  const mobile = width < 680;
  const { ready, storageError } = useProgress();

  const scrollToTop = useCallback(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);

  useEffect(() => { scrollToTop(); }, [pathname, scrollToTop]);

  return (
    <SafeAreaView style={layout.shell}>
      <StatusBar style="dark" />
      <View style={layout.header}>
        <View style={layout.headerContent}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="BasketIQ, volver a Inicio" style={layout.brand}>
              <Mark />
              <Text style={layout.wordmark}>Basket<Text style={layout.wordmarkAccent}>IQ</Text></Text>
            </Pressable>
          </Link>
          {!mobile && <Navigation bottom={false} pathname={pathname} />}
        </View>
      </View>
      <CoachWidget onScrollToTop={scrollToTop}>
        <ScrollView ref={scroll} style={layout.scroll} contentContainerStyle={layout.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[layout.main, mobile && layout.mobileMain, pathname !== '/coach' && layout.coachSpace]}>
            {!ready && <ActivityIndicator size="large" color={colors.burnt} accessibilityLabel="Cargando avance" />}
            {storageError && <Text accessibilityRole="alert" style={layout.notice}>No se pudo acceder al avance guardado en este dispositivo.</Text>}
            <ScrollToScreenTop.Provider value={scrollToTop}>
              <View style={ready ? undefined : layout.loading}><Slot /></View>
            </ScrollToScreenTop.Provider>
          </View>
        </ScrollView>
      </CoachWidget>
      {mobile && <Navigation bottom pathname={pathname} />}
    </SafeAreaView>
  );
}

export default function RootLayout() {
  return <SafeAreaProvider><ProgressProvider><AppShell /></ProgressProvider></SafeAreaProvider>;
}

const layout = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.canvas },
  header: { backgroundColor: colors.canvas, borderBottomWidth: 1, borderColor: colors.border },
  headerContent: {
    paddingHorizontal: 21, alignSelf: 'center', maxWidth: 1120, width: '100%', minHeight: 68,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  wordmark: { color: colors.coffee, fontSize: 25, fontWeight: '800', letterSpacing: -1.1 },
  wordmarkAccent: { color: colors.burnt },
  tabs: { flexDirection: 'row', gap: 5 },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 42, paddingHorizontal: 11, borderRadius: 10 },
  activeTab: { backgroundColor: colors.sand },
  tabLabel: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  activeLabel: { color: colors.burnt },
  mobileTabs: { flexDirection: 'row', gap: 5, borderTopWidth: 1, borderColor: colors.border, padding: 8, backgroundColor: colors.surface },
  mobileTab: { flex: 1, minHeight: 52, flexDirection: 'column', gap: 3, paddingHorizontal: 3 },
  scroll: { flex: 1 },
  scrollContent: { alignItems: 'center' },
  main: { width: '100%', maxWidth: 1120, paddingHorizontal: 21, paddingTop: 32, paddingBottom: 40, gap: 14 },
  mobileMain: { paddingHorizontal: 16, paddingTop: 23, paddingBottom: 26 },
  coachSpace: { paddingBottom: 92 },
  loading: { display: 'none' },
  notice: { color: colors.burnt, fontSize: 14 },
});
