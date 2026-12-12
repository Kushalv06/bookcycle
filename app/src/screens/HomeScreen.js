import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCard from '../components/BookCard';
import Chip from '../components/Chip';
import Empty from '../components/Empty';
import Input from '../components/Input';
import { GENRES } from '../constants';
import { colors } from '../theme';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const qs = `?q=${encodeURIComponent(query)}&genre=${encodeURIComponent(genre)}`;
      setBooks(await api.get('/books' + qs));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, genre]);

  // Reload whenever the screen is focused or the search/filter changes (250ms debounce)
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(load, 250);
      return () => clearTimeout(t);
    }, [load])
  );

  const header = (
    <View>
      <Text style={styles.hello}>Hi, {user.name.split(' ')[0]} 👋</Text>
      <Text style={styles.sub}>Find your next read from readers near you</Text>
      <Input value={query} onChangeText={setQuery} placeholder="Search title or author…" style={{ marginTop: 14 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
        {['All', ...GENRES].map((g) => (
          <Chip key={g} label={g} selected={genre === g} onPress={() => setGenre(g)} />
        ))}
      </ScrollView>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />;

  return (
    <FlatList
      data={books}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={header}
      renderItem={({ item }) => <BookCard book={item} onPress={() => navigation.navigate('BookDetail', { bookId: item.id })} />}
      ListEmptyComponent={
        error ? null : <Empty emoji="🔍" title="No books found" subtitle="Try a different search or genre, or pull down to refresh." />
      }
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  hello: { fontSize: 24, fontWeight: '900', color: colors.text },
  sub: { fontSize: 14, color: colors.muted, marginTop: 2 },
  error: { color: colors.danger, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: 8, marginBottom: 10 },
});
