import React from 'react';
import { View } from 'react-native';
import CoinCard from './CoinCard';
import type { TapToolsAsset } from '../../services/TapToolsService';

interface CoinListProps {
  assets: TapToolsAsset[];
  onPressCoin: (asset: TapToolsAsset) => void;
}

const CoinList: React.FC<CoinListProps> = ({ assets, onPressCoin }) => {
  return (
    <View>
      {assets.map(a => (
        <CoinCard key={a.id} asset={a} onPress={onPressCoin} />
      ))}
    </View>
  );
};

export default CoinList;

