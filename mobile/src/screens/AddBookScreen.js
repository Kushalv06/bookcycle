// Add a book: either to SWAP (you finished reading it) or to LEND (others borrow it for a fee)
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Input from '../components/Input';
import Button from '../components/Button';
import Segmented from '../components/Segmented';
import { api } from '../api/api';
import { colors } from '../theme';
import { money } from '../utils';

const CATEGORIES = ['Textbook', 'Fiction', 'Non-fiction', 'Comics', 'Other'];
const CONDITIONS = ['Like new', 'Good', 'Worn'];

// A row of tappable options (chips)
function Chips({ label, options, value, onChange }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            style={[styles.chip, value === option && styles.chipActive]}
            onPress={() => onChange(option)}
          >
            <Text style={[styles.chipText, value === option && styles.chipTextActive]}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// A text with an on/off switch
function Toggle({ label, value, onChange }) {
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleText}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary }} thumbColor="#fff" />
    </View>
  );
}

export default function AddBookScreen({ navigation }) {
  const [mode, setMode] = useState('exchange'); // 'exchange' | 'lend'
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Textbook');
  const [condition, setCondition] = useState('Good');
  const [finished, setFinished] = useState(false); // swap only
  const [price, setPrice] = useState(''); // lend only
  const [rare, setRare] = useState(false); // lend only
  const [loading, setLoading] = useState(false);

  const priceNumber = Math.round(Number(price)) || 0;

  async function handleAdd() {
    if (!title.trim() || !author.trim()) {
      return Alert.alert('Missing details', 'Please enter title and author');
    }
    if (mode === 'exchange' && !finished) {
      return Alert.alert('Finish reading first', 'Only books you have completely finished reading can be exchanged.');
    }
    if (mode === 'lend' && priceNumber < 10) {
      return Alert.alert('Enter valid price', 'Please enter a valid price for the book (minimum ₹10).');
    }

    setLoading(true);
    try {
      await api.addBook({
        title,
        author,
        category,
        condition,
        mode,
        finishedReading: finished,
        price: priceNumber,
        rare,
      });
      setTitle('');
      setAuthor('');
      setFinished(false);
      setPrice('');
      setRare(false);
      Alert.alert('Done', 'Your book is now listed!', [
        { text: 'View my books', onPress: () => navigation.navigate('My Books') },
      ]);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setLoading(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { key: 'exchange', label: '🔄 Swap a book' },
          { key: 'lend', label: '📕 Lend a book' },
        ]}
      />

      <Input label="Book title" value={title} onChangeText={setTitle} placeholder="e.g. Data Structures" />
      <Input label="Author" value={author} onChangeText={setAuthor} placeholder="e.g. Mark Allen Weiss" />
      <Chips label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      <Chips label="Condition" options={CONDITIONS} value={condition} onChange={setCondition} />

      {mode === 'exchange' ? (
        <>
          <Toggle label="I have completely finished reading this book" value={finished} onChange={setFinished} />
          <Text style={styles.help}>
            Swaps are for finished books only: you give your finished book and get someone else's finished book.
          </Text>
        </>
      ) : (
        <>
          <Input
            label="Actual price of the book (₹)"
            value={price}
            onChangeText={setPrice}
            placeholder="e.g. 600"
            keyboardType="numeric"
          />
          <Toggle label="This is a rare book (hard to find in shops)" value={rare} onChange={setRare} />
          {priceNumber > 0 ? (
            <View style={styles.preview}>
              <Text style={styles.previewTitle}>What you will earn</Text>
              <Text style={styles.previewText}>• Borrower pays you {money(Math.round(priceNumber / 5))} (1/5 of price)</Text>
              <Text style={styles.previewText}>
                • If the book is late you get {money(Math.round(priceNumber / 3))} more (1/3 of price)
              </Text>
            </View>
          ) : null}
        </>
      )}

      <Button
        title={mode === 'exchange' ? 'List for Swap' : 'List for Lending'}
        onPress={handleAdd}
        loading={loading}
        style={{ marginTop: 6 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: colors.background, flexGrow: 1 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  toggleText: { flex: 1, color: colors.text, fontSize: 15, paddingRight: 10 },
  help: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  preview: {
    backgroundColor: '#E8F3ED',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  previewTitle: { fontWeight: 'bold', color: colors.primaryDark, marginBottom: 4 },
  previewText: { color: colors.text, lineHeight: 21 },
});
