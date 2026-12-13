// Fixed UI strings used by shared infrastructure (license, lock, backup, kit). Screen text lives next to the screens and uses
// the institute's own terminology (config.terms).
export const S: Record<string, string> = {
  loading: 'Loading…', save: 'Save', cancel: 'Cancel', delete: 'Delete', search: 'Search', select: 'Select…', done: 'Done', confirm: 'Confirm', areYouSure: 'Are you sure?',
  noMatches: 'No matches', pickDate: 'Select date', copied: 'Copied', skip: 'Skip', version: 'Version',
  enterPin: 'Enter PIN', newPin: 'New 4-digit PIN', pin4: 'PIN must be 4 digits', pinSet: 'PIN saved', forgotPinMsg: 'The only way to reset is to erase all data on this phone. Restore a backup afterwards.',
  setPin: 'Set PIN', useBiometric: 'Use fingerprint / face', pinWait: 'Too many attempts. Try again in {n}s',
  featureLocked: 'Not included in your license',
  licTitle: 'Activation required', licDeviceId: 'Device ID', licHint: 'Send this Device ID to the software provider to get your license key.', licCopy: 'Copy', licShare: 'Share',
  licPaste: 'License key', licPasteBtn: 'Paste', licActivate: 'Activate', licActivated: 'License activated',
  licExpiring: 'License expires in {n} day(s). Contact your provider to renew.', licFormat: 'License format is wrong', licSignature: 'License key is not valid',
  licProject: 'This license is not for EduFlow', licMachine: 'This license is for a different device', licExpired: 'License has expired',
  licClock: 'The phone clock was set back. Correct the date and time.', licConfig: 'App build is missing its license key. Contact the developer.',
  licBlocked: 'This license has been disabled by the provider. Please contact your provider.',
  trialStart: 'Start 7-day free trial', trialHint: 'No license yet? Try every feature free for 7 days on this device.',
  trialBanner: 'Free trial: {n} day(s) left. Activate a license to keep using the app.', trialExpired: 'Your free trial has ended. Enter a license key to continue.',
  encBackup: 'Password-protected backup', backupPassword: 'Backup password', enterBackupPassword: 'This backup is encrypted. Enter its password.', wrongBackupPassword: 'Wrong password or damaged file',
  plainBackup: 'Without password', invalidBackup: 'This file is not a valid backup', shareFailed: 'Could not share the file', printFailed: 'Printing failed',
  wrongPin: 'Wrong PIN', forgotPin: 'Forgot PIN?', eraseEverything: 'Erase everything',
  photoPermission: 'Camera access is needed to take a photo',
};
