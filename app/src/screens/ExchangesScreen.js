import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import Button from '../components/Button';
import Empty from '../components/Empty';
import StatusBadge from '../components/StatusBadge';
import { colors, radius, shadow } from '../theme';

export default function ExchangesScreen() {
  const [tab, setTab] = useState('incoming');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      setItems(await api.get('/exchanges'));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const act = async (id, action) => {
    setBusyId(id);
    try {
      await api.patch(`/exchanges/${id}/${action}`);
      await load();
    } catch (e) {
      Alert.alert('Oops', e.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmComplete = (id) =>
    Alert.alert('Mark as exchanged?', 'Only confirm after you have swapped the books in person.', [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Yes, we swapped', onPress: () => act(id, 'complete') },
    ]);

  const visible = items.filter((i) => i.role === tab);
  const pendingIncoming = items.filter((i) => i.role === 'incoming' && i.status === 'pending').length;

  const renderItem = ({ item }) => {
    const incoming = item.role === 'incoming';
    const busy = busyId === item.id;
    return (
      <View style={styles.card}>
        <View style={styles.top}>
          <Text style={styles.who}>
            {incoming ? `${item.otherUser?.name} wants your book` : `You asked ${item.otherUser?.name}`}
          </Text>
          <StatusBadge status={item.status} />
        </View>

        <View style={styles.swap}>
          <View style={styles.bookBox}>
            <Text style={styles.boxLabel}>{incoming ? 'YOUR BOOK' : 'YOU GET'}</Text>
            <Text style={styles.boxTitle} numberOfLines={2}>{item.requestedBook.title}</Text>
          </View>
          <Text style={styles.arrows}>⇄</Text>
          <View style={styles.bookBox}>
            <Text style={styles.boxLabel}>{incoming ? 'YOU GET' : 'YOU GIVE'}</Text>
            <Text style={styles.boxTitle} numberOfLines={2}>{item.offeredBook.title}</Text>
          </View>
        </View>

        {item.message ? <Text style={styles.msg}>“{item.message}”</Text> : null}

        {item.status === 'accepted' && item.contact ? (
          <View style={styles.contact}>
            <Text style={styles.contactTitle}>Arrange the meet-up</Text>
            <Text style={styles.contactText}>✉️ {item.contact.email}</Text>
            <Text style={styles.contactText}>📍 {item.contact.city}</Text>
            <Text style={styles.safety}>Tip: meet in a public place like a campus library or café.</Text>
          </View>
        ) : null}

        {item.status === 'pending' && incoming ? (
          <View style={styles.actions}>
            <Button title="Accept" small onPress={() => act(item.id, 'accept')} loading={busy} style={{ flex: 1 }} />
            <Button title="Decline" small variant="dangerOutline" onPress={() => act(item.id, 'reject')} disabled={busy} style={{ flex: 1 }} />
          </View>
        ) : null}

        {item.status === 'pending' && !incoming ? (
          <Button title="Cancel request" small variant="dangerOutline" onPress={() => act(item.id, 'cancel')} loading={busy} style={{ marginTop: 12 }} />
        ) : null}

        {item.status === 'accepted' ? (
          item.confirmedByMe ? (
            <Text style={styles.waiting}>⏳ Waiting for the other reader to confirm</Text>
          ) : (
            <Button title="We swapped the books ✔" small onPress={() => confirmComplete(item.id)} loading={busy} style={{ marginTop: 12 }} />
          )
        ) : null}

        {item.status === 'completed' ? <Text style={styles.done}>🎉 Done! The books have new owners and are back in the cycle.</Text> : null}
      </View>
    );
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        <Tab label={`Incoming${pendingIncoming ? ` (${pendingIncoming})` : ''}`} active={tab === 'incoming'} onPress={() => setTab('incoming')} />
        <Tab label="My requests" active={tab === 'outgoing'} onPress={() => setTab('outgoing')} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={visible}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListEmptyComponent={
          error ? null : (
            <Empty
              emoji={tab === 'incoming' ? '📬' : '🔁'}
              title={tab === 'incoming' ? 'No requests yet' : 'You have not requested any books'}
              subtitle={tab === 'incoming' ? 'When someone wants one of your books, it shows up here.' : 'Browse Discover and tap “Request an exchange”.'}
            />
          )
        }
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          load();
        }}
      />
    </View>
  );
}

function Tab({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.tabOn]}>
      <Text style={[styles.tabText, active && styles.tabTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 0, backgroundColor: colors.border, borderRadius: radius.md, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: radius.sm },
  tabOn: { backgroundColor: colors.card },
  tabText: { fontWeight: '700', color: colors.muted },
  tabTextOn: { color: colors.primaryDark },
  error: { color: colors.danger, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: 8, margin: 16, marginBottom: 0 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 14, ...shadow },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  who: { flex: 1, fontWeight: '800', color: colors.text, marginRight: 8 },
  swap: { flexDirection: 'row', alignItems: 'center' },
  bookBox: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.sm, padding: 10 },
  boxLabel: { fontSize: 10, fontWeight: '800', color: colors.muted, letterSpacing: 0.6 },
  boxTitle: { fontWeight: '700', color: colors.text, marginTop: 3 },
  arrows: { fontSize: 22, marginHorizontal: 8, color: colors.primary },
  msg: { marginTop: 10, color: colors.muted, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  contact: { marginTop: 12, backgroundColor: colors.infoSoft, borderRadius: radius.sm, padding: 12 },
  contactTitle: { fontWeight: '800', color: colors.info, marginBottom: 4 },
  contactText: { color: colors.text, marginTop: 2 },
  safety: { color: colors.muted, fontSize: 12, marginTop: 8 },
  waiting: { marginTop: 12, textAlign: 'center', color: colors.muted, fontWeight: '600' },
  done: { marginTop: 12, color: colors.primaryDark, fontWeight: '700' },
});
