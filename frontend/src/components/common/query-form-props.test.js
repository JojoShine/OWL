import { describe, expect, it, vi } from 'vitest';
import { queryFormProps } from './query-form-props';

describe('queryFormProps', () => {
  it('preserves an exact all keyword in a text filter', () => {
    const onChange = vi.fn();
    const props = queryFormProps({ fields: [{ name: 'keyword', type: 'text' }], values: {}, onChange });

    props.onValuesChange({ keyword: 'all' });

    expect(onChange).toHaveBeenCalledWith({ keyword: 'all' });
  });

  it('distinguishes an empty all-option from a selected value named all', () => {
    const onChange = vi.fn();
    const props = queryFormProps({
      fields: [{ name: 'category', type: 'select', options: [
        { value: '', label: '全部' },
        { value: 'all', label: 'all' },
      ] }],
      values: {},
      onChange,
    });

    props.onValuesChange({ category: 'all' });
    props.onValuesChange({ category: '' });

    expect(props.fields).toEqual([{ name: 'category', value: '' }]);
    expect(onChange.mock.calls).toEqual([[{ category: 'all' }], [{ category: '' }]]);
  });

  it('continues normalizing the existing all-option and supports preserving it', () => {
    const onChange = vi.fn();
    const options = [{ value: 'all', label: '全部' }, { value: 'active', label: '启用' }];
    const props = queryFormProps({
      fields: [
        { name: 'status', type: 'select', options },
        { name: 'state', type: 'select', options, preserveAllValue: true },
      ],
      values: {},
      onChange,
    });

    props.onValuesChange({ status: 'all', state: 'all' });

    expect(onChange).toHaveBeenCalledWith({ status: '', state: 'all' });
  });
});
