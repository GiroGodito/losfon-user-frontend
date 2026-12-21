import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { userAuthApi } from '../../api/auth';
import { Button } from '../common/Button';
import { useToast } from '../../hooks/useToast';
import { EnvelopeIcon, ArrowLeftIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export const ForgotPasswordForm = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      showToast('Please enter your email address', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await userAuthApi.forgotPassword({ email: email.trim() });
      setIsSubmitted(true);
      showToast(res.message || 'Check your email for a reset link.', 'success');
    } catch (error: any) {
      const message =
        error?.response?.data?.message || 'Unable to process request. Please try again.';
      showToast(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4">
      <div className="w-full max-w-md">
        <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-800 p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-500/10 backdrop-blur-sm border border-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-green-400 font-bold text-2xl">LF</span>
            </div>
            {/* <h2 className="text-xl font-semibold text-white">Forgot password</h2> */}
            <p className="text-gray-400 text-sm mt-1">
              Enter your email and we&apos;ll send you a reset link
            </p>
          </div>

          {isSubmitted ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <CheckCircleIcon className="h-12 w-12 text-green-400" />
              </div>
              <p className="text-sm text-gray-300">
                If an account exists for <span className="font-medium text-white">{email}</span>,
                a password reset link has been sent. Please check your inbox and spam folder.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-green-400 hover:text-white transition-colors hover:underline underline-offset-2"
              >
                <ArrowLeftIcon className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          ) : (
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
                  className="w-full pl-10 pr-4 py-3 bg-gray-800/30 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all duration-200"
                />
              </div>

              <Button
                type="submit"
                variant="glass-green"
                fullWidth
                isLoading={isLoading}
                className="py-3.5 text-sm font-semibold rounded-xl"
              >
                Send Reset Link
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white hover:underline underline-offset-2 transition-colors"
                >
                  <ArrowLeftIcon className="w-4 h-4" />
                  Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;