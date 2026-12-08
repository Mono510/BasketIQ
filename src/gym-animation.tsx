import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import type { GymExercise } from './gym-content';
import { gymMotions, type ExerciseMotion, type Gear, type Point, type Pose } from './gym-motion';
import { Action, SectionTitle, colors, styles } from './ui';

const ink = '#4E3428';
const outline = '#38261E';
const sand = '#EED6BC';
const background = '#FCF3E8';
const track = '#D9B99C';
const shade = '#B07F61';
const leather = '#5F3927';
const kit = '#BF532E';
const gold = '#F28A4F';

const phaseStops = [0, 0.48, 0.85] as const;

function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function poseAt(frames: readonly Pose[], progress: number): Pose {
  const position = progress * (frames.length - 1);
  const index = Math.min(frames.length - 2, Math.floor(position));
  const fraction = position - index;
  const t = fraction * fraction * (3 - 2 * fraction);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    hip: mix(a.hip, b.hip, t), shoulder: mix(a.shoulder, b.shoulder, t),
    arm: [mix(a.arm[0], b.arm[0], t), mix(a.arm[1], b.arm[1], t)],
    armBack: [mix(a.armBack[0], b.armBack[0], t), mix(a.armBack[1], b.armBack[1], t)],
    leg: [mix(a.leg[0], b.leg[0], t), mix(a.leg[1], b.leg[1], t), mix(a.leg[2], b.leg[2], t)],
    legBack: [mix(a.legBack[0], b.legBack[0], t), mix(a.legBack[1], b.legBack[1], t), mix(a.legBack[2], b.legBack[2], t)],
  };
}

function along(points: readonly Point[], progress: number): Point {
  const position = progress * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(position));
  return mix(points[index], points[index + 1], position - index);
}

const positions = (points: readonly Point[]) => points.map(point => point.join(',')).join(' ');

