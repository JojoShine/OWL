import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { HierarchyViews } from './HierarchyViews';

it('switches from a nested tree to a flat list with parent names and the same actions', async () => {
  const edit = vi.fn();
  const nodes = [{ id: 'parent', name: '总部', children: [{ id: 'child', name: '研发组' }] }];

  function Example() {
    const [expandedIds, setExpandedIds] = useState(new Set());
    return <HierarchyViews
      data={nodes}
      columns={[{ key: 'name', label: '名称' }, { key: 'parentName', label: '上级部门' }]}
      renderNode={(node, actions) => <>{node.name}{actions}</>}
      actions={(node) => <button onClick={() => edit(node.id)}>编辑 {node.name}</button>}
      expandedIds={expandedIds}
      onExpandedIdsChange={setExpandedIds}
    />;
  }

  const user = userEvent.setup();
  render(<Example />);
  expect(screen.getByRole('tree')).toBeInTheDocument();
  expect(screen.queryByText('研发组')).not.toBeInTheDocument();

  await user.click(screen.getByText('列表'));
  const child = within(await screen.findByRole('row', { name: /研发组/ }));
  expect(child.getByRole('cell', { name: '总部' })).toBeInTheDocument();
  await user.click(child.getByRole('button', { name: '编辑 研发组' }));
  expect(edit).toHaveBeenCalledExactlyOnceWith('child');

  await user.click(screen.getByText('树形'));
  await user.click(screen.getByRole('button', { name: '全部展开' }));
  expect(screen.getByRole('button', { name: '编辑 研发组' })).toBeVisible();
});
