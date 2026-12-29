// Swap requests: "Received" (people who want my books) and "Sent" (books I asked for)
// Shown inside the Activity tab.
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Button from '../components/Button';
import Segmented from '../components/Segmented';
import { api } from '../api/api';
import { colors } from '../theme';

const statusColor = {
  pending: colors.warning,
  accepted: colors.success,
  rejected: colors.danger,
  disputed: colors.danger,
};

export default function RequestsScreen() {
  const [tab, setTab] = useState('received'); // 'received' | 'sent'
  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  async function loadRequests(which = tab) {
    setRefreshing(true);
    try {
      setRequests(which === 'received' ? await api.getReceived() : await api.getSent());
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [tab])
  );

  async function answer(id, status) {
    try {
      await api.answerRequest(id, status);
      loadRequests();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  function handleDispute(id) {
    Alert.alert(
      'Report Issue / Dispute',
      'Are you sure you want to report an issue with this swap to the Admin Moderator?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report to Admin',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.disputeRequest(id, 'Swap exchange issue reported by user');
              Alert.alert('Reported', 'Your issue has been logged with the Admin Moderator for review.');
              loadRequests();
            } catch (e) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ]
    );
  }

  function renderItem({ item }) {
    const isDisputed = item.status === 'disputed';

    return (
      <View style={styles.card}>
        <Text style={styles.book}>{item.bookTitle}</Text>
        <Text style={styles.who}>
          {tab === 'received' ? `Requested by ${item.fromName}` : `Owner: ${item.toName}`}
        </Text>
        <Text style={styles.offer}>🔄 In return: {item.offeredBookTitle}</Text>
        {item.message ? <Text style={styles.message}>"{item.message}"</Text> : null}
        <Text style={[styles.status, { color: statusColor[item.status] || colors.muted }]}>
          {isDisputed ? '⚠️ DISPUTED (UNDER ADMIN REVIEW)' : item.status.toUpperCase()}
        </Text>

        {tab === 'received' && item.status === 'pending' ? (
          <View style={styles.actions}>
            <Button title="Accept swap" onPress={() => answer(item.id, 'accepted')} style={styles.action} />
            <Button
              title="Reject"
              variant="danger"
              onPress={() => answer(item.id, 'rejected')}
              style={styles.action}
            />
          </View>
        ) : null}

        {item.status === 'accepted' || (tab === 'sent' && item.status === 'pending') ? (
          <Button
            title="Report Issue / Dispute"
            variant="outline"
            onPress={() => handleDispute(item.id)}
            style={{ marginTop: 10 }}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'received', label: 'Received' },
          { key: 'sent', label: 'Sent' },
        ]}
      />

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadRequests()} />}
        ListEmptyComponent={<Text style={styles.empty}>No swap requests here yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  book: { fontSize: 17, fontWeight: 'bold', color: colors.text },
  who: { color: colors.muted, marginTop: 2 },
  offer: { color: colors.primaryDark, fontWeight: '600', marginTop: 6 },
  message: { color: colors.text, fontStyle: 'italic', marginTop: 6 },
  status: { marginTop: 8, fontWeight: 'bold', fontSize: 13 },
  actions: { flexDirection: 'row', marginTop: 12 },
  action: { flex: 1, marginRight: 8, padding: 10 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 16 },
});
