
import { Spin } from 'antd';
import { cn } from '@/lib/utils';

const sizes = { sm: 'small', md: 'medium', lg: 'large' };

/**
 * 统一的 Loading 组件
 * 用于在全系统统一 loading 样式
 *
 * @param {Object} props
 * @param {string} props.size - 大小: 'sm' | 'md' | 'lg' (默认: 'md')
 * @param {string} props.text - 加载文本 (默认: '加载中...')
 * @param {string} props.className - 外层容器额外类名
 * @param {boolean} props.fullHeight - 是否填满容器高度 (默认: false)
 */
export function Loading({
  size = 'md',
  text = '加载中...',
  className = '',
  fullHeight = false,
}) {
  const heightClass = fullHeight ? 'h-64 md:h-96 lg:h-[500px]' : '';
  const isCompact = size === 'sm';

  return (
    <div
      className={cn('flex items-center justify-center', heightClass, className)}
    >
      <Spin
        role="status"
        size={sizes[size]}
        description={text}
        className="motion-reduce:[&_*]:animate-none!"
        classNames={{ description: cn('text-muted-foreground', isCompact && 'text-xs') }}
        styles={{ section: {
          display: 'inline-flex', alignItems: 'center',
          flexDirection: isCompact ? 'row' : 'column', gap: isCompact ? 8 : 12,
        } }}
      />
    </div>
  );
}

export default Loading;
