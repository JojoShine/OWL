import type { ThemeConfig } from 'antd';

export const SCENE_THEMES = [
  { value: 'general', label: '通用', color: '#25282d', selection: '#eef0f3', focus: 'rgba(37, 40, 45, 0.12)', legacy: 'default' },
  { value: 'government-service', label: '政务蓝', color: '#1677d2', selection: '#edf3fc', focus: 'rgba(22, 119, 210, 0.12)', legacy: 'blue' },
  { value: 'forest', label: '墨绿', color: '#13644c', selection: '#e8f5ee', focus: 'rgba(19, 100, 76, 0.12)', legacy: 'green' },
  { value: 'violet', label: '紫色', color: '#6843ad', selection: '#f2edfa', focus: 'rgba(104, 67, 173, 0.12)', legacy: 'purple' },
] as const;

export type SceneTheme = (typeof SCENE_THEMES)[number]['value'];

const DARK_PALETTE = {
  color: '#f4f4f5',
  selection: '#34343a',
  focus: 'rgba(244, 244, 245, 0.16)',
};

export function sceneTokens(scene: SceneTheme, dark: boolean) {
  const palette = dark ? DARK_PALETTE : SCENE_THEMES.find((item) => item.value === scene)!;
  return {
    token: {
      colorPrimary: palette.color,
      controlItemBgActive: palette.selection,
      controlItemBgActiveHover: palette.selection,
      controlOutline: palette.focus,
      colorLink: palette.color,
      colorTextLightSolid: dark ? '#18181b' : '#ffffff',
      colorBgBase: dark ? '#18181b' : '#ffffff',
      colorBgContainer: dark ? '#18181b' : '#ffffff',
      colorBgElevated: dark ? '#202023' : '#ffffff',
      colorBgLayout: dark ? '#0b0b0c' : '#f5f6f8',
      colorText: dark ? '#f1f1f2' : '#1f2328',
      colorTextSecondary: dark ? '#a1a1aa' : '#69707a',
      colorBorder: dark ? '#3b3b42' : '#d4d7dc',
      colorBorderSecondary: dark ? '#2e2e33' : '#e3e5e8',
      colorError: dark ? '#fb7185' : '#d92d20',
      colorSuccess: dark ? '#71c9a5' : '#16805b',
      colorWarning: dark ? '#e3b775' : '#a56b16',
      fontFamily: 'var(--font-geist-sans), -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
      fontSize: 14,
      borderRadius: 6,
      controlHeight: 36,
      controlOutlineWidth: 2,
      motionDurationFast: '0.12s',
      motionDurationMid: '0.18s',
      motionDurationSlow: '0.24s',
    },
    components: {
      Select: { activeOutlineColor: 'transparent', controlOutlineWidth: 0 },
      Input: { activeShadow: 'none', errorActiveShadow: 'none', warningActiveShadow: 'none' },
      Button: {
        primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none', fontWeight: 500,
        ...(dark && {
          colorPrimary: '#545b68',
          colorPrimaryHover: '#5f6673',
          colorPrimaryActive: '#474e5a',
          primaryColor: '#ffffff',
          defaultHoverColor: palette.color,
          defaultHoverBorderColor: palette.color,
          defaultActiveColor: palette.color,
          defaultActiveBorderColor: palette.color,
        }),
      },
      Modal: { titleFontSize: 18, titleLineHeight: 1.5 },
      Form: { itemMarginBottom: 16, labelColor: dark ? '#e4e4e7' : '#34383e' },
      ...(!dark && {
        Tag: {
          colorSuccessBg: '#eaf7ef', colorSuccessBorder: '#b7dfc9',
          colorWarningBg: '#fff8e9', colorWarningBorder: '#f0d6a4',
        },
      }),
    },
  } satisfies ThemeConfig;
}
