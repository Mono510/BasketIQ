import { scoreShot } from './shot-score';
import { Asset } from 'expo-asset';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CoachCard } from './coach-card';
import { sampleInterval, scanSeconds, scanShot, type ShootingSide } from './shot-analysis.web';
import { summarizeShot, type Point, type ShotFrame } from './shot-measurements';
import { summarizeMotion, type MotionOverlay, type ShotMotion } from './shot-motion';
import { Action, SectionTitle, colors, styles } from './ui';

const sample = require('../assets/tiro-muestra-mixkit-2278.mp4');
type Clip = { url: string; name: string; sample?: boolean };
type VideoSize = { width: number; height: number };
type Overlay = 'arm' | 'leg' | MotionOverlay;
const seconds = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
const degrees = (angle: number) => `${Math.round(angle)}°`;

export function ShotAnalysisPanel() {
  const picker = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const job = useRef<AbortController | null>(null);
  const [clip, setClip] = useState<Clip>();
  const [side, setSide] = useState<ShootingSide>('derecha');
  const [size, setSize] = useState<VideoSize>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState('');
  const [scan, setScan] = useState<Awaited<ReturnType<typeof scanShot>>>();
  const [active, setActive] = useState<ShotFrame>();
  const [overlay, setOverlay] = useState<Overlay>('arm');
  const [release, setRelease] = useState<number>();
  const [markError, setMarkError] = useState('');
  const frames = scan?.frames;
  const report = useMemo(() => frames && summarizeShot(frames), [frames]);
  const aspect = size ? size.width / size.height : 1;
  const motion = useMemo(() => frames && summarizeMotion(frames, report, aspect, release), [frames, report, aspect, release]);

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => () => {
    if (clip && !clip.sample) URL.revokeObjectURL(clip.url);
  }, [clip]);

  useEffect(() => {
    if (!frames?.length) return;
    const start = frames[0].time;
    let request: number;
    function followPlayback() {
      const time = video.current?.currentTime ?? -1;
      const index = Math.round((time - start) / sampleInterval);
      setActive(frames?.[index]);
      request = window.requestAnimationFrame(followPlayback);
    }
    followPlayback();
    return () => window.cancelAnimationFrame(request);
  }, [frames]);

  function chooseClip(next: Clip) {
    if (next.url === clip?.url) {
      if (video.current) video.current.currentTime = 0;
      return;
    }
    setSize(undefined);
    setError('');
    resetMeasurements();
    setClip(next);
  }

  function resetMeasurements() {
    setScan(undefined);
    setActive(undefined);
    setRelease(undefined);
    setMarkError('');
    setOverlay('arm');
  }

  function cancel() {
    job.current?.abort();
    job.current = null;
    setProgress(undefined);
  }

  async function analyze() {
    const player = video.current;
    if (!player || !clip || job.current) return;
    player.pause();
    const start = player.currentTime >= player.duration - 0.2 ? 0 : player.currentTime;
    const controller = new AbortController();
    job.current = controller;
    setError('');
    resetMeasurements();
    setProgress(0);
    try {
      const result = await scanShot(clip.url, start, side, controller.signal, setProgress);
      if (controller.signal.aborted) return;
      setScan(result);
      const moment = summarizeShot(result.frames)?.moment;
      if (moment) player.currentTime = moment.time;
    } catch (problem) {
      if (!controller.signal.aborted) {
        setError(problem instanceof Error ? problem.message : 'No pudimos analizar este video.');
      }
    } finally {
      if (job.current === controller) {
        job.current = null;
        setProgress(undefined);
      }
    }
  }

  const busy = progress !== undefined;
  function showFrame(time: number, part: Overlay) {
    const player = video.current;
    if (!player) return;
    setOverlay(part);
    player.pause();
    player.currentTime = time;
    player.scrollIntoView({ block: 'nearest' });
  }

  function markRelease() {
    const player = video.current;
    if (!player || !frames?.length) return;
    player.pause();
    const time = player.currentTime;
    if (time < frames[0].time || time >= frames.at(-1)!.time + sampleInterval) {
      setMarkError('Pausa el video en un punto del tramo analizado para marcar la salida.');
      return;
    }
    setMarkError('');
    setRelease(time);
    setOverlay('ball');
  }

  const tracked = frames?.filter(frame => frame.arm).length;
  const observation = report
    ? `Marqué el segundo ${seconds.format(report.moment.time)} para que revises el brazo de tiro. Puedes abrir el fotograma de cada medición.`
    : tracked
      ? 'Pude seguir el brazo en parte del tramo. Ubica el video justo antes del tiro y vuelve a analizar para revisar el final del gesto.'
      : 'Necesito ver mejor el hombro, el codo y la muñeca. Prueba con una toma más cerca y deja espacio arriba para la mano.';

  return (
    <View style={panel.stack}>
      <View style={[styles.card, panel.stack]}>
        <Text style={styles.description}>Graba un tiro en suspensión para ver qué porcentaje de los criterios técnicos cumples. Usa cámara fija y deja espacio para ver los pies, el cuerpo y la pelota. El análisis se hace en este navegador.</Text>
        <input ref={picker} type="file" accept="video/*,.mp4,.mov,.webm" aria-label="Archivo de video"
          style={{ display: 'none' }} onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) chooseClip({ url: URL.createObjectURL(file), name: file.name });
          }} />
        <View style={panel.actions}>
          <Action label="Elegir video" disabled={busy} onPress={() => picker.current?.click()} />
          <Action label="Probar con un video de muestra" secondary disabled={busy} onPress={() => {
            chooseClip({ url: Asset.fromModule(sample).uri, name: 'Tiro de muestra', sample: true });
          }} />
        </View>
        {clip && <>
          <Text style={styles.label} numberOfLines={2}>{clip.name}</Text>
          <View>
            <video key={clip.url} ref={video} src={clip.url} controls playsInline preload="auto"
              aria-label="Vista previa del tiro"
              style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 10, background: colors.ink }}
              onLoadedMetadata={event => {
                const { videoWidth, videoHeight } = event.currentTarget;
                if (videoWidth && videoHeight) setSize({ width: videoWidth, height: videoHeight });
              }}
              onError={() => {
                setSize(undefined);
                setError('No se puede reproducir este archivo. Prueba con un MP4 en formato H.264.');
              }} />
            {active && size && <VideoOverlay frame={active} overlay={overlay} motion={motion} size={size} />}
          </View>
          {clip.sample && (
            <Text style={styles.backText} accessibilityRole="link"
              onPress={() => void Linking.openURL('https://mixkit.co/free-stock-video/basketball-player-shot-at-goal-2278/')}>
              Video de muestra de Mixkit
            </Text>
          )}
          <Text style={styles.label}>Brazo de tiro</Text>
          <View style={panel.actions}>
            {(['derecha', 'izquierda'] as const).map(option => (
              <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: side === option, disabled: busy }}
                disabled={busy} style={[panel.option, side === option && panel.selected]} onPress={() => {
                  setSide(option);
                  resetMeasurements();
                }}>
                <Text style={styles.buttonText}>{option === 'derecha' ? 'Derecho' : 'Izquierdo'}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.description}>Ubica el video justo antes del tiro. Malik revisa hasta {scanSeconds} segundos desde ese punto.</Text>
          <View style={panel.actions}>
            <Action label="Analizar el tramo" onPress={() => void analyze()} disabled={!size || busy} icon="play" />
            {busy && <Action label="Cancelar" secondary onPress={cancel} />}
          </View>
          {busy && <Text accessibilityLiveRegion="polite" style={styles.description}>
            {progress === 0 ? 'Preparando MediaPipe…' : `Analizando el video · ${progress}%`}
          </Text>}
        </>}
        {Boolean(error) && <Text accessibilityRole="alert" style={styles.description}>{error}</Text>}
      </View>
      {frames && (
        <View style={panel.stack}>
          <SectionTitle>Detalle del tiro</SectionTitle>
          {motion && <ShotScore result={scoreShot(report, motion)} />}
          <CoachCard specialty="tecnica" message={observation} />
          <Text style={styles.description}>
            Brazo visible en {tracked} de {frames.length} muestras. Los ángulos son estimaciones en la imagen y dependen del encuadre.
          </Text>
          {motion && <MotionDetails motion={motion} ballAvailable={Boolean(scan?.ballAvailable)} release={release}
            markError={markError} showFrame={showFrame} markRelease={markRelease}
            clearRelease={() => { setRelease(undefined); setMarkError(''); }} />}
          {report && <ShotDetails report={report} showFrame={showFrame} />}
        </View>
      )}
    </View>
  );
}

