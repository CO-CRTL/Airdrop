import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

interface VoiceActivationSystemProps {
  onVoiceCommand: (command: string) => void;
  onVoiceSearch: (query: string) => void;
  isListening: boolean;
  onToggleListening: () => void;
}

const VoiceActivationSystem: React.FC<VoiceActivationSystemProps> = ({
  onVoiceCommand,
  onVoiceSearch,
  isListening,
  onToggleListening
}) => {
  const [isSupported, setIsSupported] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    // Check for speech recognition support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(interimTranscript);
        
        if (finalTranscript) {
          processVoiceCommand(finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsProcessing(false);
      };

      recognitionRef.current.onend = () => {
        setIsProcessing(false);
      };
    }
  }, []);

  const processVoiceCommand = (command: string) => {
    const lowerCommand = command.toLowerCase().trim();
    setIsProcessing(true);

    // Voice command patterns
    const patterns = {
      // Navigation commands
      'navigate to': (cmd: string) => {
        const page = cmd.replace('navigate to', '').trim();
        onVoiceCommand(`navigate:${page}`);
      },
      
      // Research commands
      'research': (cmd: string) => {
        const topic = cmd.replace('research', '').trim();
        onVoiceSearch(`Research: ${topic}`);
      },
      
      // Work on recent document
      'work on': (cmd: string) => {
        const doc = cmd.replace('work on', '').trim();
        onVoiceCommand(`work_on:${doc}`);
      },
      
      // Ask without typing
      'ask': (cmd: string) => {
        const question = cmd.replace('ask', '').trim();
        onVoiceSearch(question);
      },
      
      // AI mode commands
      'claude plus': () => onVoiceCommand('mode:claude_plus'),
      'ai professor': () => onVoiceCommand('mode:ai_professor'),
      'ai artist': () => onVoiceCommand('mode:ai_artist'),
      'ai music': () => onVoiceCommand('mode:ai_music'),
      'ai tutor': () => onVoiceCommand('mode:ai_tutor'),
      
      // Quick actions
      'clear': () => onVoiceCommand('clear'),
      'help': () => onVoiceCommand('help'),
      'settings': () => onVoiceCommand('settings'),
      
      // Default to search
      default: (cmd: string) => onVoiceSearch(cmd)
    };

    // Find matching pattern
    let matched = false;
    for (const [pattern, handler] of Object.entries(patterns)) {
      if (pattern !== 'default' && lowerCommand.includes(pattern)) {
        handler(lowerCommand);
        matched = true;
        break;
      }
    }

    if (!matched) {
      patterns.default(lowerCommand);
    }

    setTimeout(() => setIsProcessing(false), 1000);
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start();
      onToggleListening();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      onToggleListening();
    }
  };

  if (!isSupported) {
    return (
      <div className="flex items-center space-x-2 text-gray-500">
        <VolumeX className="w-5 h-5" />
        <span className="text-sm">Voice not supported</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      {/* Voice Status Indicator */}
      <div className="flex items-center space-x-1">
        {isListening ? (
          <div className="flex items-center space-x-1 text-red-500">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-sm">Listening...</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1 text-gray-500">
            <Volume2 className="w-4 h-4" />
            <span className="text-sm">Voice ready</span>
          </div>
        )}
      </div>

      {/* Microphone Button */}
      <button
        onClick={isListening ? stopListening : startListening}
        disabled={isProcessing}
        className={`
          p-2 rounded-full transition-all duration-200
          ${isListening 
            ? 'bg-red-500 text-white hover:bg-red-600' 
            : 'bg-blue-500 text-white hover:bg-blue-600'
          }
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        title={isListening ? 'Stop listening' : 'Start voice command'}
      >
        {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
      </button>

      {/* Live Transcript */}
      {transcript && (
        <div className="flex-1 max-w-xs">
          <div className="bg-gray-100 rounded-lg p-2 text-sm text-gray-700">
            <span className="italic">"{transcript}"</span>
          </div>
        </div>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="flex items-center space-x-1 text-blue-500">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
          <span className="text-sm">Processing...</span>
        </div>
      )}
    </div>
  );
};

export default VoiceActivationSystem;
