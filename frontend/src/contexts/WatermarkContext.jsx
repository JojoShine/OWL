
import { createContext, useContext } from 'react';
import { watermarkApi } from '@/lib/api';
import { useStartupData } from '@/lib/hooks/use-startup-data';

const WatermarkContext = createContext();
const defaultConfig = {
  enabled: false,
  lines: [],
  font_size: 20,
  font_weight: '400',
  color: '#000000',
  opacity: 0.1,
  rotation: 45,
  spacing: 200,
};
const fetchConfig = async () => (await watermarkApi.getRendered()).data;

export function WatermarkProvider({ children }) {
  const { data: config, isLoading, refresh: loadConfig } = useStartupData('watermark', fetchConfig, defaultConfig);

  const updateConfig = async (newConfig) => {
    try {
      await watermarkApi.updateConfig(newConfig);
      return true;
    } catch (error) {
      console.error('更新水印配置失败:', error);
      throw error;
    }
  };

  const value = {
    config,
    isLoading,
    loadConfig,
    updateConfig,
  };

  return (
    <WatermarkContext.Provider value={value}>
      {children}
    </WatermarkContext.Provider>
  );
}

export function useWatermark() {
  const context = useContext(WatermarkContext);
  if (!context) {
    throw new Error('useWatermark必须在WatermarkProvider内使用');
  }
  return context;
}

export default WatermarkContext;
