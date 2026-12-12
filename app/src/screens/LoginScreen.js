import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { colors } from '../theme';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return Alert.alert('Missing details', 'Enter your email and password.');
    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      Alert.alert('Login failed', e.message);
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>📚♻️</Text>
          <Text style={styles.title}>BookCycle</Text>
          <Text style={styles.tag}>Read more. Spend less. Waste nothing.</Text>

          <View style={{ marginTop: 28 }}>
            <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />
            <Input label="Password" value={password} onChangeText={setPassword} placeholder="••••••" secureTextEntry />
            <Button title="Log in" onPress={submit} loading={busy} />
            <Button
              title="Create an account"
              variant="secondary"
              onPress={() => navigation.navigate('Register')}
              style={{ marginTop: 12 }}
            />
          </View>

          <Text
            style={styles.demo}
            onPress={() => {
              setEmail('demo@bookcycle.app');
              setPassword('demo1234');
            }}
          >
            Tap here to fill the demo account
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, paddingTop: 48 },
  logo: { fontSize: 54, textAlign: 'center' },
  title: { fontSize: 32, fontWeight: '900', color: colors.primaryDark, textAlign: 'center', marginTop: 6 },
  tag: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 4 },
  demo: { textAlign: 'center', color: colors.primary, fontWeight: '700', marginTop: 24 },
});
