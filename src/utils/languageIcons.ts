// Efficient language icon loading utility
// Pre-loads all language icons at bundle time for optimal performance

// Selected language icons
import SelectedEN from '../../assets/Language/Selected/Group 2346.png';
import SelectedCN from '../../assets/Language/Selected/Group 2347.png';
import SelectedES from '../../assets/Language/Selected/Group 2348.png';
import SelectedFR from '../../assets/Language/Selected/Group 2349.png';
import SelectedJP from '../../assets/Language/Selected/Group 2350.png';
import SelectedAR from '../../assets/Language/Selected/Group 2351.png';
import SelectedHI from '../../assets/Language/Selected/Group 2352.png';

// Unselected language icons
import UnselectedEN from '../../assets/Language/Unselected/Group 2339.png';
import UnselectedCN from '../../assets/Language/Unselected/Group 2340.png';
import UnselectedES from '../../assets/Language/Unselected/Group 2341.png';
import UnselectedFR from '../../assets/Language/Unselected/Group 2342.png';
import UnselectedJP from '../../assets/Language/Unselected/Group 2343.png';
import UnselectedAR from '../../assets/Language/Unselected/Group 2344.png';
import UnselectedHI from '../../assets/Language/Unselected/Group 2345.png';

export interface LanguageIcon {
  code: string;
  name: string;
  selectedImage: any;
  unselectedImage: any;
}

// Language configuration with optimized image loading
export const languageIcons: LanguageIcon[] = [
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

// Efficient icon getter function
export const getLanguageIcon = (languageCode: string, isSelected: boolean = false): any => {
  const language = languageIcons.find(lang => lang.code === languageCode);
  if (!language) {
    // Fallback to English if language not found
    return isSelected ? SelectedEN : UnselectedEN;
  }
  return isSelected ? language.selectedImage : language.unselectedImage;
};

// Get all available language codes
export const getAvailableLanguageCodes = (): string[] => {
  return languageIcons.map(lang => lang.code);
};

// Get language name by code
export const getLanguageName = (languageCode: string): string => {
  const language = languageIcons.find(lang => lang.code === languageCode);
  return language ? language.name : 'English';
};
