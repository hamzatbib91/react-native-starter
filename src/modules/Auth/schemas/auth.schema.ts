import { z } from 'zod';
import { t } from 'i18next';

export const forgotPasswordSchema = z.object({
  email: z.string().email({ message: t('login.error.emailInvalid') }),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8),
    password_confirmation: z.string().min(8),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords do not match',
  });

export const updatePasswordSchema = z
  .object({
    old_password: z.string().min(1),
    password: z.string().min(8).max(100),
    password_confirmation: z.string().min(1),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords do not match',
  });
