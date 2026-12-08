import type { ImageSourcePropType } from 'react-native';
import profiles from './coach-specialists.json';

export type CoachSpecialty = keyof typeof profiles;
export type SpecialistReplyPose = keyof typeof profiles.tecnica.replyPoses | keyof typeof profiles.gimnasio.replyPoses;
type SpecialistPose = 'saluda' | 'observa' | SpecialistReplyPose;

export const specialistCoaches = {
  tecnica: { ...profiles.tecnica, portrait: require('../assets/coach-malik.png'), background: '#1B3944' },
  gimnasio: { ...profiles.gimnasio, portrait: require('../assets/coach-nico.png'), background: '#253B2C' },
};

const portraits: Record<CoachSpecialty, Partial<Record<SpecialistPose, ImageSourcePropType>>> = {
  tecnica: {
    saluda: require('../assets/coach-malik-poses/01-saluda.png'),
    observa: require('../assets/coach-malik-poses/02-observa.png'),
    explica: require('../assets/coach-malik-poses/03-explica.png'),
    'muestra-tiro': require('../assets/coach-malik-poses/04-muestra-el-tiro-zurdo.png'),
    celebra: require('../assets/coach-malik-poses/05-celebra.png'),
  },
  gimnasio: {
    saluda: require('../assets/coach-nico-poses/01-saluda.png'),
    observa: require('../assets/coach-nico-poses/02-observa.png'),
    explica: require('../assets/coach-nico-poses/03-explica.png'),
    'corrige-control': require('../assets/coach-nico-poses/04-corrige-el-control.png'),
    anima: require('../assets/coach-nico-poses/05-anima.png'),
  },
};

export function specialistPortrait(specialty: CoachSpecialty, pose: SpecialistPose = 'explica') {
  return portraits[specialty][pose] ?? specialistCoaches[specialty].portrait;
}
