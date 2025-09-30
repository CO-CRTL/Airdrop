import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import AdaPriceDisplay from './AdaPriceDisplay';
import COBalanceDisplay from './COBalanceDisplay';
import EpochIndicator from './EpochIndicator';
import WalletConnectionModal from './WalletConnectionModal';

interface HomeHeaderRefactoredProps {
  isAuthenticated: boolean;
  userCOBalance?: number;
  adaPrice?: number;
}

const HomeHeaderRefactored: React.FC<HomeHeaderRefactoredProps> = ({
  isAuthenticated,
  userCOBalance = 0,
  adaPrice = 1.05,
}) => {
  const [showLoginModal, setShowLoginModal] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <AdaPriceDisplay price={adaPrice} />
        {isAuthenticated && <COBalanceDisplay balance={userCOBalance} />}
      </View>

      <EpochIndicator
        isAuthenticated={isAuthenticated}
        onPress={() => setShowLoginModal(true)}
      />

      <WalletConnectionModal
        visible={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  left: {
    flexDirection: 'row',
    gap: 12 as any,
  },
});

export default HomeHeaderRefactored;
