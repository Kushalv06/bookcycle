// Details of one book.
//   Swap book   -> choose one of YOUR finished books to offer, then request
//   Borrow book -> see the fee, deposit and your wallet, then request
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Input from '../components/Input';
import Button from '../components/Button';
import { api } from '../api/api';
import { colors } from '../theme';
import { money } from '../utils';

const Row = ({ label, value, bold }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={[styles.value, bold && { color: colors.primaryDark }]}>{value}</Text>
  </View>
);

export default function BookDetailScreen({ route, navigation }) {
  const { book } = route.params;
  const isLend = book.mode === 'lend';

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [myBooks, setMyBooks] = useState([]); // my finished books I can offer (swap)
  const [offeredId, setOfferedId] = useState(null);
  const [wallet, setWallet] = useState(null); // my wallet (borrow)
  const [config, setConfig] = useState(null);

  useEffect(() => {
    if (isLend) {
      api.getWallet().then(setWallet).catch(() => {});
      api.getConfig().then(setConfig).catch(() => {});
    } else {
      api
        .getMyBooks()
        .then((list) => setMyBooks(list.filter((b) => b.mode === 'exchange' && b.status === 'available')))
        .catch(() => {});
    }
  }, []);

  async function handleSwap() {
    if (!offeredId) return Alert.alert('Choose a book', 'Pick one of your finished books to offer in return.');
    setLoading(true);
    try {
      await api.requestBook(book.id, offeredId, message);
      Alert.alert('Request sent', `${book.ownerName} will see your offer.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Could not send request', e.message);
    }
    setLoading(false);
  }

  async function handleBorrow() {
    setLoading(true);
    try {
      await api.requestLoan(book.id);
      Alert.alert('Request sent', `${book.ownerName} will approve it. Your wallet is charged only after approval.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Could not send request', e.message);
    }
    setLoading(false);
  }

  const lockNeeded = isLend ? book.fee + book.penalty : 0;
  const notEnough = isLend && wallet && wallet.balance < lockNeeded;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.cover}>
        <Text style={styles.coverText}>{book.title.charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={styles.title}>{book.title}</Text>
      <Text style={styles.author}>by {book.author}</Text>

      <View style={styles.box}>
        <Row label="Category" value={book.category} />
        <Row label="Condition" value={book.condition} />
        <Row label="Owner" value={book.ownerName} />
        <Row label="City" value={book.city} />
        {!isLend ? <Row label="Finished reading" value="Yes ✔" /> : null}
        {isLend ? <Row label="Book price" value={money(book.price)} /> : null}
      </View>

      {isLend ? (
        <>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>Cost to borrow</Text>
            <Row label="Borrowing fee (1/5 of price)" value={money(book.fee)} bold />
            <Row label="Late penalty (1/3 of price)" value={money(book.penalty)} />
            <Row label="Held in wallet while borrowing" value={money(lockNeeded)} bold />
            <Text style={styles.help}>
              Return within {config ? config.loanText : '14 days'}. If you return on time you pay only the fee and
              your {money(book.penalty)} deposit comes back. If you are late, the penalty goes to the owner.
            </Text>
            {wallet ? (
              <Text style={[styles.help, notEnough && { color: colors.danger, fontWeight: 'bold' }]}>
                Your wallet: {money(wallet.balance)} available
                {notEnough ? ` – you need at least ${money(lockNeeded)}. Add money in the Wallet tab.` : ''}
              </Text>
            ) : null}
          </View>
          <Button
            title={notEnough ? 'Insufficient Wallet Balance' : 'Request to Borrow'}
            onPress={handleBorrow}
            loading={loading}
            disabled={notEnough}
          />
        </>
      ) : (
        <>
          <Text style={styles.section}>Offer one of your finished books</Text>
          {myBooks.length === 0 ? (
            <Text style={styles.help}>
              You have no finished book listed for exchange. Use the ➕ tab, choose Exchange and add a book you have
              completely read.
            </Text>
          ) : (
            myBooks.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={[styles.option, offeredId === b.id && styles.optionActive]}
                onPress={() => setOfferedId(b.id)}
              >
                <Text style={[styles.optionTitle, offeredId === b.id && { color: '#fff' }]}>{b.title}</Text>
                <Text style={[styles.optionAuthor, offeredId === b.id && { color: '#fff' }]}>by {b.author}</Text>
              </TouchableOpacity>
            ))
          )}
          {myBooks.length > 0 ? (
            <Input
              label="Message to the owner (optional)"
              value={message}
              onChangeText={setMessage}
              placeholder="e.g. I finished this book last week"
              multiline
            />
          ) : null}
          {myBooks.length === 0 ? (
            <Button
              title="Add a finished book first"
              variant="outline"
              onPress={() => navigation.navigate('Add Book')}
            />
          ) : (
            <Button
              title={offeredId ? 'Request Swap' : 'Select a book above to swap'}
              onPress={handleSwap}
              loading={loading}
              disabled={!offeredId}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: colors.background, flexGrow: 1 },
  cover: {
    alignSelf: 'center',
    width: 110,
    height: 150,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  coverText: { color: '#fff', fontSize: 52, fontWeight: 'bold' },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', color: colors.text },
  author: { fontSize: 16, textAlign: 'center', color: colors.muted, marginBottom: 18 },
  box: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  boxTitle: { fontWeight: 'bold', fontSize: 16, color: colors.primary, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { color: colors.muted, fontSize: 15, flexShrink: 1, paddingRight: 8 },
  value: { color: colors.text, fontSize: 15, fontWeight: '600' },
  help: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  section: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 8 },
  option: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  optionAuthor: { fontSize: 13, color: colors.muted },
});
