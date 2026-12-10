
import { createContext, useContext, useEffect, useMemo } from 'react';
import { menuApi, systemConfigApi } from '@/lib/api';
import { useStartupData } from '@/lib/hooks/use-startup-data';
import { invalidateStartupData } from '@/lib/utils/startup-cache';
import { useSocket } from './SocketContext';

const AppShellDataContext = createContext(null);
const emptyMenus = { businessMenus: [], systemMenus: [] };
const fetchMenus = async () => {
  const { data } = await menuApi.getUserMenus();
  return { businessMenus: data?.businessMenus || [], systemMenus: data?.systemMenus || [] };
};
const fetchSystemConfig = async () => (await systemConfigApi.getConfig()).data;

export function AppShellDataProvider({ children }) {
  const { data: menuData, isLoading, refresh: refreshMenus } = useStartupData('menus', fetchMenus, null);
  const { businessMenus, systemMenus } = menuData ?? emptyMenus;
  const menusLoading = isLoading && !menuData;
  const { data: systemConfig, refresh: refreshSystemConfig } = useStartupData('system-config', fetchSystemConfig, {});
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected) return undefined;
    const onMenuUpdated = () => invalidateStartupData('menus');
    socket.on('menu:updated', onMenuUpdated);
    return () => socket.off('menu:updated', onMenuUpdated);
  }, [socket, isConnected]);

  const value = useMemo(() => ({
    businessMenus,
    systemMenus,
    menusLoading,
    systemConfig,
    refreshMenus,
    refreshSystemConfig,
  }), [businessMenus, systemMenus, menusLoading, systemConfig, refreshMenus, refreshSystemConfig]);

  return <AppShellDataContext.Provider value={value}>{children}</AppShellDataContext.Provider>;
}
export function useAppShellData() {
  const context = useContext(AppShellDataContext);
  if (!context) throw new Error('useAppShellData must be used within AppShellDataProvider');
  return context;
}
