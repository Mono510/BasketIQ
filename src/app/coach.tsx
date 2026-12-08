import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { CoachConversation, useCoachConversation } from '../coach-conversation';
import { BackLink } from '../ui';

export default function CoachScreen() {
  const { jugada, nivel, origen } = useLocalSearchParams<{ jugada?: string; nivel?: string; origen?: string }>();
  const level = nivel === 'basico' || nivel === 'intermedio' || nivel === 'avanzado' ? nivel : undefined;
  const chat = useCoachConversation({ jugada, nivel: level, tactical: Boolean(level) });

  return (
    <View style={{ gap: 14, width: '100%', maxWidth: 660 }}>
      {chat.film ? (
        <BackLink href={origen === 'biblioteca' ? `/jugadas/${chat.film.id}` : `/sesiones/${chat.film.id}`}>Volver a la jugada</BackLink>
      ) : level && (
        <BackLink href={{ pathname: '/modulos/[id]', params: { id: 'tactica', nivel: level } }}>Volver a Táctica</BackLink>
      )}
      <CoachConversation chat={chat} />
    </View>
  );
}
