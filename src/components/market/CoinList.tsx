import React from 'react';
import { View } from 'react-native';
import CoinCard from './CoinCard';
import CoinListHeader from './CoinListHeader';

interface CoinListProps {
  assets: any[];
  onPressCoin: (asset: any) => void;
  favorites?: Set<string>;
  onToggleFavorite?: (coinId: string) => void;
  showCOStats?: boolean;
  currentTab?: 'all' | 'cnas' | 'co';
}

const CoinList: React.FC<CoinListProps> = ({ 
  assets, 
  onPressCoin, 
  favorites = new Set(),
  onToggleFavorite,
  showCOStats = false,
  currentTab = 'all'
}) => {
  return (
    <View>
      <CoinListHeader />
      {assets.map(a => (
        <CoinCard 
          key={a.id} 
          asset={a} 
          onPress={onPressCoin}
          isFavorite={favorites.has(a.id)}
          onToggleFavorite={onToggleFavorite}
          showCOStats={showCOStats && a.hasBeenAirdropped}
          currentTab={currentTab}
        />
      ))}
    </View>
  );
};

export default CoinList;

