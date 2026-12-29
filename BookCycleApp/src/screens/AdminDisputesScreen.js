// Admin Moderator Screen to review and resolve user disputes
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Button from '../components/Button';
import Segmented from '../components/Segmented';
import { api } from '../api/api';
import { colors } from '../theme';
import { money, formatDate } from '../utils';

export default function AdminDisputesScreen() {
  const [tab, setTab] = useState('loans'); // 'loans' | 'requests'
  const [disputes, setDisputes] = useState({ requests: [], loans: [] });
  const [refreshing, setRefreshing] = useState(false);

  async function loadDisputes() {
    setRefreshing(true);
    try {
      const data = await api.getAdminDisputes();
      setDisputes(data);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadDisputes();
    }, [])
  );

  async function resolveRequest(id, action) {
    try {
      await api.resolveAdminRequestDispute(id, action);
      Alert.alert('Resolved', `Swap dispute resolved (${action})`);
      loadDisputes();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  async function resolveLoan(id, action) {
    try {
      await api.resolveAdminLoanDispute(id, action);
      Alert.alert('Resolved', `Loan dispute resolved (${action})`);
      loadDisputes();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  function renderRequest({ item }) {
    return (
      <View style={styles.card}>
        <Text style={styles.badge}>SWAP DISPUTE</Text>
        <Text style={styles.title}>{item.bookTitle}</Text>
        <Text style={styles.sub}>🔄 Offered in exchange: {item.offeredBookTitle}</Text>
        <Text style={styles.info}>
          Buyer (From): {item.fromName} ({item.fromEmail})
        </Text>
        <Text style={styles.info}>
          Owner (To): {item.toName} ({item.toEmail})
        </Text>
        <Text style={styles.reason}>Reason: "{item.disputeReason}"</Text>
        {item.disputedAt ? <Text style={styles.date}>Reported: {formatDate(item.disputedAt)}</Text> : null}

        <View style={styles.actions}>
          <Button
            title="Cancel & Restore"
            variant="danger"
            onPress={() => resolveRequest(item.id, 'cancel')}
            style={styles.action}
          />
          <Button
            title="Approve Swap"
            onPress={() => resolveRequest(item.id, 'complete')}
            style={styles.action}
          />
        </View>
      </View>
    );
  }

  function renderLoan({ item }) {
    const locked = item.lockedAmount || item.fee + item.penalty;
    return (
      <View style={styles.card}>
        <Text style={styles.badge}>LOAN DISPUTE</Text>
        <Text style={styles.title}>{item.bookTitle}</Text>
        <Text style={styles.info}>
          Borrower: {item.borrowerName} ({item.borrowerEmail})
        </Text>
        <Text style={styles.info}>
          Lender: {item.lenderName} ({item.lenderEmail})
        </Text>

        <View style={styles.proofBox}>
          <Text style={styles.proofTitle}>🔐 Verified Funds Proof (In Platform Escrow):</Text>
          <Text style={styles.proofText}>
            Held Amount: {money(locked)} (Fee {money(item.fee)} + Penalty Deposit {money(item.penalty)})
          </Text>
        </View>

        <Text style={styles.reason}>Reason: "{item.disputeReason}"</Text>
        {item.disputedAt ? <Text style={styles.date}>Reported: {formatDate(item.disputedAt)}</Text> : null}

        <View style={styles.actions}>
          <Button
            title="Refund Borrower"
            variant="danger"
            onPress={() => resolveLoan(item.id, 'refund')}
            style={styles.action}
          />
          <Button
            title="Release to Lender"
            onPress={() => resolveLoan(item.id, 'pay_lender')}
            style={styles.action}
          />
        </View>
      </View>
    );
  }

  const listData = tab === 'loans' ? disputes.loans : disputes.requests;

  return (
    <View style={styles.container}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'loans', label: `Disputed Loans (${disputes.loans ? disputes.loans.length : 0})` },
          { key: 'requests', label: `Disputed Swaps (${disputes.requests ? disputes.requests.length : 0})` },
        ]}
      />

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={tab === 'loans' ? renderLoan : renderRequest}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadDisputes} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No active {tab === 'loans' ? 'loan' : 'swap'} disputes under review.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.danger,
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 6,
  },
  title: { fontSize: 17, fontWeight: 'bold', color: colors.text },
  sub: { color: colors.primaryDark, fontWeight: '600', marginTop: 4 },
  info: { color: colors.muted, marginTop: 2, fontSize: 13 },
  proofBox: {
    backgroundColor: '#F0F7F4',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  proofTitle: { fontWeight: 'bold', fontSize: 12, color: colors.primaryDark },
  proofText: { fontSize: 13, color: colors.text, marginTop: 2 },
  reason: { color: colors.text, fontStyle: 'italic', marginTop: 8 },
  date: { color: colors.muted, fontSize: 11, marginTop: 4 },
  actions: { flexDirection: 'row', marginTop: 12 },
  action: { flex: 1, marginRight: 8, padding: 10 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 16 },
});
