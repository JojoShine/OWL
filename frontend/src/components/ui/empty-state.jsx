
import { Empty } from 'antd';
import { InboxIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon: Icon = InboxIcon,
  title = '暂无数据',
  description,
  action,
  compact = false,
  className,
}) {
  return (
    <Empty
      className={cn(
        'w-full text-center',
        compact ? 'py-4' : 'py-10',
        className
      )}
      image={<Icon aria-hidden="true" strokeWidth={1.5} />}
      classNames={{ image: 'mx-auto rounded-2xl bg-muted/35 text-muted-foreground/60' }}
      styles={{
        root: { marginInline: 0 },
        image: {
          display: 'grid', placeItems: 'center',
          width: compact ? 36 : 48, height: compact ? 36 : 48,
        },
      }}
      description={(
        <div className="mx-auto max-w-sm space-y-1.5">
          <p className={cn('text-muted-foreground', compact ? 'text-sm' : 'text-base')}>{title}</p>
          {description && <p className={cn('text-muted-foreground', compact ? 'text-xs' : 'text-sm')}>{description}</p>}
        </div>
      )}
    >
      {action}
    </Empty>
  );
}

export default EmptyState;
