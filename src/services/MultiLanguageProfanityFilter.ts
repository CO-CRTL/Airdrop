import { Alert } from 'react-native';

interface MultiLanguageProfanityFilter {
  [language: string]: {
    words: string[];
    patterns: RegExp[];
    severity: 'low' | 'medium' | 'high';
  };
}

class MultiLanguageProfanityFilterService {
  private static instance: MultiLanguageProfanityFilterService;
  
  // Multi-language profanity database
  private profanityDatabase: MultiLanguageProfanityFilter = {
    en: {
      words: ['fuck', 'shit', 'bitch', 'asshole', 'damn', 'hell', 'crap', 'piss', 'dick', 'cock', 'pussy', 'whore', 'slut', 'bastard', 'retard', 'gay', 'fag', 'nigger', 'chink', 'spic', 'kike'],
      patterns: [/f+u+c+k+/gi, /s+h+i+t+/gi, /b+i+t+c+h+/gi],
      severity: 'high'
    },
    zh: {
      words: ['操', '草', '靠', '日', '干', '肏', '屌', '鸡巴', '逼', '婊子', '贱人', '傻逼', '白痴', '混蛋', '王八蛋'],
      patterns: [/操+/gi, /草+/gi, /靠+/gi],
      severity: 'high'
    },
    hi: {
      words: ['चूतिया', 'गांडू', 'मादरचोद', 'बहनचोद', 'भोसड़ा', 'लंड', 'चूत', 'रंडी', 'कुतिया', 'हरामी'],
      patterns: [/चूतिया/gi, /गांडू/gi, /मादरचोद/gi],
      severity: 'high'
    },
    es: {
      words: ['joder', 'mierda', 'puta', 'cabrón', 'hijo de puta', 'coño', 'polla', 'cojones', 'gilipollas', 'mamón', 'follar', 'cagar', 'cagarse'],
      patterns: [/j+o+d+e+r+/gi, /m+i+e+r+d+a+/gi, /p+u+t+a+/gi],
      severity: 'high'
    },
    fr: {
      words: ['putain', 'merde', 'con', 'connard', 'salope', 'pute', 'bordel', 'enculé', 'bite', 'chatte', 'baiser', 'chier', 'nique'],
      patterns: [/p+u+t+a+i+n+/gi, /m+e+r+d+e+/gi, /c+o+n+/gi],
      severity: 'high'
    },
    ar: {
      words: ['كلب', 'حمار', 'ابن كلب', 'ابن حمار', 'عاهر', 'قحبة', 'زانية', 'داعر', 'فاسق', 'منافق'],
      patterns: [/كلب/gi, /حمار/gi, /ابن كلب/gi],
      severity: 'high'
    },
    bn: {
      words: ['গাধা', 'কুকুর', 'বেশ্যা', 'পুত', 'মাদারচোদ', 'বহিনচোদ', 'খানকি', 'রান্ডি', 'কুত্তা', 'হরামি'],
      patterns: [/গাধা/gi, /কুকুর/gi, /বেশ্যা/gi],
      severity: 'high'
    },
    pt: {
      words: ['foder', 'merda', 'puta', 'filho da puta', 'caralho', 'pau', 'buceta', 'vadia', 'puto', 'cuzão', 'cagar', 'cagar-se'],
      patterns: [/f+o+d+e+r+/gi, /m+e+r+d+a+/gi, /p+u+t+a+/gi],
      severity: 'high'
    },
    ru: {
      words: ['блять', 'сука', 'пизда', 'хуй', 'ебать', 'говно', 'дерьмо', 'залупа', 'мудак', 'пидор', 'хуесос', 'блядь'],
      patterns: [/б+л+я+т+/gi, /с+у+к+а+/gi, /п+и+з+д+а+/gi],
      severity: 'high'
    },
    ja: {
      words: ['クソ', 'バカ', 'アホ', '馬鹿', '糞', '死ね', '殺す', 'チンコ', 'マンコ', 'セックス', 'ファック'],
      patterns: [/クソ/gi, /バカ/gi, /アホ/gi],
      severity: 'high'
    },
    de: {
      words: ['scheiße', 'ficken', 'fick', 'arschloch', 'hurensohn', 'bitch', 'fotze', 'schwanz', 'pimmel', 'muschi', 'fotze', 'hure'],
      patterns: [/s+c+h+e+i+ß+e+/gi, /f+i+c+k+e+n+/gi, /a+r+s+c+h+l+o+c+h+/gi],
      severity: 'high'
    },
    ko: {
      words: ['씨발', '개새끼', '지랄', '좆', '보지', '꺼져', '죽어', '병신', '멍청이', '바보', '개', '개년'],
      patterns: [/씨발/gi, /개새끼/gi, /지랄/gi],
      severity: 'high'
    },
    it: {
      words: ['cazzo', 'merda', 'puttana', 'figa', 'frocio', 'ricchione', 'culattone', 'troia', 'zoccola', 'fregna', 'minchia', 'fanculo'],
      patterns: [/c+a+z+z+o+/gi, /m+e+r+d+a+/gi, /p+u+t+t+a+n+a+/gi],
      severity: 'high'
    },
    tr: {
      words: ['sikik', 'orospu', 'piç', 'göt', 'amk', 'aq', 'sik', 'yarrak', 'amına koyayım', 'siktir', 'bok', 'götveren'],
      patterns: [/s+i+k+i+k+/gi, /o+r+o+s+p+u+/gi, /p+i+ç+/gi],
      severity: 'high'
    },
    vi: {
      words: ['địt', 'đụ', 'đéo', 'đĩ', 'lồn', 'cặc', 'địt mẹ', 'đụ má', 'chó', 'súc vật', 'thằng chó', 'con chó'],
      patterns: [/địt/gi, /đụ/gi, /đéo/gi],
      severity: 'high'
    },
    th: {
      words: ['ควาย', 'หมา', 'ไอ้', 'เหี้ย', 'เย็ด', 'หี', 'ควย', 'กะเทย', 'ตุ๊ด', 'อี', 'ไอ้', 'เหี้ย'],
      patterns: [/ควาย/gi, /หมา/gi, /ไอ้/gi],
      severity: 'high'
    },
    pl: {
      words: ['kurwa', 'chuj', 'dupa', 'pierdol', 'jebać', 'gówno', 'srać', 'pizda', 'cipa', 'kutas', 'dupek', 'debil'],
      patterns: [/k+u+r+w+a+/gi, /c+h+u+j+/gi, /d+u+p+a+/gi],
      severity: 'high'
    },
    nl: {
      words: ['kut', 'klote', 'fuck', 'shit', 'lul', 'pik', 'neuken', 'kanker', 'tyfus', 'tering', 'godverdomme', 'klootzak'],
      patterns: [/k+u+t+/gi, /k+l+o+t+e+/gi, /f+u+c+k+/gi],
      severity: 'high'
    },
    sv: {
      words: ['fan', 'jävla', 'skit', 'kuk', 'fitta', 'hora', 'knulla', 'pula', 'sug', 'suger', 'fuck', 'helvete'],
      patterns: [/f+a+n+/gi, /jävla/gi, /s+k+i+t+/gi],
      severity: 'high'
    },
    no: {
      words: ['faen', 'jævla', 'dritt', 'kuk', 'fitte', 'hore', 'knull', 'pule', 'sug', 'suger', 'fuck', 'helvete'],
      patterns: [/f+a+e+n+/gi, /jævla/gi, /d+r+i+t+t+/gi],
      severity: 'high'
    }
  };

