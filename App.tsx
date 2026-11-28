import React from 'react';
import '@/plugin/i18n';
import { enableScreens } from 'react-native-screens';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { persistOptions, queryClient } from '@/shared/config/query-client';
import Toast from 'react-native-toast-message';
import RootNavigator from '@/modules/RootNavigator';
import toastConfig from '@/shared/config/toast.config';


// Enable screens for better navigation performance
enableScreens();

function App(): React.JSX.Element {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <SafeAreaProvider>
        <RootNavigator />
        <Toast config={toastConfig} />
      </SafeAreaProvider>
    </PersistQueryClientProvider>
  );
}

export default App;