function ShotScore({ result }: { result: ReturnType<typeof scoreShot> }) {
  const { checks, measured, passed, percent } = result;
  return (
    <View style={styles.progressCard} accessibilityLiveRegion="polite">
      <Text style={styles.progressLabel}>Técnica del tiro en suspensión · Beta</Text>
      {percent !== undefined ? <>
        <Text style={styles.progressValue}>{percent}%</Text>
        <View style={styles.track}>
          <View style={[styles.filled, { width: `${percent}%` }]} />
        </View>
        <Text style={styles.label}>{passed} de {measured} criterios medidos cumplidos</Text>
      </> : <Text style={styles.label}>Sin puntuación · Graba el tiro completo con el brazo de tiro hacia la cámara.</Text>}
      <Text style={styles.description}>Se midieron {measured} de {checks.length} criterios. Cada uno pesa lo mismo. Para puntuar necesitamos ver la preparación, el codo arriba y al menos tres criterios.</Text>
      {checks.map(check => (
        <View key={check.label} style={panel.criterion}>
          <Text style={styles.label}>{check.label} · {check.pass === undefined ? 'Sin datos' : check.pass ? 'Cumple' : 'Revisar'}</Text>
          <Text style={styles.description}>{check.detail}</Text>
        </View>
      ))}
      <Text style={styles.description}>Referencias experimentales pendientes de validación con un entrenador. El ángulo de cámara influye en las medidas. El porcentaje no predice si encestas.</Text>
    </View>
  );
}

