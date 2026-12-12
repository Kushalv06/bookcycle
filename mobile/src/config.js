import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_EMULATOR_URL = 'http://10.0.2.2:5000';
const DEFAULT_PHONE_URL = 'http://localhost:5000';

// Default base URL
export const DEFAULT_BASE_URL = DEFAULT_PHONE_URL;

let currentBaseUrl = DEFAULT_BASE_URL;

export async function initConfig() {
  try {
    const saved = await AsyncStorage.getItem('custom_server_url');
    if (saved && saved.trim()) {
      currentBaseUrl = saved.trim().replace(/\/+$/, '');
    }
  } catch (e) {}
  return currentBaseUrl;
}

export async function setServerUrl(url) {
  let clean = (url || '').trim().replace(/\/+$/, '');
  if (!clean) {
    clean = DEFAULT_BASE_URL;
    await AsyncStorage.removeItem('custom_server_url');
  } else {
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = 'https://' + clean;
    }
    await AsyncStorage.setItem('custom_server_url', clean);
  }
  currentBaseUrl = clean;
  return currentBaseUrl;
}

export function getServerUrl() {
  return currentBaseUrl;
}

export function getApiUrl() {
  return currentBaseUrl + '/api';
}

