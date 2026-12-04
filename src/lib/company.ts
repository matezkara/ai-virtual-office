/** Public company contact settings (non-secret display + optional secret override). */

const DEFAULT_PHONE_HINT = "";

/** Public reception phone for clients — set RECEPTION_PHONE in secrets. */
export function getReceptionPhone(): string {
  return process.env.RECEPTION_PHONE?.trim() || DEFAULT_PHONE_HINT;
}

export function receptionPhoneConfigured(): boolean {
  return !!process.env.RECEPTION_PHONE?.trim();
}
