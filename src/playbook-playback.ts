import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { movementSegments, stepSeconds, type PlayStep } from './playbook';

type Mode = 'paso' | 'continua';

export function usePlaybookPlayback(steps: PlayStep[]) {
  const count = steps.length;
  const durations = useMemo(() => steps.map(step => movementSegments(step) * stepSeconds * 1000), [steps]);
  const [time, setTime] = useState<number | null>(null);
  const [run, setRun] = useState<{ end: number } | null>(null);
  const [mode, setMode] = useState<Mode>('paso');
  const [reduced, setReduced] = useState(false);
  const position = useRef(0);
  const playing = run !== null;

  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) setReduced(value); }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!run) return;
    const { end } = run;
    const from = position.current;
    const first = Math.floor(from);
    const offset = (from - first) * durations[first];
    const speed = mode === 'paso' ? 1 / 1.4 : 1;
    let started: number | undefined;
    let frame = 0;
    function animate(now: number) {
      started ??= now;
      let elapsed = offset + (now - started) * speed;
      let index = first;
      while (index < end && elapsed >= durations[index]) {
        elapsed -= durations[index];
        index++;
      }
      const next = index === end ? end : index + elapsed / durations[index];
      position.current = next;
      setTime(next);
      if (next >= end) setRun(null);
      else frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [durations, mode, run]);

  function seek(to: number | null) {
    position.current = to ?? 0;
    setTime(to);
    setRun(null);
  }

  function toggle() {
    if (!count) return;
    if (playing) { setRun(null); return; }
    const from = time === null || position.current >= count ? 0 : position.current;
    position.current = from;
    setTime(from);
    setRun({ end: mode === 'continua' ? count : Math.floor(from) + 1 });
  }

  function playStep(index: number) {
    if (index < 0 || index >= count) return;
    position.current = index;
    setTime(index);
    setRun({ end: index + 1 });
  }

  function changeMode(next: Mode) {
    if (next === mode) return;
    setRun(null);
    setMode(next);
  }

  const step = time !== null && time > 0 ? Math.min(count - 1, Math.ceil(time) - 1) : -1;
  return { time, step, playing, reduced, mode, seek, toggle, playStep, changeMode };
}
