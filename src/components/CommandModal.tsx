import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import UniversalCommandService, {
  CommandContext,
  CommandResult,
} from '../services/UniversalCommandService';
import Terminal from './terminal/Terminal';

interface CommandModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

const CommandModal: React.FC<CommandModalProps> = ({
  visible,
  onClose,
  userId,
}) => {
  const { theme } = useTheme();
  const [input, setInput] = useState('');
  const [results, setResults] = useState<CommandResult[]>([]);
  const commandService = UniversalCommandService;

  const handleExecute = async () => {
    if (!input.trim()) return;

    const command = input.trim();
    const context: CommandContext = {
      userId,
      isTerminal: false,
    };

    const result = await commandService.executeCommand(command, context);
    setResults((prev) => [...prev, result]);
    setInput('');
  };

  const styles = StyleSheet.create({
    modal: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    container: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '80%',
      paddingTop: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    terminalContainer: {
      padding: 16,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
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
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modal} onTouchStart={onClose}>
        <View style={styles.container} onTouchStart={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Commands</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.terminalContainer}>
            <Terminal
              userId={userId}
              context={{ screen: 'Header' }}
              height={400}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CommandModal;
