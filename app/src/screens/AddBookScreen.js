import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import Button from '../components/Button';
import Chip from '../components/Chip';
import Input from '../components/Input';
import { CONDITIONS, GENRES } from '../constants';
import { colors } from '../theme';

// Used for both "Add a book" and "Edit book" (when route.params.book is present)
export default function AddBookScreen({ route, navigation }) {
  const editing = route.params?.book;
  const [form, setForm] = useState({
    title: editing?.title || '',
    author: editing?.author || '',
    genre: editing?.genre || '',
    condition: editing?.condition || 'Good',
    description: editing?.description || '',
  });
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!form.title.trim()) return Alert.alert('Missing title', 'Please enter the book title.');
    if (!form.author.trim()) return Alert.alert('Missing author', 'Please enter the author.');
    if (!form.genre) return Alert.alert('Pick a genre', 'Choose the genre that fits best.');

    setBusy(true);
    try {
      if (editing) await api.put(`/books/${editing.id}`, form);
      else await api.post('/books', form);
      navigation.navigate('Tabs', { screen: 'MyBooks' });
    } catch (e) {
      Alert.alert('Could not save', e.message);
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Input label="Title" value={form.title} onChangeText={set('title')} placeholder="e.g. The Alchemist" />
      <Input label="Author" value={form.author} onChangeText={set('author')} placeholder="e.g. Paulo Coelho" />

      <Text style={styles.label}>Genre</Text>
      <View style={styles.chips}>
        {GENRES.map((g) => (
          <Chip key={g} label={g} selected={form.genre === g} onPress={() => set('genre')(g)} />
        ))}
      </View>

      <Text style={styles.label}>Condition</Text>
      <View style={styles.chips}>
        {CONDITIONS.map((c) => (
          <Chip key={c} label={c} selected={form.condition === c} onPress={() => set('condition')(c)} />
        ))}
      </View>

      <Input label="Description (optional)" value={form.description} onChangeText={set('description')} placeholder="Highlights, edition, anything the next reader should know" multiline maxLength={500} />

      <Button title={editing ? 'Save changes' : 'Add to my shelf'} onPress={save} loading={busy} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
});
