/**
 * The parts we use of Google's consent message API (AdSense › Privacidad y
 * mensajes), which the AdSense tag loads:
 * https://developers.google.com/funding-choices/fc-api-docs
 */

/** `googlefc.ConsentModePurposeStatusEnum`. */
export const CONSENT_STATUS = {
  UNKNOWN: 0,
  GRANTED: 1,
  DENIED: 2,
  /** No consent needed where the reader is (outside the EEA, the UK and Switzerland). */
  NOT_APPLICABLE: 3,
  /** The message doesn't ask about this purpose (AdSense's consent mode setting is off). */
  NOT_CONFIGURED: 4,
} as const;

interface Googlefc {
  /** Callbacks, which run once Google's script is ready, or at once if it already is. */
  callbackQueue: ((() => void) | Record<string, () => void>)[];
  showRevocationMessage: () => void;
  getGoogleConsentModeValues: () => { analyticsStoragePurposeConsentStatus?: number };
}

interface TcData {
  gdprApplies?: boolean;
  eventStatus?: 'tcloaded' | 'cmpuishown' | 'useractioncomplete';
}

export interface ConsentWindow {
  googlefc?: Partial<Googlefc>;
  __tcfapi?: (command: string, version: number, callback: (data: TcData | null, ok: boolean) => void) => void;
}
