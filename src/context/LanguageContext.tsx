import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeToBaseLang } from '../utils/locale';

// Translation keys and their translations in all supported languages
const TRANSLATIONS = {
  // Common UI elements
  'app.title': {
    en: 'Cardano Wallet',
    zh: '卡尔达诺钱包',
    hi: 'कार्डानो वॉलेट',
    es: 'Cartera Cardano',
    fr: 'Portefeuille Cardano',
    ar: 'محفظة كاردانو',
    bn: 'কার্ডানো ওয়ালেট',
    pt: 'Carteira Cardano',
    ru: 'Кошелек Cardano',
    ja: 'カルダノウォレット',
    de: 'Cardano Wallet',
    ko: '카르다노 지갑',
    it: 'Portafoglio Cardano',
    tr: 'Cardano Cüzdanı',
    vi: 'Ví Cardano',
    th: 'กระเป๋าเงิน Cardano',
    pl: 'Portfel Cardano',
    nl: 'Cardano Portemonnee',
    sv: 'Cardano Plånbok',
    no: 'Cardano Lommebok',
    da: 'Cardano Tegnebog',
    fi: 'Cardano Lompakko',
    he: 'ארנק Cardano',
    cs: 'Cardano Peněženka',
    hu: 'Cardano Tárca',
    ro: 'Portofel Cardano',
    bg: 'Cardano Портфейл',
    hr: 'Cardano Novčanik',
    sk: 'Cardano Peňaženka',
    sl: 'Cardano Denarnica',
    et: 'Cardano Rahakott',
    lv: 'Cardano Maks',
    lt: 'Cardano Piniginė',
    el: 'Cardano Πορτοφόλι',
    uk: 'Cardano Гаманець',
    be: 'Cardano Кашалёк',
    ka: 'Cardano საფულე',
    hy: 'Cardano Դրամապանակ',
    az: 'Cardano Cüzdan',
    kk: 'Cardano Қалта',
    ky: 'Cardano Капчык',
    uz: 'Cardano Hamyon',
    tg: 'Cardano Ҳамён',
    mn: 'Cardano Хэтэвч',
    my: 'Cardano ပိုက်ဆံအိတ်',
    km: 'Cardano កាបូប',
    lo: 'Cardano ກະເປົາ',
    ne: 'Cardano वॉलेट',
    si: 'Cardano පසුම්බිය',
    ta: 'Cardano பணப்பை',
    te: 'Cardano వాలెట్',
    ml: 'Cardano വാലറ്റ്',
    kn: 'Cardano ವಾಲೆಟ್',
    gu: 'Cardano વોલેટ',
    pa: 'Cardano ਵਾਲਿਟ',
    or: 'Cardano ବାଗ୍',
    as: 'Cardano ৱালেট',
    mr: 'Cardano वॉलेट',
    ur: 'Cardano والیٹ',
    fa: 'Cardano کیف پول',
    ps: 'Cardano بټڼه',
    sd: 'Cardano پرس',
    sw: 'Cardano Mkoba',
    am: 'Cardano ቦርሳ',
    yo: 'Cardano Apamọwọ',
    ig: 'Cardano Akpa Ego',
    ha: 'Cardano Jakar',
    zu: 'Cardano Isikhwama',
    xh: 'Cardano Isikhwama',
    af: 'Cardano Beursie',
    id: 'Dompet Cardano',
    ms: 'Dompet Cardano',
    tl: 'Cardano Wallet',
    ceb: 'Cardano Wallet',
    war: 'Cardano Wallet',
    hil: 'Cardano Wallet',
    ilo: 'Cardano Wallet',
    pam: 'Cardano Wallet',
    bcl: 'Cardano Wallet',
    pag: 'Cardano Wallet',
    mrw: 'Cardano Wallet',
    mbb: 'Cardano Wallet',
    tsg: 'Cardano Wallet',
    akl: 'Cardano Wallet',
    knh: 'Cardano Wallet',
    krj: 'Cardano Wallet',
    mno: 'Cardano Wallet',
    mdh: 'Cardano Wallet',
  },
  
  // Login and Authentication
  'login.title': {
    en: 'Connect Your Wallet',
    zh: '连接您的钱包',
    hi: 'अपना वॉलेट कनेक्ट करें',
    es: 'Conecta tu Cartera',
    fr: 'Connectez votre Portefeuille',
    ar: 'اتصل بمحفظتك',
    bn: 'আপনার ওয়ালেট সংযোগ করুন',
    pt: 'Conecte sua Carteira',
    ru: 'Подключите ваш кошелек',
    ja: 'ウォレットを接続',
    de: 'Verbinden Sie Ihre Brieftasche',
    ko: '지갑 연결',
    it: 'Collega il tuo Portafoglio',
    tr: 'Cüzdanınızı Bağlayın',
    vi: 'Kết nối Ví của bạn',
    th: 'เชื่อมต่อกระเป๋าเงินของคุณ',
    pl: 'Połącz swój Portfel',
    nl: 'Verbind uw Portemonnee',
    sv: 'Anslut din Plånbok',
    no: 'Koble til din Lommebok',
    da: 'Forbind din Tegnebog',
    fi: 'Yhdistä Lompakkosi',
    he: 'התחבר לארנק שלך',
    cs: 'Připojte svou Peněženku',
    hu: 'Kapcsolja össze Tárcáját',
    ro: 'Conectați-vă Portofelul',
    bg: 'Свържете Портфейла си',
    hr: 'Povežite svoj Novčanik',
    sk: 'Pripojte svoju Peňaženku',
    sl: 'Povežite svojo Denarnico',
    et: 'Ühendage oma Rahakott',
    lv: 'Savienojiet savu Maks',
    lt: 'Prijunkite savo Piniginę',
    el: 'Συνδέστε το Πορτοφόλι σας',
    uk: 'Підключіть свій Гаманець',
    be: 'Падключыце свой Кашалёк',
    ka: 'დააკავშირეთ თქვენი საფულე',
    hy: 'Միացրեք ձեր Դրամապանակը',
    az: 'Cüzdanınızı Bağlayın',
    kk: 'Қалтаңызды Қосыңыз',
    ky: 'Капчыгыңызды Тутаңыз',
    uz: 'Hamyoningizni Ulang',
    tg: 'Ҳамёни худро пайванд кунед',
    mn: 'Хэтэвчээ холбоно уу',
    my: 'သင့်ပိုက်ဆံအိတ်ကို ချိတ်ဆက်ပါ',
    km: 'ភ្ជាប់កាបូបរបស់អ្នក',
    lo: 'ເຊື່ອມຕໍ່ກະເປົາຂອງທ່ານ',
    ne: 'आफ्नो वॉलेट जोड्नुहोस्',
    si: 'ඔබේ පසුම්බිය සම්බන්ධ කරන්න',
    ta: 'உங்கள் பணப்பையை இணைக்கவும்',
    te: 'మీ వాలెట్‌ను కనెక్ట్ చేయండి',
    ml: 'നിങ്ങളുടെ വാലറ്റ് കണക്റ്റ് ചെയ്യുക',
    kn: 'ನಿಮ್ಮ ವಾಲೆಟ್ ಅನ್ನು ಸಂಪರ್ಕಿಸಿ',
    gu: 'તમારા વોલેટને કનેક્ટ કરો',
    pa: 'ਆਪਣਾ ਵਾਲਿਟ ਕਨੈਕਟ ਕਰੋ',
    or: 'ତୁମର ବାଗ୍ କନେକ୍ଟ କର',
    as: 'আপোনাৰ ৱালেট সংযোগ কৰক',
    mr: 'आपला वॉलेट कनेक्ट करा',
    ur: 'اپنا والیٹ کنیکٹ کریں',
    fa: 'کیف پول خود را متصل کنید',
    ps: 'خپل بټڼه وصل کړئ',
    sd: 'پنهنجو پرس سان ڳنڍيو',
    sw: 'Unganisha Mkoba wako',
    am: 'ቦርሳዎን ያገናኙ',
    yo: 'So Apamọwọ rẹ',
    ig: 'Jikọọ Akpa Ego gị',
    ha: 'Haɗa Jakar ku',
    zu: 'Xhuma Isikhwama sakho',
    xh: 'Dibanisa Isikhwama sakho',
    af: 'Koppel jou Beursie',
    id: 'Hubungkan Dompet Anda',
    ms: 'Sambungkan Dompet Anda',
    tl: 'Ikonekta ang iyong Wallet',
    ceb: 'Ikonekta ang imong Wallet',
    war: 'Ikonekta an imo Wallet',
    hil: 'Ikonekta ang imo Wallet',
    ilo: 'Ikonekta ti Wallet mo',
    pam: 'Ikonekta ing Wallet mu',
    bcl: 'Ikonekta an Wallet mo',
    pag: 'Ikonekta so Wallet mo',
    mrw: 'Ikonekta so Wallet mo',
    mbb: 'Ikonekta so Wallet mo',
    tsg: 'Ikonekta so Wallet mo',
    akl: 'Ikonekta so Wallet mo',
    knh: 'Ikonekta so Wallet mo',
    krj: 'Ikonekta so Wallet mo',
    mno: 'Ikonekta so Wallet mo',
    mdh: 'Ikonekta so Wallet mo',
  },

  // OAuth Providers
  'oauth.google': {
    en: 'Google',
    zh: '谷歌',
    hi: 'गूगल',
    es: 'Google',
    fr: 'Google',
    ar: 'جوجل',
    bn: 'গুগল',
    pt: 'Google',
    ru: 'Google',
    ja: 'Google',
    de: 'Google',
    ko: 'Google',
    it: 'Google',
    tr: 'Google',
    vi: 'Google',
    th: 'Google',
    pl: 'Google',
    nl: 'Google',
    sv: 'Google',
    no: 'Google',
    da: 'Google',
    fi: 'Google',
    he: 'גוגל',
    cs: 'Google',
    hu: 'Google',
    ro: 'Google',
    bg: 'Google',
    hr: 'Google',
    sk: 'Google',
    sl: 'Google',
    et: 'Google',
    lv: 'Google',
    lt: 'Google',
    el: 'Google',
    uk: 'Google',
    be: 'Google',
    ka: 'Google',
    hy: 'Google',
    az: 'Google',
    kk: 'Google',
    ky: 'Google',
    uz: 'Google',
    tg: 'Google',
    mn: 'Google',
    my: 'Google',
    km: 'Google',
    lo: 'Google',
    ne: 'Google',
    si: 'Google',
    ta: 'Google',
    te: 'Google',
    ml: 'Google',
    kn: 'Google',
    gu: 'Google',
    pa: 'Google',
    or: 'Google',
    as: 'Google',
    mr: 'Google',
    ur: 'Google',
    fa: 'Google',
    ps: 'Google',
    sd: 'Google',
    sw: 'Google',
    am: 'Google',
    yo: 'Google',
    ig: 'Google',
    ha: 'Google',
    zu: 'Google',
    xh: 'Google',
    af: 'Google',
    id: 'Google',
    ms: 'Google',
    tl: 'Google',
    ceb: 'Google',
    war: 'Google',
    hil: 'Google',
    ilo: 'Google',
    pam: 'Google',
    bcl: 'Google',
    pag: 'Google',
    mrw: 'Google',
    mbb: 'Google',
    tsg: 'Google',
    akl: 'Google',
    knh: 'Google',
    krj: 'Google',
    mno: 'Google',
    mdh: 'Google',
  },

  // Add more translation keys as needed...
  'login.button': {
    en: 'Login',
    zh: '登录',
    hi: 'लॉगिन',
    es: 'Iniciar Sesión',
    fr: 'Connexion',
    ar: 'تسجيل الدخول',
    bn: 'লগইন',
    pt: 'Entrar',
    ru: 'Войти',
    ja: 'ログイン',
    de: 'Anmelden',
    ko: '로그인',
    it: 'Accedi',
    tr: 'Giriş Yap',
    vi: 'Đăng nhập',
    th: 'เข้าสู่ระบบ',
    pl: 'Zaloguj się',
    nl: 'Inloggen',
    sv: 'Logga in',
    no: 'Logg inn',
    da: 'Log ind',
    fi: 'Kirjaudu sisään',
    he: 'התחבר',
    cs: 'Přihlásit se',
    hu: 'Bejelentkezés',
    ro: 'Autentificare',
    bg: 'Вход',
    hr: 'Prijava',
    sk: 'Prihlásiť sa',
    sl: 'Prijava',
    et: 'Sisene',
    lv: 'Pieteikties',
    lt: 'Prisijungti',
    el: 'Σύνδεση',
    uk: 'Увійти',
    be: 'Увайсці',
    ka: 'შესვლა',
    hy: 'Մուտք',
    az: 'Daxil ol',
    kk: 'Кіру',
    ky: 'Кирүү',
    uz: 'Kirish',
    tg: 'Даромадан',
    mn: 'Нэвтрэх',
    my: 'ဝင်ရောက်ရန်',
    km: 'ចូល',
    lo: 'ເຂົ້າສູ່ລະບົບ',
    ne: 'लगइन',
    si: 'පුරන්න',
    ta: 'உள்நுழைய',
    te: 'ప్రవేశించండి',
    ml: 'ലോഗിൻ',
    kn: 'ಲಾಗಿನ್',
    gu: 'લોગિન',
    pa: 'ਲੌਗਇਨ',
    or: 'ଲଗଇନ୍',
    as: 'লগইন',
    mr: 'लॉगिन',
    ur: 'لاگ ان',
    fa: 'ورود',
    ps: 'ننوتل',
    sd: 'لاگ ان',
    sw: 'Ingia',
    am: 'ግባ',
    yo: 'Wọle',
    ig: 'Banye',
    ha: 'Shiga',
    zu: 'Ngena',
    xh: 'Ngena',
    af: 'Teken in',
    id: 'Masuk',
    ms: 'Log Masuk',
    tl: 'Mag-login',
    ceb: 'Mag-login',
    war: 'Mag-login',
    hil: 'Mag-login',
    ilo: 'Ag-login',
    pam: 'Mag-login',
    bcl: 'Mag-login',
    pag: 'Mag-login',
    mrw: 'Mag-login',
    mbb: 'Mag-login',
    tsg: 'Mag-login',
    akl: 'Mag-login',
    knh: 'Mag-login',
    krj: 'Mag-login',
    mno: 'Mag-login',
    mdh: 'Mag-login',
  },
};

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (language: string) => void;
  t: (key: string) => string;
  getAvailableLanguages: () => Array<{ code: string; name: string; nativeName: string; flag: string }>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: React.ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState('en-US');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      // Priority: userPref || navigator.language || geoLanguage || 'en-US'
      const userPref = await AsyncStorage.getItem('selected_language');
      const navigatorLang = (typeof navigator !== 'undefined' && (navigator as any).language) 
        ? (navigator as any).language 
        : null;
      const geoLanguage = navigatorLang || null;
      
      // Get user preference first, then navigator/geo, then default
      const language = userPref || geoLanguage || 'en-US';
      
      // Map legacy 'en' to 'en-US' for backward compatibility
      const normalizedLang = language === 'en' ? 'en-US' : language;
      setCurrentLanguage(normalizedLang);
    } catch (error) {
      console.error('Error loading language:', error);
      setCurrentLanguage('en-US');
    }
  };

  const setLanguage = async (language: string) => {
    try {
      setCurrentLanguage(language);
      await AsyncStorage.setItem('selected_language', language);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    const translation = TRANSLATIONS[key as keyof typeof TRANSLATIONS];
    if (!translation) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }
    
    // Map region-specific locales to base language for translations
    const baseLanguage = normalizeToBaseLang(currentLanguage);
    const translatedText = (translation as any)[baseLanguage] || (translation as any).en;
    
    if (!translatedText) {
      console.warn(`Translation missing for key: ${key} in language: ${currentLanguage} (base: ${baseLanguage})`);
      return (translation as any).en || key;
    }
    
    return translatedText;
  };

  const getAvailableLanguages = () => {
    // Return all languages that have translations in TRANSLATIONS
    // Using the same order and codes as in TRANSLATIONS
    return [
      { code: 'en-US', name: 'English (US)', nativeName: 'English (US)', flag: '🇺🇸' },
      { code: 'en-GB', name: 'English (UK)', nativeName: 'English (UK)', flag: '🇬🇧' },
      { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
      { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
      { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
      { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
      { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩' },
      { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
      { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
      { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
      { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
      { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
      { code: 'ko-KR', name: 'Korean (KR)', nativeName: '한국어', flag: '🇰🇷' },
      { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
      { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
      { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
      { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
      { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱' },
      { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱' },
      { code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪' },
      { code: 'no', name: 'Norwegian', nativeName: 'Norsk', flag: '🇳🇴' },
      { code: 'da', name: 'Danish', nativeName: 'Dansk', flag: '🇩🇰' },
      { code: 'fi', name: 'Finnish', nativeName: 'Suomi', flag: '🇫🇮' },
      { code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: '🇮🇱' },
      { code: 'cs', name: 'Czech', nativeName: 'Čeština', flag: '🇨🇿' },
      { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', flag: '🇭🇺' },
      { code: 'ro', name: 'Romanian', nativeName: 'Română', flag: '🇷🇴' },
      { code: 'bg', name: 'Bulgarian', nativeName: 'Български', flag: '🇧🇬' },
      { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', flag: '🇭🇷' },
      { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', flag: '🇸🇰' },
      { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', flag: '🇸🇮' },
      { code: 'et', name: 'Estonian', nativeName: 'Eesti', flag: '🇪🇪' },
      { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', flag: '🇱🇻' },
      { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', flag: '🇱🇹' },
      { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷' },
      { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦' },
      { code: 'be', name: 'Belarusian', nativeName: 'Беларуская', flag: '🇧🇾' },
      { code: 'ka', name: 'Georgian', nativeName: 'ქართული', flag: '🇬🇪' },
      { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', flag: '🇦🇲' },
      { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', flag: '🇦🇿' },
      { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', flag: '🇰🇿' },
      { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча', flag: '🇰🇬' },
      { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbekcha', flag: '🇺🇿' },
      { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', flag: '🇹🇯' },
      { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', flag: '🇲🇳' },
      { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', flag: '🇲🇲' },
      { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', flag: '🇰🇭' },
      { code: 'lo', name: 'Lao', nativeName: 'ລາວ', flag: '🇱🇦' },
      { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵' },
      { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰' },
      { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇱🇰' },
      { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
      { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
      { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
      { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳' },
      { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
      { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
      { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', flag: '🇮🇳' },
      { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
      { code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: '🇵🇰' },
      { code: 'fa', name: 'Persian', nativeName: 'فارسی', flag: '🇮🇷' },
      { code: 'ps', name: 'Pashto', nativeName: 'پښتو', flag: '🇦🇫' },
      { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', flag: '🇵🇰' },
      { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇹🇿' },
      { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹' },
      { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', flag: '🇳🇬' },
      { code: 'ig', name: 'Igbo', nativeName: 'Igbo', flag: '🇳🇬' },
      { code: 'ha', name: 'Hausa', nativeName: 'Hausa', flag: '🇳🇬' },
      { code: 'zu', name: 'Zulu', nativeName: 'IsiZulu', flag: '🇿🇦' },
      { code: 'xh', name: 'Xhosa', nativeName: 'IsiXhosa', flag: '🇿🇦' },
      { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', flag: '🇿🇦' },
      { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
      { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾' },
      { code: 'tl', name: 'Filipino', nativeName: 'Filipino', flag: '🇵🇭' },
    ];
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage, setLanguage, t, getAvailableLanguages }}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageContext;
