// Books I have listed (can delete them)
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import BookCard from '../components/BookCard';
import { api } from '../api/api';
import { colors } from '../theme';
import { money } from '../utils';

const STATUS_TEXT = {
  available: 'Available',
  exchanged: 'Exchanged ✔',
  lent: 'With a borrower',
  lost: 'Lost',
};

export default function MyBooksScreen() {
  const [books, setBooks] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  async function loadBooks() {
    setRefreshing(true);
    try {
      setBooks(await api.getMyBooks());
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadBooks();
    }, [])
  );

  function confirmDelete(book) {
    Alert.alert('Delete book', `Remove "${book.title}" from the app?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteBook(book.id);
            loadBooks();
          } catch (e) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BookCard
            book={item}
            badge={item.mode === 'lend' ? '📕 FOR LENDING' : '🔄 FOR SWAP'}
            note={item.mode === 'lend' ? `Price ${money(item.price)} • You earn ${money(item.fee)} per loan` : null}
          >
            <View style={styles.footer}>
              <Text style={[styles.status, item.status !== 'available' && styles.statusOther]}>
                {STATUS_TEXT[item.status] || item.status}
              </Text>
              <TouchableOpacity onPress={() => confirmDelete(item)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </BookCard>
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadBooks} />}
        ListEmptyComponent={
          <Text style={styles.empty}>You have not listed any books.{'\n'}Use the ➕ tab to add one.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.background },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  status: { color: colors.success, fontWeight: '600', fontSize: 13 },
  statusOther: { color: colors.muted },
  delete: { color: colors.danger, fontWeight: '600', fontSize: 13 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 16, lineHeight: 24 },
});
