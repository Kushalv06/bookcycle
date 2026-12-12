import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';

// Shows one book in a list.
//   badge    = small highlighted label, e.g. "⭐ Perfect match" or "RARE"
//   note     = one extra line, e.g. "Fee ₹120 • Price ₹600"
//   children = extra things (like a delete button)
export default function BookCard({ book, onPress, badge, note, children }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} disabled={!onPress} activeOpacity={0.8}>
      <View style={styles.cover}>
        <Text style={styles.coverText}>{book.title.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        {badge ? <Text style={styles.badge}>{badge}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>{book.title}</Text>
        <Text style={styles.author} numberOfLines={1}>by {book.author}</Text>
        <Text style={styles.meta}>
          {book.category} • {book.condition}
        </Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
        {book.ownerName ? (
          <Text style={styles.meta}>
            {book.ownerName}{book.city ? `, ${book.city}` : ''}
          </Text>
        ) : null}
        {children}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cover: {
    width: 56,
    height: 76,
    borderRadius: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  coverText: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
  info: { flex: 1, justifyContent: 'center' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF3D6',
    color: '#8A5A00',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 4,
  },
  title: { fontSize: 17, fontWeight: 'bold', color: colors.text },
  author: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  meta: { fontSize: 13, color: colors.muted },
  note: { fontSize: 13, color: colors.primaryDark, fontWeight: '600', marginTop: 2 },
});