  static getInstance(): MultiLanguageProfanityFilterService {
    if (!MultiLanguageProfanityFilterService.instance) {
      MultiLanguageProfanityFilterService.instance = new MultiLanguageProfanityFilterService();
    }
    return MultiLanguageProfanityFilterService.instance;
  }

  /**
   * Check if username contains profanity in any supported language
   */
  checkProfanity(username: string, language: string = 'en'): {
    isClean: boolean;
    detectedLanguage?: string;
    severity?: 'low' | 'medium' | 'high';
    suggestions?: string[];
  } {
    const lowerUsername = username.toLowerCase();
    
    // Check all languages for maximum coverage
    for (const [lang, data] of Object.entries(this.profanityDatabase)) {
      // Check word list
      for (const word of data.words) {
        if (lowerUsername.includes(word.toLowerCase())) {
          return {
            isClean: false,
            detectedLanguage: lang,
            severity: data.severity,
            suggestions: this.generateSuggestions(username, lang)
          };
        }
      }
      
      // Check regex patterns
      for (const pattern of data.patterns) {
        if (pattern.test(username)) {
          return {
            isClean: false,
            detectedLanguage: lang,
            severity: data.severity,
            suggestions: this.generateSuggestions(username, lang)
          };
        }
      }
    }
    
    return { isClean: true };
  }