function MotionDetails({ motion, ballAvailable, release, markError, showFrame, markRelease, clearRelease }: {
  motion: ShotMotion;
  ballAvailable: boolean;
  release?: number;
  markError: string;
  showFrame: (time: number, part: Overlay) => void;
  markRelease: () => void;
  clearRelease: () => void;
}) {
  const { body, lift, feet, jump, release: event, flight, ballSamples } = motion;
  const bodyText = body
    ? `Entre los segundos ${seconds.format(body.from)} y ${seconds.format(body.to)}, la cadera ${body.rise >= 0 ? 'subió' : 'bajó'} un ${percent(body.rise)} de la altura del cuadro. ${Math.abs(body.horizontal) >= 0.008
      ? `Se desplazó un ${percent(body.horizontal)} del ancho hacia la ${body.horizontal >= 0 ? 'derecha' : 'izquierda'}.`
      : 'El desplazamiento lateral fue pequeño en esta toma.'}`
    : 'La cadera debe verse desde la preparación hasta la posición alta para trazar el recorrido.';
  const liftText = lift
    ? `Seguí ${lift.usesBall ? 'el balón' : 'la mano de tiro como referencia'} durante ${seconds.format(lift.to - lift.from)} s de subida. ${lift.pauses || lift.reversals
      ? `En ese tramo hubo ${lift.pauses} pausas visibles y ${lift.reversals} cambios hacia abajo.`
      : 'La subida observada fue continua.'}`
    : 'No encontré suficientes muestras seguidas de la subida. Prueba con una toma donde se vean el balón y la mano desde que empiezan a subir.';
  const releaseText = event?.manual
    ? `Marcaste la salida en el segundo ${seconds.format(event.time)}.`
    : event
      ? `La separación del balón y la mano se estima entre ${seconds.format(event.before!)} y ${seconds.format(event.time)} s.`
      : ballAvailable
        ? 'No se pudo confirmar la separación entre el balón y la mano en las muestras.'
        : 'El detector de balón no estuvo disponible para este análisis.';
  const jumpText = jump
    ? `Ambos pies se elevaron en la imagen. La cadera subió hasta un ${percent(jump.rise)} de la altura del cuadro. ${jump.landing !== undefined
      ? `Los pies volvieron a la altura de referencia en el segundo ${seconds.format(jump.landing)}.`
      : 'El aterrizaje queda sin confirmar.'}`
    : 'No hay una elevación clara y seguida de ambos pies. Para revisar el salto, mantén los pies y el suelo en cuadro hasta aterrizar.';
  const feetText = feet
    ? feet.left === feet.right
      ? `En la preparación se ven las puntas de ambos pies ${feet.left}. Es la orientación que muestra la cámara.`
      : `En la preparación se ve la punta del pie izquierdo ${feet.left} y la del derecho ${feet.right}. Es la orientación que muestra la cámara.`
    : 'Necesito ver el talón y la punta de ambos pies en la preparación para comparar hacia dónde apuntan.';
  return (
    <View style={panel.stack}>
      <Measurement title="Recorrido del cuerpo" description={bodyText} time={body?.to} onView={time => showFrame(time, 'body')} />
      <Measurement title="Fluidez de la subida" description={liftText} time={lift?.to} onView={time => showFrame(time, 'lift')}>
        {!lift?.usesBall && <Text style={styles.description}>Balón cerca de la mano en {ballSamples} muestras de la preparación. La fluidez del balón requiere más muestras seguidas.</Text>}
      </Measurement>
      <Measurement title="Salida del balón" description={releaseText} time={event?.time ?? flight?.from} onView={time => showFrame(time, 'ball')}>
        {flight && <Text style={styles.description}>Entre {seconds.format(flight.from)} y {seconds.format(flight.to)} s la pelota subió
          {Math.abs(flight.horizontal) >= 0.015 ? ` hacia la ${flight.horizontal >= 0 ? 'derecha' : 'izquierda'}` : ''} en la imagen.</Text>}
        <Text style={styles.description}>Puedes pausar el video donde la pelota se separa de los dedos y marcar ese instante.</Text>
        <View style={panel.actions}>
          <Action label="Marcar salida" secondary onPress={markRelease} />
          {release !== undefined && <Action label="Quitar marca" secondary onPress={clearRelease} />}
        </View>
        {Boolean(markError) && <Text accessibilityRole="alert" style={styles.description}>{markError}</Text>}
      </Measurement>
      <Measurement title="Dirección de los pies"
        description={feetText}
        time={feet?.time} onView={time => showFrame(time, 'feet')} />
      <Measurement title="Salto y aterrizaje" description={jumpText} time={jump?.peak} onView={time => showFrame(time, 'feet')} />
    </View>
  );
}

