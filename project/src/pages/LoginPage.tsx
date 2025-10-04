import React, { useState } from 'react';
import { GoogleAuth } from '../components/Auth/GoogleAuth';
import { useAuth } from '../contexts/AuthContext';
import { User } from '../types';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [error, setError] = useState<string>('');

  const handleAuthSuccess = (user: User) => {
    login(user);
  };

  const handleAuthError = (errorMessage: string) => {
    setError(errorMessage);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">SkillSwap</h1>
          <p className="text-gray-600 mb-8">Connect, Learn, and Exchange Skills</p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Welcome to SkillSwap
            </h2>
            <p className="text-gray-600">
              Sign in to start exchanging skills with the community
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <GoogleAuth
            onAuthSuccess={handleAuthSuccess}
            onAuthError={handleAuthError}
          />

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              By signing in, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-blue-600 text-2xl mb-2">🔍</div>
            <h3 className="font-semibold text-gray-900">Discover</h3>
            <p className="text-sm text-gray-600">Find skills you want to learn</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-green-600 text-2xl mb-2">🤝</div>
            <h3 className="font-semibold text-gray-900">Connect</h3>
            <p className="text-sm text-gray-600">Match with skill exchange partners</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-purple-600 text-2xl mb-2">📈</div>
            <h3 className="font-semibold text-gray-900">Grow</h3>
            <p className="text-sm text-gray-600">Build your reputation and skills</p>
          </div>
        </div>
      </div>
    </div>
  );
};
