import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal as RNModal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ActionItem {
  id: string;
  title: string;
  icon?: string;
  color?: string;
  destructive?: boolean;
  onPress: () => void;
}

interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  actions: ActionItem[];
  showCancel?: boolean;
  cancelText?: string;
}

const ActionSheet: React.FC<ActionSheetProps> = ({
  visible,
  onClose,
  title,
  actions,
  showCancel = true,
  cancelText = 'Cancel',
}) => {
  return (
    <RNModal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {title && <Text style={styles.title}>{title}</Text>}
          
          <View style={styles.actionsContainer}>
            {actions.map((action, index) => (
              <TouchableOpacity
                key={action.id}
                style={[
                  styles.actionButton,
                  index === 0 && styles.firstAction,
                  index === actions.length - 1 && styles.lastAction,
                ]}
                onPress={() => {
                  action.onPress();
                  onClose();
                }}
              >
                {action.icon && (
                  <Ionicons 
                    name={action.icon as any} 
                    size={20} 
                    color={action.color || (action.destructive ? '#EF4444' : '#3154A5')} 
                    style={styles.actionIcon}
                  />
                )}
                <Text style={[
                  styles.actionText,
                  action.destructive && styles.destructiveText,
                  { color: action.color || (action.destructive ? '#EF4444' : '#333333') }
                ]}>
                  {action.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {showCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelText}>{cancelText}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  actionsContainer: {
    paddingVertical: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  firstAction: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  lastAction: {
    borderBottomWidth: 0,
  },
  actionIcon: {
    marginRight: 12,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '500',
  },
  destructiveText: {
    color: '#EF4444',
  },
  cancelButton: {
    marginTop: 8,
    marginHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
});

export default ActionSheet;
