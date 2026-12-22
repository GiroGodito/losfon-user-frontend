import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { useToast } from '../../hooks/useToast';
import { RateLimitBanner } from '../common/RateLimitBanner';
import { TermsModal } from './TermsModal';
import { PrivacyModal } from './PrivacyModal';
import { userAuthApi } from '../../api/auth';
import {
  EnvelopeIcon,
  UserIcon,
  PhoneIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckIcon,
  XMarkIcon,
  ExclamationCircleIcon,
  HomeIcon,
} from '@heroicons/react/24/outline';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
interface FormData {
  email: string;
  fullName: string;
  contactNumber: string;
  password: string;
  confirmPassword: string;
}

type FieldName = keyof FormData;

interface FieldErrors {
  email?: string;
  fullName?: string;
  contactNumber?: string;
  password?: string;
  confirmPassword?: string;
}

const initialFormData: FormData = {
  email: '',
  fullName: '',
  contactNumber: '',
  password: '',
  confirmPassword: '',
};

// ─────────────────────────────────────────────────────────────
// Validators (pure functions, per-field)
// ─────────────────────────────────────────────────────────────
const validators: Record<FieldName, (value: string, formData: FormData) => string | undefined> = {
  fullName: (value) => {
    if (!value.trim()) return 'Full name is required.';
    if (value.trim().length < 2) return 'Full name must be at least 2 characters.';
    return undefined;
  },
  email: (value) => {
    if (!value.trim()) return 'Email address is required.';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Please enter a valid email address.';
    return undefined;
  },
  contactNumber: (value) => {
  if (!value.trim()) return 'Contact number is required.';
  if (!/^\d+$/.test(value)) return 'Phone number must contain numbers only.';
  if (value.length < 11) return 'Phone number must be 11 digits.';
  if (value.length > 11) return 'Phone number must be 11 digits.';
  return undefined;
},
  password: (value) => {
    if (!value) return 'Password is required.';
    if (value.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter.';
    if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter.';
    if (!/[0-9]/.test(value)) return 'Password must contain at least one number.';
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) return 'Password must contain at least one special character.';
    return undefined;
  },
  // ⚠️ Note: we keep this validator for the "required" and "submit-time" checks,
  // but we do NOT render its message under the field — the inline
  // "Passwords match / do not match" indicator handles the UI.
  confirmPassword: (value, formData) => {
    if (!value) return 'Please confirm your password.';
    if (value !== formData.password) return 'Passwords do not match.';
    return undefined;
  },
};

