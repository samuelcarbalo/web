import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { useLogin } from '../../hooks/useAuth';
import ThemeToggle from '../../components/UI/ThemeToggle';
import BrandLogo from '../../components/Brand/BrandLogo';
import AuthBackHomeLink from '../../components/Auth/AuthBackHomeLink';
import AuthSubmitStatus from '../../components/Auth/AuthSubmitStatus';
import SeoHead from '../../components/SEO/SeoHead';
import { TENANT_CONFIG } from '../../config/tenant';
import { ROUTES } from '../../config/seo';
import { clearAuthRedirect, readReturnPath, setAuthRedirect, withRedirect } from '../../lib/authRedirect';

const Login: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const location = useLocation();
  const stateFrom = (location.state as { from?: string } | null)?.from ?? null;
  const returnPath = readReturnPath(stateFrom);
  const registerHref = withRedirect('/register', returnPath);

  React.useEffect(() => {
    if (returnPath) setAuthRedirect(returnPath);
    else clearAuthRedirect();
  }, [returnPath]);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    organization_slug: TENANT_CONFIG.slug,
  });

  const login = useLogin();
  const isSubmitting = login.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login.reset();
    login.mutate(formData);
  };

  return (
    <div className="auth-page">
      <SeoHead title="Iniciar Sesión" path="/login" noindex />
      <div
        className="pointer-events-none absolute top-0 left-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"
        aria-hidden
      />
      <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between gap-3">
        <AuthBackHomeLink />
        <ThemeToggle />
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="flex justify-center">
          <BrandLogo
            className="h-14 w-auto max-w-[220px]"
            variant="oficial"
            linkToHome
            title="Ir al inicio"
          />
        </div>
        <h2 className="mt-8 text-center text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          Bienvenido de vuelta
        </h2>
        <p className="mt-3 text-center text-sm font-medium text-gray-600 dark:text-gray-400">
          ¿No tienes cuenta?{' '}
          <Link
            to={registerHref}
            className="relative z-10 inline-flex items-center font-bold text-secondary-600 dark:text-secondary-400 underline underline-offset-2 hover:text-secondary-500 dark:hover:text-secondary-300 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 rounded-sm px-0.5"
          >
            Regístrate gratis
          </Link>
        </p>
      </div>

      <div className="relative z-10 mt-10 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="auth-card">
          <div className="mb-4">
            <AuthBackHomeLink />
          </div>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="auth-label">Correo electrónico</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 auth-icon" />
                <input id="email" type="email" required autoComplete="email" disabled={isSubmitting}
                  value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field pl-12 disabled:opacity-60" placeholder="tu@email.com" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="auth-label">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 auth-icon" />
                <input id="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" disabled={isSubmitting}
                  value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field pl-12 pr-12 disabled:opacity-60" placeholder="••••••••" />
                <button type="button" className="absolute inset-y-0 right-0 pr-4 flex items-center" disabled={isSubmitting}
                  onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-5 w-5 auth-icon-btn" /> : <Eye className="h-5 w-5 auth-icon-btn" />}
                </button>
              </div>
            </div>

            {/* <div>
              <label htmlFor="organization_slug" className="auth-label">Organización (slug)</label>
              <input id="organization_slug" type="text" value={formData.organization_slug}
                onChange={(e) => setFormData({ ...formData, organization_slug: e.target.value })}
                className="input-field" placeholder={TENANT_CONFIG.slug} />
              <p className="auth-hint">Superusuarios: deje vacío.</p>
            </div> */}

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input id="remember-me" type="checkbox" className="auth-checkbox" />
                <label htmlFor="remember-me" className="auth-checkbox-label">Recordarme</label>
              </div>
              <Link to={ROUTES.forgotPassword} className="text-sm font-bold text-violet-600 dark:text-violet-400 hover:text-violet-500">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="w-full btn-primary py-4 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  Iniciando sesión...
                </>
              ) : (
                <>
                  Iniciar Sesión
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <AuthSubmitStatus
              isPending={isSubmitting}
              isError={login.isError}
              error={login.error}
              variant="login"
              fallbackError="No pudimos iniciar sesión. Verifica tu correo y contraseña e intenta de nuevo."
            />
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
