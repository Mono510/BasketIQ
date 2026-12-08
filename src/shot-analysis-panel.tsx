import { Text, View } from 'react-native';
import { styles } from './ui';

export function ShotAnalysisPanel() {
  return (
    <View style={styles.card}>
      <Text style={styles.description}>Abre BasketIQ en el navegador para cargar y analizar un video.</Text>
    </View>
  );
}