export const RegisterForm = () => {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<Record<FieldName, boolean>>({
    email: false,
    fullName: false,
    contactNumber: false,
    password: false,
    confirmPassword: false,
  });
  // Track which field currently has focus so the password checklist
  // and confirm-password match indicator show immediately on focus.
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  

  const [isLoading, setIsLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [isResending, setIsResending] = useState(false);


  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const {
    register,
    isRegisterRateLimited: isRateLimited,
    registerRateLimitCountdown: rateLimitCountdown,
    resetRateLimit,
  } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // ─────────────────────────────────────────────────────────
  // Password requirement checks (for the checklist UI)
  // ─────────────────────────────────────────────────────────
  const passwordChecks = {
    length: formData.password.length >= 8,
    uppercase: /[A-Z]/.test(formData.password),
    lowercase: /[a-z]/.test(formData.password),
    number: /[0-9]/.test(formData.password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password),
  };

  const isPasswordValid = Object.values(passwordChecks).every(Boolean);
  const doPasswordsMatch =
    formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;

  // A field is "active" (should show feedback) if it's been touched
  // OR is currently focused.
  const isFieldActive = useCallback(
    (name: FieldName) => touchedFields[name] || focusedField === name,
    [touchedFields, focusedField]
  );

  // ─────────────────────────────────────────────────────────
  // Validate a single field and update its error state
  // ─────────────────────────────────────────────────────────
  const validateField = useCallback((name: FieldName, data: FormData): string | undefined => {
    const error = validators[name](data[name], data);
    setFieldErrors((prev) => ({ ...prev, [name]: error }));
    return error;
  }, []);

  // Re-validate on change for active fields
  useEffect(() => {
    (Object.keys(touchedFields) as FieldName[]).forEach((field) => {
      if (isFieldActive(field)) {
        validateField(field, formData);
      }
    });
  }, [formData, touchedFields, focusedField, isFieldActive, validateField]);

  // ─────────────────────────────────────────────────────────
  // Handlers
  // ─────────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const name = e.target.name as FieldName;
    setFocusedField(name);
    validateField(name, formData);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const name = e.target.name as FieldName;
    setFocusedField((current) => (current === name ? null : current));
    setTouchedFields((prev) => ({ ...prev, [name]: true }));
    validateField(name, formData);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isRateLimited) {
      showToast(`Please wait ${rateLimitCountdown} seconds before trying again.`, 'error');
      return;
    }

    // Mark all fields as touched
    const allTouched = (Object.keys(touchedFields) as FieldName[]).reduce(
      (acc, key) => ({ ...acc, [key]: true }),
      {} as Record<FieldName, boolean>
    );
    setTouchedFields(allTouched);

    // Validate all fields
    const newErrors: FieldErrors = {};
    let hasError = false;
    (Object.keys(validators) as FieldName[]).forEach((field) => {
      const err = validators[field](formData[field], formData);
      newErrors[field] = err;
      if (err) hasError = true;
    });
    setFieldErrors(newErrors);

    if (hasError) {
      showToast('Please fix the errors in the form before submitting.', 'error');
      return;
    }

    if (!acceptedTerms) {
      showToast('Please accept the Terms of Service and Privacy Policy.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await register(formData);
      setRegisteredEmail(formData.email.trim());
      setVerificationSent(true);
      // LAST WORKING IMPLEMENTATION
    // } catch (error: any) {
    //   console.error('❌ Registration error:', error);
    //   const backendMessage: string = (error?.message || '').toString();
    //   const lower = backendMessage.toLowerCase();

    //   const newBackendErrors: FieldErrors = {};
    //   let mapped = false;

    //   if (lower.includes('email')) {
    //     newBackendErrors.email = backendMessage || 'Please enter a valid email address.';
    //     mapped = true;
    //   }
    //   if (lower.includes('phone') || lower.includes('contact')) {
    //     newBackendErrors.contactNumber = backendMessage || 'Please enter a valid contact number.';
    //     mapped = true;
    //   }
    //   if (lower.includes('password')) {
    //     newBackendErrors.password = backendMessage || 'Please enter a valid password.';
    //     mapped = true;
    //   }
    //   if (lower.includes('name')) {
    //     newBackendErrors.fullName = backendMessage || 'Please enter a valid full name.';
    //     mapped = true;
    //   }

    //   if (mapped) {
    //     setFieldErrors((prev) => ({ ...prev, ...newBackendErrors }));
    //     showToast('Please fix the highlighted fields.', 'error');
    //   } else if (backendMessage && !lower.includes('validation errors occurred')) {
    //     showToast(backendMessage, 'error');
    //   } else {
    //     showToast('Registration failed. Please check your details and try again.', 'error');
    //   }
    // } finally {
    //   setIsLoading(false);
    // }

    } catch (error: any) {
  console.error('❌ Registration error:', error);

  // ✅ NEW: Pull the ASP.NET Core validation dictionary if present.
  //    Shape: { Password: ["Password is too common. ..."], Email: [...] }
  const validationDict: Record<string, string[]> | undefined = error?.errors;

  const newBackendErrors: FieldErrors = {};
  let mapped = false;

  if (validationDict && typeof validationDict === 'object') {
    // Map each backend field name → the matching frontend field name
    const fieldMap: Record<string, FieldName> = {
      Email: 'email',
      FullName: 'fullName',
      ContactNumber: 'contactNumber',
      Password: 'password',
      ConfirmPassword: 'confirmPassword',
      // In case backend lower-cases them
      email: 'email',
      fullName: 'fullName',
      contactNumber: 'contactNumber',
      password: 'password',
      confirmPassword: 'confirmPassword',
    };

    Object.entries(validationDict).forEach(([backendField, messages]) => {
      const frontendField = fieldMap[backendField];
      if (frontendField && messages && messages.length > 0) {
        // Use the first message from the backend (most specific)
        newBackendErrors[frontendField] = messages[0];
        mapped = true;
      }
    });
  }

  // Fallback: if there's no structured dict (e.g., BusinessRuleException),
  // do the old keyword-sniff on the message.
  if (!mapped) {
    const backendMessage: string = (error?.message || '').toString();
    const lower = backendMessage.toLowerCase();

    if (lower.includes('password')) {
      newBackendErrors.password = backendMessage || 'Please enter a valid password.';
      mapped = true;
    }
    if (lower.includes('email')) {
      newBackendErrors.email = backendMessage || 'Please enter a valid email address.';
      mapped = true;
    }
    if (lower.includes('phone') || lower.includes('contact')) {
      newBackendErrors.contactNumber = backendMessage || 'Please enter a valid contact number.';
      mapped = true;
    }
    if (lower.includes('name')) {
      newBackendErrors.fullName = backendMessage || 'Please enter a valid full name.';
      mapped = true;
    }
  }

  // Apply and decide on the toast
  if (mapped) {
    setFieldErrors((prev) => ({ ...prev, ...newBackendErrors }));

    // ✅ NEW: If the backend flagged the password, force it into a "touched" state
    //    so the red border + inline error render immediately even if the user
    //    never blurred the field.
    if (newBackendErrors.password) {
      setTouchedFields((prev) => ({ ...prev, password: true }));
      setFocusedField('password');
    }
    // Same treatment for any other field the backend complained about
    (Object.keys(newBackendErrors) as FieldName[]).forEach((field) => {
      setTouchedFields((prev) => ({ ...prev, [field]: true }));
    });

    // // ✅ NEW: Show the specific password message in the toast too, so the user
    // //    sees it even if they scrolled past the field.
    // if (newBackendErrors.password) {
    //   showToast(newBackendErrors.password, 'error');
    // } else {
    //   showToast('Please fix the highlighted fields.', 'error');
    // }

        // ✅ NEW: Show the specific backend message for any field that was
    //    flagged, so the user sees exactly what went wrong (e.g. "Email
    //    is already registered") instead of a generic prompt.
    const firstMessage = Object.values(newBackendErrors).find(
      (msg): msg is string => typeof msg === 'string' && msg.length > 0
    );
    // showToast(firstMessage || 'Please fix the highlighted fields.', 'error');
  } else {
    const backendMessage: string = (error?.message || '').toString();
    const lower = backendMessage.toLowerCase();

    if (backendMessage && !lower.includes('validation errors occurred')) {
      showToast(backendMessage, 'error');
    } else {
      showToast('Registration failed. Please check your details and try again.', 'error');
    }
  }
} finally {
  setIsLoading(false);
}
  };

  // ─────────────────────────────────────────────────────────
  // Helpers for styling
  // ─────────────────────────────────────────────────────────
  // const getFieldBorderClasses = (name: FieldName) => {
  //   const base = 'border';
  //   const error = fieldErrors[name];
  //   const active = isFieldActive(name);

  //   if (!active) return `${base} border-gray-700 focus:ring-2 focus:ring-green-500/50`;
  //   if (error) return `${base} border-red-500/60 focus:ring-2 focus:ring-red-500/50`;
  //   return `${base} border-green-500/50 focus:ring-2 focus:ring-green-500/50`;
  // };

  const getFieldBorderClasses = (name: FieldName) => {
  const base = 'border';
  const error = fieldErrors[name];
  const active = isFieldActive(name);
  const hasValue = formData[name].length > 0;

  if (!active) return `${base} border-gray-700 focus:ring-2 focus:ring-green-500/50`;

  // ✅ Password gets a yellow "in progress" state
  if (name === 'password') {
    if (isPasswordValid) return `${base} border-green-500/50 focus:ring-2 focus:ring-green-500/50`;
    if (hasValue) return `${base} border-yellow-500/60 focus:ring-2 focus:ring-yellow-500/50`;
    return `${base} border-red-500/60 focus:ring-2 focus:ring-red-500/50`;
  }

  if (error) return `${base} border-red-500/60 focus:ring-2 focus:ring-red-500/50`;
  return `${base} border-green-500/50 focus:ring-2 focus:ring-green-500/50`;
};

  // const getIconColor = (name: FieldName, defaultColor = 'text-green-400') => {
  //   const error = fieldErrors[name];
  //   const active = isFieldActive(name);
  //   if (!active) return defaultColor;
  //   if (error) return 'text-red-400';
  //   return defaultColor;
  // };

  const getIconColor = (name: FieldName, defaultColor = 'text-green-400') => {
  const error = fieldErrors[name];
  const active = isFieldActive(name);
  const hasValue = formData[name].length > 0;

  // ✅ Password lock icon follows the same yellow/green/red scheme
  if (name === 'password') {
    if (isPasswordValid) return defaultColor;
    if (hasValue) return 'text-yellow-400';
    if (error && active) return 'text-red-400';
    return defaultColor;
  }

  if (!active) return defaultColor;
  if (error) return 'text-red-400';
  return defaultColor;
};

  const renderFieldError = (name: FieldName) => {
    const error = fieldErrors[name];
    if (!isFieldActive(name) || !error) return null;
    return (
      <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
        <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
        {error}
      </p>
    );
  };

  const renderPasswordCheck = (label: string, met: boolean) => (
    <li
      className={`flex items-center gap-2 text-xs transition-colors duration-200 ${
        met ? 'text-green-400' : 'text-gray-500'
      }`}
    >
      {met ? (
        <CheckIcon className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
      ) : (
        <XMarkIcon className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
      )}
      <span>{label}</span>
    </li>
  );

  const isSubmitDisabled =
    isRateLimited ||
    !isPasswordValid ||
    !doPasswordsMatch ||
    Object.values(fieldErrors).some((e) => !!e);

  const handleResendVerification = async () => {
    if (!registeredEmail) return;
    setIsResending(true);
    try {
      const res = await userAuthApi.resendVerification({ email: registeredEmail });
      showToast(res.message || 'Verification email sent!', 'success');
    } catch (error: any) {
      showToast(error?.message || 'Could not resend verification email.', 'error');
    } finally {
      setIsResending(false);
    }
  };

  if (verificationSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4">
        <div className="w-full max-w-md">
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-800 p-8 text-center">
            <div className="w-16 h-16 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <EnvelopeIcon className="w-8 h-8 text-green-400" />
            </div>

            <h2 className="text-lg font-semibold text-white mb-3">Check your email</h2>
            <p className="text-gray-400 text-sm mb-7 leading-relaxed">
              We sent a verification link to your email address. Click the link to verify your
              account and go straight to your dashboard.
            </p>

            <div className="space-y-3.5">
              <Button
                type="button"
                variant="glass-green"
                fullWidth
                isLoading={isResending}
                onClick={handleResendVerification}
                className="py-3 text-sm font-semibold rounded-xl"
              >
                Resend Verification Email
              </Button>

              <Link
                to="/login"
                className="block w-full py-3 px-4 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 transition-colors text-sm font-medium"
              >
                Back to Sign In
              </Link>
            </div>

            <p className="text-xs text-gray-500 mt-6 leading-relaxed">
              Didn&apos;t see it? Check your spam or promotions folder.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4">
      <div className="w-full max-w-md">
        <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-800 p-8">
          <div className="text-center mb-6">
            <div
              className="
              w-16 h-16
              bg-green-500/10 backdrop-blur-sm
              border border-green-500/20
              rounded-2xl
              flex items-center justify-center
              mx-auto
              shadow-sm shadow-green-500/5
              transition-all duration-300
              hover:bg-green-500/20
              hover:border-green-500/30
              hover:shadow-green-500/20
              hover:scale-[1.02]
              mb-4
            "
            >
              <span className="text-green-400 font-bold text-2xl transition-colors">LF</span>
            </div>
            <p className="text-gray-400 text-sm mt-1">
              Create an account to report and track your items
            </p>
          </div>

          <RateLimitBanner
            isRateLimited={isRateLimited}
            countdown={rateLimitCountdown}
            resourceType="registration"
            // onDismiss={resetRateLimit}
            className="mb-4"
          />

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* ───────────── Full Name ───────────── */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className={`h-5 w-5 transition-colors duration-200 ${getIconColor('fullName')}`} />
                </div>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Full Name (e.g., Godito, Lito Arthon R.)"
                  value={formData.fullName}
                  onChange={handleChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  required
                  disabled={isRateLimited}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-800/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-transparent disabled:opacity-50 transition-all duration-200 ${getFieldBorderClasses(
                    'fullName'
                  )}`}
                />
              </div>
              {renderFieldError('fullName')}
            </div>

            {/* ───────────── Email ───────────── */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <EnvelopeIcon className={`h-5 w-5 transition-colors duration-200 ${getIconColor('email')}`} />
                </div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  required
                  disabled={isRateLimited}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-800/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-transparent disabled:opacity-50 transition-all duration-200 ${getFieldBorderClasses(
                    'email'
                  )}`}
                />
              </div>
              {renderFieldError('email')}
            </div>

            {/* ───────────── Contact Number ───────────── */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <PhoneIcon
                    className={`h-5 w-5 transition-colors duration-200 ${getIconColor('contactNumber')}`}
                  />
                </div>
                <input
                  type="tel"
                  name="contactNumber"
                  placeholder="Contact Number (e.g., 09123456789)"
                  value={formData.contactNumber}
                  onChange={handleChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  required
                  disabled={isRateLimited}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-800/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-transparent disabled:opacity-50 transition-all duration-200 ${getFieldBorderClasses(
                    'contactNumber'
                  )}`}
                />
              </div>
              {renderFieldError('contactNumber')}
            </div>

            {/* ───────────── Password ───────────── */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon
                    className={`h-5 w-5 transition-colors duration-200 ${getIconColor('password')}`}
                  />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  required
                  disabled={isRateLimited}
                  className={`w-full pl-10 pr-12 py-3 bg-gray-800/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-transparent disabled:opacity-50 transition-all duration-200 ${getFieldBorderClasses(
                    'password'
                  )}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-green-400 transition-colors"
                >
                  {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>

              {/* Password requirements checklist — shows the moment the field is focused */}
              {isFieldActive('password') && (
                <div className="mt-2 p-3 bg-gray-800/30 rounded-xl border border-gray-700/50 space-y-1">
                  <p className="text-xs text-gray-400 font-medium mb-1">Password must contain:</p>
                  <ul className="space-y-0.5">
                    {renderPasswordCheck('At least 8 characters', passwordChecks.length)}
                    {renderPasswordCheck('One uppercase letter', passwordChecks.uppercase)}
                    {renderPasswordCheck('One lowercase letter', passwordChecks.lowercase)}
                    {renderPasswordCheck('One number', passwordChecks.number)}
                    {renderPasswordCheck('One special character', passwordChecks.special)}
                  </ul>
                  {/* {isPasswordValid && (
                    <p className="text-xs text-green-400 mt-1.5 flex items-center gap-1">
                      <CheckIcon className="w-3.5 h-3.5" />
                      Strong password! ✓
                    </p>
                  )} */}
                </div>
              )}
            
              {/* Show a backend password error (e.g. "Password is too common") as an
    extra line under the checklist. Safe because validators only produce
    complexity messages the checklist doesn't cover. */}
{/* {isFieldActive('password') &&
  fieldErrors.password &&
  !isPasswordValid && (
    <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
      <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
      {fieldErrors.password}
    </p>
  )} */}
              
            </div>

            {/* ───────────── Confirm Password ───────────── */}
            <div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon
                    className={`h-5 w-5 transition-colors duration-200 ${getIconColor('confirmPassword')}`}
                  />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  required
                  disabled={isRateLimited}
                  className={`w-full pl-10 pr-12 py-3 bg-gray-800/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-transparent disabled:opacity-50 transition-all duration-200 ${getFieldBorderClasses(
                    'confirmPassword'
                  )}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-green-400 transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>

              {/* ✅ Single source of truth for the confirm-password feedback.
                  We render the match/no-match indicator OR the "required" message,
                  but never both — and we no longer call renderFieldError for this field. */}
              {isFieldActive('confirmPassword') && formData.confirmPassword.length > 0 ? (
                <div className="mt-1.5">
                  {doPasswordsMatch ? (
                    <p className="text-xs text-green-400 flex items-center gap-1">
                      <CheckIcon className="w-3.5 h-3.5" />
                      Passwords match ✓
                    </p>
                  ) : (
                    <p className="text-xs text-red-400 flex items-center gap-1">
                      <ExclamationCircleIcon className="w-3.5 h-3.5" />
                      Passwords do not match
                    </p>
                  )}
                </div>
              ) : (
                // Fallback: only show the "required" error if the field is active
                // and empty AND it's been touched (so we don't nag on first focus).
                isFieldActive('confirmPassword') &&
                touchedFields.confirmPassword &&
                fieldErrors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                    <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                    {fieldErrors.confirmPassword}
                  </p>
                )
              )}
            </div>

            {/* ───────────── Terms & Privacy ───────────── */}
            <div className="flex items-start gap-3 pt-1">
              <button
                type="button"
                onClick={() => setAcceptedTerms(!acceptedTerms)}
                className={`
                  w-5 h-5 rounded-lg border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all
                  ${
                    acceptedTerms
                      ? 'bg-green-500 border-green-500 hover:bg-green-400'
                      : 'border-gray-600 hover:border-green-500/50'
                  }
                `}
              >
                {acceptedTerms && <CheckIcon className="w-3 h-3 text-white" />}
              </button>
              <div className="text-xs text-gray-400 leading-relaxed">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-green-400 hover:text-green-300 underline underline-offset-2 transition-colors font-medium"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="text-green-400 hover:text-green-300 underline underline-offset-2 transition-colors font-medium"
                >
                  Privacy Policy
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="glass-green"
              fullWidth
              isLoading={isLoading}
              disabled={isSubmitDisabled}
              className="py-3.5 text-sm font-semibold rounded-xl"
            >
              Create Account
            </Button>

            <div className="relative pt-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700/50"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-4 bg-gray-900/50 text-gray-500">or</span>
              </div>
            </div>

            <div className="text-center space-y-2">
              <p className="text-sm text-gray-400">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-medium text-green-400 hover:text-green-300 transition-colors hover:underline underline-offset-2"
                >
                  Sign in
                </Link>
              </p>
              <p className="text-xs text-gray-500">
                <Link
                  to="/"
                  className="hover:text-gray-300 transition-colors inline-flex items-center gap-1.5 group mt-5"
                >
                  <HomeIcon className="w-3 h-3 group-hover:scale-110 transition-transform" />
                  <span className="group-hover:underline underline-offset-2">Return to Homepage</span>
                </Link>
              </p>
            </div>
          </form>

          <div className="mt-6 flex items-center justify-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 bg-green-400 rounded-full"></span>
              Secure
            </span>
            <span className="w-px h-3 bg-gray-700"></span>
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 bg-green-400 rounded-full"></span>
              Encrypted
            </span>
            <span className="w-px h-3 bg-gray-700"></span>
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 bg-green-400 rounded-full"></span>
              Protected
            </span>
          </div>
        </div>
      </div>

      {/* Modals */}
      <TermsModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />
      <PrivacyModal isOpen={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
    </div>
  );
};

export default RegisterForm;
