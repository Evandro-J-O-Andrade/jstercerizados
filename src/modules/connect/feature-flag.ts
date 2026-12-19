export function isJseConnectEnabled(): boolean {
  return import.meta.env.VITE_JSE_CONNECT_ENABLED === 'true';
}
