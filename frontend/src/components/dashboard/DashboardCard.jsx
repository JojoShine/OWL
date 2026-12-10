import { useMemo } from 'react';
import { Area, Column, Line, Pie } from '@ant-design/plots';
import { Card, Empty, theme, Typography } from 'antd';
import { useTheme } from '@/components/layout/theme/theme-provider';

const PLOTS = { area: Area, bar: Column, line: Line, pie: Pie };

export default function DashboardCard({ title, data, mode = 'bar', dataKey = 'value', xKey = 'name', unit = '' }) {
  const { resolvedTheme } = useTheme();
  const { token } = theme.useToken();

  const points = useMemo(() => (data ?? []).flatMap((row) => {
    const label = row[xKey];
    const raw = row[dataKey];
    if (label == null || (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim()))) return [];
    const value = Number(raw);

    return Number.isFinite(value) && (mode !== 'pie' || value > 0)
      ? [{ label: String(label), value }]
      : [];
  }), [data, dataKey, mode, xKey]);

  const Plot = PLOTS[mode] ?? Column;
  const axis = { title: false, labelFill: token.colorTextSecondary, labelOpacity: 1, labelFontSize: 11 };
  const valueAxis = {
    ...axis,
    grid: true,
    gridStroke: token.colorBorderSecondary,
    gridStrokeOpacity: 1,
    ...(points.every(({ value }) => Number.isInteger(value)) && { tickFilter: Number.isInteger }),
  };
  const options = mode === 'pie' ? {
    angleField: 'value',
    colorField: 'label',
    innerRadius: 0.58,
    legend: { color: { title: false, position: 'bottom' } },
    scale: {
      color: {
        range: [token.colorPrimary, token.colorWarning, token.colorInfo, token.colorError, token.colorSuccess],
      },
    },
    style: { stroke: token.colorBgContainer, lineWidth: 2 },
  } : {
    xField: 'label',
    yField: 'value',
    axis: {
      x: { ...axis, labelAutoHide: true, labelAutoRotate: false },
      y: valueAxis,
    },
    scale: { y: { zero: true, nice: true, ...(points.every(({ value }) => value === 0) && { domainMax: 1 }) } },
    ...(mode === 'line' && {
      style: { lineWidth: 2 },
    }),
    ...(mode === 'area' && {
      style: { fillOpacity: 0.16 },
      line: { style: { lineWidth: 2 } },
    }),
    ...((mode === 'line' || mode === 'area') && points.length === 1 && {
      point: { shapeField: 'circle', sizeField: 3 },
    }),
    ...(mode === 'bar' && {
      style: { radiusTopLeft: 4, radiusTopRight: 4, maxWidth: 38 },
    }),
  };

  return (
    <Card
      size="small"
      title={title}
      className="min-w-0"
      extra={unit && <Typography.Text type="secondary">{unit}</Typography.Text>}
    >
      <div className="h-56">
        {points.length > 0 ? (
          <Plot
            {...options}
            data={points}
            height={224}
            autoFit
            animate={false}
            theme={{ type: resolvedTheme === 'dark' ? 'dark' : 'light', color: token.colorPrimary }}
            tooltip={{
              title: 'label',
              items: [{ field: 'value', name: dataKey === 'value' ? '数值' : dataKey, valueFormatter: (value) => unit ? `${value} ${unit}` : String(value) }],
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无图表数据" />
          </div>
        )}
      </div>
    </Card>
  );
}
