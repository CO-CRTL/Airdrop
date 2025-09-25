import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';

interface AddMemberModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (username: string) => void;
  title?: string;
  description?: string;
  placeholder?: string;
  submitText?: string;
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({
  visible,
  onClose,
  onSubmit,
  title = "Add Member",
  description = "Enter the username of the person you want to invite.",
  placeholder = "Enter username",
  submitText = "Add Member",
}) => {
  const [username, setUsername] = useState('');

  const handleSubmit = () => {
    if (username.trim()) {
      onSubmit(username.trim());
      setUsername('');
    }
  };

  const handleClose = () => {
    setUsername('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      onClose={handleClose}
      title={title}
      animationType="fade"
    >
      <Text style={styles.description}>
        {description}
      </Text>

      <Input
        label="Username"
        placeholder={placeholder}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        showClearButton
        onClear={() => setUsername('')}
      />

      <View style={styles.buttons}>
        <Button
          title="Cancel"
          onPress={handleClose}
          variant="secondary"
          style={styles.cancelButton}
        />

        <Button
          title={submitText}
          onPress={handleSubmit}
          disabled={!username.trim()}
          style={styles.submitButton}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
  },
  submitButton: {
    flex: 1,
  },
});

export default AddMemberModal;
