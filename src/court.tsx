import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Action, colors, styles } from './ui';

export function HeroCourt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 310 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <G fill="none" stroke="#C08259" strokeWidth={1.2}>
        <Rect x={27} y={23} width={256} height={252} rx={2} opacity={0.52} />
        <Path d="M104 23v99h102V23 M118 122a37 37 0 0 0 74 0 M60 23v50a95 95 0 0 0 190 0V23 M116 275a39 39 0 0 1 78 0" opacity={0.52} />
        <Path d="M137 46h36 M155 48v6" opacity={0.67} />
        <Circle cx={155} cy={63} r={9} opacity={0.67} />
        <Path d="M67 226c10-35 25-55 58-77s55-31 64-60" stroke="#FF9D61" strokeWidth={2.2} strokeDasharray="5 7" opacity={0.9} />
      </G>
      <Circle cx={64} cy={228} r={14} fill="#F48A55" />
      <Circle cx={193} cy={88} r={15} fill="#F48A55" opacity={0.23} />
      <Circle cx={193} cy={88} r={6} fill="#FFB37B" />
      <Circle cx={231} cy={176} r={10} fill="#E9BF9D" opacity={0.55} />
      <Circle cx={64} cy={228} r={4} fill="#2B1C15" />
    </Svg>
  );
}

const tacticalPhases = [
  { name: 'Posición', note: 'A1 tiene el balón. A2 se ofrece en el ala derecha.' },
  { name: 'Pase', note: 'A1 pasa a A2 para desplazar la defensa.' },
  { name: 'Corte', note: 'A1 se mueve hacia el aro y D1 queda atrás. Mira el espacio que se abre.' },
  { name: 'Recepción', note: 'A2 devuelve el balón a A1 cuando la línea de pase está libre.' },
];

type Point = [number, number];
const a1: Point[] = [[164, 158], [164, 158], [177, 89], [177, 62]];
const d1: Point[] = [[159, 140], [161, 140], [168, 124], [172, 111]];
const ball: Point[] = [[174, 150], [266, 111], [266, 111], [187, 66]];

function at(points: Point[], time: number): Point {
  const first = Math.floor(time);
  const start = points[first];
  const end = points[Math.min(first + 1, points.length - 1)];
  const t = time - first;
  return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
}

function Marker({ label, x, y, defense = false }: { label: string; x: number; y: number; defense?: boolean }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={12} fill={defense ? '#FFF7E8' : colors.coffee} stroke={colors.coffee} strokeWidth={defense ? 1.4 : 0} />
      <SvgText x={x} y={y + 3.5} fill={defense ? colors.coffee : '#FFF7E8'} fontSize={9} fontWeight="700" textAnchor="middle">{label}</SvgText>
    </G>
  );
}

function TacticsDiagram({ time }: { time: number }) {
  const [ax, ay] = at(a1, time);
  const [dx, dy] = at(d1, time);
  const [bx, by] = at(ball, time);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 220" role="img" accessibilityLabel={tacticalPhases[Math.floor(time)].note}>
      <Rect width={360} height={220} fill={colors.wood} />
      <G stroke="#FFF8EB" strokeWidth={2} fill="none">
        <Rect x={13} y={13} width={334} height={194} />
        <Path d="M134 13v79h92V13 M146 92a34 34 0 0 0 68 0 M66 13v30a114 114 0 0 0 228 0V13 M156 207a24 24 0 0 1 48 0 M166 28h28 M180 29v6" />
        <Circle cx={180} cy={42} r={7} />
      </G>
      {time >= 1 && <Path d="M164 158Q193 119 177 66" fill="none" stroke={colors.burnt} strokeWidth={2} strokeDasharray="5 5" />}
      <Marker label="A1" x={ax} y={ay} />
      <Marker label="D1" x={dx} y={dy} defense />
      <Marker label="A2" x={256} y={116} />
      <Marker label="D2" x={235} y={101} defense />
      <Marker label="A3" x={82} y={118} />
      <Marker label="D3" x={104} y={96} defense />
      <Marker label="A4" x={53} y={45} />
      <Marker label="D4" x={75} y={54} defense />
      <Marker label="A5" x={309} y={52} />
      <Marker label="D5" x={282} y={67} defense />
      <Circle cx={bx} cy={by} r={5.5} fill="#F48A55" stroke={colors.coffee} strokeWidth={1.3} />
    </Svg>
  );
}

export function TacticsScene() {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = useRef(false);
  const end = 3;

  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) reduced.current = value; }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { reduced.current = value; });
    return () => { live = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let nextFrame = 0;
    let start: number | undefined;
    function step(timestamp: number) {
      start ??= timestamp;
      const next = Math.min(end, (timestamp - start) / 950);
      setTime(next);
      if (next === end) setPlaying(false);
      else nextFrame = requestAnimationFrame(step);
    }
    nextFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(nextFrame);
  }, [playing, end]);

  function play() {
    if (reduced.current) {
      setTime(end);
      return;
    }
    setTime(0);
    setPlaying(true);
  }

  return (
    <View style={styles.card}>
      <View style={scene.canvas}>
        <TacticsDiagram time={time} />
      </View>
      <View style={scene.controls}>
        <Action
          label={playing ? 'Reproduciendo…' : time === end ? 'Ver de nuevo' : 'Reproducir'}
          icon="play" onPress={play} disabled={playing}
        />
        <Action label="Ver imagen clave" onPress={() => { setPlaying(false); setTime(2); }} secondary />
      </View>
      <Text style={[styles.description, scene.caption]} accessibilityLiveRegion="polite">
        {tacticalPhases[Math.floor(time)].note}
      </Text>
    </View>
  );
}

const scene = StyleSheet.create({
  canvas: { width: '100%', aspectRatio: 360 / 220, maxHeight: 350, overflow: 'hidden', borderRadius: 13, backgroundColor: colors.wood },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  caption: { marginTop: 10 },
});
