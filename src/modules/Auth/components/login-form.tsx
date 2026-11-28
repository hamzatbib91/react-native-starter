import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react-native';
import { loginSchema, LoginFormValues } from '../schemas/login.schema';
import { useTranslation } from 'react-i18next';
import { showToast } from '@/shared/lib/toast';
import { useLogin } from '../hooks/use-login';
import { useNavigation } from '@react-navigation/native';
import { AuthStackScreenProps } from '@/shared/types/navigation.type';
import { LoginHero } from './login-hero';

const VIOLET = '#7C3AED';
const VIOLET_LIGHT_BG = '#F5F3FF';
const INK = '#18181B';
const MUTED = '#71717a';
const ERROR = '#dc2626';

interface FormInputProps {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur: () => void;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  right?: React.ReactNode;
}

/** Rounded violet-tinted input with a leading icon and focus ring. */
function FormInput({ icon, placeholder, value, onChangeText, onBlur, error, secureTextEntry, keyboardType, right }: FormInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="mb-4">
      <View
        className="flex-row items-center rounded-2xl px-4"
        style={{
          backgroundColor: VIOLET_LIGHT_BG,
          height: 56,
          borderWidth: 1.5,
          borderColor: error ? ERROR : focused ? VIOLET : 'transparent',
        }}
      >
        {icon}
        <TextInput
          className="flex-1 ml-3 text-[15px]"
          style={{ color: INK }}
          placeholder={placeholder}
          placeholderTextColor="#a1a1aa"
          value={value}
          onChangeText={onChangeText}
          onBlur={() => {
            setFocused(false);
            onBlur();
          }}
          onFocus={() => setFocused(true)}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
        />
        {right}
      </View>
      {error ? (
        <Text className="text-xs mt-1.5 ml-1" style={{ color: ERROR }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useTranslation();
  const loginMutation = useLogin();
  const navigation = useNavigation<AuthStackScreenProps<'Login'>['navigation']>();

  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema) as never,
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    loginMutation.mutate(
      { email: data.email, password: data.password },
      {
        onSuccess: () => showToast.success(t('login.signIn'), t('login.success')),
        onError: (error) => {
          const apiError = error as { status?: number; errors?: Record<string, string | string[]>; message?: string; retry_after?: number };
          if (apiError.status === 422 && apiError.errors) {
            Object.entries(apiError.errors).forEach(([field, messages]) => {
              setError(field as keyof LoginFormValues, {
                type: 'manual',
                message: Array.isArray(messages) ? messages[0] : String(messages),
              });
            });
            return;
          }
          if (apiError.status === 429) {
            showToast.error(t('login.signIn'), apiError.retry_after ? `${t('login.error.generic')} (${apiError.retry_after}s)` : t('login.error.generic'));
            return;
          }
          showToast.error(t('login.signIn'), apiError.message || t('login.error.generic'));
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
      style={{ backgroundColor: '#ffffff' }}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <LoginHero />

        {/* Form card overlapping the hero */}
        <View
          className="mx-5 px-6 pt-7 pb-8 rounded-3xl"
          style={{
            backgroundColor: '#ffffff',
            marginTop: -52,
            shadowColor: '#2E1065',
            shadowOpacity: 0.12,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 8 },
            elevation: 6,
          }}
        >
          <Text className="text-xl font-bold mb-1" style={{ color: INK }}>
            {t('login.title')}
          </Text>
          <Text className="text-sm mb-4" style={{ color: MUTED }}>
            {t('login.tagline')}
          </Text>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: VIOLET, marginBottom: 20 }} />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormInput
                icon={<Mail size={18} color={VIOLET} />}
                placeholder={t('login.emailPlaceholder')}
                keyboardType="email-address"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormInput
                icon={<Lock size={18} color={VIOLET} />}
                placeholder={t('login.passwordPlaceholder')}
                secureTextEntry={!showPassword}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.password?.message}
                right={
                  <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                    {showPassword ? <EyeOff size={18} color={MUTED} /> : <Eye size={18} color={MUTED} />}
                  </Pressable>
                }
              />
            )}
          />

          <Pressable
            onPress={() => navigation.navigate('ForgotPassword')}
            className="self-end mb-6"
            hitSlop={8}
          >
            <Text className="text-sm font-semibold" style={{ color: VIOLET }}>
              {t('login.forgotPassword')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleSubmit(onSubmit)}
            disabled={loginMutation.isPending}
            className="rounded-2xl items-center justify-center flex-row"
            style={{
              height: 56,
              backgroundColor: loginMutation.isPending ? '#A78BFA' : VIOLET,
              shadowColor: VIOLET,
              shadowOpacity: 0.35,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 6 },
              elevation: 5,
            }}
          >
            {loginMutation.isPending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-white text-[16px] font-bold">{t('login.signIn')}</Text>
            )}
          </Pressable>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