function percent(value: number) {
  return `${seconds.format(Math.abs(value) * 100)}%`;
}

function ShotDetails({ report, showFrame }: {
  report: NonNullable<ReturnType<typeof summarizeShot>>;
  showFrame: (time: number, part: Overlay) => void;
}) {
  const { moment, preparation, stance, holdEnd, holdSeconds, holdLimited } = report;
  const startsAt = preparation?.time;
  const startElbow = preparation?.elbow;
  const startKnee = stance?.knee;
  const endKnee = moment.knee;
  const knee = startKnee !== undefined && endKnee !== undefined
    ? `La rodilla del lado de tiro pasó de ${degrees(startKnee)} en preparación a ${degrees(endKnee)} en la posición alta.`
    : endKnee !== undefined
      ? `La rodilla marca ${degrees(endKnee)} en la posición alta. Falta una vista clara de cadera, rodilla y tobillo durante la preparación para comparar.`
      : 'La cadera, la rodilla y el tobillo deben verse juntos para medir la flexión en el tiro.';
  const duration = seconds.format(holdSeconds);
  return (
    <View style={panel.stack}>
      <Measurement title="Preparación del brazo"
        description={startElbow !== undefined
          ? `El codo llegó a ${degrees(startElbow)} cuando el brazo estaba más flexionado antes de subir.`
          : 'Faltan fotogramas claros y seguidos del codo durante la preparación. Una toma de perfil puede ayudar.'}
        time={startsAt} onView={time => showFrame(time, 'arm')} />
      <Measurement title="Alineación del antebrazo"
        description={preparation?.forearmTilt !== undefined
          ? `En ese fotograma, el antebrazo estaba a ${degrees(preparation.forearmTilt)} de la vertical en la imagen.`
          : 'Necesito ver el codo y la muñeca durante la preparación para estimar la inclinación.'}
        time={preparation?.forearmTilt !== undefined ? startsAt : undefined} onView={time => showFrame(time, 'arm')} />
      <Measurement title="Piernas"
        description={knee} time={startKnee !== undefined && endKnee !== undefined ? stance?.time : endKnee !== undefined ? moment.time : undefined}
        onView={time => showFrame(time, 'leg')} />
      <Measurement title="Extensión del brazo"
        description={moment.elbow !== undefined
          ? `En la posición alta, el codo llegó a ${degrees(moment.elbow)} y la muñeca quedó por encima de la nariz.`
          : 'La muñeca se ve por encima de la nariz. El ángulo del codo queda sin estimar en ese fotograma.'}
        time={moment.time} onView={time => showFrame(time, 'arm')} />
      <Measurement title="Final del gesto"
        description={holdLimited
          ? `El brazo se mantuvo arriba al menos ${duration} s desde el fotograma marcado, hasta que terminó el tramo o se perdió la vista.`
          : `El brazo se mantuvo arriba ${duration} s desde el fotograma marcado hasta que empezó a bajar.`}
        time={holdEnd.time} onView={time => showFrame(time, 'arm')} />
      <Text style={styles.description}>La duración del final del gesto se mide desde la posición alta del brazo.</Text>
    </View>
  );
}

