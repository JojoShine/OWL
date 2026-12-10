import { describe, expect, it } from 'vitest';
import { theme, type ThemeConfig } from 'antd';
import { sceneTokens, SCENE_THEMES } from './presets';

function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map((part) => {
    const value = parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

describe('scene selection contrast', () => {
  it.each([
    ...SCENE_THEMES.map(({ value }) => ({ scene: value, dark: false })),
    { scene: 'general' as const, dark: true },
  ])('$scene (dark: $dark) keeps selected text readable', ({ scene, dark }) => {
    const tokens = theme.getDesignToken({ ...sceneTokens(scene, dark), algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm });
    const levels = [luminance(tokens.colorText), luminance(tokens.controlItemBgActive)].sort((a, b) => b - a);
    expect((levels[0] + 0.05) / (levels[1] + 0.05)).toBeGreaterThanOrEqual(4.5);
    if (!dark) expect(luminance(tokens.controlItemBgActive)).toBeGreaterThan(0.75);
  });
});

describe('dark primary buttons', () => {
  it('keeps white labels readable at rest, on hover and when pressed', () => {
    const config: ThemeConfig = sceneTokens('general', true);
    const { colorPrimary, colorPrimaryHover, colorPrimaryActive, primaryColor } = config.components!.Button!;
    expect(primaryColor).toBe('#ffffff');

    for (const background of [colorPrimary, colorPrimaryHover, colorPrimaryActive]) {
      expect(background).toBeDefined();
      expect(1.05 / (luminance(background!) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it('uses the same dark appearance tokens for every saved light palette', () => {
  const darkAppearance = sceneTokens('general', true);
  for (const { value } of SCENE_THEMES) {
    expect(sceneTokens(value, true)).toEqual(darkAppearance);
  }
});

it('uses a neutral gray workspace for every light palette', () => {
  for (const { value } of SCENE_THEMES) {
    expect(sceneTokens(value, false).token.colorBgLayout).toBe('#f5f6f8');
  }
});
