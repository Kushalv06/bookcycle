import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import { colors, radius, shadow } from '../theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      api
        .get('/stats')
        .then((s) => {
          setStats(s);
          setError('');
        })
        .catch((e) => setError(e.message));
    }, [])
  );

  const logout = () =>
    Alert.alert('Log out?', '', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: signOut },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Text style={styles.email}>📍 {user.city}</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!stats && !error ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} /> : null}

      {stats ? (
        <>
          <Text style={styles.section}>Your impact</Text>
          <View style={styles.tiles}>
            <Tile value={stats.me.booksListed} label="Books on shelf" />
            <Tile value={stats.me.exchangesCompleted} label="Exchanges done" />
            <Tile value={`₹${stats.me.estimatedSavingsInr}`} label="Est. saved*" />
          </View>

          <Text style={styles.section}>Community impact</Text>
          <View style={styles.tiles}>
            <Tile value={stats.community.readers} label="Readers" />
            <Tile value={stats.community.booksAvailable} label="Books to swap" />
            <Tile value={stats.community.booksGivenSecondLife} label="Second lives" />
          </View>
          <Text style={styles.foot}>*Estimate assuming a new book costs about ₹250.</Text>
        </>
      ) : null}

      <Text style={styles.section}>Why BookCycle matters</Text>
      <SdgCard
        badge="12"
        color="#BF8B2E"
        title="Responsible Consumption & Production"
        target="Target 12.5 – reduce waste through prevention, reduction, recycling and reuse"
        body="Every swap keeps a book in use instead of leaving it on a shelf or in the bin, so one print run serves many readers."
      />
      <SdgCard
        badge="4"
        color="#C5192D"
        title="Quality Education"
        target="Target 4.3 – equal access to affordable tertiary education"
        body="Students can swap textbooks and study material instead of buying each one new, which lowers the cost of studying."
      />

      <Button title="Log out" variant="dangerOutline" onPress={logout} style={{ marginTop: 20 }} />
    </ScrollView>
  );
}

function Tile({ value, label }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function SdgCard({ badge, color, title, target, body }) {
  return (
    <View style={styles.sdg}>
      <View style={[styles.sdgBadge, { backgroundColor: color }]}>
        <Text style={styles.sdgNum}>{badge}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.sdgTitle}>{title}</Text>
        <Text style={styles.sdgTarget}>{target}</Text>
        <Text style={styles.sdgBody}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  head: { alignItems: 'center', marginBottom: 8 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 34, fontWeight: '900' },
  name: { fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 10 },
  email: { color: colors.muted, marginTop: 2 },
  error: { color: colors.danger, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: 8, marginTop: 12 },
  section: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 22, marginBottom: 10 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 16, alignItems: 'center', ...shadow },
  tileValue: { fontSize: 22, fontWeight: '900', color: colors.primaryDark },
  tileLabel: { fontSize: 12, color: colors.muted, marginTop: 2, textAlign: 'center' },
  foot: { fontSize: 12, color: colors.muted, marginTop: 8 },
  sdg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 10, ...shadow },
  sdgBadge: { width: 46, height: 46, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  sdgNum: { color: '#fff', fontWeight: '900', fontSize: 20 },
  sdgTitle: { fontWeight: '800', color: colors.text },
  sdgTarget: { fontSize: 12, color: colors.primaryDark, fontWeight: '600', marginTop: 3 },
  sdgBody: { fontSize: 13, color: colors.muted, marginTop: 6, lineHeight: 19 },
});
