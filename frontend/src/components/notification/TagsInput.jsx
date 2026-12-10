
import React, { useState } from 'react';
import { Tag } from 'antd';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

/**
 * 标签输入组件
 */
export default function TagsInput({ value = [], onChange }) {
  const [inputValue, setInputValue] = useState('');

  const handleAdd = () => {
    const tag = inputValue.trim();
    if (tag && !value.includes(tag)) {
      onChange([...value, tag]);
      setInputValue('');
    }
  };

  const handleRemove = (tagToRemove) => {
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入标签后按回车"
          className="flex-1"
        />
        <Button type="button" variant="outline" onClick={handleAdd}>
          添加
        </Button>
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <Tag key={tag} variant="outlined" closable={{ 'aria-label': `移除标签 ${tag}` }}
              onClose={(event) => {
                event.preventDefault();
                handleRemove(tag);
              }}
            >
              {tag}
            </Tag>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        标签用于分类和筛选模板，例如：monitoring, alert, api
      </p>
    </div>
  );
}
