import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { languageIcons, getLanguageIcon, getLanguageName } from '../utils/languageIcons';

interface LanguageSelectorProps {
  selectedLanguage?: string;
  onLanguageChange?: (language: string) => void;
}

// Helper function to get the selected language image
export const getSelectedLanguageImage = (languageCode: string) => {
  return getLanguageIcon(languageCode, false);
};

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage = 'EN',
  onLanguageChange,
}) => {
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const screenWidth = Dimensions.get('window').width;

  const toggleDropdown = () => {
    setIsDropdownVisible(!isDropdownVisible);
  };

  const selectLanguage = (languageCode: string) => {
    setIsDropdownVisible(false);
    if (onLanguageChange) {
      onLanguageChange(languageCode);
    }
  };

  const closeModal = () => {
    setIsDropdownVisible(false);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.triggerButton} onPress={toggleDropdown}>
        <Image 
          source={getSelectedLanguageImage(selectedLanguage)} 
          style={styles.logoImage}
          resizeMode="contain"
        />
      </TouchableOpacity>

      <Modal
        visible={isDropdownVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={closeModal}
          activeOpacity={1}
        >
          <View style={[styles.dropdownContainer, { width: Math.min(screenWidth * 0.8, 300) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={closeModal}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.languageGrid}>
              {languageIcons.map((language) => (
                <TouchableOpacity
                  key={language.code}
                  style={styles.languageOption}
                  onPress={() => selectLanguage(language.code)}
                >
                  <Image
                    source={getLanguageIcon(language.code, language.code === selectedLanguage)}
                    style={styles.languageImage}
                    resizeMode="contain"
                    fadeDuration={0} // Disable fade for better performance
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  triggerButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: 48,
    height: 48,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  modalCloseButton: {
    padding: 4,
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  languageOption: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageImage: {
    width: 60,
    height: 60,
  },
});

export default LanguageSelector; 