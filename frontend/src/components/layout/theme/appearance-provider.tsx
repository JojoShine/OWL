
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { App, ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useTheme } from '@/components/layout/theme/theme-provider';
import { AppearanceProvider, useAppearance } from '@/contexts/AppearanceContext';
import { sceneTokens, SCENE_THEMES } from '@/lib/theme/presets';

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const darkSceneAlgorithm: typeof theme.darkAlgorithm = (seed) => ({
  ...theme.darkAlgorithm(seed),
  colorPrimary: seed.colorPrimary,
  colorLink: seed.colorPrimary,
});

function ThemeBridge({ children }: { children: ReactNode }) {
  const { sceneTheme, sidebarColorMode } = useAppearance();
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  const scene = dark ? 'general' : sceneTheme;
  const sidebarMode = dark ? 'selected' : sidebarColorMode;
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const config = useMemo(() => {
    const settings = sceneTokens(scene, dark);
    return { ...settings, algorithm: dark ? darkSceneAlgorithm : theme.defaultAlgorithm, token: { ...settings.token, motion: !reducedMotion } };
  }, [scene, dark, reducedMotion]);
  const { colorPrimary, colorTextLightSolid, controlItemBgActive } = config.token;
  useClientLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-blue', 'theme-green', 'theme-purple', 'theme-orange', 'theme-red', 'theme-cyan');
    const preset = SCENE_THEMES.find((item) => item.value === scene)!;
    if (preset.legacy !== 'default') root.classList.add(`theme-${preset.legacy}`);
    root.dataset.scene = scene;
    root.dataset.sidebarColorMode = sidebarMode;
    root.style.setProperty('--owl-scene-primary', colorPrimary);
    root.style.setProperty('--owl-scene-primary-foreground', colorTextLightSolid);
    root.style.setProperty('--owl-scene-selection', controlItemBgActive);
    root.style.setProperty('--owl-scene-sidebar-base', preset.color);
  }, [scene, sidebarMode, colorPrimary, colorTextLightSolid, controlItemBgActive]);
  return <ConfigProvider locale={zhCN} theme={config}><App component={false}>{children}</App></ConfigProvider>;
}

export function OwlAppearanceProvider({ children }: { children: ReactNode }) {
  return <AppearanceProvider><ThemeBridge>{children}</ThemeBridge></AppearanceProvider>;
}
