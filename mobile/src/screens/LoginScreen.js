import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Input from '../components/Input';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { getServerUrl, setServerUrl } from '../config';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Server settings state
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverInput, setServerInput] = useState('');
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    const url = getServerUrl();
    setCurrentUrl(url);
    setServerInput(url);
  }, []);

  async function handleSaveServer() {
    try {
      const saved = await setServerUrl(serverInput);
      setCurrentUrl(saved);
      setShowServerModal(false);
      Alert.alert('Server Address Updated', `Connecting to:\n${saved}`);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  async function handleLogin() {
    setLoading(true);
    try {
      await login(email, password); // on success the navigator switches to the tabs
    } catch (e) {
      Alert.alert('Login failed', e.message);
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.logoBox}>
        <Text style={styles.logo}>📚♻️</Text>
        <Text style={styles.appName}>BookCycle</Text>
        <Text style={styles.tagline}>Read. Swap. Repeat.</Text>
      </View>

      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
      />

      <Button title="Login" onPress={handleLogin} loading={loading} />

      <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.link}>
        <Text style={styles.linkText}>New here? Create an account</Text>
      </TouchableOpacity>

      {/* Server configuration affordance */}
      <View style={styles.serverBox}>
        <TouchableOpacity onPress={() => setShowServerModal(!showServerModal)}>
          <Text style={styles.serverLink}>
            ⚙️ Server: <Text style={styles.serverLinkUrl}>{currentUrl}</Text> (Tap to change)
          </Text>
        </TouchableOpacity>

        {showServerModal ? (
          <View style={styles.serverModal}>
            <Text style={styles.serverModalTitle}>Configure Backend Server</Text>
            <Text style={styles.serverModalDesc}>
              Enter your Cloudflare tunnel URL or Wi-Fi IP (e.g. https://...trycloudflare.com or http://192.168.1.5:5000)
            </Text>
            <Input
              value={serverInput}
              onChangeText={setServerInput}
              placeholder="https://...trycloudflare.com"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.serverButtons}>
              <Button title="Save Server" onPress={handleSaveServer} style={{ flex: 1, marginRight: 8 }} />
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setShowServerModal(false)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  logoBox: { alignItems: 'center', marginBottom: 24 },
  logo: { fontSize: 56 },
  appName: { fontSize: 32, fontWeight: 'bold', color: colors.primary },
  tagline: { fontSize: 15, color: colors.muted, marginTop: 4 },
  link: { marginTop: 18, alignItems: 'center' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  serverBox: { marginTop: 32, alignItems: 'center' },
  serverLink: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  serverLinkUrl: { color: colors.primary, fontWeight: '600' },
  serverModal: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  serverModalTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  serverModalDesc: { fontSize: 12, color: colors.muted, marginBottom: 12, lineHeight: 18 },
  serverButtons: { flexDirection: 'row', marginTop: 8 },
});
