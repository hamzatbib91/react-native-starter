import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { forgotPasswordSchema } from '../schemas/auth.schema';
import { useForgotPassword } from '../hooks/use-forgot-password';
import { showToast } from '@/shared/lib/toast';

const VIOLET = '#7C3AED';
const VIOLET_LIGHT_BG = '#F5F3FF';
const INK = '#18181B';
const MUTED = '#71717a';
const ERROR = '#dc2626';

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const mutation = useForgotPassword();
  const navigation = useNavigation();
  const [focused, setFocused] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = (data: ForgotPasswordValues) => {
    mutation.mutate(data.email, {
      onSuccess: () => showToast.success(t('forgotPassword.title'), t('forgotPassword.success')),
      onError: (error) => showToast.error(t('forgotPassword.title'), (error as { message?: string }).message || t('login.error.generic')),
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
      style={{ backgroundColor: '#ffffff' }}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, padding: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="mt-10 mb-8 self-start">
          <ArrowLeft size={24} color={INK} />
        </Pressable>

        <View
          className="items-center justify-center self-center mb-6"
          style={{
            width: 72,
            height: 72,
            borderRadius: 24,
            backgroundColor: VIOLET_LIGHT_BG,
          }}
        >
          <KeyRound size={32} color={VIOLET} />
        </View>

        <Text className="text-2xl font-bold text-center mb-2" style={{ color: INK }}>
          {t('forgotPassword.title')}
        </Text>
        <Text className="text-[15px] text-center mb-8 px-4" style={{ color: MUTED }}>
          {t('forgotPassword.subtitle')}
        </Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <View className="mb-6">
              <View
                className="flex-row items-center rounded-2xl px-4"
                style={{
                  backgroundColor: VIOLET_LIGHT_BG,
                  height: 56,
                  borderWidth: 1.5,
                  borderColor: errors.email ? ERROR : focused ? VIOLET : 'transparent',
                }}
              >
                <Mail size={18} color={VIOLET} />
                <TextInput
                  className="flex-1 ml-3 text-[15px]"
                  style={{ color: INK }}
                  placeholder={t('login.emailPlaceholder')}
                  placeholderTextColor="#a1a1aa"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onFocus={() => setFocused(true)}
                  onBlur={() => {
                    setFocused(false);
                    onBlur();
                  }}
                />
              </View>
              {errors.email ? (
                <Text className="text-xs mt-1.5 ml-1" style={{ color: ERROR }}>
                  {errors.email.message}
                </Text>
              ) : null}
            </View>
          )}
        />

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={mutation.isPending}
          className="rounded-2xl items-center justify-center"
          style={{
            height: 56,
            backgroundColor: mutation.isPending ? '#A78BFA' : VIOLET,
            shadowColor: VIOLET,
            shadowOpacity: 0.35,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 5,
          }}
        >
          {mutation.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-white text-[16px] font-bold">{t('forgotPassword.submit')}</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default ForgotPasswordScreen;
