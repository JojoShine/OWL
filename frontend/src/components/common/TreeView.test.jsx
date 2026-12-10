import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TreeView } from './TreeView';

it('expands a controlled Ant Design tree by keyboard and keeps node actions independent', async () => {
  const edit = vi.fn();
  const child = { id: 2, name: '子部门' };
  const data = [{ id: 0, name: '总部', items: [child] }];

  function Example() {
    const [expanded, setExpanded] = useState(new Set());
    return <TreeView
      data={data}
      getChildren={(node) => node.items}
      expandedIds={expanded}
      onToggleExpand={(id) => setExpanded(expanded.has(id) ? new Set() : new Set([id]))}
      renderNode={(node) => <><span>{node.name}</span><button onClick={() => edit(node)}>编辑{node.name}</button></>}
    />;
  }

  const user = userEvent.setup();
  render(<Example />);
  expect(screen.getByRole('tree')).toBeInTheDocument();
  expect(screen.queryByText('子部门')).not.toBeInTheDocument();

  screen.getByRole('button', { name: '展开总部' }).focus();
  await user.keyboard('{Enter}');
  await user.click(screen.getByRole('button', { name: '编辑子部门' }));
  expect(edit).toHaveBeenCalledWith(child);
  expect(screen.getByText('子部门')).toBeVisible();
  expect(screen.getByRole('tree').querySelector('.ant-tree-switcher-leaf-line')).toBeNull();

  await user.click(screen.getByRole('button', { name: '收起总部' }));
  expect(screen.queryByText('子部门')).not.toBeInTheDocument();
});
