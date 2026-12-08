import { View } from 'react-native';
import { ModuleCards } from '../../catalog';
import { PageTitle } from '../../ui';

export default function ModulesScreen() {
  return (
    <View style={{ gap: 20 }}>
      <PageTitle title="Módulos" description="Cada módulo tiene su propia ruta de Básico a Avanzado." />
      <ModuleCards />
    </View>
  );
}
