import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '@/components/layout/theme/theme-provider';
import { OwlAppearanceProvider } from '@/components/layout/theme/appearance-provider';
import { useAppearance } from '@/contexts/AppearanceContext';
import DashboardCard from './DashboardCard';

const plot = vi.hoisted(() => vi.fn(() => null));
vi.mock('@ant-design/plots', () => ({ Area: plot, Column: plot, Line: plot, Pie: plot }));

it('plots numeric SQL results using the configured fields and keeps zero counts', () => {
  render(
    <ThemeProvider>
      <DashboardCard
        title="角色用户数排行"
        mode="bar"
        xKey="role_name"
        dataKey="member_count"
        unit="人"
        data={[
          { role_name: '管理员', member_count: '12' },
          { role_name: '访客', member_count: 0 },
          { role_name: '未统计', member_count: null },
        ]}
      />
    </ThemeProvider>
  );

  expect(plot.mock.calls.at(-1)?.[0].data).toEqual([
    { label: '管理员', value: 12 },
    { label: '访客', value: 0 },
  ]);
  expect(screen.getByText('人')).toBeInTheDocument();
});

function AppearanceControls() {
  const { setSceneTheme } = useAppearance();
  const { setTheme } = useTheme();

  return (
    <>
      <button type="button" onClick={() => setSceneTheme('forest')}>墨绿</button>
      <button type="button" onClick={() => setTheme('dark')}>深色</button>
    </>
  );
}

it('updates chart colors when the light palette or display mode changes', () => {
  const options = () => plot.mock.calls.at(-1)?.[0];
  try {
    render(
      <ThemeProvider>
        <OwlAppearanceProvider>
          <AppearanceControls />
          <DashboardCard title="账号状态分布" mode="pie" data={[{ name: '正常', value: 4 }]} />
        </OwlAppearanceProvider>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: '墨绿' }));
    expect(options().theme).toEqual({ type: 'light', color: '#13644c' });
    expect(options().scale.color.range[0]).toBe('#13644c');

    fireEvent.click(screen.getByRole('button', { name: '深色' }));
    expect(options().theme).toEqual({ type: 'dark', color: '#f4f4f5' });
    expect(options().scale.color.range[0]).toBe('#f4f4f5');
  } finally {
    localStorage.clear();
  }
});
