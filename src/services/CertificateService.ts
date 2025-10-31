export type CertificateProvider =
  | 'aws'
  | 'coursera'
  | 'edx'
  | 'google-cloud'
  | 'azure'
  | 'ibm'
  | 'oracle'
  | 'compTIA'
  | 'other';

export interface CertificateRecord {
  id: string;
  userId: string;
  provider: CertificateProvider;
  title: string;
  issuedAt?: string; // ISO date string
  credentialId?: string;
  credentialUrl?: string;
  imageUrl?: string;
  isShowcased: boolean;
  metadata?: Record<string, any>;
}

class CertificateService {
  private static instance: CertificateService;
  // In-memory store keyed by userId
  private userIdToCertificates: Map<string, CertificateRecord[]> = new Map();

  private constructor() {}

  static getInstance(): CertificateService {
    if (!CertificateService.instance) {
      CertificateService.instance = new CertificateService();
    }
    return CertificateService.instance;
  }

  async getCertificates(userId: string): Promise<CertificateRecord[]> {
    return this.userIdToCertificates.get(userId) || [];
  }

  async addCertificate(userId: string, cert: Omit<CertificateRecord, 'id' | 'userId' | 'isShowcased'> & { isShowcased?: boolean }): Promise<CertificateRecord> {
    const newRecord: CertificateRecord = {
      id: `cert_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      userId,
      provider: cert.provider,
      title: cert.title,
      issuedAt: cert.issuedAt,
      credentialId: cert.credentialId,
      credentialUrl: cert.credentialUrl,
      imageUrl: cert.imageUrl,
      isShowcased: cert.isShowcased ?? false,
      metadata: cert.metadata || {},
    };
    const list = this.userIdToCertificates.get(userId) || [];
    list.unshift(newRecord);
    this.userIdToCertificates.set(userId, list);
    return newRecord;
  }

  async toggleShowcase(userId: string, certId: string, isShowcased: boolean): Promise<void> {
    const list = this.userIdToCertificates.get(userId) || [];
    const idx = list.findIndex(c => c.id === certId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], isShowcased };
      this.userIdToCertificates.set(userId, list);
    }
  }

  async importFromCoursera(userId: string, options: { credentialUrl?: string; title?: string }): Promise<CertificateRecord | null> {
    if (!options.title && !options.credentialUrl) return null;
    return this.addCertificate(userId, {
      provider: 'coursera',
      title: options.title || 'Coursera Certificate',
      credentialUrl: options.credentialUrl,
    });
  }

  async importFromAWS(userId: string, options: { title: string; credentialId?: string; credentialUrl?: string; issuedAt?: string }): Promise<CertificateRecord> {
    return this.addCertificate(userId, {
      provider: 'aws',
      title: options.title,
      credentialId: options.credentialId,
      credentialUrl: options.credentialUrl,
      issuedAt: options.issuedAt,
    });
  }

  async importFromProvider(userId: string, provider: CertificateProvider, payload: { title: string; credentialUrl?: string; issuedAt?: string; credentialId?: string; imageUrl?: string }): Promise<CertificateRecord> {
    return this.addCertificate(userId, { provider, ...payload });
  }
}

export default CertificateService;

