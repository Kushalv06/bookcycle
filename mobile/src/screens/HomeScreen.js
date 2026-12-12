// Browse: books to SWAP (finished books) or to BORROW (rare books, small fee)
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import BookCard from '../components/BookCard';
import Segmented from '../components/Segmented';
import { api } from '../api/api';
import { colors } from '../theme';
import { money } from '../utils';

export default function HomeScreen({ navigation }) {
  const [mode, setMode] = useState('exchange'); // 'exchange' | 'lend'
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  async function loadBooks(newMode = mode, text = search) {
    setRefreshing(true);
    try {
      setBooks(await api.getBooks(newMode, text));
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setRefreshing(false);
  }

  // reload every time this tab is opened
  useFocusEffect(
    useCallback(() => {
      loadBooks();
    }, [mode])
  );

  function changeMode(newMode) {
    setMode(newMode);
    setBooks([]);
  }

  function onSearch(text) {
    setSearch(text);
    loadBooks(mode, text);
  }

  function renderBook({ item }) {
    const open = () => navigation.navigate('BookDetail', { book: item });
    if (item.mode === 'lend') {
      return (
        <BookCard
          book={item}
          badge={item.rare ? '💎 RARE BOOK' : null}
          note={`Borrow for ${money(item.fee)} • Book price ${money(item.price)}`}
          onPress={open}
        />
      );
    }
    return <BookCard book={item} badge={item.perfectMatch ? '⭐ Perfect match' : null} onPress={open} />;
  }

  return (
    <View style={styles.container}>
      <Segmented
        value={mode}
        onChange={changeMode}
        options={[
          { key: 'exchange', label: '🔄 Swap' },
          { key: 'lend', label: '📕 Borrow' },
        ]}
      />
      <TextInput
        style={styles.search}
        placeholder="Search by title, author or category"
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={onSearch}
      />
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={renderBook}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadBooks()} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {mode === 'exchange'
              ? 'No books to swap yet.\nBe the first to add one!'
              : 'No books to borrow yet.\nList a rare book to lend.'}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.background },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 14,
    color: colors.text,
  },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 16, lineHeight: 24 },
});
