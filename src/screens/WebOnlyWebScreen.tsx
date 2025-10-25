import React from 'react';
import WebOnlyScreen from '../components/WebOnlyScreen';

const WebOnlyWebScreen: React.FC = () => {
  return (
    <WebOnlyScreen
      feature="web"
      title="Web Interface"
      description="Access the full web interface with advanced features, developer tools, and comprehensive blockchain integration."
      params={{ tab: 'web' }}
    />
  );
};

export default WebOnlyWebScreen;