function Segment({ points, color, width }: { points: readonly Point[]; color: string; width: number }) {
  return <Polyline points={positions(points)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

function Dumbbell({ at }: { at: Point }) {
  return (
    <G>
      <Line x1={at[0] - 12} y1={at[1]} x2={at[0] + 12} y2={at[1]} stroke={outline} strokeWidth={5} />
      <Rect x={at[0] - 15} y={at[1] - 8} width={7} height={16} rx={2} fill={ink} />
      <Rect x={at[0] + 8} y={at[1] - 8} width={7} height={16} rx={2} fill={ink} />
    </G>
  );
}

function Cone({ x, y }: { x: number; y: number }) {
  return <Polygon points={positions([[x, y - 15], [x - 8, y], [x + 8, y]])} fill={kit} stroke={outline} strokeWidth={1} />;
}

function Equipment({ gear, pose, progress }: { gear: Gear; pose: Pose; progress: number }) {
  const wrist = pose.arm[1];
  const [hipX, hipY] = pose.hip;
  const [sx, sy] = pose.shoulder;
  switch (gear.kind) {
    case 'platform':
      return (
        <G>
          <Rect x={gear.x + 6} y={gear.y + 9} width={gear.width - 12} height={275 - gear.y - 9} rx={3} fill="#9E7257" />
          <Rect x={gear.x} y={gear.y} width={gear.width} height={10} rx={3} fill={ink} />
        </G>
      );
    case 'bench':
      return (
        <G>
          <Rect x={gear.x + 7} y={gear.y + 9} width={7} height={275 - gear.y - 9} rx={2} fill={shade} />
          <Rect x={gear.x + gear.width - 14} y={gear.y + 9} width={7} height={275 - gear.y - 9} rx={2} fill={shade} />
          <Rect x={gear.x} y={gear.y} width={gear.width} height={10} rx={3} fill={ink} />
        </G>
      );
    case 'anchor':
      return <Circle cx={gear.x} cy={gear.y} r={8} stroke={ink} strokeWidth={3} fill={shade} />;
    case 'wall':
      return <Rect x={gear.x} y={gear.y} width={13} height={275 - gear.y} rx={2} fill={track} stroke={shade} strokeWidth={1} />;
    case 'pullup':
      return <Segment points={[[gear.x - 83, 275], [gear.x - 83, gear.y], [gear.x + 83, gear.y], [gear.x + 83, 275]]} color={ink} width={5} />;
    case 'goblet': {
      const middle = mix(wrist, pose.armBack[1], 0.5);
      return <Dumbbell at={middle} />;
    }
    case 'dumbbells':
      return <G><Dumbbell at={pose.armBack[1]} /><Dumbbell at={wrist} /></G>;
    case 'single':
      return <Dumbbell at={wrist} />;
    case 'barbell':
    case 'hipbar': {
      const x = gear.kind === 'barbell' ? sx + 13 : hipX + 4;
      const y = gear.kind === 'barbell' ? sy + 7 : hipY - 6;
      return (
        <G>
          <Line x1={x - 20} y1={y} x2={x + 25} y2={y} stroke={outline} strokeWidth={4} />
          <Circle cx={x + 2} cy={y} r={11} fill={ink} stroke={shade} strokeWidth={2} />
        </G>
      );
    }
    case 'trapbar': {
      const [x, y] = wrist;
      return (
        <G>
          <Segment points={[[x - 45, y + 7], [x - 27, y - 5], [x + 28, y - 5], [x + 45, y + 7], [x + 28, y + 15], [x - 27, y + 15], [x - 45, y + 7]]} color={ink} width={4} />
          <Circle cx={x - 47} cy={y + 7} r={15} fill={ink} stroke={outline} strokeWidth={2} />
          <Circle cx={x + 47} cy={y + 7} r={15} fill={ink} stroke={outline} strokeWidth={2} />
        </G>
      );
    }
    case 'cable':
    case 'band': {
      const anchor = gear.kind === 'cable' ? [396, 174] as const : [108, 127] as const;
      const point = mix(wrist, pose.armBack[1], 0.5);
      return <Segment points={[anchor, point]} color={gear.kind === 'band' ? kit : ink} width={gear.kind === 'band' ? 3 : 2} />;
    }
    case 'landmine':
      return <Segment points={[[448, 272], wrist]} color={ink} width={5} />;
    case 'medball': {
      const right = mix(wrist, pose.armBack[1], 0.5);
      const flight = Math.max(0, (progress - 0.52) / 0.48);
      const at = mix(right, [434, 161], flight);
      return <Circle cx={at[0]} cy={at[1]} r={11} fill={gold} stroke={leather} strokeWidth={2} />;
    }
    case 'sled':
      return (
        <G>
          <Segment points={[[hipX - 9, hipY + 4], [hipX - 77, 258]]} color={ink} width={2} />
          <Segment points={[[hipX - 107, 260], [hipX - 101, 271], [hipX - 60, 271], [hipX - 54, 262]]} color={ink} width={5} />
          <Rect x={hipX - 100} y={252} width={35} height={14} rx={3} fill={shade} />
        </G>
      );
    case 'cones':
      return <G><Cone x={66} y={275} /><Cone x={436} y={275} /></G>;
  }
}

const backGear = new Set<Gear['kind']>(['platform', 'bench', 'wall', 'anchor', 'pullup', 'sled', 'cones', 'cable', 'band']);

function Figure({ pose, front }: { pose: Pose; front: boolean }) {
  const vector: Point = [pose.shoulder[0] - pose.hip[0], pose.shoulder[1] - pose.hip[1]];
  const length = Math.hypot(...vector) || 1;
  const direction: Point = [vector[0] / length, vector[1] / length];
  const normal: Point = [-direction[1], direction[0]];
  const shifted = (point: Point, offset: number): Point => [point[0] + normal[0] * offset, point[1] + normal[1] * offset];
  const hipNear = shifted(pose.hip, front ? -10 : 4);
  const hipBack = shifted(pose.hip, front ? 10 : -4);
  const shoulderNear = shifted(pose.shoulder, front ? -15 : 6);
  const shoulderBack = shifted(pose.shoulder, front ? 15 : -6);
  const head: Point = [pose.shoulder[0] + 24 * direction[0], pose.shoulder[1] + 24 * direction[1]];

  return (
    <G>
      <Segment points={[hipBack, ...pose.legBack.slice(0, 2)]} color={shade} width={12} />
      <Segment points={pose.legBack.slice(1)} color={leather} width={7} />
      <Segment points={[shoulderBack, ...pose.armBack]} color={shade} width={9} />
      <Segment points={[hipNear, ...pose.leg.slice(0, 2)]} color={outline} width={14} />
      <Segment points={pose.leg.slice(1)} color={outline} width={8} />
      <Polygon points={positions([shifted(pose.shoulder, -17), shifted(pose.shoulder, 17),
        shifted(pose.hip, 13), shifted(pose.hip, -13)])} fill={kit} stroke={outline} strokeWidth={2} strokeLinejoin="round" />
      <Segment points={[shoulderNear, ...pose.arm]} color="#98684B" width={10} />
      <Circle cx={pose.arm[1][0]} cy={pose.arm[1][1]} r={5} fill="#98684B" />
      <Segment points={[pose.shoulder, head]} color="#98684B" width={8} />
      <Circle cx={head[0]} cy={head[1]} r={15} fill="#BC8B67" stroke={outline} strokeWidth={2} />
      <Path d={`M${head[0] - 13} ${head[1] - 6} Q${head[0]} ${head[1] - 21} ${head[0] + 12} ${head[1] - 7}`} fill="none" stroke={outline} strokeWidth={5} strokeLinecap="round" />
      {!front && <Circle cx={head[0] + 7} cy={head[1] - 2} r={1.6} fill={ink} />}
    </G>
  );
}

function Floor() {
  return (
    <G>
      <Rect width={500} height={310} fill={background} />
      <Rect x={26} y={48} width={448} height={224} fill="#F3E0CD" rx={13} />
      <Path d="M26 257H474 M26 238H474 M26 219H474" stroke="#E6C9AE" strokeWidth={1} fill="none" />
      <Rect x={26} y={275} width={448} height={14} rx={2} fill={sand} />
      <Line x1={26} y1={275} x2={474} y2={275} stroke={shade} strokeWidth={2} />
    </G>
  );
}

function Field({ motion, progress }: { motion: Extract<ExerciseMotion, { kind: 'cancha' }>; progress: number }) {
  const player = along(motion.path, progress);
  const opponent = motion.partner && along(motion.partner, progress);
  return (
    <G>
      <Rect width={500} height={310} fill={background} />
      <Rect x={25} y={28} width={450} height={249} rx={12} fill={sand} stroke={shade} strokeWidth={2} />
      <Circle cx={250} cy={151} r={55} fill="none" stroke={track} strokeWidth={2} />
      <Line x1={25} y1={151} x2={475} y2={151} stroke={track} strokeWidth={2} />
      <Polyline points={positions(motion.path)} fill="none" stroke={kit} strokeWidth={3} strokeDasharray="6 7" strokeLinecap="round" />
      {motion.partner && <Polyline points={positions(motion.partner)} fill="none" stroke={shade} strokeWidth={2} strokeDasharray="4 7" />}
      {motion.partner ? <G><Cone x={112} y={214} /><Cone x={399} y={214} /></G> : <Cone x={280} y={218} />}
      {opponent && <Circle cx={opponent[0]} cy={opponent[1]} r={13} fill={background} stroke={ink} strokeWidth={2} />}
      <Circle cx={player[0]} cy={player[1]} r={14} fill={kit} stroke={outline} strokeWidth={2} />
      <Circle cx={player[0]} cy={player[1]} r={4} fill={background} />
    </G>
  );
}

export function GymAnimation({ exercise }: { exercise: GymExercise }) {
  const motion = gymMotions[exercise.id];
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const position = useRef(0);
  const duration = motion.seconds * 1000;

  useEffect(() => {
    if (!playing) return;
    let initial: number | undefined;
    const from = position.current;
    let frame = 0;
    function animate(now: number) {
      initial ??= now;
      const next = Math.min(1, from + (now - initial) * (slow ? 0.5 : 1) / duration);
      position.current = next;
      setTime(next);
      if (next < 1) frame = requestAnimationFrame(animate);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, slow]);

  function seek(toTime: number) {
    setPlaying(false);
    position.current = toTime;
    setTime(toTime);
  }

  function toggle() {
    if (playing) {
      setPlaying(false);
    } else {
      if (position.current >= 1) seek(0);
      setPlaying(true);
    }
  }

  const phase = time >= 0.72 ? 2 : time >= 0.28 ? 1 : 0;
  const body = motion.kind === 'pose' ? poseAt(motion.frames, time) : undefined;
  return (
    <View style={[styles.card, animation.wrap]}>
      <View style={animation.heading}>
        <SectionTitle>Demostración</SectionTitle>
        <Text style={animation.view}>Vista {motion.view}</Text>
      </View>
      <View accessible accessibilityLabel={`Animación de ${exercise.title}, vista ${motion.view}`} style={animation.canvas}>
        <Svg width="100%" height="100%" viewBox="0 0 500 310" aria-hidden>
          {motion.kind === 'cancha' ? <Field motion={motion} progress={time} /> : body && (
            <G>
              <Floor />
              {motion.gear.filter(item => backGear.has(item.kind)).map(item => <Equipment key={item.kind} gear={item} pose={body} progress={time} />)}
              <Figure pose={body} front={motion.view === 'frontal'} />
              {motion.gear.filter(item => !backGear.has(item.kind)).map(item => <Equipment key={item.kind} gear={item} pose={body} progress={time} />)}
            </G>
          )}
        </Svg>
      </View>
      <View style={animation.controls}>
        <Action label={playing ? 'Pausar' : time === 1 ? 'Repetir animación' : 'Reproducir animación'} icon={playing ? undefined : 'play'} onPress={toggle} />
        <Action label={slow ? 'Velocidad 0,5×' : 'Velocidad 1×'} secondary onPress={() => setSlow(value => !value)} />
      </View>
      <View accessibilityRole="tablist" accessibilityLabel="Pasos de la demostración" style={animation.phases}>
        {phaseStops.map((value, index) => (
          <Pressable key={value} accessibilityRole="tab" aria-selected={phase === index}
            onPress={() => seek(value)} style={[animation.phase, phase === index && animation.active]}>
            <Text style={[animation.phaseText, phase === index && animation.activeText]}>Paso {index + 1}</Text>
          </Pressable>
        ))}
      </View>
      <Text accessibilityLiveRegion={playing ? 'none' : 'polite'} style={styles.description}>{exercise.cues[phase]}</Text>
    </View>
  );
}

const animation = StyleSheet.create({
  wrap: { gap: 12, padding: 13 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 5 },
  view: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  canvas: { aspectRatio: 500 / 310, width: '100%', borderRadius: 13, backgroundColor: background, overflow: 'hidden' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  phases: { flexDirection: 'row', gap: 6 },
  phase: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', padding: 6, borderRadius: 9, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border },
  phaseText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  active: { backgroundColor: colors.sand, borderColor: colors.burnt },
  activeText: { color: colors.burnt },
});
