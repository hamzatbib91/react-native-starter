import * as Keychain from 'react-native-keychain';

const SERVICE = 'com.escooly.auth';

export const secureStorage = {
  async set(key: string, value: string): Promise<void> {
    await Keychain.setGenericPassword(key, value, { service: `${SERVICE}.${key}` });
  },
  async get(key: string): Promise<string | null> {
    const credentials = await Keychain.getGenericPassword({ service: `${SERVICE}.${key}` });
    return credentials ? credentials.password : null;
  },
  async remove(key: string): Promise<void> {
    await Keychain.resetGenericPassword({ service: `${SERVICE}.${key}` });
  },
};
