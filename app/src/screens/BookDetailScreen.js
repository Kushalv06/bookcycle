import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import StatusBadge from '../components/StatusBadge';
import { colors, radius, shadow } from '../theme';

export default function BookDetailScreen({ route, navigation }) {
  const { bookId } = route.params;
  const { user } = useAuth();

  const [book, setBook] = useState(null);
  const [error, setError] = useState('');

  // "Request exchange" sheet
  const [pickerOpen, setPickerOpen] = useState(false);
  const [myBooks, setMyBooks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get(`/books/${bookId}`).then(setBook).catch((e) => setError(e.message));
  }, [bookId]);

  if (error) return <Text style={styles.error}>{error}</Text>;
  if (!book) return <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />;

  const isMine = book.ownerId === user.id;

  const openPicker = async () => {
    try {
      const mine = await api.get('/books?mine=true');
      const free = mine.filter((b) => b.status === 'available');
      if (!free.length) {
        Alert.alert('Add a book first', 'You need at least one available book of your own to offer in exchange.', [
          { text: 'Add a book', onPress: () => navigation.navigate('AddBook') },
          { text: 'Cancel', style: 'cancel' },
        ]);
        return;
      }
      setMyBooks(free);
      setSelected(free[0].id);
      setPickerOpen(true);
    } catch (e) {
      Alert.alert('Oops', e.message);
    }
  };

  const sendRequest = async () => {
    setSending(true);
    try {
      await api.post('/exchanges', { requestedBookId: book.id, offeredBookId: selected, message });
      setPickerOpen(false);
      Alert.alert('Request sent! 🎉', `${book.owner?.name || 'The owner'} will see it under Exchanges.`, [
        { text: 'View exchanges', onPress: () => navigation.navigate('Tabs', { screen: 'Exchanges' }) },
        { text: 'OK' },
      ]);
    } catch (e) {
      Alert.alert('Could not send request', e.message);
    } finally {
      setSending(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete this book?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.del(`/books/${book.id}`);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Could not delete', e.message);
          }
        },
      },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>📖</Text>
        <Text style={styles.title}>{book.title}</Text>
        <Text style={styles.author}>by {book.author}</Text>
        <View style={{ marginTop: 10 }}>
          <StatusBadge status={book.status} />
        </View>
      </View>

      <View style={styles.card}>
        <Row label="Genre" value={book.genre} />
        <Row label="Condition" value={book.condition} />
        <Row label="Owner" value={isMine ? 'You' : book.owner?.name} />
        <Row label="City" value={book.owner?.city} />
        <Row label="Readers so far" value={book.timesExchanged > 0 ? `♻️ Passed through ${book.timesExchanged} exchange${book.timesExchanged > 1 ? 's' : ''}` : 'New to the cycle'} last />
      </View>

      {book.description ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About this copy</Text>
          <Text style={styles.desc}>{book.description}</Text>
        </View>
      ) : null}

      {isMine ? (
        <View>
          <Button title="Edit details" variant="secondary" onPress={() => navigation.navigate('AddBook', { book })} disabled={book.status !== 'available'} />
          <Button title="Delete book" variant="dangerOutline" onPress={remove} disabled={book.status !== 'available'} style={{ marginTop: 10 }} />
          {book.status !== 'available' ? <Text style={styles.hint}>This book is in an active exchange, so it is locked for now.</Text> : null}
        </View>
      ) : (
        <Button title="Request an exchange" onPress={openPicker} disabled={book.status !== 'available'} />
      )}

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Offer one of your books</Text>
            <Text style={styles.sheetSub}>in exchange for “{book.title}”</Text>

            <ScrollView style={{ maxHeight: 220, marginVertical: 12 }}>
              {myBooks.map((b) => (
                <Pressable key={b.id} onPress={() => setSelected(b.id)} style={[styles.option, selected === b.id && styles.optionOn]}>
                  <Text style={styles.radio}>{selected === b.id ? '🔘' : '⚪'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optTitle}>{b.title}</Text>
                    <Text style={styles.optSub}>{b.author} · {b.condition}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>

            <Input label="Message (optional)" value={message} onChangeText={setMessage} placeholder="Hi! I'd love to swap…" maxLength={200} />
            <Button title="Send request" onPress={sendRequest} loading={sending} />
            <Button title="Cancel" variant="secondary" onPress={() => setPickerOpen(false)} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Row({ label, value, last }) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  error: { margin: 20, color: colors.danger },
  hero: { backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 22, alignItems: 'center', marginBottom: 14 },
  heroEmoji: { fontSize: 44 },
  title: { fontSize: 22, fontWeight: '900', color: colors.primaryDark, textAlign: 'center', marginTop: 6 },
  author: { fontSize: 15, color: colors.muted, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 16, marginBottom: 14, ...shadow },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { color: colors.muted, fontWeight: '600' },
  rowValue: { color: colors.text, fontWeight: '700', flexShrink: 1, textAlign: 'right', marginLeft: 16 },
  sectionTitle: { fontWeight: '800', color: colors.text, marginBottom: 6 },
  desc: { color: colors.text, lineHeight: 21 },
  hint: { textAlign: 'center', color: colors.muted, marginTop: 10, fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  sheetTitle: { fontSize: 20, fontWeight: '900', color: colors.text },
  sheetSub: { color: colors.muted, marginTop: 2 },
  option: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, marginBottom: 8 },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  radio: { fontSize: 18, marginRight: 10 },
  optTitle: { fontWeight: '800', color: colors.text },
  optSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
