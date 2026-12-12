import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import Input from '../components/Input';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '' });
  const [loading, setLoading] = useState(false);

  // update one field of the form
  const set = (field) => (value) => setForm({ ...form, [field]: value });

  async function handleRegister() {
    if (!form.name || !form.email || !form.password || !form.city) {
      return Alert.alert('Missing details', 'Please fill all fields');
    }
    if (form.password.length < 4) {
      return Alert.alert('Weak password', 'Use at least 4 characters');
    }
    setLoading(true);
    try {
      await register(form);
    } catch (e) {
      Alert.alert('Could not register', e.message);
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Input label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your name" />
      <Input
        label="Email"
        value={form.email}
        onChangeText={set('email')}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Input
        label="Password"
        value={form.password}
        onChangeText={set('password')}
        placeholder="Choose a password"
        secureTextEntry
      />
      <Input label="City" value={form.city} onChangeText={set('city')} placeholder="e.g. Bengaluru" />
      <Button title="Create Account" onPress={handleRegister} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: colors.background, flexGrow: 1 },
});
