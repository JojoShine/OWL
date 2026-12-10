import axios from '../../utils/http-client';

export const roleApi = {
  // 获取角色列表
  getRoles: (params, config) => axios.get('/roles', { params, ...config }),

  // 获取角色详情
  getRole: (id, config) => axios.get(`/roles/${id}`, config),

  // 创建角色
  createRole: (data) => axios.post('/roles', data),

  // 更新角色
  updateRole: (id, data) => axios.put(`/roles/${id}`, data),

  // 删除角色
  deleteRole: (id) => axios.delete(`/roles/${id}`),
};
