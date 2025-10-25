import React from 'react';
import WebOnlyScreen from '../components/WebOnlyScreen';

const WebOnlySwapScreen: React.FC = () => {
  return (
    <WebOnlyScreen
      feature="swap"
      title="Token Swap"
      description="Exchange tokens directly on the blockchain with advanced trading features and real-time price feeds."
      params={{ tab: 'swap' }}
    />
  );
};

export default WebOnlySwapScreen;
