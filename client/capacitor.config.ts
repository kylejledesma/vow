import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vow.app',
  appName: 'Vow',
  webDir: 'dist',
  server: {
    // Points the wrapped app at the Vite dev server on this machine's LAN
    // address, so the phone and computer must be on the same Wi-Fi network.
    // Replace the IP if this machine's address changes, or swap this whole
    // `server` block for a real deployed URL once the app is hosted.
    url: 'http://192.168.86.250:5173',
    cleartext: true,
  },
};

export default config;
