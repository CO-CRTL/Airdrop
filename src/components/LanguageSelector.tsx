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

interface Language {
  code: string;
  name: string;
  selectedImage: any;
  unselectedImage: any;
}

// Import the images at the top level
const SelectedEN = require('../../assets/Language/Selected/Group 2346.png');
const UnselectedEN = require('../../assets/Language/Unselected/Group 2339.png');
const SelectedCN = require('../../assets/Language/Selected/Group 2347.png');
const UnselectedCN = require('../../assets/Language/Unselected/Group 2340.png');
const SelectedES = require('../../assets/Language/Selected/Group 2348.png');
const UnselectedES = require('../../assets/Language/Unselected/Group 2341.png');
const SelectedFR = require('../../assets/Language/Selected/Group 2349.png');
const UnselectedFR = require('../../assets/Language/Unselected/Group 2342.png');
const SelectedJP = require('../../assets/Language/Selected/Group 2350.png');
const UnselectedJP = require('../../assets/Language/Unselected/Group 2343.png');
const SelectedAR = require('../../assets/Language/Selected/Group 2351.png');
const UnselectedAR = require('../../assets/Language/Unselected/Group 2344.png');
const SelectedHI = require('../../assets/Language/Selected/Group 2352.png');
const UnselectedHI = require('../../assets/Language/Unselected/Group 2345.png');

const languages: Language[] = [
  {
    code: 'EN',
    name: 'English',
    selectedImage: SelectedEN,
    unselectedImage: UnselectedEN,
  },
  {
    code: 'CN',
    name: 'Chinese',
    selectedImage: SelectedCN,
    unselectedImage: UnselectedCN,
  },
  {
    code: 'ES',
    name: 'Spanish',
    selectedImage: SelectedES,
    unselectedImage: UnselectedES,
  },
  {
    code: 'FR',
    name: 'French',
    selectedImage: SelectedFR,
    unselectedImage: UnselectedFR,
  },
  {
    code: 'JP',
    name: 'Japanese',
    selectedImage: SelectedJP,
    unselectedImage: UnselectedJP,
  },
  {
    code: 'AR',
    name: 'Arabic',
    selectedImage: SelectedAR,
    unselectedImage: UnselectedAR,
  },
  {
    code: 'HI',
    name: 'Hindi',
    selectedImage: SelectedHI,
    unselectedImage: UnselectedHI,
  },
];

interface LanguageSelectorProps {
  selectedLanguage?: string;
  onLanguageChange?: (language: string) => void;
}

// Helper function to get the selected language image
export const getSelectedLanguageImage = (languageCode: string) => {
  const language = languages.find(lang => lang.code === languageCode);
  return language ? language.unselectedImage : UnselectedEN;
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
        onRequestClose={() => setIsDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setIsDropdownVisible(false)}
        >
          <View style={[styles.dropdownContainer, { width: Math.min(screenWidth * 0.8, 300) }]}>
            <View style={styles.languageGrid}>
              {languages.map((language) => (
                <TouchableOpacity
                  key={language.code}
                  style={styles.languageOption}
                  onPress={() => selectLanguage(language.code)}
                >
                  <Image
                    source={
                      language.code === selectedLanguage
                        ? language.selectedImage
                        : language.unselectedImage
                    }
                    style={styles.languageImage}
                    resizeMode="contain"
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    padding: 20,
    borderWidth: 3,
    borderColor: '#000000',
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