import { useRef, useState } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';
import { askGemini, coachHasServer, GeminiRequestError, type GeminiReply, type HistoryTurn } from './coach-api';
import mentalCoach from './mental-coach.json';
import { MentalCoachSpeaker, mentalCoachPortraits } from './mental-coach-portraits';
import { Action, colors, styles } from './ui';

type Exchange = { message: string; reply: GeminiReply };

function responseErrorMessage(error: unknown) {
  if (error instanceof GeminiRequestError) {
    if (error.status === 429) return 'Se alcanzó temporalmente el límite de consultas. Tu mensaje sigue aquí.';
    if (error.status === 503) return 'El servidor necesita una clave de Gemini. Tu mensaje sigue aquí.';
    if (error.status === 502) return 'Gemini no respondió. Puedes reenviar tu mensaje o usar una práctica de cancha.';
  }
  return 'No se pudo completar el envío. Tu mensaje sigue aquí para volver a intentarlo.';
}

export function MentalConversation({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const [draft, setDraft] = useState('');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const busy = useRef(false);
  const lastReply = exchanges.at(-1)?.reply;
  const pose = pending ? 'piensa' : draft.trim() ? 'escucha' : lastReply ? lastReply.pose ?? 'explica' : 'saluda';

  async function send() {
    const message = draft.trim();
    if (!message || busy.current || !coachHasServer) return;
    const history = exchanges.slice(-6).flatMap<HistoryTurn>(exchange => [
      { role: 'user', text: exchange.message },
      { role: 'coach', text: exchange.reply.text.slice(0, 850) },
    ]);
    busy.current = true;
    setErrorMessage('');
    setPending(true);
    try {
      const reply = await askGemini({ message, history, profile: 'psicologia-chat' });
      setExchanges(previous => [...previous, { message, reply }]);
      setDraft('');
    } catch (error) {
      setErrorMessage(responseErrorMessage(error));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function reset() {
    setDraft('');
    setExchanges([]);
    setErrorMessage('');
  }

  return (
    <View style={[styles.card, mental.card]}>
      <View style={mental.hero}>
        <View style={mental.heroCopy}>
          <Text style={mental.role}>{mentalCoach.role}</Text>
          <Text accessibilityRole="header" style={mental.name}>{mentalCoach.name}</Text>
        </View>
        <Image source={mentalCoachPortraits[pose]} resizeMode="contain" style={mental.portrait} aria-hidden />
      </View>
      {!open ? (
        <>
          <Text style={styles.description}>Practica cómo volver después de un error, jugar bajo presión o conversar sobre tu rol en el equipo.</Text>
          <Action label="Abrir conversación" onPress={onOpen} />
        </>
      ) : (
        <>
          <Text style={styles.description}>Prueba con un caso ficticio y evita datos personales. Los mensajes recientes se envían a Gemini para continuar la conversación.</Text>
          <View accessibilityLiveRegion="polite" style={mental.log}>
            {exchanges.map(({ message, reply }, index) => (
              <View key={index} style={mental.exchange}>
                <Text style={mental.message}>{message}</Text>
                <View style={mental.reply}>
                  <MentalCoachSpeaker pose={reply.pose} />
                  <Text style={styles.description}>{reply.text}</Text>
                </View>
              </View>
            ))}
            {pending && <Text style={styles.description}>{mentalCoach.name} está preparando una respuesta…</Text>}
            {Boolean(errorMessage) && <Text style={styles.description}>{errorMessage}</Text>}
            {!coachHasServer && <Text style={styles.description}>Conecta el servidor de BasketIQ para iniciar la conversación.</Text>}
          </View>
          <TextInput
            accessibilityLabel="Tu situación de cancha" placeholder="Ejemplo: después de fallar, dejo de pedir el balón."
            placeholderTextColor={colors.subtle} value={draft} onChangeText={setDraft} editable={!pending}
            maxLength={500} multiline style={mental.input}
          />
          <View style={mental.actions}>
            <Action label="Enviar mensaje" onPress={() => void send()} disabled={pending || !coachHasServer || !draft.trim()} />
            <Action label="Nueva conversación" onPress={reset} secondary disabled={pending || (!exchanges.length && !draft)} />
          </View>
        </>
      )}
    </View>
  );
}

const mental = StyleSheet.create({
  card: { gap: 10 },
  hero: {
    minHeight: 109, paddingLeft: 14, borderRadius: 13, overflow: 'hidden', backgroundColor: '#452638',
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  heroCopy: { flex: 1, gap: 3, paddingVertical: 10 },
  role: { color: '#F6D5C3', fontSize: 13, lineHeight: 17, fontWeight: '600' },
  name: { color: '#FFF6EE', fontSize: 26, lineHeight: 30, fontWeight: '800' },
  portrait: { width: 106, height: 106, alignSelf: 'flex-end' },
  log: { gap: 9 },
  exchange: { gap: 6 },
  message: {
    alignSelf: 'flex-end', maxWidth: '90%', borderRadius: 12, backgroundColor: colors.coffee,
    color: colors.surface, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, lineHeight: 21,
  },
  reply: { gap: 4, backgroundColor: colors.sand, borderRadius: 12, padding: 12 },
  input: {
    minHeight: 64, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12,
    textAlignVertical: 'top', backgroundColor: colors.canvas, fontSize: 16, color: colors.coffee,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
