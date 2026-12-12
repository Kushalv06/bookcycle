import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import BookCard from '../components/BookCard';
import Button from '../components/Button';
import Empty from '../components/Empty';
import { colors } from '../theme';

export default function MyBooksScreen({ navigation }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      setBooks(await api.get('/books?mine=true'));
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

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />;

  return (
    <FlatList
      data={books}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <>
          <Button title="＋ Add a book" onPress={() => navigation.navigate('AddBook')} style={{ marginBottom: 16 }} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </>
      }
      renderItem={({ item }) => (
        <BookCard book={item} showStatus showOwner={false} onPress={() => navigation.navigate('BookDetail', { bookId: item.id })} />
      )}
      ListEmptyComponent={
        error ? null : <Empty emoji="📚" title="Your shelf is empty" subtitle="Add a book you have finished reading and let it find its next reader." />
      }
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  error: { color: colors.danger, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: 8, marginBottom: 10 },
});
