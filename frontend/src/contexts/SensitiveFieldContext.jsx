
import { createContext, useContext } from 'react';
import { sensitiveFieldApi } from '@/lib/api';
import { useStartupData } from '@/lib/hooks/use-startup-data';

const SensitiveFieldContext = createContext();

async function fetchSensitiveFields() {
  const fields = [];
  let page = 1;
  let totalPages = 1;

  // 后端限制每页最多 100 条。
  do {
    const { data } = await sensitiveFieldApi.getSensitiveFields({ is_active: 'true', limit: 100, page });
    fields.push(...(data?.data || data?.items || []));
    totalPages = data?.pagination?.totalPages ?? 1;
    page++;
  } while (page <= totalPages);

  return fields;
}

export function SensitiveFieldProvider({ children }) {
  const { data: sensitiveFields, isLoading, refresh: loadSensitiveFields } = useStartupData('sensitive-fields', fetchSensitiveFields, []);

  /**
   * 检查字段是否是敏感字段
   * @param {string} fieldName - 字段名
   * @returns {boolean} 是否是敏感字段
   */
  const isSensitiveField = (fieldName) => {
    return sensitiveFields.some(field => field.field_name === fieldName);
  };

  /**
   * 判断字段是否需要显示编辑按钮（编辑模式专用）
   * @param {string} fieldName - 字段名
   * @param {any} fieldValue - 字段值
   * @returns {boolean} 是否需要显示编辑按钮
   */
  const shouldShowEditButton = (fieldName, fieldValue) => {
    // 字段配置为敏感字段 且 值包含脱敏标记（*）
    return isSensitiveField(fieldName) &&
           fieldValue &&
           typeof fieldValue === 'string' &&
           fieldValue.includes('*');
  };

  /**
   * 获取所有敏感字段名列表
   * @returns {string[]} 字段名数组
   */
  const getSensitiveFieldNames = () => {
    return [...new Set(sensitiveFields.map(field => field.field_name))];
  };

  const value = {
    sensitiveFields,
    isLoading,
    loadSensitiveFields,
    isSensitiveField,
    shouldShowEditButton,
    getSensitiveFieldNames,
  };

  return (
    <SensitiveFieldContext.Provider value={value}>
      {children}
    </SensitiveFieldContext.Provider>
  );
}

export function useSensitiveField() {
  const context = useContext(SensitiveFieldContext);
  if (!context) {
    throw new Error('useSensitiveField必须在SensitiveFieldProvider内使用');
  }
  return context;
}

export default SensitiveFieldContext;
