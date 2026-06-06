import type { IsleSkin } from './skinGenerator';

export interface PersonalPreset {
  id: string;
  name: string;
  description: string;
  skin: IsleSkin;
  createdAt: number;
}

const STORAGE_KEY = 'isle-personal-presets';

export function loadPersonalPresets(): PersonalPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePersonalPresets(presets: PersonalPreset[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}
