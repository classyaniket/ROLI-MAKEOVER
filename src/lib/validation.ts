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

export const customerSignInSchema = z.object({
  phone: z.string().trim().min(1, 'Enter your phone number.'),
});

export const otpVerifySchema = z.object({
  phone: z.string().trim().min(1, 'Enter your phone number.'),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code.'),
});

/** Formats the first Zod error into a single human-readable message. */
export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Please check the form and try again.';
}
