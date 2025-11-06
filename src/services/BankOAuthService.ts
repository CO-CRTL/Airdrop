/**
 * BankOAuthService - OAuth integration for banks and payment providers
 * Supports API integrations and referral programs where available
 */

import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

export interface BankProvider {
  id: string;
  name: string;
  type: 'bank' | 'payment_processor' | 'fintech';
  oauthSupported: boolean;
  apiSupported: boolean;
  referralSupported: boolean;
  referralUrl?: string;
  oauthUrl?: string;
  apiEndpoint?: string;
  scopes?: string[];
  description?: string;
  region?: string[];
}

export interface BankOAuthResult {
  success: boolean;
  providerId: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: Date;
  accountInfo?: any;
  error?: string;
}

class BankOAuthService {
  private static instance: BankOAuthService;
  private providers: Map<string, BankProvider> = new Map();
  private tokens: Map<string, { accessToken: string; refreshToken?: string; expiresAt: Date }> = new Map();

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): BankOAuthService {
    if (!BankOAuthService.instance) {
      BankOAuthService.instance = new BankOAuthService();
    }
    return BankOAuthService.instance;
  }

  private initializeProviders(): void {
    // UK Banks
    this.addProvider({
      id: 'natwest',
      name: 'NatWest',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://www.natwest.com/',
      oauthUrl: 'https://api.natwest.com/oauth2/v1/authorize',
      apiEndpoint: 'https://api.natwest.com/open-banking/v3.1',
      scopes: ['accounts', 'payments', 'fundsconfirmations'],
      description: 'UK bank with Open Banking API',
      region: ['GB']
    });

    this.addProvider({
      id: 'barclays',
      name: 'Barclays',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://www.barclays.co.uk/',
      oauthUrl: 'https://api.barclays.com/oauth2/v1/authorize',
      apiEndpoint: 'https://api.barclays.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'UK bank with Open Banking API',
      region: ['GB']
    });

    this.addProvider({
      id: 'lloyds',
      name: 'Lloyds Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.lloydsbank.com/oauth2/v1/authorize',
      apiEndpoint: 'https://api.lloydsbank.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'UK bank with Open Banking API',
      region: ['GB']
    });

    this.addProvider({
      id: 'nationwide',
      name: 'Nationwide',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.nationwide.co.uk/oauth2/v1/authorize',
      apiEndpoint: 'https://api.nationwide.co.uk/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'UK building society with Open Banking API',
      region: ['GB']
    });

    this.addProvider({
      id: 'standard_chartered',
      name: 'Standard Chartered',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.sc.com/oauth2/v1/authorize',
      apiEndpoint: 'https://api.sc.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'International bank with Open Banking API',
      region: ['GB', 'SG', 'HK']
    });

    this.addProvider({
      id: 'hsbc',
      name: 'HSBC',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.hsbc.com/oauth2/v1/authorize',
      apiEndpoint: 'https://api.hsbc.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'Global bank with Open Banking API',
      region: ['GB', 'US', 'SG', 'HK']
    });

    // Spanish Banks
    this.addProvider({
      id: 'bbva',
      name: 'BBVA',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bbva.com/oauth2/authorize',
      apiEndpoint: 'https://api.bbva.com/banking/v1',
      scopes: ['accounts', 'payments'],
      description: 'Spanish bank with PSD2 API',
      region: ['ES', 'MX', 'AR']
    });

    this.addProvider({
      id: 'santander',
      name: 'Santander',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.santander.com/oauth2/authorize',
      apiEndpoint: 'https://api.santander.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Global bank with Open Banking API',
      region: ['ES', 'GB', 'BR', 'MX']
    });

    this.addProvider({
      id: 'caixabank',
      name: 'CaixaBank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.caixabank.com/oauth2/authorize',
      apiEndpoint: 'https://api.caixabank.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Spanish bank with Open Banking API',
      region: ['ES']
    });

    this.addProvider({
      id: 'banco_sabadell',
      name: 'Banco Sabadell',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bancsabadell.com/oauth2/authorize',
      apiEndpoint: 'https://api.bancsabadell.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Spanish bank with Open Banking API',
      region: ['ES']
    });

    this.addProvider({
      id: 'abanca',
      name: 'ABANCA',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.abanca.com/oauth2/authorize',
      apiEndpoint: 'https://api.abanca.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Spanish bank with Open Banking API',
      region: ['ES']
    });

    // German Banks
    this.addProvider({
      id: 'deutsche_bank',
      name: 'Deutsche Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.deutsche-bank.de/oauth2/authorize',
      apiEndpoint: 'https://api.deutsche-bank.de/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'German bank with PSD2 API',
      region: ['DE', 'AT', 'CH']
    });

    this.addProvider({
      id: 'commerzbank',
      name: 'Commerzbank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.commerzbank.de/oauth2/authorize',
      apiEndpoint: 'https://api.commerzbank.de/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'German bank with PSD2 API',
      region: ['DE']
    });

    this.addProvider({
      id: 'dzbank',
      name: 'DZ Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.dzbank.de/oauth2/authorize',
      apiEndpoint: 'https://api.dzbank.de/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'German cooperative bank with PSD2 API',
      region: ['DE']
    });

    this.addProvider({
      id: 'kfw',
      name: 'KfW Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.kfw.de/oauth2/authorize',
      apiEndpoint: 'https://api.kfw.de/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'German development bank',
      region: ['DE']
    });

    // French Banks
    this.addProvider({
      id: 'bnp_paribas',
      name: 'BNP Paribas',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bnpparibas.com/oauth2/authorize',
      apiEndpoint: 'https://api.bnpparibas.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'French bank with PSD2 API',
      region: ['FR', 'BE', 'LU']
    });

    this.addProvider({
      id: 'societe_generale',
      name: 'Société Générale',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.societegenerale.com/oauth2/authorize',
      apiEndpoint: 'https://api.societegenerale.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'French bank with PSD2 API',
      region: ['FR']
    });

    this.addProvider({
      id: 'credit_agricole',
      name: 'Crédit Agricole',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.credit-agricole.com/oauth2/authorize',
      apiEndpoint: 'https://api.credit-agricole.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'French bank with PSD2 API',
      region: ['FR']
    });

    // Italian Banks
    this.addProvider({
      id: 'unicredit',
      name: 'UniCredit Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.unicredit.eu/oauth2/authorize',
      apiEndpoint: 'https://api.unicredit.eu/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Italian bank with PSD2 API',
      region: ['IT', 'AT', 'DE', 'PL']
    });

    // US Banks
    this.addProvider({
      id: 'bank_of_america',
      name: 'Bank of America',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bankofamerica.com/oauth2/authorize',
      apiEndpoint: 'https://api.bankofamerica.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'US bank with API access',
      region: ['US']
    });

    this.addProvider({
      id: 'jpmorgan',
      name: 'J.P. Morgan',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.jpmorgan.com/oauth2/authorize',
      apiEndpoint: 'https://api.jpmorgan.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'US investment bank with API access',
      region: ['US']
    });

    this.addProvider({
      id: 'wells_fargo',
      name: 'Wells Fargo',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.wellsfargo.com/oauth2/authorize',
      apiEndpoint: 'https://api.wellsfargo.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'US bank with API access',
      region: ['US']
    });

    this.addProvider({
      id: 'goldman_sachs',
      name: 'Goldman Sachs',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.goldmansachs.com/oauth2/authorize',
      apiEndpoint: 'https://api.goldmansachs.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'US investment bank with API access',
      region: ['US']
    });

    this.addProvider({
      id: 'morgan_stanley',
      name: 'Morgan Stanley',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.morganstanley.com/oauth2/authorize',
      apiEndpoint: 'https://api.morganstanley.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'US investment bank with API access',
      region: ['US']
    });

    // Canadian Banks
    this.addProvider({
      id: 'royal_bank_of_canada',
      name: 'Royal Bank of Canada',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.rbc.com/oauth2/authorize',
      apiEndpoint: 'https://api.rbc.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'Canadian bank with API access',
      region: ['CA']
    });

    // Swiss Banks
    this.addProvider({
      id: 'ubs',
      name: 'UBS',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.ubs.com/oauth2/authorize',
      apiEndpoint: 'https://api.ubs.com/v1',
      scopes: ['accounts', 'transactions'],
      description: 'Swiss bank with API access',
      region: ['CH']
    });

    // Netherlands Banks
    this.addProvider({
      id: 'ing',
      name: 'ING',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.ing.com/oauth2/authorize',
      apiEndpoint: 'https://api.ing.com/open-banking/v3',
      scopes: ['accounts', 'payments'],
      description: 'Dutch bank with PSD2 API',
      region: ['NL', 'BE', 'DE', 'PL']
    });

    // Open Banking (UK)
    this.addProvider({
      id: 'open_bank',
      name: 'Open Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.openbank.co.uk/oauth2/authorize',
      apiEndpoint: 'https://api.openbank.co.uk/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'UK digital bank with Open Banking API',
      region: ['GB']
    });

    // Payment Processors & FinTech
    this.addProvider({
      id: 'wise',
      name: 'Wise (formerly WorldFirst)',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://wise.com/invite/i/yourreferral',
      oauthUrl: 'https://api.wise.com/oauth2/authorize',
      apiEndpoint: 'https://api.wise.com/v1',
      scopes: ['transactions', 'balances'],
      description: 'International money transfer service',
      region: ['GB', 'US', 'EU']
    });

    this.addProvider({
      id: 'payoneer',
      name: 'Payoneer',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://www.payoneer.com/referral/',
      oauthUrl: 'https://api.payoneer.com/oauth2/authorize',
      apiEndpoint: 'https://api.payoneer.com/v1',
      scopes: ['transactions', 'balances'],
      description: 'Global payment platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'remitly',
      name: 'Remitly',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: false,
      referralSupported: true,
      referralUrl: 'https://remitly.com/referral',
      oauthUrl: 'https://api.remitly.com/oauth2/authorize',
      scopes: ['transactions'],
      description: 'Money transfer service',
      region: ['Global']
    });

    this.addProvider({
      id: 'banking_circle',
      name: 'Banking Circle',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bankingcircle.com/oauth2/authorize',
      apiEndpoint: 'https://api.bankingcircle.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Banking infrastructure platform',
      region: ['EU']
    });

    this.addProvider({
      id: 'airwallex',
      name: 'Airwallex',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.airwallex.com/oauth2/authorize',
      apiEndpoint: 'https://api.airwallex.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Global payments platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'adyen',
      name: 'Adyen',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.adyen.com/oauth2/authorize',
      apiEndpoint: 'https://api.adyen.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'checkout',
      name: 'Checkout.com',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.checkout.com/oauth2/authorize',
      apiEndpoint: 'https://api.checkout.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'worldpay',
      name: 'Worldpay',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.worldpay.com/oauth2/authorize',
      apiEndpoint: 'https://api.worldpay.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'mercado_pago',
      name: 'MercadoPago',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.mercadopago.com/oauth2/authorize',
      apiEndpoint: 'https://api.mercadopago.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Latin American payment platform',
      region: ['AR', 'BR', 'MX', 'CO']
    });

    this.addProvider({
      id: 'nexi',
      name: 'Nexi',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.nexi.it/oauth2/authorize',
      apiEndpoint: 'https://api.nexi.it/v1',
      scopes: ['payments', 'accounts'],
      description: 'Italian payment processor',
      region: ['IT']
    });

    this.addProvider({
      id: 'payu',
      name: 'PayU',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.payu.com/oauth2/authorize',
      apiEndpoint: 'https://api.payu.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['PL', 'CZ', 'RO', 'TR']
    });

    this.addProvider({
      id: 'nuvei',
      name: 'Nuvei',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.nuvei.com/oauth2/authorize',
      apiEndpoint: 'https://api.nuvei.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['Global']
    });

    this.addProvider({
      id: 'dlocal',
      name: 'dLocal',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.dlocal.com/oauth2/authorize',
      apiEndpoint: 'https://api.dlocal.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Payment processing platform',
      region: ['BR', 'AR', 'MX']
    });

    this.addProvider({
      id: 'klarna',
      name: 'Klarna',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.klarna.com/oauth2/authorize',
      apiEndpoint: 'https://api.klarna.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Buy now pay later platform',
      region: ['SE', 'DE', 'US', 'GB']
    });

    this.addProvider({
      id: 'visanet',
      name: 'VisaNet',
      type: 'payment_processor',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.visanet.com/oauth2/authorize',
      apiEndpoint: 'https://api.visanet.com/v1',
      scopes: ['payments', 'accounts'],
      description: 'Visa payment processing',
      region: ['Global']
    });

    this.addProvider({
      id: 'divilo',
      name: 'Divilo',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.divilo.com/oauth2/authorize',
      apiEndpoint: 'https://api.divilo.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Fintech platform',
      region: ['EU']
    });

    this.addProvider({
      id: 'pleo',
      name: 'Pleo',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.pleo.io/oauth2/authorize',
      apiEndpoint: 'https://api.pleo.io/v1',
      scopes: ['accounts', 'expenses'],
      description: 'Expense management platform',
      region: ['EU']
    });

    this.addProvider({
      id: 'spendesk',
      name: 'Spendesk',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.spendesk.com/oauth2/authorize',
      apiEndpoint: 'https://api.spendesk.com/v1',
      scopes: ['accounts', 'expenses'],
      description: 'Expense management platform',
      region: ['EU']
    });

    this.addProvider({
      id: 'moss',
      name: 'Moss',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.moss.earth/oauth2/authorize',
      apiEndpoint: 'https://api.moss.earth/v1',
      scopes: ['accounts', 'expenses'],
      description: 'Expense management platform',
      region: ['DE']
    });

    this.addProvider({
      id: 'payhawk',
      name: 'Payhawk',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.payhawk.com/oauth2/authorize',
      apiEndpoint: 'https://api.payhawk.com/v1',
      scopes: ['accounts', 'expenses'],
      description: 'Expense management platform',
      region: ['EU']
    });

    // Identity & Access Management
    this.addProvider({
      id: 'okta',
      name: 'Okta',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.okta.com/oauth2/authorize',
      apiEndpoint: 'https://api.okta.com/v1',
      scopes: ['users', 'groups'],
      description: 'Identity and access management',
      region: ['Global']
    });

    // Additional UK Banks
    this.addProvider({
      id: 'lloyds',
      name: 'Lloyds Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.lloydsbank.com/open-banking/v3.1/authorize',
      apiEndpoint: 'https://api.lloydsbank.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'Lloyds Bank Open Banking',
      region: ['GB']
    });

    this.addProvider({
      id: 'nationwide',
      name: 'Nationwide',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.nationwide.co.uk/open-banking/v3.1/authorize',
      apiEndpoint: 'https://api.nationwide.co.uk/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'Nationwide Building Society',
      region: ['GB']
    });

    this.addProvider({
      id: 'standard-chartered',
      name: 'Standard Chartered',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.sc.com/open-banking/v3.1/authorize',
      apiEndpoint: 'https://api.sc.com/open-banking/v3.1',
      scopes: ['accounts', 'payments'],
      description: 'Standard Chartered Bank',
      region: ['GB', 'HK', 'SG']
    });

    // European Banks
    this.addProvider({
      id: 'banco-sabadell',
      name: 'Banco Sabadell',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.sabadell.com/oauth2/authorize',
      apiEndpoint: 'https://api.sabadell.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Banco Sabadell',
      region: ['ES']
    });

    this.addProvider({
      id: 'deutsche-bank',
      name: 'Deutsche Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.deutsche-bank.de/oauth2/authorize',
      apiEndpoint: 'https://api.deutsche-bank.de/v1',
      scopes: ['accounts', 'payments'],
      description: 'Deutsche Bank',
      region: ['DE', 'EU']
    });

    this.addProvider({
      id: 'abanca',
      name: 'Abanca',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.abanca.com/oauth2/authorize',
      apiEndpoint: 'https://api.abanca.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Abanca Bank',
      region: ['ES']
    });

    this.addProvider({
      id: 'societe-generale',
      name: 'Societe Generale',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.societegenerale.com/oauth2/authorize',
      apiEndpoint: 'https://api.societegenerale.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Societe Generale',
      region: ['FR', 'EU']
    });

    this.addProvider({
      id: 'caixabank',
      name: 'CaixaBank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.caixabank.com/oauth2/authorize',
      apiEndpoint: 'https://api.caixabank.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'CaixaBank',
      region: ['ES']
    });

    this.addProvider({
      id: 'unicredit',
      name: 'UniCredit Bank AG',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.unicredit.eu/oauth2/authorize',
      apiEndpoint: 'https://api.unicredit.eu/v1',
      scopes: ['accounts', 'payments'],
      description: 'UniCredit Bank',
      region: ['IT', 'DE', 'EU']
    });

    this.addProvider({
      id: 'dz-bank',
      name: 'DZ Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.dzbank.de/oauth2/authorize',
      apiEndpoint: 'https://api.dzbank.de/v1',
      scopes: ['accounts', 'payments'],
      description: 'DZ Bank',
      region: ['DE']
    });

    this.addProvider({
      id: 'ubs',
      name: 'UBS',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.ubs.com/oauth2/authorize',
      apiEndpoint: 'https://api.ubs.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'UBS Group',
      region: ['CH', 'US', 'Global']
    });

    this.addProvider({
      id: 'kfw',
      name: 'KfW',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.kfw.de/oauth2/authorize',
      apiEndpoint: 'https://api.kfw.de/v1',
      scopes: ['accounts', 'payments'],
      description: 'KfW Bank',
      region: ['DE']
    });

    this.addProvider({
      id: 'commerzbank',
      name: 'Commerzbank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.commerzbank.de/oauth2/authorize',
      apiEndpoint: 'https://api.commerzbank.de/v1',
      scopes: ['accounts', 'payments'],
      description: 'Commerzbank',
      region: ['DE']
    });

    this.addProvider({
      id: 'bnp-paribas',
      name: 'BNP Paribas',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bnpparibas.com/oauth2/authorize',
      apiEndpoint: 'https://api.bnpparibas.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'BNP Paribas',
      region: ['FR', 'EU', 'Global']
    });

    this.addProvider({
      id: 'credit-agricole',
      name: 'Credit Agricole',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.credit-agricole.com/oauth2/authorize',
      apiEndpoint: 'https://api.credit-agricole.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Credit Agricole',
      region: ['FR', 'EU']
    });

    this.addProvider({
      id: 'ing',
      name: 'ING',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.ing.com/oauth2/authorize',
      apiEndpoint: 'https://api.ing.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'ING Bank',
      region: ['NL', 'EU', 'Global']
    });

    // US Banks
    this.addProvider({
      id: 'bank-of-america',
      name: 'Bank of America',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bankofamerica.com/oauth2/authorize',
      apiEndpoint: 'https://api.bankofamerica.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Bank of America',
      region: ['US']
    });

    this.addProvider({
      id: 'jp-morgan',
      name: 'J.P. Morgan',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.jpmorgan.com/oauth2/authorize',
      apiEndpoint: 'https://api.jpmorgan.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'J.P. Morgan Chase',
      region: ['US', 'Global']
    });

    this.addProvider({
      id: 'bbva',
      name: 'BBVA',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.bbva.com/oauth2/authorize',
      apiEndpoint: 'https://api.bbva.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'BBVA',
      region: ['ES', 'MX', 'US', 'Global']
    });

    this.addProvider({
      id: 'goldman-sachs',
      name: 'Goldman Sachs',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.goldmansachs.com/oauth2/authorize',
      apiEndpoint: 'https://api.goldmansachs.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Goldman Sachs',
      region: ['US', 'Global']
    });

    this.addProvider({
      id: 'wells-fargo',
      name: 'Wells Fargo',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.wellsfargo.com/oauth2/authorize',
      apiEndpoint: 'https://api.wellsfargo.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Wells Fargo',
      region: ['US']
    });

    this.addProvider({
      id: 'santander',
      name: 'Santander',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.santander.com/oauth2/authorize',
      apiEndpoint: 'https://api.santander.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Banco Santander',
      region: ['ES', 'GB', 'US', 'BR', 'Global']
    });

    this.addProvider({
      id: 'morgan-stanley',
      name: 'Morgan Stanley',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.morganstanley.com/oauth2/authorize',
      apiEndpoint: 'https://api.morganstanley.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Morgan Stanley',
      region: ['US', 'Global']
    });

    this.addProvider({
      id: 'royal-bank-canada',
      name: 'Royal Bank of Canada',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.rbc.com/oauth2/authorize',
      apiEndpoint: 'https://api.rbc.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Royal Bank of Canada',
      region: ['CA']
    });

    // Additional FinTech
    this.addProvider({
      id: 'revolut',
      name: 'Revolut',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://revolut.com/referral',
      oauthUrl: 'https://api.revolut.com/oauth2/authorize',
      apiEndpoint: 'https://api.revolut.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'Revolut Digital Banking',
      region: ['GB', 'EU', 'US']
    });

    this.addProvider({
      id: 'sofi',
      name: 'SoFi',
      type: 'fintech',
      oauthSupported: false,
      apiSupported: false,
      referralSupported: true,
      referralUrl: 'https://sofi.com/referral',
      description: 'SoFi Financial Services',
      region: ['US']
    });

    this.addProvider({
      id: 'chime',
      name: 'Chime',
      type: 'fintech',
      oauthSupported: false,
      apiSupported: false,
      referralSupported: true,
      referralUrl: 'https://chime.com/referral',
      description: 'Chime Banking',
      region: ['US']
    });

    this.addProvider({
      id: 'n26',
      name: 'N26',
      type: 'fintech',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: true,
      referralUrl: 'https://n26.com/referral',
      oauthUrl: 'https://api.n26.com/oauth2/authorize',
      apiEndpoint: 'https://api.n26.com/v1',
      scopes: ['accounts', 'payments'],
      description: 'N26 Digital Bank',
      region: ['EU', 'US']
    });

    this.addProvider({
      id: 'open-bank',
      name: 'Open Bank',
      type: 'bank',
      oauthSupported: true,
      apiSupported: true,
      referralSupported: false,
      oauthUrl: 'https://api.openbank.es/oauth2/authorize',
      apiEndpoint: 'https://api.openbank.es/v1',
      scopes: ['accounts', 'payments'],
      description: 'Open Bank',
      region: ['ES']
    });
  }

  private addProvider(provider: BankProvider): void {
    this.providers.set(provider.id, provider);
  }

  /**
   * Get all available bank providers
   */
  public getProviders(): BankProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get provider by ID
   */
  public getProvider(providerId: string): BankProvider | undefined {
    return this.providers.get(providerId);
  }

  /**
   * Get providers by type
   */
  public getProvidersByType(type: 'bank' | 'payment_processor' | 'fintech'): BankProvider[] {
    return Array.from(this.providers.values()).filter(p => p.type === type);
  }

  /**
   * Get providers with referral support
   */
  public getProvidersWithReferral(): BankProvider[] {
    return Array.from(this.providers.values()).filter(p => p.referralSupported);
  }

  /**
   * Initiate OAuth flow for a bank provider
   */
  public async authenticateWithBank(providerId: string): Promise<BankOAuthResult> {
    const provider = this.providers.get(providerId);
    if (!provider) {
      return {
        success: false,
        providerId,
        error: `Provider ${providerId} not found`
      };
    }

    if (!provider.oauthSupported) {
      return {
        success: false,
        providerId,
        error: `OAuth not supported for ${provider.name}`
      };
    }

    try {
      const clientId = this.getClientId(providerId);
      if (!clientId) {
        return {
          success: false,
          providerId,
          error: `OAuth client ID not configured for ${provider.name}`
        };
      }

      const redirectUri = this.getRedirectUri();
      const state = this.generateState();
      const scopes = provider.scopes?.join(' ') || 'accounts';

      const authUrl = `${provider.oauthUrl}?` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}&` +
        `state=${state}`;

      if (Platform.OS === 'web') {
        // Web flow
        const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
        
        if (result.type === 'success' && result.url) {
          const code = this.extractCodeFromUrl(result.url);
          if (code) {
            return await this.exchangeCodeForToken(providerId, code);
          }
        }

        return {
          success: false,
          providerId,
          error: 'Authentication cancelled or failed'
        };
      } else {
        // Native flow
        const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
        
        if (result.type === 'success' && result.url) {
          const code = this.extractCodeFromUrl(result.url);
          if (code) {
            return await this.exchangeCodeForToken(providerId, code);
          }
        }

        return {
          success: false,
          providerId,
          error: 'Authentication cancelled or failed'
        };
      }
    } catch (error) {
      return {
        success: false,
        providerId,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Exchange authorization code for access token
   */
  private async exchangeCodeForToken(providerId: string, code: string): Promise<BankOAuthResult> {
    const provider = this.providers.get(providerId);
    if (!provider || !provider.apiEndpoint) {
      return {
        success: false,
        providerId,
        error: 'Provider not found or API endpoint not configured'
      };
    }

    try {
      const clientId = this.getClientId(providerId);
      const clientSecret = this.getClientSecret(providerId);
      const redirectUri = this.getRedirectUri();

      const response = await fetch(`${provider.apiEndpoint}/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri
        })
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.status}`);
      }

      const data = await response.json();
      const expiresAt = new Date(Date.now() + (data.expires_in * 1000));

      // Store token
      this.tokens.set(providerId, {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt
      });

      return {
        success: true,
        providerId,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt
      };
    } catch (error) {
      return {
        success: false,
        providerId,
        error: error instanceof Error ? error.message : 'Token exchange failed'
      };
    }
  }

  /**
   * Get stored access token for a provider
   */
  public getAccessToken(providerId: string): string | null {
    const token = this.tokens.get(providerId);
    if (!token) return null;

    // Check if token expired
    if (token.expiresAt < new Date()) {
      // Token expired, attempt refresh
      if (token.refreshToken) {
        this.refreshToken(providerId).catch(console.error);
      }
      return null;
    }

    return token.accessToken;
  }

  /**
   * Refresh access token
   */
  private async refreshToken(providerId: string): Promise<void> {
    const token = this.tokens.get(providerId);
    if (!token?.refreshToken) return;

    const provider = this.providers.get(providerId);
    if (!provider?.apiEndpoint) return;

    try {
      const clientId = this.getClientId(providerId);
      const clientSecret = this.getClientSecret(providerId);

      const response = await fetch(`${provider.apiEndpoint}/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: token.refreshToken
        })
      });

      if (response.ok) {
        const data = await response.json();
        const expiresAt = new Date(Date.now() + (data.expires_in * 1000));
        
        this.tokens.set(providerId, {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || token.refreshToken,
          expiresAt
        });
      }
    } catch (error) {
      console.error(`Error refreshing token for ${providerId}:`, error);
    }
  }

  /**
   * Get referral URL for a provider
   */
  public getReferralUrl(providerId: string, referralCode?: string): string | null {
    const provider = this.providers.get(providerId);
    if (!provider?.referralSupported || !provider.referralUrl) {
      return null;
    }

    if (referralCode && provider.referralUrl.includes('referral')) {
      return `${provider.referralUrl}${referralCode}`;
    }

    return provider.referralUrl;
  }

  /**
   * Make API call to bank provider
   */
  public async makeApiCall(providerId: string, endpoint: string, method: string = 'GET', body?: any): Promise<any> {
    const token = this.getAccessToken(providerId);
    if (!token) {
      throw new Error('No valid access token. Please authenticate first.');
    }

    const provider = this.providers.get(providerId);
    if (!provider?.apiEndpoint) {
      throw new Error('API endpoint not configured');
    }

    const response = await fetch(`${provider.apiEndpoint}${endpoint}`, {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  // Helper methods
  private getClientId(providerId: string): string | null {
    const envKey = `${providerId.toUpperCase().replace(/-/g, '_')}_CLIENT_ID`;
    return Constants.expoConfig?.extra?.[envKey] || process.env[envKey] || null;
  }

  private getClientSecret(providerId: string): string | null {
    const envKey = `${providerId.toUpperCase().replace(/-/g, '_')}_CLIENT_SECRET`;
    return Constants.expoConfig?.extra?.[envKey] || process.env[envKey] || null;
  }

  private getRedirectUri(): string {
    if (Platform.OS === 'web') {
      return `${window.location.origin}/auth/bank/callback`;
    }
    return 'co.mining.app://auth/bank/callback';
  }

  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  private extractCodeFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      return urlObj.searchParams.get('code');
    } catch {
      return null;
    }
  }

  /**
   * Clear stored tokens for a provider
   */
  public clearTokens(providerId: string): void {
    this.tokens.delete(providerId);
  }

  /**
   * Clear all stored tokens
   */
  public clearAllTokens(): void {
    this.tokens.clear();
  }
}

export default BankOAuthService;

