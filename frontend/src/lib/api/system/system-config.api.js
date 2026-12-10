import axios from '@/lib/utils/http-client';
import { invalidateStartupDataAfter } from '@/lib/utils/startup-cache';

export const systemConfigApi = {
  // 获取系统配置
  getConfig: () => axios.get('/system-config'),

  // 更新系统配置
  updateConfig: (data) => invalidateStartupDataAfter(axios.put('/system-config', data), 'system-config'),

  // 上传 Logo
  uploadLogo: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return invalidateStartupDataAfter(axios.post('/system-config/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }), 'system-config');
  },

  // 上传登录背景
  uploadLoginBg: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return invalidateStartupDataAfter(axios.post('/system-config/login-bg', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }), 'system-config');
  },
};
