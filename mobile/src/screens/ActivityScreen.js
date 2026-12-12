// One tab that holds both kinds of activity: swap requests and loans
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Segmented from '../components/Segmented';
import RequestsScreen from './RequestsScreen';
import LoansScreen from './LoansScreen';
import { colors } from '../theme';

export default function ActivityScreen() {
  const [section, setSection] = useState('swaps'); // 'swaps' | 'loans'

  return (
    <View style={styles.container}>
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { key: 'swaps', label: '🔄 Swaps' },
          { key: 'loans', label: '📕 Loans' },
        ]}
      />
      {section === 'swaps' ? <RequestsScreen /> : <LoansScreen />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.background },
});
