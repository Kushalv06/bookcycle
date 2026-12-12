import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../theme';

// variant: 'primary' (green), 'danger' (red), 'outline'
export default function Button({ title, onPress, loading, disabled, variant = 'primary', style }) {
  const isBlocked = loading || disabled;
  const bg = disabled ? '#D1D5DB' : variant === 'danger' ? colors.danger : variant === 'outline' ? 'transparent' : colors.primary;
  const textColor = disabled ? '#6B7280' : variant === 'outline' ? colors.primary : '#fff';

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: bg }, variant === 'outline' && !disabled && styles.outline, style]}
      onPress={onPress}
      disabled={isBlocked}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.text, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5, borderColor: colors.primary },
  text: { fontSize: 16, fontWeight: '600' },
});
