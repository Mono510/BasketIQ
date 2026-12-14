import type { summarizeShot } from './shot-measurements';
import type { ShotMotion } from './shot-motion';

// Experimental checklist for a single jump shot, using projected measurements only.
export function scoreShot(report: ReturnType<typeof summarizeShot>, motion: ShotMotion) {
  const elbow = report?.moment.elbow;
  const start = report?.stance?.knee;
  const end = report?.moment.knee;
  const delta = start !== undefined && end !== undefined ? Math.round(end - start) : undefined;
  const hold = report && Math.round(report.holdSeconds * 10);
  const lift = motion.lift && report && Math.abs(motion.lift.to - report.moment.time) <= 0.5
    ? motion.lift : undefined;
  const checks = [
    {
      label: 'Extensión del codo',
      detail: elbow === undefined ? 'Falta una vista clara del codo.' : Math.round(elbow) + '° · referencia ≥ 160°',
      pass: elbow === undefined ? undefined : Math.round(elbow) >= 160,
    },
    {
      label: 'Impulso de piernas',
      detail: delta === undefined ? 'Falta comparar la rodilla antes y después.' : 'Cambio de rodilla de ' + delta + '° · referencia ≥ 15°',
      pass: delta === undefined ? undefined : delta >= 15,
    },
    {
      label: 'Subida continua',
      detail: lift ? (lift.usesBall ? 'Balón' : 'Mano') + ' · ' + lift.pauses + ' pausas y ' + lift.reversals + ' retrocesos'
        : 'Falta seguir la mano o el balón hasta el tiro.',
      pass: lift && lift.pauses === 0 && lift.reversals === 0,
    },
    {
      label: 'Brazo arriba al final',
      detail: hold === undefined ? 'Falta ver el final del gesto.'
        : (report?.holdLimited ? 'Al menos ' : '') + (hold / 10).toFixed(1).replace('.', ',') + ' s · referencia ≥ 0,3 s',
      pass: hold === undefined || (report?.holdLimited && hold < 3) ? undefined : hold >= 3,
    },
  ];
  const measured = checks.filter(check => check.pass !== undefined).length;
  const passed = checks.filter(check => check.pass).length;
  const percent = measured >= 3 && elbow !== undefined && (report?.stance || report?.preparation || lift)
    ? Math.round(100 * passed / measured) : undefined;
  return { checks, measured, passed, percent };
}
