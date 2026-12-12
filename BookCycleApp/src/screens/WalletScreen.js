// Wallet: your money for borrowing books (virtual money for this project)
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Button from '../components/Button';
import { api } from '../api/api';
import { colors } from '../theme';
import { money, formatDate } from '../utils';

// money coming in, money going out, or held in escrow
const MONEY_IN = ['topup', 'fee_received', 'penalty_received', 'lost_received', 'release'];
const MONEY_OUT = ['fee_paid', 'penalty_paid', 'lost_paid', 'lock'];

export default function WalletScreen() {
  const [wallet, setWallet] = useState({ balance: 0, locked: 0, transactions: [] });
  const [refreshing, setRefreshing] = useState(false);

  async function loadWallet() {
    setRefreshing(true);
    try {
      setWallet(await api.getWallet());
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadWallet();
    }, [])
  );

  async function add(amount) {
    try {
      await api.addMoney(amount);
      loadWallet();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  function renderTx({ item }) {
    const inn = MONEY_IN.includes(item.type);
    const out = MONEY_OUT.includes(item.type);
    const sign = inn ? '+' : out ? '-' : '';
    const color = inn ? colors.success : item.type === 'lock' ? '#D97706' : out ? colors.danger : colors.muted;
    return (
      <View style={styles.tx}>
        <View style={{ flex: 1 }}>
          <Text style={styles.txNote}>{item.note}</Text>
          <Text style={styles.txDate}>{formatDate(item.date)}</Text>
        </View>
        <Text style={[styles.txAmount, { color }]}>
          {sign}₹{item.amount}
        </Text>
      </View>
    );
  }

  const header = (
    <View>
      <View style={styles.cards}>
        <View style={[styles.card, { backgroundColor: colors.primary }]}>
          <Text style={styles.cardLabel}>Available</Text>
          <Text style={styles.cardAmount}>{money(wallet.balance)}</Text>
        </View>
        <View style={[styles.card, { backgroundColor: '#5C7A6D' }]}>
          <Text style={styles.cardLabel}>Held safely</Text>
          <Text style={styles.cardAmount}>{money(wallet.locked)}</Text>
        </View>
      </View>

      {wallet.balance < 0 ? (
        <Text style={styles.warning}>
          Your balance is negative because a borrowed book was lost. Add money to borrow again.
        </Text>
      ) : null}

      <Text style={styles.section}>Add money (demo)</Text>
      <View style={styles.addRow}>
        {[100, 500, 1000].map((amount) => (
          <Button key={amount} title={`+ ₹${amount}`} variant="outline" onPress={() => add(amount)} style={styles.addButton} />
        ))}
      </View>

      <View style={styles.rules}>
        <Text style={styles.rulesTitle}>How borrowing works</Text>
        <Text style={styles.rulesText}>• Fee = 1/5 of the book's price, paid to the owner.</Text>
        <Text style={styles.rulesText}>• When the owner approves, the fee + a deposit (1/3 of the price) are held here.</Text>
        <Text style={styles.rulesText}>• Return on time: only the fee is paid, the deposit comes back.</Text>
        <Text style={styles.rulesText}>• Late: the deposit (penalty) also goes to the owner.</Text>
      </View>

      <Text style={styles.section}>History</Text>
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
      data={wallet.transactions}
      keyExtractor={(item) => item.id}
      renderItem={renderTx}
      ListHeaderComponent={header}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadWallet} />}
      ListEmptyComponent={<Text style={styles.empty}>No transactions yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  cards: { flexDirection: 'row', marginBottom: 12 },
  card: { flex: 1, borderRadius: 12, padding: 16, marginRight: 8 },
  cardLabel: { color: '#D8EBE1', fontSize: 13 },
  cardAmount: { color: '#fff', fontSize: 26, fontWeight: 'bold', marginTop: 4 },
  warning: { color: colors.danger, fontWeight: '600', marginBottom: 10, lineHeight: 19 },
  section: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginTop: 10, marginBottom: 8 },
  addRow: { flexDirection: 'row' },
  addButton: { flex: 1, marginRight: 8, padding: 10 },
  rules: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rulesTitle: { fontWeight: 'bold', color: colors.primary, marginBottom: 6 },
  rulesText: { color: colors.text, lineHeight: 21 },
  tx: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  txNote: { color: colors.text, fontSize: 14, fontWeight: '600' },
  txDate: { color: colors.muted, fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 20 },
});
