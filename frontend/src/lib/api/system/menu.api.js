import axios from '../../utils/http-client';
import { invalidateStartupDataAfter } from '@/lib/utils/startup-cache';

export const menuApi = {
  // 获取菜单树
  getMenuTree: () => axios.get('/menus/tree'),

  // 获取用户菜单树（根据用户权限）
  getUserMenus: () => axios.get('/menus/user-tree'),

  // 获取菜单列表（分页）
  getMenus: (params) => axios.get('/menus', { params }),

  // 获取菜单详情
  getMenu: (id) => axios.get(`/menus/${id}`),

  // 创建菜单
  createMenu: (data) => invalidateStartupDataAfter(axios.post('/menus', data), 'menus'),

  // 更新菜单
  updateMenu: (id, data) => invalidateStartupDataAfter(axios.put(`/menus/${id}`, data), 'menus'),

  // 删除菜单
  deleteMenu: (id) => invalidateStartupDataAfter(axios.delete(`/menus/${id}`), 'menus'),

  // 预览菜单将要生成的权限
  previewPermissions: (data) => axios.post('/menus/preview-permissions', data),
};
