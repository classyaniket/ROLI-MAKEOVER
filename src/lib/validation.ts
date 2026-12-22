import { z } from 'zod';

const consentTrue = z.literal(true, {
  errorMap: () => ({ message: 'You must consent before submitting.' }),
});

export const bookingFormSchema = z.object({
  customerName: z.string().trim().min(1, 'Please enter your name.').max(100, 'Name is too long.'),
  customerPhone: z
    .string()
    .trim()
    .min(1, 'Please enter your phone number.')
    .max(20, 'Phone number is too long.'),
  serviceId: z.string().uuid().optional().or(z.literal('')),
  preferredAt: z
    .string()
    .trim()
    .max(80, 'Preferred date/time is too long.')
    .optional()
    .or(z.literal('')),
  message: z.string().trim().max(1000, 'Note is too long.').optional().or(z.literal('')),
  consent: consentTrue,
  /** Honeypot — must stay empty. Bots that fill it are silently dropped. */
  website: z.string().max(0).optional().or(z.literal('')),
});

export type BookingFormInput = z.infer<typeof bookingFormSchema>;

export const reviewFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Please enter a display name.')
    .max(60, 'Display name is too long.'),
  rating: z.coerce
    .number()
    .int('Please choose a star rating.')
    .min(1, 'Please choose a star rating.')
    .max(5, 'Rating must be between 1 and 5.'),
  feedback: z
    .string()
    .trim()
    .min(1, 'Please write your feedback.')
    .max(2000, 'Feedback is too long.'),
  serviceName: z.string().trim().max(120, 'Service name is too long.').optional().or(z.literal('')),
  consent: consentTrue,
  website: z.string().max(0).optional().or(z.literal('')),
});

export type ReviewFormInput = z.infer<typeof reviewFormSchema>;

// ── Email + password authentication ──────────────────────────────────────────
// Phone/OTP auth schemas were removed with the phone sign-in flow. A booking
// still collects a contact phone number (customerPhone above) — that is
// salon contact data, never an identity credential.

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .max(254, 'That email address is too long.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Please enter your password.').max(128, 'Password is too long.'),
});
export type LoginFormInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Please enter your full name.')
      .max(100, 'Name is too long.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
export type RegisterFormInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordFormInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });
export type ResetPasswordFormInput = z.infer<typeof resetPasswordSchema>;

/** What the reset page sends: the new password plus the emailed link's tokens. */
export const resetPasswordRequestSchema = z.object({
  password: passwordSchema,
  accessToken: z.string().min(1).max(8192),
  refreshToken: z.string().min(1).max(1024),
});

/** Formats the first Zod error into a single human-readable message. */
export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Please check the form and try again.';
}
