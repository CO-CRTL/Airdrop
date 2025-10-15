import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ContentControlsModal from './ContentControlsModal';

interface ParentalGuidanceModalProps {
  visible: boolean;
  onClose: () => void;
}

const ParentalGuidanceModal: React.FC<ParentalGuidanceModalProps> = ({
  visible,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'under18' | 'over18' | 'management'>('under18');
  const [showContentControls, setShowContentControls] = useState(false);

  const under18CanDo = [
    'View and earn rewards through daily activities',
    'Participate in educational content and quests',
    'Live stream (16+ years old)',
    'Learn about cryptocurrency and blockchain',
    'Build Circle of Trust networks',
    'Participate in community discussions',
    'Access AI tutoring and educational tools',
    'View marketplace (read-only)',
  ];

  const under18CannotDo = [
    'Spend coins or make purchases',
    'Claim rewards to external wallets',
    'Access trading features',
    'Withdraw funds',
    'Participate in adult-only content',
    'Access loan features',
    'Make financial decisions',
  ];

  const over18CanDo = [
    'Allow child to withdraw funds at age 18 (with permission)',
    'Monitor child\'s activity and spending',
    'Set spending limits and restrictions',
    'Access full trading features',
    'Claim rewards to external wallets',
    'Participate in all platform features',
    'Access adult content (with warnings)',
    'Use loan and financial features',
  ];

  const over18CannotDo = [
    'Claim rewards without completing risk assessment test',
    'Access certain features without parental verification',
    'Bypass age verification systems',
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'under18':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Under 18 Years Old</Text>
            <Text style={styles.sectionDescription}>
              Children under 18 can participate in educational and earning activities but have restricted access to financial features.
            </Text>
            
            <View style={styles.permissionsSection}>
              <View style={styles.canSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  <Text style={styles.sectionHeaderText}>Can Do</Text>
                </View>
                {under18CanDo.map((item, index) => (
                  <View key={index} style={styles.permissionItem}>
                    <Ionicons name="checkmark" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>{item}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.cannotSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                  <Text style={styles.sectionHeaderText}>Cannot Do</Text>
                </View>
                {under18CannotDo.map((item, index) => (
                  <View key={index} style={styles.permissionItem}>
                    <Ionicons name="close" size={16} color="#EF4444" />
                    <Text style={styles.permissionText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.ageInfo}>
              <Text style={styles.ageInfoTitle}>Age Milestones</Text>
              <View style={styles.ageMilestone}>
                <Text style={styles.ageMilestoneAge}>16+</Text>
                <Text style={styles.ageMilestoneText}>Can participate in live streaming</Text>
              </View>
              <View style={styles.ageMilestone}>
                <Text style={styles.ageMilestoneAge}>18</Text>
                <Text style={styles.ageMilestoneText}>Can claim rewards with parent permission</Text>
              </View>
              <View style={styles.ageMilestone}>
                <Text style={styles.ageMilestoneAge}>21</Text>
                <Text style={styles.ageMilestoneText}>Can claim rewards independently</Text>
              </View>
            </View>
          </View>
        );

      case 'over18':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>18+ Years Old</Text>
            <Text style={styles.sectionDescription}>
              Adults have full access to platform features but must complete risk assessments for financial activities.
            </Text>
            
            <View style={styles.permissionsSection}>
              <View style={styles.canSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  <Text style={styles.sectionHeaderText}>Can Do</Text>
                </View>
                {over18CanDo.map((item, index) => (
                  <View key={index} style={styles.permissionItem}>
                    <Ionicons name="checkmark" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>{item}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.cannotSection}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                  <Text style={styles.sectionHeaderText}>Cannot Do</Text>
                </View>
                {over18CannotDo.map((item, index) => (
                  <View key={index} style={styles.permissionItem}>
                    <Ionicons name="close" size={16} color="#EF4444" />
                    <Text style={styles.permissionText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.riskAssessment}>
              <Text style={styles.riskAssessmentTitle}>Risk Assessment Required</Text>
              <Text style={styles.riskAssessmentText}>
                Before accessing financial features, users must complete a comprehensive risk assessment test covering:
              </Text>
              <View style={styles.riskTopics}>
                <Text style={styles.riskTopic}>• Cryptocurrency volatility</Text>
                <Text style={styles.riskTopic}>• Market risks and regulations</Text>
                <Text style={styles.riskTopic}>• Security best practices</Text>
                <Text style={styles.riskTopic}>• Tax implications</Text>
                <Text style={styles.riskTopic}>• Scam prevention</Text>
              </View>
            </View>
          </View>
        );

      case 'management':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Parental Account Management</Text>
            <Text style={styles.sectionDescription}>
              Manage child accounts, set restrictions, and monitor activity.
            </Text>

            <View style={styles.managementSection}>
              <TouchableOpacity style={styles.managementButton}>
                <Ionicons name="person-add" size={24} color="#3154A5" />
                <View style={styles.managementButtonContent}>
                  <Text style={styles.managementButtonTitle}>Add Child Account</Text>
                  <Text style={styles.managementButtonDescription}>
                    Create a new account for your child under 18
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.managementButton}>
                <Ionicons name="people" size={24} color="#3154A5" />
                <View style={styles.managementButtonContent}>
                  <Text style={styles.managementButtonTitle}>Manage Child Accounts</Text>
                  <Text style={styles.managementButtonDescription}>
                    View and manage existing child accounts
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.managementButton}>
                <Ionicons name="shield-checkmark" size={24} color="#3154A5" />
                <View style={styles.managementButtonContent}>
                  <Text style={styles.managementButtonTitle}>Set Restrictions</Text>
                  <Text style={styles.managementButtonDescription}>
                    Configure spending limits and content filters
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.managementButton}
                onPress={() => setShowContentControls(true)}
              >
                <Ionicons name="eye" size={24} color="#3154A5" />
                <View style={styles.managementButtonContent}>
                  <Text style={styles.managementButtonTitle}>Content Controls</Text>
                  <Text style={styles.managementButtonDescription}>
                    Manage what content your child can see and create
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.managementButton}>
                <Ionicons name="analytics" size={24} color="#3154A5" />
                <View style={styles.managementButtonContent}>
                  <Text style={styles.managementButtonTitle}>Activity Monitoring</Text>
                  <Text style={styles.managementButtonDescription}>
                    View child's activity and spending reports
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.parentalTips}>
              <Text style={styles.parentalTipsTitle}>Parental Tips</Text>
              <View style={styles.tipItem}>
                <Ionicons name="bulb" size={20} color="#F59E0B" />
                <Text style={styles.tipText}>
                  Regularly review your child's activity and discuss responsible cryptocurrency use
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="shield" size={20} color="#F59E0B" />
                <Text style={styles.tipText}>
                  Set appropriate spending limits based on your child's age and maturity
                </Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="school" size={20} color="#F59E0B" />
                <Text style={styles.tipText}>
                  Use the platform's educational features to teach financial literacy
                </Text>
              </View>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Parental Guidance</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'under18' && styles.activeTab]}
            onPress={() => setActiveTab('under18')}
          >
            <Text style={[styles.tabText, activeTab === 'under18' && styles.activeTabText]}>
              Under 18
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'over18' && styles.activeTab]}
            onPress={() => setActiveTab('over18')}
          >
            <Text style={[styles.tabText, activeTab === 'over18' && styles.activeTabText]}>
              18+
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'management' && styles.activeTab]}
            onPress={() => setActiveTab('management')}
          >
            <Text style={[styles.tabText, activeTab === 'management' && styles.activeTabText]}>
              Management
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {renderTabContent()}
        </ScrollView>

        {/* Content Controls Modal */}
        <ContentControlsModal
          visible={showContentControls}
          onClose={() => setShowContentControls(false)}
          childName="Child Account"
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 32,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 24,
  },
  permissionsSection: {
    marginBottom: 24,
  },
  canSection: {
    marginBottom: 20,
  },
  cannotSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingLeft: 8,
  },
  permissionText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  ageInfo: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  ageInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 12,
  },
  ageMilestone: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ageMilestoneAge: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E40AF',
    minWidth: 40,
  },
  ageMilestoneText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  riskAssessment: {
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
  },
  riskAssessmentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#D97706',
    marginBottom: 8,
  },
  riskAssessmentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  riskTopics: {
    paddingLeft: 8,
  },
  riskTopic: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  managementSection: {
    marginBottom: 24,
  },
  managementButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  managementButtonContent: {
    flex: 1,
    marginLeft: 12,
  },
  managementButtonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  managementButtonDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  parentalTips: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 12,
  },
  parentalTipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tipText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
});

export default ParentalGuidanceModal;
