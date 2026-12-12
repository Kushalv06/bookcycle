import { Platform } from 'react-native';

/*
  HOW THE APP FINDS THE BACKEND
  -----------------------------
  The Express server runs on your laptop at port 5000. "localhost" inside the phone/emulator
  means the phone itself, so we need a different address:

  1. Android EMULATOR (Android Studio)  -> 10.0.2.2   (special alias for the laptop). Default below.
  2. REAL PHONE, USB cable              -> run `adb reverse tcp:5000 tcp:5000`, then set LAN_IP = 'localhost'
  3. REAL PHONE, same Wi-Fi             -> set LAN_IP to your laptop's IP, e.g. '192.168.1.23'
*/
const PORT = 5000;
const LAN_IP = null; // <-- change only for option 2 or 3

const host = LAN_IP || (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');

export const API_URL = `http://${host}:${PORT}/api`;
