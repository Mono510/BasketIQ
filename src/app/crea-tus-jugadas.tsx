import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import {
  addMove, adjustPosition, emptyStep, hasActions, moveNames, newPlay, playerLabel, playersFor, playFrames, renderStep, stepLabel,
  type Format, type MoveKind, type Play, type Player, type Point,
} from '../playbook';
import { PlaybookCourt } from '../playbook-court';
import { listPlays, putPlay } from '../playbook-db';
import { usePlaybookPlayback } from '../playbook-playback';
import { ScrollToScreenTop } from '../screen-scroll';
import { Action, BackLink, colors, Icon, PageTitle, SectionTitle, styles, type IconName } from '../ui';

type Tool = 'posicion' | Exclude<MoveKind, 'ajuste'> | 'pase' | 'tiro';
const tools: { id: Tool; label: string; icon: IconName }[] = [
  { id: 'posicion', label: 'Posición', icon: 'move' }, { id: 'corte', label: 'Flecha', icon: 'cut' },
  { id: 'bote', label: 'Bote', icon: 'bounce' }, { id: 'pase', label: 'Pase', icon: 'pass' },
  { id: 'bloqueo', label: 'Bloqueo', icon: 'screen' }, { id: 'tiro', label: 'Tiro', icon: 'shot' },
];

const guides: Record<Tool, string> = {
  posicion: 'Arrastra las fichas para armar la formación inicial.',
  corte: 'Arrastra al jugador o selecciónalo y toca adónde debe moverse.',
  bote: 'Arrastra a quien tiene el balón o toca el destino de su bote.',
  pase: 'Toca al compañero que recibirá el pase.',
  bloqueo: 'Arrastra al bloqueador hasta donde hará la pantalla.',
  tiro: 'Tiro preparado. Puedes grabarlo junto con los movimientos del paso.',
};

