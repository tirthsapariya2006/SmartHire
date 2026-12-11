import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'recruiter') navigate('/recruiter');
      else navigate('/dashboard');
    } catch (err) {
      if (!err.response) {
        toast.error('Unable to reach the server. Please wait a moment and try again.');
      } else {
        toast.error(err.response?.data?.message || 'Invalid credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-gradient-to-br from-slate-950 via-navy-900 to-slate-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-navy-700 to-indigo-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-2xl font-extrabold text-white">
            Smart<span className="text-indigo-400">Hire</span>
          </span>
        </Link>

        <div className="card p-8 shadow-2xl">
          <h1 className="text-xl font-extrabold text-slate-100">Sign in to your account</h1>
          <p className="mt-1 text-sm text-slate-400">Access your personalized AI recruitment workspace.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo Role Quick-Fill for Evaluation */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-800/60 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Demo Accounts (Password: Password123!)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('aarav@smarthire.ai')}
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-indigo-400 transition"
              >
                Job Seeker
              </button>
              <button
                type="button"
                onClick={() => fillDemo('recruiter@technova.io')}
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-indigo-400 transition"
              >
                Recruiter
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@smarthire.ai')}
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-indigo-400 transition"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300">
              Create free account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
