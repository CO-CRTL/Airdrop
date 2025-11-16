/**
 * Data Scaling Service
 * Scales data units from PB to EB, ZB, YB with abbreviations
 * Hover for full name
 */

export type DataUnit = 'PB' | 'EB' | 'ZB' | 'YB';

export interface ScaledData {
  value: number;
  unit: DataUnit;
  fullName: string;
  abbreviation: string;
}

export default class DataScalingService {
  private static instance: DataScalingService;
  
  private readonly UNIT_THRESHOLD = 1000;
  private readonly UNIT_NAMES: Record<DataUnit, string> = {
    PB: 'Petabyte',
    EB: 'Exabyte',
    ZB: 'Zettabyte',
    YB: 'Yottabyte',
  };

  private constructor() {}

  public static getInstance(): DataScalingService {
    if (!DataScalingService.instance) {
      DataScalingService.instance = new DataScalingService();
    }
    return DataScalingService.instance;
  }

  /**
   * Scale data value to appropriate unit
   * Scales at 1000 threshold
   */
  scaleData(valueInPB: number): ScaledData {
    let value = valueInPB;
    let unit: DataUnit = 'PB';

    // Scale to Exabyte (EB)
    if (value >= this.UNIT_THRESHOLD) {
      value = value / this.UNIT_THRESHOLD;
      unit = 'EB';
    }

    // Scale to Zettabyte (ZB)
    if (value >= this.UNIT_THRESHOLD) {
      value = value / this.UNIT_THRESHOLD;
      unit = 'ZB';
    }

    // Scale to Yottabyte (YB)
    if (value >= this.UNIT_THRESHOLD) {
      value = value / this.UNIT_THRESHOLD;
      unit = 'YB';
    }

    return {
      value: this.roundToPrecision(value),
      unit,
      fullName: this.UNIT_NAMES[unit],
      abbreviation: unit,
    };
  }

  /**
   * Format data with abbreviation and full name for hover
   */
  formatData(valueInPB: number): {
    display: string;
    fullName: string;
    tooltip: string;
  } {
    const scaled = this.scaleData(valueInPB);
    
    return {
      display: `${scaled.value.toFixed(2)} ${scaled.abbreviation}`,
      fullName: scaled.fullName,
      tooltip: `${scaled.value.toFixed(2)} ${scaled.fullName} (${scaled.value.toFixed(2)} ${scaled.abbreviation})`,
    };
  }

  /**
   * Convert scaled data back to PB
   */
  convertToPB(scaledData: ScaledData): number {
    let value = scaledData.value;

    switch (scaledData.unit) {
      case 'YB':
        value = value * this.UNIT_THRESHOLD; // YB -> ZB
      case 'ZB':
        value = value * this.UNIT_THRESHOLD; // ZB -> EB
      case 'EB':
        value = value * this.UNIT_THRESHOLD; // EB -> PB
      case 'PB':
        return value;
      default:
        return value;
    }
  }

  private roundToPrecision(value: number, decimals: number = 2): number {
    return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  }
}

