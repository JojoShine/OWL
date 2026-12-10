import { SCENE_THEMES, type SceneTheme } from './presets';

export type { SceneTheme } from './presets';

export function isSceneTheme(value: unknown): value is SceneTheme {
  return SCENE_THEMES.some((preset) => preset.value === value);
}

export function resolveSceneTheme(personal: string | null, project: string | null): SceneTheme {
  return isSceneTheme(personal) ? personal : isSceneTheme(project) ? project : 'general';
}
