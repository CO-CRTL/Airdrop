// src/services/ComplianceService.ts
export type GeoDecision =
  | { allowed: true }
  | { allowed: false; reason: 'SANCTIONED' | 'HIGH_RISK' | 'UNKNOWN' | 'GEO_BLOCKED'; country?: string };

// OFAC Sanctioned Countries (as of 2025 - update regularly)
const OFAC_SANCTIONED = new Set([
  'IR', // Iran
  'KP', // North Korea
  'SY', // Syria
  'CU', // Cuba
  'RU', // Russia (comprehensive sanctions)
  'BY', // Belarus
  'MM', // Myanmar
  'VE', // Venezuela (certain officials)
  'AF', // Afghanistan (Taliban)
  'CN', // China (certain entities)
]);

// High-risk jurisdictions for enhanced due diligence
const HIGH_RISK = new Set([
  'US', // US (for non-US entities)
  'CA', // Canada (for non-Canadian entities)
  'EU', // European Union (for non-EU entities)
  // Add more based on your risk assessment
]);

// Countries with strict crypto regulations that may require special handling
const CRYPTO_RESTRICTED = new Set([
  'CN', // China (crypto trading restrictions)
  'IN', // India (crypto tax reporting)
  'TR', // Turkey (crypto payment restrictions)
  'NG', // Nigeria (crypto restrictions)
  'EG', // Egypt (crypto restrictions)
]);

export function isJurisdictionBlocked(countryCode?: string): GeoDecision {
  const cc = (countryCode || '').toUpperCase();
  if (!cc) return { allowed: false, reason: 'UNKNOWN' };
  
  if (OFAC_SANCTIONED.has(cc)) {
    return { allowed: false, reason: 'SANCTIONED', country: cc };
  }
  
  if (HIGH_RISK.has(cc)) {
    return { allowed: false, reason: 'HIGH_RISK', country: cc };
  }
  
  return { allowed: true };
}

export function isCryptoRestricted(countryCode?: string): boolean {
  const cc = (countryCode || '').toUpperCase();
  return CRYPTO_RESTRICTED.has(cc);
}

// Placeholder for integrating IP geolocation provider
export async function getIpCountryCode(): Promise<string | undefined> {
  try {
    // Using ipapi.co as a free tier option - consider upgrading to paid service for production
    const res = await fetch('https://ipapi.co/country/');
    const text = await res.text();
    return (text || '').trim().toUpperCase();
  } catch (error) {
    console.warn('Failed to get IP country code:', error);
    return undefined;
  }
}

export async function assertGeoAllowed(explicitCountryCode?: string): Promise<GeoDecision> {
  const ipCountry = explicitCountryCode || (await getIpCountryCode());
  return isJurisdictionBlocked(ipCountry);
}

export async function checkCryptoCompliance(countryCode?: string): Promise<{
  allowed: boolean;
  restrictions: string[];
  country?: string;
}> {
  const cc = countryCode || (await getIpCountryCode());
  const geoDecision = isJurisdictionBlocked(cc);
  
  if (!geoDecision.allowed) {
    return {
      allowed: false,
      restrictions: [geoDecision.reason],
      country: geoDecision.country
    };
  }
  
  const restrictions: string[] = [];
  if (isCryptoRestricted(cc)) {
    restrictions.push('CRYPTO_RESTRICTED');
  }
  
  return {
    allowed: restrictions.length === 0,
    restrictions,
    country: cc
  };
}

// Enhanced screening for high-value transactions
export async function enhancedDueDiligence(
  countryCode?: string,
  transactionAmount?: number,
  userRiskScore?: number
): Promise<{
  requiresKYC: boolean;
  requiresManualReview: boolean;
  restrictions: string[];
  country?: string;
}> {
  const cc = countryCode || (await getIpCountryCode());
  const restrictions: string[] = [];
  let requiresKYC = false;
  let requiresManualReview = false;
  
  // Check basic geo restrictions
  const geoDecision = isJurisdictionBlocked(cc);
  if (!geoDecision.allowed) {
    restrictions.push(geoDecision.reason);
    return {
      requiresKYC: false,
      requiresManualReview: false,
      restrictions,
      country: geoDecision.country
    };
  }
  
  // High-value transactions require KYC
  if (transactionAmount && transactionAmount > 1000) {
    requiresKYC = true;
    restrictions.push('HIGH_VALUE_KYC_REQUIRED');
  }
  
  // High-risk countries require KYC for any transaction
  if (HIGH_RISK.has(cc || '')) {
    requiresKYC = true;
    restrictions.push('HIGH_RISK_JURISDICTION_KYC');
  }
  
  // High user risk score triggers manual review
  if (userRiskScore && userRiskScore > 80) {
    requiresManualReview = true;
    restrictions.push('HIGH_RISK_USER_MANUAL_REVIEW');
  }
  
  // Crypto restrictions
  if (isCryptoRestricted(cc)) {
    restrictions.push('CRYPTO_RESTRICTED');
  }
  
  return {
    requiresKYC,
    requiresManualReview,
    restrictions,
    country: cc
  };
}

// Log compliance decisions for audit trail (8-year retention)
export function logComplianceDecision(
  userId: string,
  decision: GeoDecision | any,
  context: {
    action: string;
    amount?: number;
    country?: string;
    timestamp?: string;
    riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
    amlRequired?: boolean;
  }
): void {
  const logEntry = {
    userId,
    decision,
    context: {
      ...context,
      timestamp: context.timestamp || new Date().toISOString(),
      retentionPeriod: '8_YEARS', // Enhanced compliance
      amlScreening: context.amlRequired || (context.amount && context.amount >= 1000),
      riskAssessment: context.riskLevel || 'LOW'
    },
    service: 'ComplianceService',
    version: '1.0'
  };
  
  // In production, send to your logging service with 8-year retention
  console.log('Compliance Decision:', logEntry);
  
  // TODO: Send to CloudWatch with 8-year retention policy
  // await sendToLoggingService(logEntry, { retentionDays: 2920 }); // 8 years
}

// Enhanced AML screening for high-value transactions
export async function enhancedAMLScreening(
  userId: string,
  amount: number,
  country?: string
): Promise<{
  requiresAML: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  screeningRequired: boolean;
  reason?: string;
}> {
  const requiresAML = amount >= 1000;
  const isHighRisk = HIGH_RISK.has(country || '');
  const isSanctioned = OFAC_SANCTIONED.has(country || '');
  
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  let screeningRequired = false;
  let reason = '';
  
  if (isSanctioned) {
    riskLevel = 'HIGH';
    screeningRequired = true;
    reason = 'SANCTIONED_JURISDICTION';
  } else if (isHighRisk) {
    riskLevel = 'MEDIUM';
    screeningRequired = true;
    reason = 'HIGH_RISK_JURISDICTION';
  } else if (requiresAML) {
    riskLevel = 'MEDIUM';
    screeningRequired = true;
    reason = 'HIGH_VALUE_TRANSACTION';
  }
  
  // Log the screening decision
  logComplianceDecision(userId, { requiresAML, riskLevel, screeningRequired }, {
    action: 'aml_screening',
    amount,
    country,
    riskLevel,
    amlRequired: requiresAML
  });
  
  return {
    requiresAML,
    riskLevel,
    screeningRequired,
    reason: reason || undefined
  };
}
