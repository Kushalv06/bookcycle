// Want list: books you would like to get.
// When someone you could swap with owns one of these, they see a "Perfect match" badge.
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Input from '../components/Input';
import Button from '../components/Button';
import { api } from '../api/api';
import { colors } from '../theme';

export default function WantListScreen() {
  const [wants, setWants] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    api.getWants().then(setWants).catch((e) => Alert.alert('Error', e.message));
  }, []);

  async function save(newList) {
    try {
      setWants(await api.saveWants(newList));
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  function add() {
    const title = text.trim();
    if (!title) return;
    if (wants.some((w) => w.toLowerCase() === title.toLowerCase())) {
      return Alert.alert('Already added', `"${title}" is already in your want list.`);
    }
    setText('');
    save([...wants, title]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.help}>
        Add the books you want. If you own a book that the owner wants too, the app shows a ⭐ Perfect match.
      </Text>
      <Input label="Book title" value={text} onChangeText={setText} placeholder="e.g. Operating Systems" />
      <Button title="Add to want list" onPress={add} />

      <FlatList
        style={{ marginTop: 16 }}
        data={wants}
        keyExtractor={(item, index) => item + index}
        renderItem={({ item, index }) => (
          <View style={styles.item}>
            <Text style={styles.itemText}>{item}</Text>
            <TouchableOpacity onPress={() => save(wants.filter((w, i) => i !== index))}>
              <Text style={styles.remove}>Remove</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Your want list is empty.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: colors.background },
  help: { color: colors.muted, lineHeight: 20, marginBottom: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemText: { flex: 1, color: colors.text, fontSize: 16 },
  remove: { color: colors.danger, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 20 },
});
