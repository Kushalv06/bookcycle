import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';

const map = {
  available: { label: 'Available', bg: colors.primarySoft, fg: colors.primaryDark },
  reserved: { label: 'Reserved', bg: colors.accentSoft, fg: '#8A5A0A' },
  pending: { label: 'Pending', bg: colors.accentSoft, fg: '#8A5A0A' },
  accepted: { label: 'Accepted', bg: colors.infoSoft, fg: colors.info },
  completed: { label: 'Completed', bg: colors.primarySoft, fg: colors.primaryDark },
  rejected: { label: 'Rejected', bg: colors.dangerSoft, fg: colors.danger },
  cancelled: { label: 'Cancelled', bg: '#ECECEC', fg: colors.muted },
};

export default function StatusBadge({ status }) {
  const s = map[status] || map.cancelled;
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});
