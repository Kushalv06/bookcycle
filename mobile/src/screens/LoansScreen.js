// Loans: "Borrowing" (books I borrowed) and "Lending" (books I lent).
// Shown inside the Activity tab.
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Button from '../components/Button';
import Segmented from '../components/Segmented';
import { api } from '../api/api';
import { colors } from '../theme';
import { money, timeLeft, formatDate } from '../utils';

const STATUS = {
  requested: { text: 'WAITING FOR APPROVAL', color: colors.warning },
  rejected: { text: 'DECLINED', color: colors.danger },
  active: { text: 'ON LOAN', color: colors.success },
  overdue: { text: 'OVERDUE', color: colors.danger },
  returned: { text: 'RETURNED', color: colors.muted },
  lost: { text: 'LOST', color: colors.danger },
  disputed: { text: '⚠️ DISPUTED (UNDER ADMIN REVIEW)', color: colors.danger },
};

export default function LoansScreen() {
  const [tab, setTab] = useState('borrowed'); // 'borrowed' | 'lent'
  const [loans, setLoans] = useState([]);
  const [config, setConfig] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadLoans(which = tab) {
    setRefreshing(true);
    try {
      setLoans(which === 'borrowed' ? await api.getBorrowed() : await api.getLent());
      setConfig(await api.getConfig());
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadLoans();
    }, [tab])
  );

  // run one action (approve, reject, ...) then reload the list
  async function run(action, id, successText) {
    try {
      await action(id);
      if (successText) Alert.alert('Done', successText);
      loadLoans();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  function handleDispute(id) {
    Alert.alert(
      'Report Issue / Dispute',
      'Are you sure you want to report an issue with this loan to the Admin Moderator?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report to Admin',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.disputeLoan(id, 'Loan non-receipt / agreement issue reported by user');
              Alert.alert('Reported', 'Your issue has been logged with the Admin Moderator for review.');
              loadLoans();
            } catch (e) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ]
    );
  }

  function renderItem({ item }) {
    const status = STATUS[item.status] || { text: (item.status || 'UNKNOWN').toUpperCase(), color: colors.muted };
    const lender = tab === 'lent';
    const running = item.status === 'active' || item.status === 'overdue';

    return (
      <View style={styles.card}>
        <Text style={styles.book}>{item.bookTitle}</Text>
        <Text style={styles.who}>
          {lender ? `Borrower: ${item.borrowerName}` : `Owner: ${item.lenderName}`}
        </Text>
        <Text style={styles.money}>
          Price {money(item.price)} • Fee {money(item.fee)} • Late penalty {money(item.penalty)}
        </Text>
        <Text style={[styles.status, { color: status.color }]}>{status.text}</Text>

        {running ? (
          <Text style={[styles.due, item.status === 'overdue' && { color: colors.danger }]}>
            {timeLeft(item.dueDate)} ({formatDate(item.dueDate)})
          </Text>
        ) : null}

        {item.status === 'overdue' ? (
          <Text style={styles.note}>
            {lender
              ? `The fee and penalty (${money(item.fee + item.penalty)}) were paid to you.`
              : `Fee and penalty (${money(item.fee + item.penalty)}) were taken from your wallet. Return the book soon.`}
          </Text>
        ) : null}
        {item.status === 'lost' ? (
          <Text style={styles.note}>
            The book was not returned, so the full price {money(item.price)} was charged to the borrower.
          </Text>
        ) : null}
        {item.status === 'returned' && item.late ? <Text style={styles.note}>Returned late.</Text> : null}

        {/* Lender buttons */}
        {lender && item.status === 'requested' ? (
          <View style={styles.actions}>
            <Button
              title="Approve"
              onPress={() => run(api.approveLoan, item.id, 'Approved. The borrower\'s money is now held safely.')}
              style={styles.action}
            />
            <Button title="Decline" variant="danger" onPress={() => run(api.rejectLoan, item.id)} style={styles.action} />
          </View>
        ) : null}
        {lender && running ? (
          <View style={styles.actions}>
            <Button
              title={item.returnRequested ? 'Borrower says returned: Confirm received' : 'Confirm book received'}
              onPress={() => run(api.confirmReceived, item.id, 'Book received. Money settled.')}
              style={styles.action}
            />
          </View>
        ) : null}

        {/* Borrower button */}
        {!lender && running ? (
          item.returnRequested ? (
            <Text style={styles.note}>Waiting for the owner to confirm they received the book.</Text>
          ) : (
            <View style={styles.actions}>
              <Button
                title="I have returned the book"
                variant="outline"
                onPress={() => run(api.markReturned, item.id, 'The owner will confirm when they have the book.')}
                style={styles.action}
              />
            </View>
          )
        ) : null}

        {running || item.status === 'requested' ? (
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
          { key: 'borrowed', label: 'Borrowing' },
          { key: 'lent', label: 'Lending' },
        ]}
      />
      {config ? (
        <Text style={styles.banner}>
          {config.demo ? '🧪 DEMO MODE • ' : ''}Loan period: {config.loanText}
        </Text>
      ) : null}

      <FlatList
        data={loans}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadLoans()} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {tab === 'borrowed' ? 'You have not borrowed any book yet.' : 'Nobody has borrowed your books yet.'}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  banner: {
    textAlign: 'center',
    color: colors.primaryDark,
    backgroundColor: '#E8F3ED',
    borderRadius: 8,
    paddingVertical: 6,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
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
  money: { color: colors.text, fontSize: 13, marginTop: 6 },
  status: { marginTop: 8, fontWeight: 'bold', fontSize: 13 },
  due: { color: colors.text, marginTop: 4, fontWeight: '600' },
  note: { color: colors.muted, marginTop: 6, lineHeight: 19 },
  actions: { flexDirection: 'row', marginTop: 12 },
  action: { flex: 1, marginRight: 8, padding: 10 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 16 },
});
