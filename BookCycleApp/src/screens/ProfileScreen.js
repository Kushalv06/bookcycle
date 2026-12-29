import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const isAdmin = Boolean(user && (user.isAdmin || (user.email && user.email.toLowerCase().includes('admin'))));

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(user.name || 'A').charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={styles.name}>{user.name}</Text>
      <Text style={styles.info}>{user.email}</Text>
      <Text style={styles.info}>📍 {user.city}</Text>

      {isAdmin ? (
        <Button
          title="🛡️ Admin Dispute Panel"
          onPress={() => navigation.navigate('AdminDisputes')}
          style={{ marginTop: 20, backgroundColor: colors.primaryDark }}
        />
      ) : null}

      <Button
        title="My Want List"
        variant="outline"
        onPress={() => navigation.navigate('WantList')}
        style={{ marginTop: 12 }}
      />

      <View style={styles.sdg}>
        <Text style={styles.sdgTitle}>Why BookCycle?</Text>
        <Text style={styles.sdgText}>
          Swapping finished books and lending rare books means fewer books are thrown away or bought new, and more
          students can afford to read.{'\n'}
          Supports UN SDG 12 (Responsible Consumption) and SDG 4 (Quality Education).
        </Text>
      </View>

      <Button title="Logout" variant="outline" onPress={logout} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: colors.background, flexGrow: 1 },
  avatar: {
    alignSelf: 'center',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 40, fontWeight: 'bold' },
  name: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', color: colors.text },
  info: { fontSize: 16, textAlign: 'center', color: colors.muted, marginTop: 4 },
  sdg: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sdgTitle: { fontWeight: 'bold', fontSize: 16, color: colors.primary, marginBottom: 6 },
  sdgText: { color: colors.text, lineHeight: 22 },
});
