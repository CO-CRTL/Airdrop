import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CustomTabProps {
  onConfirm: (config: {
    projectName: string;
    privacyAccepted: boolean;
    licensingAccepted: boolean;
  }) => void;
}

const CustomTab: React.FC<CustomTabProps> = ({ onConfirm }) => {
  const [projectName, setProjectName] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [licensingAccepted, setLicensingAccepted] = useState(false);

  const handleConfirm = () => {
    if (!projectName.trim()) {
      Alert.alert('Error', 'Please enter a project name');
      return;
    }
    if (!privacyAccepted || !licensingAccepted) {
      Alert.alert('Error', 'Please accept both privacy policy and licensing agreement');
      return;
    }
    
    onConfirm({ projectName, privacyAccepted, licensingAccepted });
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Project Configuration</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Project Name</Text>
        <TextInput
          style={styles.textInput}
          value={projectName}
          onChangeText={setProjectName}
          placeholder="Enter your project name"
          placeholderTextColor="#8E8E93"
        />
      </View>

      <Text style={styles.sectionTitle}>Partner Projects</Text>
      <View style={styles.partnerList}>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-github" size={24} color="#333" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>GitHub Integration</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-discord" size={24} color="#5865F2" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>Discord Bot</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
        <View style={styles.partnerItem}>
          <Ionicons name="logo-twitter" size={24} color="#1DA1F2" />
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>Twitter Integration</Text>
            <Text style={styles.partnerStatus}>Widget • Data</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Existing Partnerships</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>1,247</Text>
          <Text style={styles.statLabel}>Total Widgets</Text>
        </View>
      </View>

      <View style={styles.checkboxContainer}>
        <TouchableOpacity 
          style={styles.checkboxRow}
          onPress={() => setPrivacyAccepted(!privacyAccepted)}
        >
          <Ionicons 
            name={privacyAccepted ? "checkbox" : "square-outline"} 
            size={24} 
            color={privacyAccepted ? "#007AFF" : "#8E8E93"} 
          />
          <Text style={styles.checkboxText}>
            I agree to the Privacy Policy and data handling terms
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.checkboxRow}
          onPress={() => setLicensingAccepted(!licensingAccepted)}
        >
          <Ionicons 
            name={licensingAccepted ? "checkbox" : "square-outline"} 
            size={24} 
            color={licensingAccepted ? "#007AFF" : "#8E8E93"} 
          />
          <Text style={styles.checkboxText}>
            I accept the Licensing Agreement for API usage
          </Text>
        </TouchableOpacity>
      </View>

      {privacyAccepted && licensingAccepted && (
        <View style={styles.snekTicketContainer}>
          <Text style={styles.snekTicketText}>
            🐍 Reach out in a SNEK Discord ticket to get listed here!
          </Text>
        </View>
      )}

      <TouchableOpacity 
        style={[
          styles.confirmButton,
          (!projectName.trim() || !privacyAccepted || !licensingAccepted) && styles.confirmButtonDisabled
        ]}
        onPress={handleConfirm}
        disabled={!projectName.trim() || !privacyAccepted || !licensingAccepted}
      >
        <Text style={styles.confirmButtonText}>Confirm Configuration</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#FFF',
  },
  partnerList: {
    marginBottom: 24,
  },
  partnerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  partnerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  partnerStatus: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
  },
  checkboxContainer: {
    marginBottom: 24,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  checkboxText: {
    fontSize: 14,
    color: '#000',
    marginLeft: 12,
    flex: 1,
  },
  snekTicketContainer: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  snekTicketText: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#8E8E93',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CustomTab;