function Measurement({ title, description, time, onView, children }: {
  title: string; description: string; time?: number; onView: (time: number) => void; children?: React.ReactNode;
}) {
  return (
    <View style={[styles.card, panel.measurement]}>
      <Text style={styles.label} accessibilityRole="header">{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {time !== undefined && <Action label={`Ver segundo ${seconds.format(time)}`} secondary onPress={() => onView(time)} />}
      {children}
    </View>
  );
}

function VideoOverlay({ frame, overlay, motion, size }: { frame: ShotFrame; overlay: Overlay; motion?: ShotMotion; size: VideoSize }) {
  const trail = overlay === 'body' ? motion?.body?.path
    : overlay === 'lift' ? motion?.lift?.path
      : overlay === 'ball' ? motion?.ballPath : undefined;
  const current = overlay === 'body' ? frame.pelvis
    : overlay === 'lift' && !motion?.lift?.usesBall ? frame.hand
      : overlay === 'lift' || overlay === 'ball' ? frame.ball : undefined;
  const links: Point[][] = [];
  if (overlay === 'arm' && frame.arm) links.push(frame.arm);
  if (overlay === 'leg' && frame.leg) links.push(frame.leg);
  if (overlay === 'feet') {
    if (frame.leftFoot) links.push(frame.leftFoot);
    if (frame.rightFoot) links.push(frame.rightFoot);
  }
  if (trail?.length && frame.time >= trail[0].time - 0.1 && frame.time <= trail.at(-1)!.time + 0.1) {
    // Keep gaps visible when the detector loses a point.
    let segment: Point[] = [];
    for (let i = 0; i < trail.length; i++) {
      if (i > 0 && trail[i].time - trail[i - 1].time > 0.16) segment = [];
      if (segment.length === 0) links.push(segment);
      segment.push(trail[i]);
    }
  }
  const points = current ? [current] : trail ? [] : links.flat();
  if (!links.length && !points.length) return null;
  const radius = Math.min(size.width, size.height) * 0.009;
  return (
    <svg viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {links.map((link, i) => <polyline key={i}
        points={link.map(point => `${point.x * size.width},${point.y * size.height}`).join(' ')} fill="none"
        stroke={colors.orange} strokeWidth={3} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />)}
      {points.map((point, i) => (
        <circle key={i} cx={point.x * size.width} cy={point.y * size.height} r={radius} fill={colors.orange}
          stroke={colors.coffee} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

const panel = StyleSheet.create({
  stack: { gap: 12 },
  criterion: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, gap: 3 },
  measurement: { gap: 7 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 9,
    borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.burnt, backgroundColor: colors.sand },
});
