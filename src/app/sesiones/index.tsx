import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RuleThemeCard } from '../../catalog';
import { levelsForModule, modules, ruleThemes } from '../../content';
import { Icon, PageTitle, SectionTitle, styles } from '../../ui';

const rulesModule = modules.find(module => module.id === 'reglas')!;

export default function SessionsScreen() {
  return (
    <View style={{ gap: 14, width: '100%', maxWidth: 670 }}>
      <PageTitle title="Sesiones" description="Abre una práctica o repasa una que ya completaste." />
      {levelsForModule(rulesModule).map(level => (
        <View key={level.id} style={{ gap: 9 }}>
          <SectionTitle>Reglas y bases · {level.name}</SectionTitle>
          {ruleThemes.filter(theme => theme.level === level.id)
            .map((theme, index) => <RuleThemeCard key={theme.id} theme={theme} number={index + 1} />)}
        </View>
      ))}
      <SectionTitle>Otras rutas</SectionTitle>
      {modules.filter(module => module.id !== 'reglas').map(module => (
        <Link key={module.id} href={`/modulos/${module.id}`} asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.button, styles.secondary])}>
            <Icon name={module.id} size={18} />
            <Text style={styles.buttonText}>{module.name}</Text>
            <Icon name="right" size={16} />
          </Pressable>
        </Link>
      ))}
    </View>
  );
}
