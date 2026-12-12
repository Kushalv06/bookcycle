import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow } from '../theme';
import StatusBadge from './StatusBadge';

// A coloured "spine" on the left whose colour depends on the genre
const spine = {
  Fiction: '#8E5BA8',
  'Non-fiction': '#C77B30',
  Textbook: '#2F6FB0',
  Science: '#1F8A70',
  Technology: '#34495E',
  'Self-help': '#D4A017',
  Comics: '#D9534F',
  Other: '#7F8C8D',
};

export default function BookCard({ book, onPress, showStatus, showOwner = true }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={[styles.spine, { backgroundColor: spine[book.genre] || spine.Other }]} />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {book.author}
        </Text>
        <View style={styles.row}>
          <Text style={styles.meta}>{book.genre}</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.meta}>{book.condition}</Text>
        </View>
        <View style={styles.footer}>
          {showOwner && book.owner ? (
            <Text style={styles.owner} numberOfLines={1}>
              📍 {book.owner.city} · {book.owner.name}
            </Text>
          ) : null}
          {book.timesExchanged > 0 ? <Text style={styles.journey}>♻️ {book.timesExchanged}</Text> : null}
        </View>
        {showStatus ? (
          <View style={{ marginTop: 8 }}>
            <StatusBadge status={book.status} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    marginBottom: 12,
    overflow: 'hidden',
    ...shadow,
  },
  spine: { width: 10 },
  body: { flex: 1, padding: 14 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  author: { fontSize: 14, color: colors.muted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  meta: { fontSize: 13, color: colors.primaryDark, fontWeight: '600' },
  dot: { marginHorizontal: 6, color: colors.muted },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  owner: { flex: 1, fontSize: 12, color: colors.muted },
  journey: { fontSize: 12, color: colors.primaryDark, fontWeight: '700' },
});
