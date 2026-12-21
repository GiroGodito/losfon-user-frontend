// src/pages/VerifyEmailPage.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();
  const hasRequested = useRef(false);

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    if (hasRequested.current) return;
    hasRequested.current = true;

    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }

    const runVerification = async () => {
      try {
        await verifyEmail(token);
        setStatus('success');
        setMessage('Your email has been verified! Redirecting to your dashboard...');
        setTimeout(() => navigate('/dashboard', { replace: true }), 1200);
      } catch (err: any) {
        setStatus('error');
        setMessage(err?.message || 'This verification link is invalid or has expired.');
      }
    };

    runVerification();
  }, [searchParams, verifyEmail, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4">
      <div className="w-full max-w-md">
        <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-800 p-8 text-center">
          <div className="w-16 h-16 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <span className="text-green-400 font-bold text-2xl">LF</span>
          </div>

          {status === 'verifying' && (
            <>
              <div className="w-10 h-10 border-4 border-green-500/30 border-t-green-400 rounded-full animate-spin mx-auto mb-5" />
              <h2 className="text-lg font-semibold text-white mb-2.5">Verifying Email</h2>
              <p className="text-gray-400 text-sm leading-relaxed">{message}</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircleIcon className="w-12 h-12 text-green-400 mx-auto mb-5" />
              <h2 className="text-lg font-semibold text-white mb-2.5">Email Verified</h2>
              <p className="text-gray-400 text-sm leading-relaxed">{message}</p>
            </>
          )}

          {status === 'error' && (
            <>
              <ExclamationCircleIcon className="w-12 h-12 text-red-400 mx-auto mb-5" />
              <h2 className="text-lg font-semibold text-white mb-2.5">Verification Failed</h2>
              <p className="text-gray-400 text-sm mb-7 leading-relaxed">{message}</p>
              <Link
                to="/login"
                className="inline-block w-full py-3 px-4 rounded-xl bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30 transition-colors text-sm font-semibold"
              >
                Go to Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;