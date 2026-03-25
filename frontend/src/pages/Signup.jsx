import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setError('');
    setLoading(true);
    try {
      await signup(form.email, form.password);
      navigate('/editor');
    } catch (err) {
      setError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(''); setLoading(true);
    try { await loginWithGoogle(); navigate('/editor'); }
    catch (err) { setError(friendlyError(err.code)); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-hero-gradient px-4">
      <div className="absolute top-1/3 right-1/3 w-72 h-72 bg-vsc-accent2 opacity-10 rounded-full blur-3xl pointer-events-none" />
      <div className="w-full max-w-sm animate-slide-up relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-vsc-accent to-vsc-accent2 shadow-lg mb-4 text-3xl">⚡</div>
          <h1 className="text-2xl font-bold text-vsc-text">Create your account</h1>
          <p className="text-vsc-muted text-sm mt-1">Join SmartCode AI Review — it's free</p>
        </div>

        <div className="glass rounded-2xl p-7 shadow-2xl">
          <button onClick={handleGoogle} disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 rounded-lg border border-vsc-border bg-vsc-panel hover:border-vsc-accent text-vsc-text text-sm font-medium transition-all mb-5 disabled:opacity-50">
            <svg width="18" height="18" viewBox="0 0 48 48" fill="none">
              <path d="M47.532 24.552c0-1.636-.132-3.2-.396-4.8H24v9.08h13.22c-.58 3.052-2.32 5.644-4.92 7.384v6.14h7.96c4.652-4.284 7.272-10.6 7.272-17.804z" fill="#4285F4"/>
              <path d="M24 48c6.64 0 12.2-2.2 16.268-5.976l-7.96-6.14c-2.2 1.48-5.016 2.352-8.308 2.352-6.396 0-11.812-4.32-13.752-10.132H2.028v6.344C6.06 42.688 14.48 48 24 48z" fill="#34A853"/>
              <path d="M10.248 28.104A14.844 14.844 0 019.44 24c0-1.428.244-2.82.684-4.104v-6.344H2.028A23.976 23.976 0 000 24c0 3.876.924 7.548 2.556 10.804l7.692-6.7z" fill="#FBBC05"/>
              <path d="M24 9.52c3.608 0 6.836 1.24 9.38 3.676l7.024-7.024C36.196 2.36 30.636 0 24 0 14.48 0 6.06 5.312 2.028 13.196l8.22 6.344C12.188 13.84 17.604 9.52 24 9.52z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <hr className="flex-1 border-vsc-border" />
            <span className="text-xs text-vsc-muted">or sign up with email</span>
            <hr className="flex-1 border-vsc-border" />
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-900/30 border border-red-700/40 text-red-300 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-vsc-muted block mb-1.5 font-medium">Email</label>
              <input name="email" type="email" required value={form.email} onChange={handleChange}
                placeholder="you@example.com" className="input-dark" autoComplete="email" />
            </div>
            <div>
              <label className="text-xs text-vsc-muted block mb-1.5 font-medium">Password</label>
              <input name="password" type="password" required value={form.password} onChange={handleChange}
                placeholder="Min. 6 characters" className="input-dark" autoComplete="new-password" />
            </div>
            <div>
              <label className="text-xs text-vsc-muted block mb-1.5 font-medium">Confirm Password</label>
              <input name="confirm" type="password" required value={form.confirm} onChange={handleChange}
                placeholder="Re-enter password" className="input-dark" autoComplete="new-password" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 disabled:opacity-50">
              {loading ? <><span className="spinner" /> Creating account…</> : 'Create Account →'}
            </button>
          </form>
        </div>

        <p className="text-center text-vsc-muted text-sm mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-vsc-accent hover:text-blue-400 font-medium transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

function friendlyError(code) {
  const errors = {
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return errors[code] || 'Sign up failed. Please try again.';
}
