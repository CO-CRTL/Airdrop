import React from 'react';
import { View } from 'react-native';
import CoinCard from './CoinCard';
import CoinListHeader from './CoinListHeader';
import KOTLSlot from './KOTLSlot';

interface CoinListProps {
  assets: any[];
  onPressCoin: (asset: any) => void;
  favorites?: Set<string>;
  onToggleFavorite?: (coinId: string) => void;
  showCOStats?: boolean;
  currentTab?: 'all' | 'co' | 'py' | 'fun' | 'stocks';
}

const CoinList: React.FC<CoinListProps> = (props: CoinListProps) => {
  const {
    assets,
    onPressCoin,
    favorites = new Set<string>(),
    onToggleFavorite,
    showCOStats = false,
    currentTab = 'all' as const,
  } = props;
  const getCoinTypeFromTab = (tab: string) => {
    switch (tab) {
      case 'co': return 'defi';
      case 'py': return 'gaming';
      case 'fun': return 'meme';
      case 'stocks': return 'stocks';
      default: return 'all';
    }
  };

  return (
    <View>
      <CoinListHeader />
      {currentTab !== 'all' && (
        <KOTLSlot 
          coinType={getCoinTypeFromTab(currentTab)} 
          onPress={() => {
            // Optional: Navigate to KOTL details or leaderboard
            console.log('KOTL slot pressed');
          }}
        />
      )}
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