export default function PlaybookScreen() {
  const wide = useWindowDimensions().width >= 890;
  const scrollToTop = useContext(ScrollToScreenTop);
  const [play, setPlay] = useState(newPlay);
  const [draft, setDraft] = useState(emptyStep);
  const [tool, setTool] = useState<Tool>('posicion');
  const [selected, setSelected] = useState<Player>('A1');
  const [changed, setChanged] = useState(false);
  const [saved, setSaved] = useState<Play[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const writeActive = useRef(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean; save?: boolean }>();
  const [replaceWith, setReplaceWith] = useState<Play>();
  const [deletion, setDeletion] = useState<{ index: number; before: Play['steps']; after: Play['steps'] }>();
  const frames = useMemo(() => playFrames(play), [play.formation, play.owner, play.steps]);
  const end = frames[frames.length - 1];
  const count = play.steps.length;
  const playback = usePlaybookPlayback(play.steps);
  const { time: preview, step: activeStep, playing, reduced, mode, seek, toggle, playStep, changeMode } = playback;
  const awaitingRecord = hasActions(draft);
  const settingFormation = tool === 'posicion' && count === 0 && !awaitingRecord;
  const editing = preview === null && !saving;
  const reviewedStep = activeStep + 1;
  const boardStart = activeStep >= 0 ? frames[activeStep] : preview === 0 ? frames[0] : end;
  const boardActions = activeStep >= 0 ? play.steps[activeStep] : preview === 0 ? emptyStep : draft;
  const progress = activeStep >= 0 ? preview! - activeStep : preview === 0 ? 0 : 1;
  const boardFrame = renderStep(boardStart, boardActions, reduced ? Math.floor(progress) : progress);
  const nextLabel = playing ? 'Pausar' : preview === count ? 'Repetir jugada'
    : mode === 'continua' ? 'Continuar jugada' : preview === 0 ? 'Reproducir primer paso'
      : Number.isInteger(preview) ? 'Siguiente paso' : 'Continuar este paso';

  useEffect(() => {
    let live = true;
    void listPlays().then(items => {
      if (live) setSaved(current => [...new Map([...items, ...current].map(item => [item.id, item])).values()]
        .sort((first, second) => second.updatedAt - first.updatedAt));
    }).catch(() => { if (live) setLoadError(true); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [reload]);

  function chooseTool(next: Tool) {
    setNotice(undefined);
    setTool(next);
    if ((next === 'pase' || next === 'bote' || next === 'tiro') && end.holder) setSelected(end.holder);
    if (next === 'tiro') {
      setDraft(current => ({ ...current, ball: { kind: 'tiro' } }));
      setChanged(true);
    }
  }

  function pickPlayer(player: Player) {
    if (tool === 'pase' && end.holder) {
      if (player === end.holder || player[0] !== end.holder[0]) {
        setNotice({ text: 'Elige a otro jugador del equipo que tiene el balón.', error: true });
        return;
      }
      setDraft(current => ({ ...current, ball: { kind: 'pase', to: player } }));
      setChanged(true);
      setNotice(undefined);
      return;
    }
    if (tool !== 'bote' || player === end.holder) setSelected(player);
  }

  function place(hit: Player | null, to: Point, dragged: boolean) {
    if (tool === 'pase' || tool === 'tiro') {
      if (tool === 'pase' && hit && !dragged) pickPlayer(hit);
      return;
    }
    if (hit && !dragged) {
      pickPlayer(hit);
      return;
    }
    const player = tool === 'bote' ? end.holder : hit && dragged ? hit : selected;
    if (!player || (tool === 'bote' && dragged && hit !== player)) return;
    setSelected(player);
    setNotice(undefined);
    if (settingFormation) {
      setPlay(current => ({ ...current, formation: { ...current.formation, [player]: to } }));
    } else {
      setDraft(current => tool === 'posicion'
        ? adjustPosition(current, player, to)
        : addMove(current, { player, kind: tool, to }));
    }
    setChanged(true);
  }

  function recordStep() {
    setPlay(current => ({ ...current, steps: [...current.steps, draft] }));
    setDraft(emptyStep);
    setTool(current => current === 'posicion' ? current : 'corte');
    setChanged(true);
    setNotice({ text: `Paso ${count + 1} grabado.` });
  }

  function removeStep(index: number) {
    const after = play.steps.filter((_, current) => current !== index);
    setDeletion({ index, before: play.steps, after });
    setPlay(current => ({ ...current, steps: after }));
    setChanged(true);
    setNotice(undefined);
    if (preview !== null) {
      seek(after.length === 0 ? null : reviewedStep > index ? reviewedStep - 1 : reviewedStep);
    }
  }

  function undoRemoval() {
    if (!deletion || play.steps !== deletion.after) return;
    setPlay(current => ({ ...current, steps: deletion.before }));
    setDeletion(undefined);
    setChanged(true);
    setNotice(undefined);
    if (preview !== null) seek(reviewedStep > deletion.index ? reviewedStep + 1 : reviewedStep);
  }

  function changeFormat(format: Format) {
    if (format === play.format) return;
    const formation = newPlay(format);
    setPlay(current => ({ ...current, format, formation: formation.formation, owner: 'A1' }));
    setSelected('A1');
    setChanged(true);
  }

  function openPlay(next: Play) {
    setPlay(next);
    setDraft(emptyStep);
    setTool(next.steps.length ? 'corte' : 'posicion');
    setSelected(next.owner);
    setChanged(false);
    setNotice(undefined);
    setReplaceWith(undefined);
    setDeletion(undefined);
    seek(null);
    scrollToTop();
  }

  function requestOpen(next: Play) {
    if (next.id === play.id && !changed) return;
    if (changed) setReplaceWith(next);
    else openPlay(next);
  }

  async function savePlay() {
    if (writeActive.current) return;
    const name = play.name.trim();
    if (!name) { setNotice({ text: 'Ponle un nombre a tu jugada antes de guardarla.', error: true, save: true }); return; }
    writeActive.current = true;
    setSaving(true);
    const next = { ...play, name, steps: awaitingRecord ? [...play.steps, draft] : play.steps, updatedAt: Date.now() };
    try {
      await putPlay(next);
      setPlay(next);
      setSaved(current => [next, ...current.filter(item => item.id !== next.id)]);
      if (awaitingRecord) {
        setDraft(emptyStep);
        setTool(current => current === 'posicion' ? current : 'corte');
      }
      setChanged(false);
      setNotice({ text: 'Jugada guardada.', save: true });
    } catch {
      setNotice({ text: 'No pudimos guardar la jugada. Sigue en la pizarra para que puedas volver a intentarlo.', error: true, save: true });
    } finally {
      writeActive.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={studio.page}>
      <BackLink href="/modulos/tactica">Táctica</BackLink>
      <PageTitle title="Crea tus jugadas" description="Arma la formación, dibuja los movimientos y revisa la jugada paso a paso." />

      <View style={[studio.main, wide && studio.wide]}>
        <View style={[styles.card, studio.boardCard, wide && studio.wideBoard]}>
          {editing ? <>
            <View style={studio.boardHeading}>
              <Text style={styles.label}>{settingFormation ? 'Formación inicial'
                : tool === 'posicion' ? `Ajustando paso ${count + 1}` : `Dibujando paso ${count + 1}`}</Text>
              <View style={studio.row}>
                {(['5x5', '3x3'] as const).map(format => <Choice key={format} label={format === '5x5' ? '5 contra 5' : '3 contra 3'}
                  active={format === play.format} disabled={count > 0 || awaitingRecord}
                  onPress={() => changeFormat(format)} />)}
              </View>
            </View>
            <View style={studio.toolbar} accessibilityLabel="Herramientas de la pizarra">
              {tools.map(({ id, label, icon }) => <Choice key={id} label={label} icon={icon} active={id === tool}
                disabled={!end.holder && (id === 'pase' || id === 'bote' || id === 'tiro')}
                onPress={() => chooseTool(id)} />)}
            </View>
            <View style={studio.prompt}>
              <Text style={styles.description}>{tool === 'pase' && draft.ball?.kind === 'pase'
                ? `Pase de ${end.holder} a ${draft.ball.to}. Puedes tocar a otro compañero para cambiar el destino.`
                : tool === 'posicion' && !settingFormation
                  ? 'Arrastra las fichas que quieras recolocar y graba el ajuste en este paso.'
                  : guides[tool]}</Text>
            </View>
          </> : (
            <View style={studio.panel}>
              <View style={studio.boardHeading}>
                <Text style={styles.label}>{activeStep < 0 ? 'Formación inicial' : stepLabel(boardActions)}</Text>
                <View style={studio.row} accessibilityLabel="Modo de reproducción">
                  <Choice label="Paso a paso" active={mode === 'paso'} onPress={() => changeMode('paso')} />
                  <Choice label="Continua" active={mode === 'continua'} onPress={() => changeMode('continua')} />
                </View>
              </View>
              <Text accessibilityLiveRegion="polite" style={studio.playStatus}>
                {playing ? 'Reproduciendo…' : preview === count ? 'Fin de la jugada' : preview === 0 ? 'Lista para empezar'
                  : Number.isInteger(preview) ? 'En pausa al final del paso' : 'En pausa'}
              </Text>
            </View>
          )}
          {count > 0 && (
            <View style={studio.stepNavigation}>
              <StepArrow direction="left" disabled={saving || reviewedStep === 0}
                onPress={() => seek(reviewedStep - 1)} />
              <Text accessibilityLiveRegion="polite" style={studio.stepPosition}>
                {preview === null ? `Revisar ${count} ${count === 1 ? 'paso' : 'pasos'}`
                  : reviewedStep === 0 ? 'Inicio' : `Paso ${reviewedStep} de ${count}`}
              </Text>
              <StepArrow direction="right" disabled={saving || reviewedStep >= count}
                onPress={() => seek(reviewedStep + 1)} />
            </View>
          )}
          <PlaybookCourt format={play.format} frame={boardFrame} start={boardStart} actions={boardActions}
            selected={editing ? selected : null} input={editing ? {
              draggable: player => tool !== 'pase' && tool !== 'tiro' && (tool !== 'bote' || player === end.holder),
              place,
            } : undefined} />
          <View style={studio.legend}>
            <Text style={studio.legendLabel}>● Ataque</Text>
            <Text style={[studio.legendLabel, studio.defenseText]}>○ Defensa</Text>
            <Text style={[studio.legendLabel, studio.ballText]}>{editing && end.holder ? `● Balón de ${end.holder}` : '● Balón'}</Text>
            {editing && <Text style={studio.selection}>{playerLabel(selected, play.format)} seleccionado</Text>}
          </View>
          {editing ? <>
            <View style={studio.row}>
              {settingFormation ? <>
                <Action label="Empezar a dibujar" icon="cut" onPress={() => chooseTool('corte')} />
                {selected !== play.owner && <Action label={`Dar balón a ${selected}`} secondary onPress={() => {
                  setPlay(current => ({ ...current, owner: selected }));
                  setChanged(true);
                }} />}
              </> : <Action label="Grabar paso" icon="check" disabled={!awaitingRecord} onPress={recordStep} />}
              {tool === 'bloqueo' && <Action label="Bloquear aquí" secondary icon="screen" onPress={() => {
                setDraft(current => addMove(current, { player: selected, kind: 'bloqueo', to: boardFrame.positions[selected] }));
                setChanged(true);
              }} />}
              {count > 0 && <Action label="Reproducir jugada" icon="play" secondary onPress={() => {
                toggle();
                if (!wide) scrollToTop();
              }} />}
            </View>
            {awaitingRecord && <View style={studio.prompt}>
              <Text style={styles.label}>Acciones del paso {count + 1}</Text>
              <View style={studio.row}>
                {draft.moves.map((move, index) => (
                  <Choice key={index} label={`${index + 1}. ${move.player} · ${moveNames[move.kind]}`} icon="close" active={false}
                    name={`Quitar ${moveNames[move.kind].toLowerCase()} de ${move.player}, acción ${index + 1}`}
                    onPress={() => setDraft(current => ({ ...current, moves: current.moves.filter((_, position) => position !== index) }))} />
                ))}
                {draft.ball && (
                  <Choice label={`${draft.moves.length + 1}. ${draft.ball.kind === 'pase' ? `${end.holder} → ${draft.ball.to}` : `Tiro de ${end.holder}`}`}
                    icon="close" active={false} name={draft.ball.kind === 'pase' ? 'Quitar pase' : 'Quitar tiro'} onPress={() => {
                      setDraft(current => ({ ...current, ball: undefined }));
                      if (tool === 'tiro') setTool('corte');
                    }} />
                )}
              </View>
            </View>}
            {notice && !notice.save && <Text accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
              style={notice.error ? studio.error : studio.notice}>{notice.text}</Text>}
          </> : preview !== null && (
            <View style={studio.panel}>
              <Action label={nextLabel} icon={playing ? 'pause' : 'play'} disabled={saving} onPress={toggle} />
              <View style={studio.row}>
                <Choice label="Repetir paso" active={false} icon="restart" disabled={activeStep < 0 || saving}
                  onPress={() => playStep(activeStep)} />
                <Choice label="Volver al inicio" active={false} disabled={preview === 0 || saving} onPress={() => seek(0)} />
                <Choice label="Volver a editar" active={false} disabled={saving} onPress={() => seek(null)} />
              </View>
            </View>
          )}
        </View>

        <View style={[studio.side, wide && studio.wideSide]}>
          {editing && <View style={[styles.card, studio.panel]}>
            <SectionTitle>Jugadores</SectionTitle>
            {(['A', 'D'] as const).map(side => (
              <View key={side} style={studio.panel}>
                <Text style={styles.label}>{side === 'A' ? 'Ataque' : 'Defensa'}</Text>
                <View style={studio.row}>
                  {playersFor(play.format).filter(id => id[0] === side).map(id => (
                    <Choice key={id} label={id} name={playerLabel(id, play.format)} active={selected === id} onPress={() => pickPlayer(id)} />
                  ))}
                </View>
              </View>
            ))}
          </View>}

          <View style={[styles.card, studio.panel]}>
            <SectionTitle>Pasos grabados</SectionTitle>
            {count ? <View style={studio.panel}>
              {play.steps.map((step, index) => (
                <RecordedStep key={index} label={`${index + 1}. ${stepLabel(step)}`} number={index + 1}
                  active={index === activeStep} disabled={saving}
                  onPlay={() => { playStep(index); if (!wide) scrollToTop(); }} onRemove={() => removeStep(index)} />
              ))}
            </View> : <Text style={styles.description}>Añade una acción en la cancha y pulsa Grabar paso.</Text>}
            {deletion && deletion.after === play.steps && (
              <View style={studio.row}>
                <Text accessibilityLiveRegion="polite" style={styles.description}>Paso {deletion.index + 1} borrado.</Text>
                <Action label="Deshacer" secondary disabled={saving} onPress={undoRemoval} />
              </View>
            )}
            {editing && (awaitingRecord ? (
              <Action label="Limpiar paso pendiente" secondary onPress={() => {
                setDraft(emptyStep);
                setTool(count ? 'corte' : 'posicion');
                setNotice(undefined);
              }} />
            ) : count > 0 && (
              <Action label="Editar último paso" secondary onPress={() => {
                setDraft(play.steps[count - 1]);
                setPlay(current => ({ ...current, steps: current.steps.slice(0, -1) }));
                setTool('corte');
                setChanged(true);
                setNotice(undefined);
                if (!wide) scrollToTop();
              }} />
            ))}
          </View>

          <View style={[styles.card, studio.panel]}>
            <SectionTitle>Mis jugadas</SectionTitle>
            <View style={studio.panel}>
              <Text style={styles.label}>Nombre de la jugada</Text>
              <TextInput accessibilityLabel="Nombre de la jugada" placeholder="Ej. Bloqueo y tiro de esquina"
                placeholderTextColor={colors.subtle} style={studio.nameInput} value={play.name} editable={!saving}
                maxLength={72} onChangeText={name => { setPlay(current => ({ ...current, name })); setChanged(true); setNotice(undefined); }} />
              <View style={studio.row}>
                <Action label={saving ? 'Guardando…' : 'Guardar jugada'} icon="check" disabled={saving || playing} onPress={() => void savePlay()} />
                <Action label="Nueva jugada" secondary disabled={saving} onPress={() => requestOpen(newPlay())} />
              </View>
              {notice?.save && <Text accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
                style={notice.error ? studio.error : studio.notice}>{notice.text}</Text>}
            </View>
            {replaceWith && <View style={studio.confirm}>
              <Text style={styles.label}>Hay cambios pendientes en la pizarra.</Text>
              <View style={studio.row}>
                <Action label="Seguir editando" onPress={() => setReplaceWith(undefined)} />
                <Action label="Descartar cambios" secondary onPress={() => openPlay(replaceWith)} />
              </View>
            </View>}
            {loading && <Text style={styles.description}>Cargando tus jugadas…</Text>}
            {loadError && <View style={studio.panel}>
              <Text accessibilityRole="alert" style={studio.error}>No pudimos abrir la biblioteca.</Text>
              <Action label="Reintentar" secondary onPress={() => { setLoadError(false); setLoading(true); setReload(value => value + 1); }} />
            </View>}
            {!loading && !loadError && !saved.length && <Text style={styles.description}>Tus jugadas se guardan en este dispositivo.</Text>}
            {saved.map(item => (
              <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Abrir jugada ${item.name}`}
                disabled={saving} onPress={() => requestOpen(item)} style={({ pressed }) => [studio.saved, pressed && styles.pressed]}>
                <View style={studio.savedText}>
                  <Text style={styles.label}>{item.name}</Text>
                  <Text style={studio.legendLabel}>{item.format} · {item.steps.length} {item.steps.length === 1 ? 'paso' : 'pasos'}</Text>
                </View>
                <Icon name="right" size={18} color={colors.burnt} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function RecordedStep({ label, number, active, disabled, onPlay, onRemove }: {
  label: string; number: number; active: boolean; disabled: boolean; onPlay: () => void; onRemove: () => void;
}) {
  return (
    <View style={[studio.recordedStep, active && studio.recordedActive]}>
      <Pressable accessibilityRole="button" aria-pressed={active} disabled={disabled} onPress={onPlay}
        style={({ pressed }) => [studio.recordedPlay, pressed && styles.pressed]}>
        <Text style={studio.choiceText}>{label}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Borrar paso ${number}`} disabled={disabled} onPress={onRemove}
        style={({ pressed }) => [studio.recordedRemove, disabled && styles.disabled, pressed && styles.pressed]}>
        <Icon name="close" size={17} color={colors.burnt} />
      </Pressable>
    </View>
  );
}

function StepArrow({ direction, disabled, onPress }: { direction: 'left' | 'right'; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={direction === 'left' ? 'Retroceder un paso' : 'Avanzar un paso'}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [studio.stepArrow, disabled && styles.disabled, pressed && styles.pressed]}>
      <Icon name={direction} size={24} color={colors.burnt} />
    </Pressable>
  );
}

function Choice({ label, name, icon, active, disabled, onPress }: {
  label: string;
  name?: string;
  icon?: IconName;
  active: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name ?? label} aria-pressed={active} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [studio.choice, active && studio.active, disabled && !active && styles.disabled, pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={15} color={active ? colors.surface : colors.burnt} />}
      <Text style={[studio.choiceText, active && studio.activeText]}>{label}</Text>
    </Pressable>
  );
}

const studio = StyleSheet.create({
  page: { width: '100%', maxWidth: 1020, gap: 15 },
  nameInput: {
    backgroundColor: colors.canvas, borderColor: colors.border, borderWidth: 1, borderRadius: 10,
    minHeight: 48, paddingHorizontal: 12, fontSize: 16, color: colors.coffee,
  },
  main: { gap: 14 },
  wide: { flexDirection: 'row', alignItems: 'flex-start' },
  boardCard: { minWidth: 0, gap: 11, padding: 12 },
  wideBoard: { flex: 1 },
  side: { minWidth: 0, gap: 13 },
  wideSide: { width: 325 },
  panel: { gap: 9 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  boardHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  prompt: { backgroundColor: colors.canvas, borderRadius: 10, paddingVertical: 7, paddingHorizontal: 10, gap: 7 },
  choice: {
    minHeight: 44, minWidth: 44, flexDirection: 'row', gap: 4, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5,
    borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.canvas,
  },
  choiceText: { color: colors.coffee, fontSize: 13, fontWeight: '700' },
  active: { backgroundColor: colors.coffee, borderColor: colors.coffee },
  activeText: { color: colors.surface },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  defenseText: { color: '#285D70' },
  ballText: { color: colors.burnt },
  selection: { color: colors.coffee, fontSize: 13, fontWeight: '700' },
  playStatus: { color: colors.burnt, fontSize: 13, fontWeight: '700' },
  stepNavigation: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    padding: 4, borderRadius: 11, backgroundColor: colors.sand,
  },
  stepArrow: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.surface },
  stepPosition: { flex: 1, textAlign: 'center', color: colors.coffee, fontSize: 14, fontWeight: '700' },
  recordedStep: {
    flexDirection: 'row', alignItems: 'flex-start', borderRadius: 9, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.canvas,
  },
  recordedActive: { borderColor: colors.burnt, backgroundColor: colors.sand },
  recordedPlay: { flex: 1, minHeight: 44, paddingLeft: 10, paddingVertical: 9, justifyContent: 'center' },
  recordedRemove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  notice: { color: colors.green, fontWeight: '700', lineHeight: 20 },
  error: { color: colors.burnt, fontWeight: '700', lineHeight: 20 },
  confirm: { backgroundColor: colors.sand, borderRadius: 10, padding: 10, gap: 8 },
  saved: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 7,
    borderColor: colors.border, borderTopWidth: 1, paddingVertical: 7,
  },
  savedText: { flex: 1, gap: 3 },
});
