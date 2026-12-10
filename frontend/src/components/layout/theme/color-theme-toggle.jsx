
import { Palette, RotateCcw } from 'lucide-react';
import { useAppearance } from '@/contexts/AppearanceContext';
import { SCENE_THEMES } from '@/lib/theme/presets';
import { Button } from '@/components/ui/button';
import { useTheme } from './theme-provider';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

export function ColorThemeToggle() {
  const { sceneTheme, setSceneTheme, resetSceneTheme, sidebarColorMode, setSidebarColorMode, mounted, isPersonal } = useAppearance();
  const { resolvedTheme, setTheme } = useTheme();
  const current = SCENE_THEMES.find((scene) => scene.value === sceneTheme);
  const dark = resolvedTheme === 'dark';
  const label = dark ? '外观：深色' : `外观：浅色，${current.label}`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" disabled={!mounted} aria-label={label} title={label} aria-haspopup="menu" className="text-muted-foreground hover:text-foreground">
          <Palette aria-hidden="true" className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>显示模式</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={resolvedTheme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light">浅色</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">深色</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        {!dark && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>配色</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sceneTheme} onValueChange={setSceneTheme}>
              {SCENE_THEMES.map((scene) => (
                <DropdownMenuRadioItem key={scene.value} value={scene.value}>
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: scene.color }} />
                    {scene.label}
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuItem disabled={!isPersonal} onSelect={resetSceneTheme}>
              <RotateCcw className="h-4 w-4" />恢复项目默认
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>侧栏背景</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sidebarColorMode} onValueChange={setSidebarColorMode}>
              <DropdownMenuRadioItem value="selected">仅选中项</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="full">整个侧栏</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
