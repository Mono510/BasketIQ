import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { RealPlay, ReplayFrame } from './real-plays';
import { Action, colors, styles } from './ui';

type Point = ReplayFrame['ball'];

function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

const wood = '#F4DFCA';
const lines = '#B08769';
const courtScale = 22;
const px = (x: number) => 191 + x * courtScale;
const py = (y: number) => 15 + y * courtScale;
const pos = ([x, y]: Point) => `${px(x)} ${py(y)}`;

export function RealPlayReplay({ play }: { play: RealPlay }) {
  const animation = useMemo(() => {
    let positions: Record<string, Point> = Object.fromEntries(play.players.map(player => [player.id, player.start]));
    return play.frames.map(frame => {
      positions = { ...positions, ...frame.move };
      return { ...frame, positions };
    });
  }, [play]);
  const steps = play.frames.flatMap(frame => frame.step ? [{ at: frame.at, ...frame.step }] : []);
  const duration = animation[animation.length - 1].at;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reduced, setReduced] = useState(false);
  const position = useRef(0);

  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) setReduced(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const from = position.current;
    let started: number | undefined;
    let frame: number;
    function advance(now: number) {
      started ??= now;
      const next = Math.min(duration, from + (now - started) * (slow ? .5 : 1) / 1000);
      position.current = next;
      setTime(next);
      if (next === duration) setPlaying(false);
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, slow]);

  function seek(to: number) {
    setPlaying(false);
    position.current = to;
    setTime(to);
  }

  function toggle() {
    if (playing) setPlaying(false);
    else if (position.current >= duration) { seek(0); setPlaying(true); }
    else setPlaying(true);
  }

  const current = steps.reduce((index, step, next) => time >= step.at ? next : index, 0);
  const step = steps[current];
  const drawnTime = reduced && playing ? step.at : time;
  const nextIndex = animation.findIndex(frame => frame.at > drawnTime);
  const earlier = animation[nextIndex === -1 ? animation.length - 1 : Math.max(0, nextIndex - 1)];
  const later = nextIndex === -1 ? earlier : animation[nextIndex];
  const fraction = earlier === later ? 0 : (drawnTime - earlier.at) / (later.at - earlier.at);
  const ball = mix(earlier.ball, later.ball, fraction);
  const trailStart = steps[current].at;
  const trail = [...animation.filter(frame => frame.at >= trailStart && frame.at <= drawnTime).map(frame => frame.ball), ball];
  const three = play.format === '3x3';
  const depth = three ? 11 : 14.33;
  const halfWidth = three ? 7.5 : 7.62;
  const corner = three ? 6.6 : 6.71;
  const arc = three ? 6.75 : 7.24;
  const arcJoin = 1.575 + Math.sqrt(arc ** 2 - corner ** 2);
  const height = py(depth) + 10;
  const score = time >= duration ? play.finalScore : play.initialScore;
  const focus = play.players.filter(player => step.focus.includes(player.id)).map(player => player.name);

  return (
    <View style={[styles.card, replay.panel]}>
      <View style={replay.score} accessibilityLabel={`${play.teams.attack} ${score} ${play.teams.defense}`}>
        <Text style={replay.team}>{play.teams.attack}</Text>
        <Text style={replay.scoreNumber}>{score}</Text>
        <Text style={replay.team}>{play.teams.defense}</Text>
      </View>
      <View accessible accessibilityLabel={`Pizarra de la jugada. ${step.detail} En foco: ${focus.join(', ')}.`} style={[replay.court, { aspectRatio: 382 / height }]}>
        <Svg width="100%" height="100%" viewBox={`0 0 382 ${height}`} aria-hidden>
          <Rect x={0} y={0} width={382} height={height} fill={colors.sand} />
          <Rect x={px(-halfWidth)} y={py(0)} width={halfWidth * 2 * courtScale} height={depth * courtScale} fill={wood} stroke={lines} strokeWidth={1.6} rx={2} />
          <G fill="none" stroke={lines} strokeWidth={1.2}>
            <Path d={`M${pos([-2.45, 0])}V${py(5.8)}H${px(2.45)}V${py(0)} M${pos([-1.8, 5.8])}a39.6 39.6 0 0 0 79.2 0 M${pos([-.9, 1.2])}h39.6`} />
            <Path d={`M${pos([-corner, 0])}V${py(arcJoin)}a${arc * courtScale} ${arc * courtScale} 0 0 0 ${corner * 2 * courtScale} 0V${py(0)}`} />
            {!three && <Path d={`M${pos([-1.8, depth])}a39.6 39.6 0 0 1 79.2 0`} />}
          </G>
          <Circle cx={px(0)} cy={py(1.575)} r={5} fill="none" stroke={colors.burnt} strokeWidth={1.6} />
          {trail.length > 1 && <Path d={`M${trail.map(pos).join(' L')}`} fill="none" stroke={colors.burnt} strokeWidth={1.8} strokeDasharray="4 4" opacity={.8} />}
          {play.players.map(player => {
            const [x, y] = mix(earlier.positions[player.id], later.positions[player.id], fraction);
            const highlight = step.focus.includes(player.id);
            const attack = player.team === 'attack';
            return (
              <G key={player.id} x={px(x)} y={py(y)}>
                {highlight && <Circle r={15} stroke={colors.burnt} strokeWidth={1.2} fill="none" />}
                <Circle r={11.2} fill={attack ? colors.coffee : colors.surface} stroke={colors.coffee} strokeWidth={1} />
                <SvgText x={0} y={3.6} fill={attack ? colors.surface : colors.coffee} fontSize={9.7} fontWeight="700" textAnchor="middle">{player.id}</SvgText>
              </G>
            );
          })}
          <Circle cx={px(ball[0])} cy={py(ball[1])} r={5} fill={colors.orange} stroke={colors.coffee} strokeWidth={1.15} />
        </Svg>
      </View>
      <View style={replay.legend}>
        <Text style={replay.legendText}>● {play.teams.attack} · ○ {play.teams.defense}</Text>
        <Text style={[replay.legendText, replay.ballNote]}>● Balón</Text>
      </View>
      <View style={replay.controls}>
        <Action label={playing ? 'Pausar' : time >= duration ? 'Repetir jugada' : time > 0 ? 'Continuar' : 'Reproducir jugada'} onPress={toggle} icon={playing ? undefined : 'play'} />
        <Action label={slow ? 'Velocidad 0,5×' : 'Velocidad 1×'} onPress={() => setSlow(value => !value)} secondary />
      </View>
      <View style={replay.steps}>
        {steps.map((item, index) => (
          <Pressable key={item.at} accessibilityRole="button" accessibilityLabel={`Paso ${index + 1}, ${item.title}`}
            onPress={() => seek(item.at)} style={[replay.step, index === current && replay.selected]}>
            <Text style={[replay.stepLabel, index === current && replay.selectedLabel]}>{item.title}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.description} accessibilityLiveRegion="polite">{step.detail}</Text>
    </View>
  );
}

const replay = StyleSheet.create({
  panel: { gap: 12, padding: 12 },
  score: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  team: { flex: 1, textAlign: 'center', color: colors.coffee, fontSize: 13, fontWeight: '700' },
  scoreNumber: { color: colors.ink, fontSize: 23, fontWeight: '800', fontVariant: ['tabular-nums'] },
  court: { width: '100%', maxWidth: 470, alignSelf: 'center', overflow: 'hidden', borderRadius: 13 },
  legend: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  legendText: { color: colors.muted, fontSize: 12 },
  ballNote: { color: colors.burnt, fontWeight: '700' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  step: { flexBasis: 101, flexGrow: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border, borderRadius: 9, minHeight: 43, paddingHorizontal: 8, paddingVertical: 5 },
  selected: { borderColor: colors.burnt, backgroundColor: colors.sand },
  stepLabel: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', fontWeight: '700' },
  selectedLabel: { color: colors.burnt },
});
