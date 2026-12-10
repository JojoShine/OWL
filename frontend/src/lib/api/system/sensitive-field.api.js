import axios from '../../utils/http-client';
import { invalidateStartupDataAfter } from '@/lib/utils/startup-cache';

export const sensitiveFieldApi = {
  // 获取敏感字段列表
  getSensitiveFields: (params) => axios.get('/data-security/fields', { params }),

  // 获取敏感字段详情
  getSensitiveField: (id) => axios.get(`/data-security/fields/${id}`),

  // 创建敏感字段配置
  createSensitiveField: (data) => invalidateStartupDataAfter(axios.post('/data-security/fields', data), 'sensitive-fields'),

  // 更新敏感字段配置
  updateSensitiveField: (id, data) => invalidateStartupDataAfter(axios.put(`/data-security/fields/${id}`, data), 'sensitive-fields'),

  // 删除敏感字段配置
  deleteSensitiveField: (id) => invalidateStartupDataAfter(axios.delete(`/data-security/fields/${id}`), 'sensitive-fields'),
};
