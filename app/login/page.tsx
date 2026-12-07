
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

export default function LoginPage() {
  const { showToast } = useToast();
  const router = useRouter();

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      // Redirect to  backend Google OAuth endpoint.
      // The backend will handle account creation and login.
      window.location.href =
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/google`;
    } catch {
      setError("Unable to connect to Google. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-10 pb-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center">
              <img
                src="/logo.jpg"
                alt="Black Frog Labs logo"
                className="w-full h-full object-cover"
              />
            </div>
          </Link>

          <h1 className="font-display text-3xl font-medium mb-2">
            Welcome back
          </h1>

          <p className="text-gray-500 text-sm">
            Log in to track orders and check out faster.
          </p>
        </div>

        <div className="space-y-5 border border-gray-200 rounded-none p-6 md:p-8">

          {error && (
            <div className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-none px-4 py-2.5">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-3 bg-black text-white font-medium py-3.5 rounded-none hover:bg-gray-800 transition-colors disabled:opacity-60"
          >
            {isSubmitting ? (
              "Connecting to Google..."
            ) : (
              <>
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.65 5.94c4.47-4.13 7.11-10.2 7.11-17.59Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.87-5.78l-7.65-5.94c-2.13 1.43-4.86 2.27-8.22 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                  />
                </svg>

                Continue with Google
              </>
            )}
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400">SECURE SIGN IN</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <p className="text-center text-sm text-gray-500 leading-relaxed">
            Sign in securely using your Google account.
            If you're new here, your account will be created automatically.
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6 leading-relaxed">
          Your Google account is used to securely identify you
          and manage your orders.
        </p>
      </div>
    </div>
  );
}
