/**
 * Tutorial Manager Component
 * 
 * Manages tutorial flow and integrates with AppHeader
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/UnifiedAuthContext';
import TutorialService from '../../services/TutorialService';
import TutorialOverlay from './TutorialOverlay';
import TutorialGuide from './TutorialGuide';
import navigationDefault from '@react-navigation/native';

// Tutorial steps for each page
const TUTORIAL_STEPS: Record<string, Array<{ id: string; title: string; description: string; icon: string }>> = {
  header: [
    {
      id: 'header-1',
      title: 'Welcome to the Header',
      description: 'The header contains essential navigation and tools. You can access Claude AI help, view network status, and manage your account.',
      icon: 'menu',
    },
    {
      id: 'header-2',
      title: 'Claude AI Assistant',
      description: 'Click the search bar or sparkles icon to get help from Claude. Ask anything about the platform!',
      icon: 'sparkles',
    },
    {
      id: 'header-3',
      title: 'Network Status',
      description: 'The network latency indicator shows your connection quality. Green is good, yellow is medium, red is poor.',
      icon: 'pulse',
    },
    {
      id: 'header-4',
      title: 'Notifications',
      description: 'The bell icon shows your notifications. Stay updated with important events and updates.',
      icon: 'notifications',
    },
  ],
  creative: [
    {
      id: 'creative-1',
      title: 'Creative Workspace',
      description: 'The Creative page is your canvas for building and designing. Create custom widgets, boards, and more.',
      icon: 'sparkles',
    },
    {
      id: 'creative-2',
      title: 'Custom Widgets',
      description: 'Build custom widgets to personalize your experience. Drag and drop components to create unique layouts.',
      icon: 'grid',
    },
    {
      id: 'creative-3',
      title: 'AI-Powered Creation',
      description: 'Use AI prompts to generate and modify your creative boards. The AI can help you design and iterate quickly.',
      icon: 'bulb',
    },
  ],
  'custom-widgets': [
    {
      id: 'widgets-1',
      title: 'Custom Widgets',
      description: 'Create and customize widgets to display information, interact with services, and personalize your pages.',
      icon: 'grid',
    },
    {
      id: 'widgets-2',
      title: 'Widget Builder',
      description: 'Use the widget builder to drag and drop components, configure settings, and preview your creations.',
      icon: 'construct',
    },
    {
      id: 'widgets-3',
      title: 'Save and Share',
      description: 'Save your custom widgets and share them with others. You can also mint them as NFTs!',
      icon: 'share',
    },
  ],
  oauth: [
    {
      id: 'oauth-1',
      title: 'OAuth Connections',
      description: 'Connect your OAuth providers (Google, Discord, GitHub, etc.) to unlock features and access services.',
      icon: 'key',
    },
    {
      id: 'oauth-2',
      title: 'First Connection Reward',
      description: 'The first OAuth connection you make will automatically mint you 1 Soul-bound HP token as a reward!',
      icon: 'trophy',
    },
    {
      id: 'oauth-3',
      title: 'Manage Connections',
      description: 'View and manage all your OAuth connections. Disconnect providers or add new ones as needed.',
      icon: 'settings',
    },
  ],
  wallet: [
    {
      id: 'wallet-1',
      title: 'Your Wallet',
      description: 'View your wallet balance, transaction history, and manage your assets. Your wallet is your identity on the platform.',
      icon: 'wallet',
    },
    {
      id: 'wallet-2',
      title: 'Portfolio',
      description: 'Track your portfolio value, view holdings, and monitor your rewards. Check your CO balance and mining rewards.',
      icon: 'pie-chart',
    },
    {
      id: 'wallet-3',
      title: 'Transactions',
      description: 'View all your transactions, including mints, transfers, and rewards. Everything is transparent and on-chain.',
      icon: 'list',
    },
  ],
  dispenser: [
    {
      id: 'dispenser-1',
      title: 'The Dispenser',
      description: 'The Dispenser is where you can claim tokens, NFTs, and rewards. Access it from your Wallet page.',
      icon: 'gift',
    },
    {
      id: 'dispenser-2',
      title: 'Claim Tokens',
      description: 'Browse available tokens and claim them. Some tokens require specific conditions or OAuth connections.',
      icon: 'download',
    },
    {
      id: 'dispenser-3',
      title: 'Mint NFTs',
      description: 'Mint NFTs directly from the Dispenser. Create unique assets and build your collection.',
      icon: 'diamond',
    },
  ],
  play: [
    {
      id: 'play-1',
      title: 'Play Features',
      description: 'Discover entertainment, games, and interactive content. The Play section offers various ways to engage and have fun.',
      icon: 'play-circle',
    },
    {
      id: 'play-2',
      title: 'Interactive Content',
      description: 'Watch videos, play games, listen to music, and more. All content is integrated with the platform.',
      icon: 'musical-notes',
    },
    {
      id: 'play-3',
      title: 'Social Features',
      description: 'Share your favorite content, connect with others, and build your community around shared interests.',
      icon: 'people',
    },
  ],
};

interface TutorialManagerProps {
  visible: boolean;
  onClose: () => void;
}

const TutorialManager: React.FC<TutorialManagerProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const navigation = (navigationDefault as any).useNavigation?.() ?? { navigate: () => {} };
  const [showPageSelection, setShowPageSelection] = useState(true);
  const [selectedPage, setSelectedPage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const tutorialService = TutorialService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      setShowPageSelection(true);
      setSelectedPage(null);
      setShowGuide(false);
      tutorialService.startTutorial(user.userId);
    }
  }, [visible, user?.userId]);

  const handlePageSelect = async (page: { id: string; route: string }) => {
    setSelectedPage(page.id);
    setShowPageSelection(false);
    
    // Navigate to the selected page
    try {
      navigation.navigate(page.route as never);
    } catch (error) {
      console.error('Navigation error:', error);
    }

    // Show guide after a short delay
    setTimeout(() => {
      setShowGuide(true);
    }, 500);
  };

  const handleGuideClose = () => {
    setShowGuide(false);
    setSelectedPage(null);
    setShowPageSelection(false);
    onClose();
  };

  const steps = selectedPage ? TUTORIAL_STEPS[selectedPage] || [] : [];

  return (
    <>
      <TutorialOverlay
        visible={visible && showPageSelection}
        onClose={handleGuideClose}
        onPageSelect={handlePageSelect}
      />
      <TutorialGuide
        visible={visible && showGuide && selectedPage !== null}
        onClose={handleGuideClose}
        page={selectedPage || ''}
        steps={steps}
      />
    </>
  );
};

export default TutorialManager;

