import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { useToast } from '../../hooks/useToast';
import { RateLimitBanner } from '../common/RateLimitBanner';
import { userAuthApi } from '../../api/auth';
import { EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, HomeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

export const LoginForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  

  const [isLoading, setIsLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const {
    login,
    isLoginRateLimited: isRateLimited,
    loginRateLimitCountdown: rateLimitCountdown,
    resetRateLimit,
  } = useAuth();


  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🔐 Login form submitted for:', email);
    
    if (isRateLimited) {
      showToast(`Please wait ${rateLimitCountdown} seconds before trying again.`, 'error');
      return;
    }
    
    if (!email.trim()) {
      console.log('⚠️ Email is empty');
      showToast('Please enter your email address', 'error');
      return;
    }
    if (!password.trim()) {
      console.log('⚠️ Password is empty');
      showToast('Please enter your password', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      console.log('✅ Login successful, navigating to dashboard');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('❌ Login error in form:', error);
      const message = (error?.message || '').toString();
      if (error?.status === 403 || message.toLowerCase().includes('verify your email')) {
        setUnverifiedEmail(email.trim());
        setNeedsVerification(true);
        return;
      }
      // Other errors already handled in context
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setIsResending(true);
    try {
      const res = await userAuthApi.resendVerification({ email: unverifiedEmail });
      showToast(res.message || 'Verification email sent!', 'success');
    } catch (error: any) {
      showToast(error?.message || 'Could not resend verification email.', 'error');
    } finally {
      setIsResending(false);
    }
  };

  if (needsVerification) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4">
        <div className="w-full max-w-md">
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-800 p-8 text-center">
            <div className="w-16 h-16 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <EnvelopeIcon className="w-8 h-8 text-green-400" />
            </div>

            <h2 className="text-lg font-semibold text-white mb-3">Verify your email</h2>
            <p className="text-gray-400 text-sm mb-7 leading-relaxed">
              Your account isn&apos;t verified yet. Click below to send a fresh verification link
              to <span className="text-gray-200">{unverifiedEmail}</span>.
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

              <button
                type="button"
                onClick={() => setNeedsVerification(false)}
                className="block w-full py-3 px-4 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 transition-colors text-sm font-medium"
              >
                Back to Sign In
              </button>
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
          {/* Back to Home - Top Left
          <div className="flex justify-start mb-4">
            <Link 
              to="/" 
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-all duration-200 group"
            >
              <HomeIcon className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Return to Homepage</span>
            </Link>
          </div> */}

          <div className="text-center mb-6">
            {/* ✅ GLASS GREEN LOGO */}
            <div className="
              w-16 h-16 
              bg-green-500/10 backdrop-blur-sm 
              border border-green-500/20 
              rounded-2xl 
              flex items-center justify-center 
              mx-auto
              shadow-sm
              shadow-green-500/5
              transition-all duration-300
              hover:bg-green-500/20
              hover:border-green-500/30
              hover:shadow-green-500/20
              hover:scale-[1.02]
              mb-4
            ">
              <span className="text-green-400 font-bold text-2xl transition-colors">
                LF
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-1">Sign in to continue to your account</p>
          </div>

          <RateLimitBanner
            isRateLimited={isRateLimited}
            countdown={rateLimitCountdown}
            resourceType="login"
            // onDismiss={resetRateLimit}
            className="mb-4"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <EnvelopeIcon className="h-5 w-5 text-green-400" />
              </div>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isRateLimited}
                className="w-full pl-10 pr-4 py-3 bg-gray-800/30 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all duration-200 disabled:opacity-50"
              />
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon className="h-5 w-5 text-green-400" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isRateLimited}
                className="w-full pl-10 pr-12 py-3 bg-gray-800/30 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all duration-200 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-green-400 transition-colors"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5" />
                ) : (
                  <EyeIcon className="h-5 w-5" />
                )}
              </button>
            </div>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-green-400 hover:text-green-300 transition-colors hover:underline underline-offset-2"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="glass-green"
              fullWidth
              isLoading={isLoading}
              disabled={isRateLimited}
              className="py-3.5 text-sm font-semibold rounded-xl"
            >
              Sign In
            </Button>

            {/* ✅ Professional footer with divider */}
            <div className="relative pt-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700/50"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-4 bg-gray-900/50 text-gray-500">or</span>
              </div>
            </div>

            <div className="text-center space-y-2 pt-1">
              <p className="text-sm text-gray-400">
                Don't have an account?{' '}
                <Link 
                  to="/register" 
                  className="font-medium text-green-400 hover:text-green-300 transition-colors hover:underline underline-offset-2"
                >
                  Create one now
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
    </div>
  );
};

export default LoginForm;