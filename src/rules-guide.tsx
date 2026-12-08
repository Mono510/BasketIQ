import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Action, styles } from './ui';

const guide = require('../assets/basketiq-reglas-y-bases.pdf');
const filename = 'BasketIQ-Reglas-y-bases.pdf';

async function downloadGuide() {
  if (Platform.OS === 'web') {
    const link = document.createElement('a');
    link.href = Asset.fromModule(guide).uri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  if (!await Sharing.isAvailableAsync()) throw new Error('El dispositivo no ofrece opciones para guardar archivos.');
  const asset = await Asset.fromModule(guide).downloadAsync();
  if (!asset.localUri) throw new Error('No se encontró el archivo local de la guía.');
  const destination = new File(Paths.cache, filename);
  await new File(asset.localUri).copy(destination, { overwrite: true });
  await Sharing.shareAsync(destination.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Guardar la guía de BasketIQ' });
}

export function RulesGuideButton() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function openGuide() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(false);
    try {
      await downloadGuide();
    } catch {
      setError(true);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 6 }}>
      <Action label={busy ? 'Preparando PDF…' : 'Descargar reglas y bases (PDF)'} icon="download" disabled={busy} onPress={openGuide} />
      {error && <Text accessibilityRole="alert" style={styles.description}>No se pudo abrir la guía. Intenta descargarla de nuevo.</Text>}
    </View>
  );
}
