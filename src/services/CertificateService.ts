export interface CertificateRecord {
  id: string;
  isShowcased: boolean;
  title?: string;
}

class CertificateService {
  private static instance: CertificateService;

  static getInstance(): CertificateService {
    if (!CertificateService.instance) {
      CertificateService.instance = new CertificateService();
    }
    return CertificateService.instance;
  }

  async getCertificates(_userId: string): Promise<CertificateRecord[]> {
    return [];
  }
}

export default CertificateService;
