import { Fragment, createElement } from 'react';
import dayjs from 'dayjs';

const rangeFormat = {
  dateRange: 'YYYY-MM-DD',
  dateTimeRange: 'YYYY-MM-DD HH:mm:ss',
};

const valueTypes = { number: 'digit', combobox: 'select' };

function toDate(value) {
  const date = value ? dayjs(value) : null;
  return date?.isValid() ? date : null;
}

function allOptionValue(field) {
  if (field.type !== 'select' && field.type !== 'combobox') return undefined;
  if (field.allValue !== undefined) return field.allValue;
  if (field.options?.some(({ value }) => value === '')) return '';
  return field.options?.find(({ value }) => value === 'all')?.value;
}

function formValue(field, value) {
  if (rangeFormat[field.type]) {
    const start = toDate(value?.start);
    const end = toDate(value?.end);
    return start || end ? [start, end] : undefined;
  }
  if (field.type === 'date') return toDate(value);
  if (field.type === 'select' && (value == null || value === '')) {
    return allOptionValue(field);
  }
  return value;
}

function filterValue(field, value) {
  if (rangeFormat[field.type]) {
    const format = rangeFormat[field.type];
    return {
      start: value?.[0]?.format(format) ?? '',
      end: value?.[1]?.format(format) ?? '',
    };
  }
  if (field.type === 'date') return value?.format('YYYY-MM-DD') ?? '';
  if (field.type === 'number') return String(value ?? '');
  const allValue = allOptionValue(field);
  if (!field.preserveAllValue && allValue !== undefined && value === allValue) return field.emptyValue ?? '';
  return value ?? (field.preserveAllValue ? field.allValue ?? 'all' : '');
}

function queryColumn(field) {
  const { name, label, placeholder, type = 'text', options } = field;
  const range = Boolean(rangeFormat[type]);
  return {
    dataIndex: name,
    title: label || (range ? '时间范围' : undefined),
    valueType: valueTypes[type] ?? type,
    fieldProps: {
      'aria-label': label || placeholder || (range ? '时间范围' : name),
      ...(range ? {
        allowEmpty: [true, true],
        placeholder: type === 'dateTimeRange' ? ['开始时间', '结束时间'] : ['开始日期', '结束日期'],
      } : { placeholder }),
      ...(options && {
        options,
        showSearch: type === 'combobox' ? { optionFilterProp: 'label' } : false,
      }),
      ...(type === 'number' && { stringMode: true }),
    },
  };
}

export function queryFormProps({ fields, values, onChange, onSearch, onReset, rightActions }) {
  return {
    layoutType: 'QueryFilter',
    labelWidth: 'auto',
    defaultCollapsed: false,
    autoFocusFirstInput: false,
    role: 'search',
    'aria-label': '列表检索',
    searchText: '查询',
    resetText: '重置',
    style: { padding: 0 },
    containerStyle: { width: '100%' },
    dateFormatter: false,
    submitter: {
      submitButtonProps: { autoInsertSpace: false },
      resetButtonProps: { autoInsertSpace: false },
    },
    columns: fields.map(queryColumn),
    fields: fields.map((field) => ({ name: field.name, value: formValue(field, values[field.name]) })),
    onValuesChange: (changed) => {
      const nextValues = { ...values };
      fields.forEach((field) => {
        if (Object.hasOwn(changed, field.name)) nextValues[field.name] = filterValue(field, changed[field.name]);
      });
      onChange(nextValues);
    },
    onFinish: () => onSearch(),
    onReset,
    ...(rightActions && {
      optionRender: (_, __, buttons) => [...buttons, createElement(Fragment, { key: 'right-actions' }, rightActions)],
    }),
  };
}
