// ====== PER-APP LICENSE SETTINGS ======
// PROJECT_CODE: same code as in the License Generator "Projects" list.
// PUBLIC_KEY_HEX: the Ed25519 PUBLIC key (64 hex chars) of the "eduflow" project. Never put a private key here.
export const PROJECT_CODE = "eduflow";
export const PUBLIC_KEY_HEX = "32b2ef4a2063c514b88907bfef6bd51f211c7696fa7ab55c948b575433ea9f59";
// =======================================
// DEVICE_PREFIX: app name at the start of the Device ID ("EduFlow-87A9-F285-E2DF"); unique per app so licenses never cross apps.
export const DEVICE_PREFIX = "EduFlow";
// New app: there are no old-style (20-hex) device ids to keep accepting.
export const ACCEPT_LEGACY_DEVICE_ID = false;
// RetailX License Hub (server): activation record, heartbeat and kill switch. The offline license check always stays the base;
// the Hub can only ADD a block. If the Hub cannot be reached the app keeps working on its offline license. Set "" to disable.
export const HUB_URL = "https://retail-x-license-hub-phi.vercel.app";
export const KEY_CONFIGURED = /^[0-9a-fA-F]{64}$/.test(PUBLIC_KEY_HEX);
