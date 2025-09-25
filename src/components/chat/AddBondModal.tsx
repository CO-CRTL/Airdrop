import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface AddBondModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (username: string) => void;
}

const AddBondModal: React.FC<AddBondModalProps> = ({
  visible,
  onClose,
  onSubmit,
}) => {
  const [username, setUsername] = useState('');

  const handleSubmit = () => {
    if (username.trim()) {
      onSubmit(username.trim());
      setUsername('');
      onClose();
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
      title="Add New Bond"
      animationType="fade"
    >
      <Text style={styles.description}>
        Enter the username of the person you want to bond with.
      </Text>
      
      <Input
        label="Username"
        placeholder="Enter username"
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
          title="Add Bond"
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

export default AddBondModal;
