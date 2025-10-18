import React, { useState, useEffect } from 'react';
import { Search, Mic, Lightbulb, Navigation, FileText, Brain } from 'lucide-react';
import VoiceActivationSystem from './VoiceActivationSystem';

interface EnhancedSearchBarWithVoiceProps {
  onSearch: (query: string) => void;
  onVoiceCommand: (command: string) => void;
  placeholder?: string;
  className?: string;
}

const EnhancedSearchBarWithVoice: React.FC<EnhancedSearchBarWithVoiceProps> = ({
  onSearch,
  onVoiceCommand,
  placeholder = "Ask Claude anything...",
  className = ""
}) => {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);

  // Rotating tips for the search bar
  const tips = [
    { icon: <Search className="w-4 h-4" />, text: "Research any topic", action: "research" },
    { icon: <Mic className="w-4 h-4" />, text: "Ask without typing", action: "voice" },
    { icon: <Navigation className="w-4 h-4" />, text: "Navigate pages", action: "navigate" },
    { icon: <FileText className="w-4 h-4" />, text: "Work on recent docs", action: "work" },
    { icon: <Brain className="w-4 h-4" />, text: "AI Professor mode", action: "professor" }
  ];

  // Rotate tips every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % tips.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [tips.length]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
      setQuery('');
    }
  };

  const handleVoiceCommand = (command: string) => {
    if (command.startsWith('navigate:')) {
      const page = command.split(':')[1];
      onVoiceCommand(`navigate:${page}`);
    } else if (command.startsWith('work_on:')) {
      const doc = command.split(':')[1];
      onVoiceCommand(`work_on:${doc}`);
    } else if (command.startsWith('mode:')) {
      const mode = command.split(':')[1];
      onVoiceCommand(`switch_mode:${mode}`);
    } else {
      onVoiceCommand(command);
    }
  };

  const handleVoiceSearch = (searchQuery: string) => {
    onSearch(searchQuery);
  };

  const handleTipClick = (tip: typeof tips[0]) => {
    switch (tip.action) {
      case 'voice':
        setIsListening(!isListening);
        break;
      case 'research':
        setQuery('Research: ');
        break;
      case 'navigate':
        onVoiceCommand('navigate:');
        break;
      case 'work':
        onVoiceCommand('work_on:');
        break;
      case 'professor':
        onVoiceCommand('switch_mode:ai_professor');
        break;
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Main Search Bar */}
      <div className="relative flex items-center bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Search Icon */}
        <div className="pl-4 pr-2">
          <Search className="w-5 h-5 text-gray-400" />
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearch} className="flex-1 flex items-center">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="flex-1 py-4 px-2 text-gray-700 placeholder-gray-400 focus:outline-none"
            autoComplete="off"
          />
        </form>

        {/* Voice Activation */}
        <div className="pr-4">
          <VoiceActivationSystem
            onVoiceCommand={handleVoiceCommand}
            onVoiceSearch={handleVoiceSearch}
            isListening={isListening}
            onToggleListening={setIsListening}
          />
        </div>
      </div>

      {/* Tips Bar */}
      <div className="mt-2 flex items-center justify-center space-x-4">
        <button
          onClick={() => setShowTips(!showTips)}
          className="flex items-center space-x-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <Lightbulb className="w-4 h-4" />
          <span>Tips</span>
        </button>

        {showTips && (
          <div className="flex items-center space-x-4 animate-fadeIn">
            {tips.map((tip, index) => (
              <button
                key={index}
                onClick={() => handleTipClick(tip)}
                className={`
                  flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-all duration-200
                  ${index === currentTipIndex 
                    ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }
                `}
              >
                {tip.icon}
                <span>{tip.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Current Tip Display */}
      {!showTips && (
        <div className="mt-2 text-center">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gray-50 rounded-full text-sm text-gray-600">
            {tips[currentTipIndex].icon}
            <span>{tips[currentTipIndex].text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnhancedSearchBarWithVoice;
