import { useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text } from 'react-native-svg';
import {
  ballAt, boundPoint, movementOrigins, playersFor, rim, type Format, type Frame, type Player, type PlayStep, type Point,
} from './playbook';
import { colors } from './ui';

type BoardInput = {
  draggable: (player: Player) => boolean;
  place: (hit: Player | null, to: Point, dragged: boolean) => void;
};

const width = 360;
const ink = '#55352C';
const attackColor = '#412A20';
const defenseColor = '#285D70';
const pathColors = { corte: '#95421F', bote: '#803A21', bloqueo: '#643D89', pase: '#1E665A', tiro: '#A22727' };
const touchStyle = Platform.OS === 'web' ? { touchAction: 'none' } as ViewStyle : undefined;

export function PlaybookCourt({ format, frame, start, actions, selected, input }: {
  format: Format;
  frame: Frame;
  start: Frame;
  actions: PlayStep;
  selected: Player | null;
  input?: BoardInput;
}) {
  const roster = playersFor(format);
  const height = format === '5x5' ? 332 : 273;
  const layout = useRef({ width: 1, height: 1 });
  const environment = useRef({ input, roster, frame, height });
  environment.current = { input, roster, frame, height };
  const gestureStart = useRef<{ at: Point; hit: Player | null } | null>(null);
  const [drag, setDrag] = useState<{ player: Player; to: Point } | null>(null);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !!environment.current.input,
    onPanResponderGrant(event) {
      const at: Point = [event.nativeEvent.locationX / layout.current.width, event.nativeEvent.locationY / layout.current.height];
      const { roster, frame, height } = environment.current;
      let hit: Player | null = null;
      let edge = 19;
      for (const player of roster) {
        const [x, y] = frame.positions[player];
        const distance = Math.hypot((x - at[0]) * width, (y - at[1]) * height);
        if (distance <= edge) { hit = player; edge = distance; }
      }
      gestureStart.current = { at, hit };
    },
    onPanResponderMove(_, gesture) {
      const initial = gestureStart.current;
      if (initial?.hit && environment.current.input?.draggable(initial.hit)) {
        setDrag({ player: initial.hit, to: boundPoint([
          initial.at[0] + gesture.dx / layout.current.width, initial.at[1] + gesture.dy / layout.current.height,
        ]) });
      }
    },
    onPanResponderRelease(_, gesture) {
      const initial = gestureStart.current;
      gestureStart.current = null;
      setDrag(null);
      if (!initial) return;
      const dragged = Math.hypot(gesture.dx, gesture.dy) > 4;
      const to = boundPoint([initial.at[0] + gesture.dx / layout.current.width, initial.at[1] + gesture.dy / layout.current.height]);
      environment.current.input?.place(initial.hit, to, dragged);
    },
    onPanResponderTerminate() {
      gestureStart.current = null;
      setDrag(null);
    },
    onPanResponderTerminationRequest: () => false,
  }), []);

  const px = ([x, y]: Point): Point => [x * width, y * height];
  const fieldTop = 12;
  const baseline = height - 12;
  const lv = rim[1] * height;
  const free = format === '5x5' ? 145 : 123;
  const hoop = px(rim);
  const ball = px(drag?.player === frame.holder ? ballAt(drag.to) : frame.ball);

  return (
    <View style={[court.frame, { aspectRatio: width / height }]}
      onLayout={event => { layout.current = event.nativeEvent.layout; }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} aria-hidden pointerEvents="none">
        <Rect width={width} height={height} fill="#EFD6B6" />
        {Array.from({ length: 13 }, (_, index) => (
          <Rect key={index} x={index * 29} width={14} height={height} fill="#DDB68E" opacity={.13} />
        ))}
        <Rect x={12} y={fieldTop} width={width - 24} height={height - 24} rx={4} fill="none" stroke="#96684E" strokeWidth={1.6} />
        <G stroke="#976D54" strokeWidth={1.5} fill="none">
          <Path d={`M125 ${fieldTop}V${free}H235V${fieldTop} M145 ${free}a35 35 0 0 0 70 0 M145 ${free}a35 35 0 0 1 70 0`} />
          <Path d={`M30 ${fieldTop}V${lv + 38}a150 150 0 0 0 300 0V${fieldTop} M142 ${baseline}a38 38 0 0 1 76 0`} />
          <Path d={`M164 ${lv - 10}h32 M180 ${lv - 10}v4 M164 ${lv}a16 16 0 0 0 32 0`} />
          <Circle cx={hoop[0]} cy={hoop[1]} r={5} stroke="#9D391D" strokeWidth={2} />
        </G>
        {movementOrigins(start, actions).map(({ from, to, kind }, index) =>
          kind === 'ajuste' ? null : <RouteLine key={index} from={px(from)} to={px(to)} kind={kind} />)}
        {actions.ball && start.holder && (
          <RouteLine from={px(ballAt(start.positions[start.holder]))}
            to={actions.ball.kind === 'tiro' ? hoop : px(frame.positions[actions.ball.to])} kind={actions.ball.kind} />
        )}
        {roster.map(player => {
          const [x, y] = px(drag?.player === player ? drag.to : frame.positions[player]);
          const attack = player[0] === 'A';
          return (
            <G key={player} x={x} y={y}>
              {selected === player && <Circle r={18} fill="#FFF2DB" stroke="#A83E20" strokeWidth={1.5} />}
              <Circle r={13.5} stroke={attack ? '#F4DDC6' : defenseColor} strokeWidth={1.6} fill={attack ? attackColor : '#F5FBFB'} />
              <Text x={0} y={4} fontWeight="bold" fontSize={10.5} textAnchor="middle" fill={attack ? '#FFFAF3' : defenseColor}>{player}</Text>
            </G>
          );
        })}
        <Circle cx={ball[0]} cy={ball[1]} r={5.6} fill="#F58337" stroke={ink} strokeWidth={1.3} />
        <Path d={`M${ball[0] - 4} ${ball[1]}h8 M${ball[0]} ${ball[1] - 4}v8`} stroke={ink} strokeWidth={.75} />
      </Svg>
      {input && <View testID="pizarra-interactiva" style={[StyleSheet.absoluteFill, touchStyle]} {...responder.panHandlers} />}
    </View>
  );
}

