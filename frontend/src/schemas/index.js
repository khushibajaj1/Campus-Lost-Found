import { z } from 'zod';
import { CATEGORIES } from '../constants';

export const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number');

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email').pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Enter your password'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().min(1, 'Enter your college email').pipe(z.email('Enter a valid email address')),
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().max(20, 'Too long').optional(),
  department: z.string().trim().max(80).optional(),
  year: z.string().trim().max(20).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordRule,
    confirmPassword: z.string().min(1, 'Confirm the new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export const itemSchema = z.object({
  title: z.string().trim().min(3, 'Give the item a short name (3+ characters)').max(100),
  category: z.enum(CATEGORIES.map((c) => c.value), { message: 'Choose a category' }),
  description: z.string().trim().min(10, 'Add a few more details (10+ characters)').max(2000),
  eventDate: z.string().min(1, 'Pick a date').refine((d) => new Date(d) <= new Date(), 'Date cannot be in the future'),
  location: z.string().trim().min(2, 'Where was it?').max(120),
  additionalDetails: z.string().trim().max(1000).optional(),
  handoverLocation: z.string().trim().max(120).optional(),
  contactNote: z.string().trim().max(200).optional(),
});

export const claimSchema = z.object({
  message: z.string().trim().min(10, 'Tell the owner a bit more (10+ characters)').max(1000),
  verificationDetails: z.string().trim().max(1000).optional(),
});
