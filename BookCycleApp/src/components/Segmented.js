import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';

// Two or three buttons in a row where one is selected (like tabs inside a screen)
//   options = [{ key: 'exchange', label: 'Swap' }, ...]
export default function Segmented({ options, value, onChange }) {
  return (
    <View style={styles.row}>
      {options.map((o) => (
        <TouchableOpacity
          key={o.key}
          style={[styles.item, value === o.key && styles.active]}
          onPress={() => onChange(o.key)}
        >
          <Text style={[styles.text, value === o.key && styles.activeText]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    overflow: 'hidden',
  },
  item: { flex: 1, padding: 12, alignItems: 'center' },
  active: { backgroundColor: colors.primary },
  text: { color: colors.text, fontWeight: '600' },
  activeText: { color: '#fff' },
});
