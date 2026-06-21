const { z } = require('zod');

// Validation regular expressions
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const AADHAAR_REGEX = /^\d{12}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const createUserSchema = z.object({
  name: z.string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters'),
  email: z.string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address'),
  primaryMobile: z.string({ required_error: 'Primary mobile is required' })
    .trim()
    .regex(MOBILE_REGEX, 'Primary mobile must be a valid 10-digit number starting with 6-9'),
  secondaryMobile: z.string().trim().regex(MOBILE_REGEX, 'Secondary mobile must be a valid 10-digit number starting with 6-9').optional().or(z.literal('')),
  Aadhaar: z.string({ required_error: 'Aadhaar is required' })
    .trim()
    .regex(AADHAAR_REGEX, 'Aadhaar must be a valid 12-digit numeric code'),
  PAN: z.string({ required_error: 'PAN is required' })
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX, 'PAN must be a valid 10-character code (e.g. ABCDE1234F)'),
  DateOfBirth: z.string({ required_error: 'Date of birth is required' })
    .transform((val) => new Date(val))
    .refine((date) => !isNaN(date.getTime()) && date < new Date(), 'Date of birth must be a valid date in the past'),
  placeOfBirth: z.string({ required_error: 'Place of birth is required' })
    .trim()
    .min(2, 'Place of birth must be at least 2 characters'),
  currentAddress: z.string({ required_error: 'Current address is required' })
    .trim()
    .min(5, 'Current address must be at least 5 characters'),
  permanentAddress: z.string({ required_error: 'Permanent address is required' })
    .trim()
    .min(5, 'Permanent address must be at least 5 characters'),
  status: z.enum(['active', 'inactive', 'suspended']).optional()
});

const updateUserSchema = createUserSchema.partial();

const registerAdminSchema = z.object({
  username: z.string({ required_error: 'Username is required' })
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must not exceed 50 characters'),
  password: z.string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
});

const loginAdminSchema = z.object({
  username: z.string({ required_error: 'Username is required' }).trim(),
  password: z.string({ required_error: 'Password is required' })
});

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }));
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  req.body = result.data; // Set validated/transformed data on req.body
  next();
};

module.exports = {
  validate,
  createUserSchema,
  updateUserSchema,
  registerAdminSchema,
  loginAdminSchema
};

