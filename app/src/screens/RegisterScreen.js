import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { colors } from '../theme';

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', city: '', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    setBusy(true);
    try {
      await signUp({ ...form, email: form.email.trim() });
    } catch (e) {
      Alert.alert('Could not sign up', e.message);
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Join BookCycle</Text>
          <Text style={styles.sub}>Give your finished books a second life.</Text>

          <Input label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your name" />
          <Input label="Email" value={form.email} onChangeText={set('email')} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />
          <Input label="City" value={form.city} onChangeText={set('city')} placeholder="Bengaluru" />
          <Input label="Password (min 6 characters)" value={form.password} onChangeText={set('password')} placeholder="••••••" secureTextEntry />

          <Button title="Create account" onPress={submit} loading={busy} />
          <Button title="I already have an account" variant="secondary" onPress={() => navigation.goBack()} style={{ marginTop: 12 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: '900', color: colors.primaryDark },
  sub: { fontSize: 14, color: colors.muted, marginTop: 4, marginBottom: 24 },
});
