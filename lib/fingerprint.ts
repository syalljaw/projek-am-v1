/**
 * Utility untuk menghasilkan Device ID unik yang persisten.
 * ID ini disimulasikan sebagai sidik jari perangkat (fingerprint) Alight Motion.
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') {
    return 'AM-DEVICE-SERVER-SIDE';
  }

  const STORAGE_KEY = 'syall_premium_device_id';
  let deviceId = localStorage.getItem(STORAGE_KEY);

  if (!deviceId) {
    // Generate Device ID dengan format AM-XXXX-XXXX-XXXX
    const randHex = (len: number) => {
      const chars = '0123456789ABCDEF';
      let result = '';
      for (let i = 0; i < len; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return result;
    };

    deviceId = `AM-${randHex(4)}-${randHex(4)}-${randHex(4)}`;
    localStorage.setItem(STORAGE_KEY, deviceId);
  }

  return deviceId;
}
