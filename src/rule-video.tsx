import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ruleVideos, type RuleVideoAsset } from './rule-videos.generated';
import { Action, colors, Icon, styles } from './ui';

export function ruleVideoTime(id: string) {
  const asset = ruleVideos[id];
  return asset && videoTime(asset.seconds);
}

export type LessonVideoAsset = RuleVideoAsset;

export function videoTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function RuleVideo({ id, title, startPlaying = false }: { id: string; title: string; startPlaying?: boolean }) {
  const asset = ruleVideos[id];
  return asset ? <LessonVideo asset={asset} title={title} startPlaying={startPlaying} /> : null;
}

export function LessonVideo({ asset, title, startPlaying = false, aspectRatio = 16 / 9 }: {
  asset: LessonVideoAsset; title: string; startPlaying?: boolean; aspectRatio?: number;
}) {
  const [opened, setOpened] = useState(startPlaying);

  return (
    <View style={video.frame}>
      {opened ? (
        <Player asset={asset} aspectRatio={aspectRatio} onClose={() => setOpened(false)} />
      ) : (
        <Pressable
          accessibilityRole="button" accessibilityLabel={`Reproducir video: ${title}`}
          onPress={() => setOpened(true)}
          style={({ pressed }) => [video.screen, { aspectRatio }, pressed && styles.pressed]}
        >
          <Image source={asset.poster} resizeMode="cover" style={video.poster} aria-hidden />
          <View style={video.play}><Icon name="play" size={27} /></View>
          <Text style={video.runtime}>{videoTime(asset.seconds)}</Text>
        </Pressable>
      )}
    </View>
  );
}

function Player({ asset, aspectRatio, onClose }: { asset: LessonVideoAsset; aspectRatio: number; onClose: () => void }) {
  const player = useVideoPlayer(asset.source);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  useEffect(() => { player.play(); }, [player]);
  if (status === 'error') {
    return (
      <View style={[video.screen, { aspectRatio }, video.error]}>
        <Text accessibilityRole="alert" style={video.errorText}>No se pudo reproducir el video.</Text>
        <Action label="Volver a intentar" onPress={onClose} secondary />
      </View>
    );
  }
  return (
    <View style={[video.screen, { aspectRatio }]}>
      <VideoView
        player={player} style={video.player} contentFit="contain"
        nativeControls fullscreenOptions={{ enable: true }} surfaceType="textureView"
      />
    </View>
  );
}

const video = StyleSheet.create({
  frame: { borderRadius: 18, overflow: 'hidden', backgroundColor: colors.coffee },
  screen: {
    width: '100%', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', backgroundColor: colors.coffee,
  },
  poster: { position: 'absolute', width: '100%', height: '100%' },
  player: { width: '100%', height: '100%' },
  play: {
    alignItems: 'center', justifyContent: 'center', width: 58, height: 58,
    borderRadius: 29, backgroundColor: colors.orange,
  },
  runtime: {
    position: 'absolute', right: 9, bottom: 9, color: '#FFF5E8', fontSize: 12, fontWeight: '700',
    backgroundColor: colors.coffee, borderRadius: 6, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 4,
  },
  error: { gap: 12, padding: 16 },
  errorText: { color: '#FFF5E8', fontSize: 14 },
});
