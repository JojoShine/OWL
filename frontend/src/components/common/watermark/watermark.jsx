
import { useEffect, useState } from 'react';
import { Watermark as AntWatermark } from 'antd';
import { useTheme } from '@/components/layout/theme/theme-provider';

// 格式化时间戳（精确到分钟）
function formatTimestamp() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function Watermark({
  lines = [],
  fontSize = 20,
  fontWeight = '400',
  color = '#000000',
  opacity = 0.1,
  rotation = 45,
  spacing = 200,
  enabled = true,
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [currentTime, setCurrentTime] = useState(formatTimestamp);

  useEffect(() => {
    if (!enabled) return;

    let timeout;
    const tick = () => {
      setCurrentTime(formatTimestamp());
      timeout = setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    tick();
    return () => clearTimeout(timeout);
  }, [enabled]);

  if (!enabled) return null;

  let watermarkColor = color;
  if (isDark && color === '#000000') {
    watermarkColor = '#ffffff';
  } else if (!isDark && color === '#ffffff') {
    watermarkColor = '#000000';
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[99999]" aria-hidden="true">
      <AntWatermark
        className="h-full"
        content={[...lines.filter(Boolean).flatMap((line) => String(line).split('\n')), currentTime]}
        font={{ color: watermarkColor, fontSize, fontWeight }}
        rotate={rotation}
        gap={[spacing, spacing]}
        style={{ opacity }}
      />
    </div>
  );
}

export default Watermark;