function RouteLine({ from, to, kind }: { from: Point; to: Point; kind: keyof typeof pathColors }) {
  const [x, y] = from;
  const dx = to[0] - x;
  const dy = to[1] - y;
  const length = Math.hypot(dx, dy);
  if (length < 1) {
    return kind === 'bloqueo' ? (
      <Path d={`M${x} ${y - 14}v-11m-8 0h16`} fill="none"
        stroke={pathColors.bloqueo} strokeWidth={2.8} strokeLinecap="round" />
    ) : null;
  }
  const u = dx / length;
  const v = dy / length;
  const trim = kind === 'tiro' ? 3 : Math.min(17, length * .45);
  const endX = to[0] - u * trim;
  const endY = to[1] - v * trim;
  const cap = kind === 'bloqueo';
  const path = kind === 'tiro'
    ? `M${x} ${y} Q${(x + endX) / 2 - dy * .12} ${(y + endY) / 2 - 31} ${endX} ${endY}`
    : `M${x} ${y} L${endX} ${endY}`;
  return (
    <G fill="none" stroke={pathColors[kind]} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d={path} strokeDasharray={kind === 'pase' ? '7 5' : kind === 'bote' ? '3 4' : undefined} />
      {cap
        ? <Line x1={endX + v * 8} y1={endY - u * 8} x2={endX - v * 8} y2={endY + u * 8} />
        : <Path d={`M${endX - 8 * u + 5 * v} ${endY - 8 * v - 5 * u}L${endX} ${endY}L${endX - 8 * u - 5 * v} ${endY - 8 * v + 5 * u}`} />}
    </G>
  );
}

const court = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden', borderRadius: 12, backgroundColor: '#EFD6B6' },
});
