import React from 'react';
import { View, Text, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LogoMark } from '@/shared/components/ui/logo-mark';

/**
 * Violet hero band for the login screen — brand mark, the transparent
 * login illustration, and decorative translucent circles.
 */
export function LoginHero() {
  const { t } = useTranslation();

  return (
    <View
      style={{
        backgroundColor: '#7C3AED',
        paddingTop: 64,
        paddingBottom: 74,
        borderBottomLeftRadius: 36,
        borderBottomRightRadius: 36,
        overflow: 'hidden',
      }}
    >
      {/* Decorative circles */}
      <View
        style={{
          position: 'absolute',
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: 'rgba(167,139,250,0.25)',
          top: -70,
          right: -60,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: 'rgba(255,255,255,0.08)',
          bottom: 10,
          left: -50,
        }}
      />

      {/* Brand row */}
      <View className="flex-row items-center justify-center">
        <LogoMark size={30} color="#ffffff" />
        <Text className="text-white text-[22px] font-bold ml-2 tracking-wide">
          e-scooly
        </Text>
      </View>

      {/* Illustration */}
      <View className="items-center mt-2">
        <Image
          source={require('@/assets/images/login.webp')}
          style={{ width: 250, height: 209 }}
          resizeMode="contain"
          accessibilityLabel={t('login.welcome')}
        />
      </View>

      <Text className="text-white text-[22px] font-bold text-center mt-1">
        {t('login.welcome')}
      </Text>
    </View>
  );
}

export default LoginHero;
