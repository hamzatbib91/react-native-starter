/**
 * WhatsApp configuration permissions for different operations
 */
const WHATSAPP_CONFIG_PERMISSIONS = {
  VIEW_ANY: 'communication.whatsapp-config.viewAny',
  VIEW: 'communication.whatsapp-config.view',
  CREATE: 'communication.whatsapp-config.create',
  EDIT: 'communication.whatsapp-config.edit',
  DELETE: 'communication.whatsapp-config.delete',
  EXPORT: 'communication.whatsapp-config.export',
  SEND_TEST: 'communication.whatsapp-config.send-test',
  PAIR: 'communication.whatsapp-config.pair',
  STATUS: 'communication.whatsapp-config.status'
} as const;

export default WHATSAPP_CONFIG_PERMISSIONS;
