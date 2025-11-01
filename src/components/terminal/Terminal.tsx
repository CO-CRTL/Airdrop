import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import UniversalCommandService, {
  CommandContext,
  CommandResult,
} from '../../services/UniversalCommandService';

export interface TerminalOutput {
  type: 'stdout' | 'stderr' | 'command';
  content: string;
  timestamp: Date;
}

interface TerminalProps {
  userId: string;
  context?: Partial<CommandContext>;
  onCommand?: (command: string, result: CommandResult) => void;
  height?: number;
}

const Terminal: React.FC<TerminalProps> = ({
  userId,
  context = {},
  onCommand,
  height = 400,
}) => {
  const { theme } = useTheme();
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<TerminalOutput[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const commandService = UniversalCommandService;

  useEffect(() => {
    // Add welcome message
    const welcome: TerminalOutput = {
      type: 'stdout',
      content: 'Welcome to Terminal. Type /help for available commands.',
      timestamp: new Date(),
    };
    setHistory([welcome]);
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom when history updates
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [history]);

  const executeCommand = async (command: string) => {
    if (!command.trim()) return;

    // Add command to history
    const commandOutput: TerminalOutput = {
      type: 'command',
      content: command,
      timestamp: new Date(),
    };
    setHistory((prev) => [...prev, commandOutput]);

    // Add to command history
    setCommandHistory((prev) => [...prev, command]);
    setHistoryIndex(-1);

    // Execute command
    const commandContext: CommandContext = {
      userId,
      isTerminal: true,
      ...context,
    };

    const result = await commandService.executeCommand(command, commandContext);

    // Add result to history
    if (result.terminalOutput) {
      setHistory((prev) => [...prev, result.terminalOutput!]);
    } else {
      const output: TerminalOutput = {
        type: result.success ? 'stdout' : 'stderr',
        content: result.output || result.error || '',
        timestamp: new Date(),
      };
      setHistory((prev) => [...prev, output]);
    }

    // Notify parent
    onCommand?.(command, result);

    // Clear input
    setInput('');
  };

  const handleSubmit = () => {
    if (input.trim()) {
      executeCommand(input.trim());
    }
  };

  const handleKeyPress = (e: any) => {
    // Handle arrow up/down for command history
    if (e.nativeEvent.key === 'ArrowUp') {
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 
          ? commandHistory.length - 1 
          : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setInput(commandHistory[newIndex]);
      }
      e.preventDefault();
    } else if (e.nativeEvent.key === 'ArrowDown') {
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setInput('');
        } else {
          setHistoryIndex(newIndex);
          setInput(commandHistory[newIndex]);
        }
      }
      e.preventDefault();
    }
  };

  const clearTerminal = () => {
    setHistory([]);
    setInput('');
  };

  const renderOutput = (output: TerminalOutput, index: number) => {
    const isCommand = output.type === 'command';
    const isError = output.type === 'stderr';

    return (
      <View key={index} style={styles.outputLine}>
        {isCommand && (
          <Text style={[styles.prompt, { color: theme.colors.primary }]}>
            {'> '}
          </Text>
        )}
        <Text
          style={[
            styles.outputText,
            {
              color: isError
                ? '#EF4444'
                : isCommand
                ? theme.colors.primary
                : theme.colors.text,
              fontFamily: isCommand ? 'monospace' : undefined,
            },
          ]}
        >
          {output.content}
        </Text>
      </View>
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
      borderRadius: 8,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      backgroundColor: theme.colors.background,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },
    headerActions: {
      flexDirection: 'row',
      gap: 8,
    },
    headerButton: {
      padding: 4,
    },
    scrollView: {
      flex: 1,
      padding: 12,
    },
    outputLine: {
      flexDirection: 'row',
      marginBottom: 4,
      flexWrap: 'wrap',
    },
    prompt: {
      fontSize: 14,
      fontWeight: '600',
      marginRight: 4,
    },
    outputText: {
      fontSize: 14,
      flex: 1,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.background,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    inputPrefix: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.primary,
      marginRight: 8,
    },
    input: {
      flex: 1,
      fontSize: 14,
      color: theme.colors.text,
      fontFamily: 'monospace',
    },
    sendButton: {
      padding: 8,
      marginLeft: 8,
    },
  });

  return (
    <View style={[styles.container, { height }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Terminal</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => inputRef.current?.focus()}
          >
            <Ionicons name="add" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={clearTerminal}>
            <Ionicons name="trash-outline" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={true}
      >
        {history.map((output, index) => renderOutput(output, index))}
      </ScrollView>

      <View style={styles.inputContainer}>
        <Text style={styles.inputPrefix}>{'>'}</Text>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSubmit}
          onKeyPress={handleKeyPress}
          placeholder="Type a command..."
          placeholderTextColor={theme.colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSubmit}>
          <Ionicons
            name="send"
            size={20}
            color={input.trim() ? theme.colors.primary : theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default Terminal;
