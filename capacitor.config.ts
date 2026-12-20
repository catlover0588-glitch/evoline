import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.evoline.app',
  appName: 'Evoline',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};

export default config;
