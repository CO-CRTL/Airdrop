import React from 'react';
import WebOnlyScreen from '../components/WebOnlyScreen';

const WebOnlyAPIDocsScreen: React.FC = () => {
  return (
    <WebOnlyScreen
      feature="api-docs"
      title="API Documentation"
      description="Comprehensive API documentation with interactive examples, authentication guides, and integration tutorials."
      params={{ tab: 'api-docs' }}
    />
  );
};

export default WebOnlyAPIDocsScreen;