  /**
   * Generate clean username suggestions
   */
  private generateSuggestions(originalUsername: string, language: string): string[] {
    const suggestions: string[] = [];
    const baseUsername = originalUsername.replace(/[^a-zA-Z0-9]/g, '');
    
    // Add clean variations
    suggestions.push(`${baseUsername}2024`);
    suggestions.push(`${baseUsername}User`);
    suggestions.push(`${baseUsername}Player`);
    suggestions.push(`${baseUsername}Gamer`);
    
    // Add language-specific clean alternatives
    const cleanAlternatives: { [key: string]: string[] } = {
      en: ['Player', 'Gamer', 'User', 'Member', 'Friend'],
      zh: ['玩家', '用户', '朋友', '成员'],
      hi: ['खिलाड़ी', 'उपयोगकर्ता', 'दोस्त', 'सदस्य'],
      es: ['Jugador', 'Usuario', 'Amigo', 'Miembro'],
      fr: ['Joueur', 'Utilisateur', 'Ami', 'Membre'],
      ar: ['لاعب', 'مستخدم', 'صديق', 'عضو'],
      bn: ['খেলোয়াড়', 'ব্যবহারকারী', 'বন্ধু', 'সদস্য'],
      pt: ['Jogador', 'Usuário', 'Amigo', 'Membro'],
      ru: ['Игрок', 'Пользователь', 'Друг', 'Участник'],
      ja: ['プレイヤー', 'ユーザー', '友達', 'メンバー'],
      de: ['Spieler', 'Benutzer', 'Freund', 'Mitglied'],
      ko: ['플레이어', '사용자', '친구', '회원'],
      it: ['Giocatore', 'Utente', 'Amico', 'Membro'],
      tr: ['Oyuncu', 'Kullanıcı', 'Arkadaş', 'Üye'],
      vi: ['Người chơi', 'Người dùng', 'Bạn bè', 'Thành viên'],
      th: ['ผู้เล่น', 'ผู้ใช้', 'เพื่อน', 'สมาชิก'],
      pl: ['Gracz', 'Użytkownik', 'Przyjaciel', 'Członek'],
      nl: ['Speler', 'Gebruiker', 'Vriend', 'Lid'],
      sv: ['Spelare', 'Användare', 'Vän', 'Medlem'],
      no: ['Spiller', 'Bruker', 'Venn', 'Medlem']
    };
    
    const alternatives = cleanAlternatives[language] || cleanAlternatives.en;
    alternatives.forEach(alt => {
      suggestions.push(`${baseUsername}${alt}`);
    });
    
    return suggestions.slice(0, 5); // Return top 5 suggestions
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): string[] {
    return Object.keys(this.profanityDatabase);
  }

  /**
   * Add custom blocked words for specific language
   */
  addCustomWords(language: string, words: string[]): void {
    if (this.profanityDatabase[language]) {
      this.profanityDatabase[language].words.push(...words);
    }
  }

  /**
   * Get profanity statistics
   */
  getStats(): { totalLanguages: number; totalWords: number; totalPatterns: number } {
    let totalWords = 0;
    let totalPatterns = 0;
    
    Object.values(this.profanityDatabase).forEach(data => {
      totalWords += data.words.length;
      totalPatterns += data.patterns.length;
    });
    
    return {
      totalLanguages: Object.keys(this.profanityDatabase).length,
      totalWords,
      totalPatterns
    };
  }
}

export default MultiLanguageProfanityFilterService;
