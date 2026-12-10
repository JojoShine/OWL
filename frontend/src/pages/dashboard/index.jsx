import { useState, useEffect } from 'react';
import { Card, Empty, Statistic, Typography } from 'antd';
import DashboardCard from '@/components/dashboard/DashboardCard';
import { dashboardWidgetApi } from '@/lib/api';
import { PageShell } from '@/components/layout/page-shell';
import { useAppShellData } from '@/contexts/AppShellDataContext';

const CHART_GRID = 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3';

function hasPath(menus, targetPath) {
  for (const menu of menus) {
    if (menu.path === targetPath) return true;
    if (menu.children?.length && hasPath(menu.children, targetPath)) return true;
  }
  return false;
}

export default function DashboardPage() {
  const [widgets, setWidgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(true);
  const { businessMenus, systemMenus, menusLoading } = useAppShellData();

  useEffect(() => {
    if (menusLoading) return undefined;
    let active = true;
    const init = async () => {
      try {
        const accessible = hasPath([...businessMenus, ...systemMenus], '/dashboard');
        if (active) setHasAccess(accessible);

        if (accessible) {
          const widgetRes = await dashboardWidgetApi.executeAll();
          if (active) setWidgets(widgetRes.data || []);
        }
      } catch (error) {
        console.error('Failed to init dashboard:', error);
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => { active = false; };
  }, [businessMenus, menusLoading, systemMenus]);

  const metricWidgets = widgets.filter(({ widget }) => widget.widget_type === 'metric');
  const chartWidgets = widgets.filter(({ widget }) => widget.widget_type === 'chart');
  // 根据数量选择合适的列数
  const getMetricCols = (count) => {
    if (count <= 3) return 'grid-cols-1 md:grid-cols-3';
    if (count <= 4) return 'grid-cols-2 md:grid-cols-4';
    if (count <= 5) return 'grid-cols-2 md:grid-cols-5';
    if (count <= 6) return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6';
    return 'grid-cols-2 md:grid-cols-4 lg:grid-cols-5';
  };

  if (loading) {
    return (
      <PageShell className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <Card key={i} size="small" loading />
          ))}
        </div>
        <div className={CHART_GRID}>
          {[...Array(6)].map((_, i) => (
            <Card key={i} size="small" className="min-h-64" loading />
          ))}
        </div>
      </PageShell>
    );
  }

  if (!hasAccess) {
    return null;
  }

  return (
    <PageShell className="space-y-4">
      {metricWidgets.length > 0 && (
        <div className={`grid ${getMetricCols(metricWidgets.length)} gap-3`}>
          {metricWidgets.map(({ widget, data, error }) => {
            const value = data?.[0]?.[widget.data_key] ?? '-';
            return (
              <Card key={widget.id} size="small" className="min-w-0">
                <Statistic
                  title={widget.title}
                  value={value}
                  className="tabular-data"
                  suffix={widget.unit && <Typography.Text type="secondary">{widget.unit}</Typography.Text>}
                />
                {error && <Typography.Text type="danger">{error}</Typography.Text>}
              </Card>
            );
          })}
        </div>
      )}

      {chartWidgets.length > 0 && (
        <div className={CHART_GRID}>
          {chartWidgets.map(({ widget, data, error }) => (
            <DashboardCard
              key={widget.id}
              title={widget.title}
              data={error ? [] : data}
              mode={widget.chart_type || 'bar'}
              dataKey={widget.data_key || 'value'}
              xKey={widget.x_key || 'name'}
              unit={widget.unit || ''}
            />
          ))}
        </div>
      )}
      {widgets.length === 0 && (
        <Card>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无概览组件" />
        </Card>
      )}
    </PageShell>
  );
}
