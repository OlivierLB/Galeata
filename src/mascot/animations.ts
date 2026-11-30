import { t } from '../i18n/index.ts';
export const animations = {
  idle: { file: 'turtle-look.png', columns: 4, frames: [0, 0, 1, 1, 2, 2, 3, 3, 2, 1], fps: 2 },
  thinking: {
    file: 'turtle-think.png',
    columns: 8,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1],
    fps: 7,
  },
  responding: {
    file: 'turtle-respond.png',
    columns: 8,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1],
    fps: 9,
  },
  working: { file: 'turtle-dance.png', columns: 4, frames: [0, 1, 2, 3], fps: 6 },
  waiting: { file: 'turtle-look.png', columns: 4, frames: [1, 1, 3, 3], fps: 1 },
  success: { file: 'turtle-celebrate.png', columns: 4, frames: [0, 1, 2, 3], fps: 6 },
  step: { file: 'turtle-jump.png', columns: 5, frames: [0, 1, 2, 3, 4], fps: 7 },
  goal: { file: 'turtle-goal.png', columns: 5, frames: [0, 1, 2, 3, 4], fps: 7 },
  error: { file: 'turtle-oops.png', columns: 8, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 5 },
} as const;

export type AnimationName = keyof typeof animations;
export type MascotAction =
  | 'text-edit'
  | 'file-opened'
  | 'file-changed'
  | 'file-saved'
  | 'step-completed'
  | 'plan-completed'
  | 'play'
  | 'error';

export const reactions: Record<
  MascotAction,
  { animation: AnimationName; label: string; duration: number }
> = {
  'text-edit': { animation: 'responding', get label() { return t('general', 'writing'); }, duration: 1200 },
  'file-opened': { animation: 'idle', get label() { return t('general', 'readingAFile'); }, duration: 1000 },
  'file-changed': { animation: 'responding', get label() { return t('general', 'aFileChanged'); }, duration: 1400 },
  'file-saved': { animation: 'step', get label() { return t('general', 'fileSaved'); }, duration: 1800 },
  'step-completed': { animation: 'step', get label() { return t('general', 'stepCompleted'); }, duration: 1800 },
  'plan-completed': { animation: 'goal', get label() { return t('general', 'planCompleted'); }, duration: 2800 },
  play: { animation: 'working', get label() { return t('general', 'takingABreak'); }, duration: 2200 },
  error: { animation: 'error', get label() { return t('general', 'aLittleTrouble'); }, duration: 3200 },
};
