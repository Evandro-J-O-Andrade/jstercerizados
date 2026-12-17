import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, LogIn, Eye, EyeOff, Briefcase, Building2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';
import { SEO } from '@/components/ui/SEO';
import { useAuth } from '@/contexts/AuthContext';
import { COMPANY } from '@/config';
import { IMAGES } from '@/config/images';
import { cn } from '@/utils';
import { normalizeError } from '@/lib/error-normalizer';
import { Turnstile } from '@/components/auth/Turnstile';
import type { TurnstileHandle } from '@/components/auth/Turnstile';
import {
  getSafeAuthCallbackError,
  stripAuthErrorParams,
  stripAuthErrorParamsFromHash,
} from '@/lib/auth-callback-error';

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export type AccessFlow = 'admin' | 'candidato' | 'empresa';

interface LoginProps {
  requestedContext?: AccessFlow | null;
}

interface FlowConfig {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  placeholderEmail: string;
  allowSignup: boolean;
  allowOAuth: boolean;
  emailLabel: string;
  passwordLabel: string;
  signinLabel: string;
  signinLoading: string;
  footer: string;
}

export default function Login({ requestedContext = null }: LoginProps = {}) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [accessFlow, setAccessFlow] = useState<AccessFlow>(
    requestedContext ?? 'admin',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  // Token retornado pelo Turnstile (ou null se dev/disabled). Por enquanto
  // exibimos o estado no botao; o backend (Edge Function) fara a
  // verificacao real antes de chamar signInWithPassword.
  const submittedRef = useRef(false);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const callbackErrorConsumedRef = useRef(false);

  const {
    login,
    loginWithProvider,
    isAuthenticated,
    isLoading,
    authError,
    person,
    resendSignupConfirmation,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register: rhfRegister,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated && person) {
      // Sempre navegar para a tela de boas-vindas após o login.
      // O destino final é escolhido pelo usuário ao clicar em "Continuar".
      // Preserva o destino original (rom) para que o usuário que recebeu um
      // link profundo retorne a ele depois das boas-vindas, em vez de cair na home.
      navigate('/auth/welcome', {
        replace: true,
        state: {
          from: (location.state as { from?: unknown } | null)?.from ?? location,
        },
      });
    }
  }, [isLoading, isAuthenticated, person, navigate]);

  useEffect(() => {
    setError('');
    submittedRef.current = false;
    setTurnstileToken(null);
    turnstileRef.current?.reset();
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendCooldown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  /** Preserva mensagens já seguras (strings do AuthContext) e normaliza apenas erros brutos. */
  const toSafeMessage = (err: unknown): string => {
    if (typeof err === 'string' && err.trim()) return err;
    return normalizeError(err).userMessage;
  };

  const onInvalid = (formErrors: unknown) => {
    console.error('[AUTH:FORM_INVALID]', formErrors);
  };

  const resetCaptcha = () => {
    setTurnstileToken(null);
    turnstileRef.current?.reset();
  };

  const isCaptchaError = (message: string) => /captcha/i.test(message ?? '');

  const onSignIn = async (data: LoginFormData): Promise<void> => {
    setError('');
    setResendEmail(data.email.trim().toLowerCase());
    setResendStatus(null);
    setIsSubmitting(true);
    submittedRef.current = false;

    try {
      const result = await login(data.email, data.password, {
        turnstileToken: turnstileToken ?? undefined,
      });
      if (result.error) {
        submittedRef.current = true;
        const userMessage = toSafeMessage(result.error);
        setError(userMessage);
        if (isCaptchaError(userMessage)) {
          resetCaptcha();
        }
      }
    } catch (err) {
      submittedRef.current = true;
      const userMessage = toSafeMessage(err);
      setError(userMessage);
      if (isCaptchaError(userMessage)) {
        resetCaptcha();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!resendEmail || resendCooldown > 0 || resending) return;
    setResending(true);
    setResendStatus(null);
    const result = await resendSignupConfirmation(resendEmail);
    if (result.error) {
      setResendStatus(result.error);
    } else {
      setResendCooldown(60);
      setResendStatus(
        'Se houver um cadastro pendente para este endereço, um novo link foi solicitado. Verifique sua caixa de entrada e spam.',
      );
    }
    setResending(false);
  };

  const handleOAuth = useCallback(
    async (
      provider: 'google' | 'azure',
      intent?: 'candidate-signin' | 'candidate-signup',
    ) => {
      setError('');
      setIsSubmitting(true);
      try {
        const result = intent
          ? await loginWithProvider(provider, { intent })
          : await loginWithProvider(provider);
        if (result.error) {
          setError(toSafeMessage(result.error));
        }
      } catch (err) {
        setError(toSafeMessage(err));
      } finally {
        setIsSubmitting(false);
      }
    },
    [loginWithProvider],
  );

  useEffect(() => {
    if (authError && !error && !submittedRef.current) {
      setError(toSafeMessage(authError));
    }
  }, [authError, error]);

  // Consome erros seguros encaminhados pelo callback (query/hash), sem expor descrições/tokens.
  useEffect(() => {
    if (callbackErrorConsumedRef.current) return;
    const safe = getSafeAuthCallbackError(location.search, location.hash);
    if (!safe.hasError) return;
    callbackErrorConsumedRef.current = true;
    submittedRef.current = true;
    setError(safe.message);
    const nextSearch = stripAuthErrorParams(location.search);
    const nextHash = stripAuthErrorParamsFromHash(location.hash);
    navigate(
      { pathname: location.pathname, search: nextSearch, hash: nextHash },
      { replace: true, state: location.state },
    );
  }, [
    location.search,
    location.hash,
    location.pathname,
    location.state,
    navigate,
  ]);

  const flowConfig: Record<AccessFlow, FlowConfig> = {
    admin: {
      title: 'Painel Administrativo',
      subtitle: 'Acesse sua conta para gerenciar operações, RH e relatórios.',
      icon: <Shield className="h-5 w-5 sm:h-8 sm:w-8" />,
      placeholderEmail: 'admin@jsempregos.com.br',
      allowSignup: false,
      allowOAuth: false,
      emailLabel: 'E-mail administrativo',
      passwordLabel: 'Senha',
      signinLabel: 'Entrar no painel',
      signinLoading: 'Preparando painel...',
      footer: 'Área restrita — Acesso autorizado apenas.',
    },
    candidato: {
      title: 'Área do Candidato',
      subtitle: 'Acesse seu perfil para acompanhar candidaturas e currículo.',
      icon: <Briefcase className="h-5 w-5 sm:h-8 sm:w-8" />,
      placeholderEmail: 'candidato@exemplo.com',
      allowSignup: true,
      allowOAuth: true,
      emailLabel: 'E-mail',
      passwordLabel: 'Senha',
      signinLabel: 'Entrar',
      signinLoading: 'Preparando seu painel...',
      footer: 'Acesso exclusivo para candidatos.',
    },
    empresa: {
      title: 'Área da Empresa',
      subtitle:
        'Acesse sua conta para publicar vagas e gerenciar recrutamento.',
      icon: <Building2 className="h-5 w-5 sm:h-8 sm:w-8" />,
      placeholderEmail: 'empresa@exemplo.com',
      allowSignup: true,
      allowOAuth: true,
      emailLabel: 'E-mail corporativo',
      passwordLabel: 'Senha',
      signinLabel: 'Entrar',
      signinLoading: 'Preparando seu painel...',
      footer: 'Acesso exclusivo para empresas parceiras.',
    },
  };

  const config = flowConfig[accessFlow];

  return (
    <div className="bg-background min-h-dvh">
      <SEO
        title={`Entrar — ${COMPANY.name}`}
        description={`Acesse sua conta na ${COMPANY.name}. Área do candidato, empresa ou administrador.`}
        keywords={[
          'login',
          'acesso',
          'conta',
          COMPANY.name,
          'candidato',
          'empresa',
          'administrador',
        ]}
        noindex
      />
      <div className="bg-card lg:border-border mx-auto grid min-h-dvh w-full max-w-[1680px] grid-cols-1 lg:min-h-[calc(100dvh-3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.88fr)] lg:overflow-hidden lg:rounded-2xl lg:border">
        <section
          aria-label="J&S Empregos"
          className="bg-surface text-foreground relative min-h-[calc(100dvh-3rem)] flex-col justify-between overflow-hidden p-4 lg:flex lg:min-h-[calc(100dvh-3rem)] lg:p-12 xl:p-16"
        >
          <SafeImage
            src={IMAGES.hero.login.src}
            fallbackSrc={IMAGES.hero.login.fallback}
            className="absolute inset-0 h-full w-full opacity-20"
            loading="eager"
            decoding="async"
            skeleton={false}
          />
          <div className="bg-surface/85 absolute inset-0" aria-hidden="true" />
          <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center py-8 text-center lg:py-16">
            <img
              src="/images/global/brand/Login.png"
              alt=""
              className="mb-6 h-32 w-auto shrink-0 object-contain lg:mb-10 lg:h-40"
              fetchPriority="high"
            />
            <p className="text-sm font-semibold text-[var(--brand-js-maroon)] uppercase">
              Portal de acesso · {COMPANY.brand}
            </p>
            <h2 className="mt-3 text-4xl leading-tight font-bold lg:mt-4 xl:text-5xl">
              {COMPANY.tagline}
            </h2>
            <p className="text-foreground/75 mt-4 max-w-lg text-base leading-relaxed lg:mt-5">
              {COMPANY.description}
            </p>
          </div>
          <p className="text-foreground/60 relative z-10 text-xs">
            Acesso seguro para candidatos, empresas e equipes autorizadas.
          </p>
        </section>

        <section className="flex min-h-dvh items-center justify-center px-4 py-8 sm:px-8 lg:min-h-0 lg:px-10 xl:px-16">
          <div className="w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
              className="w-full"
            >
              <div
                className={cn(
                  'shadow-glass rounded-2xl border p-6 sm:p-8',
                  accessFlow === 'admin'
                    ? 'border-border/40 bg-card'
                    : 'border-primary/20 bg-card/95',
                )}
              >
                {requestedContext == null && (
                  <div
                    role="group"
                    aria-label="Tipo de acesso"
                    className="bg-muted/70 mb-6 grid grid-cols-3 gap-1 rounded-xl p-1"
                  >
                    {(['admin', 'candidato', 'empresa'] as const).map(
                      (flow) => (
                        <button
                          key={flow}
                          type="button"
                          onClick={() => {
                            setAccessFlow(flow);
                          }}
                          className={cn(
                            'flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition-all duration-200 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm',
                            accessFlow === flow
                              ? 'bg-[var(--brand-js-maroon)] text-[var(--brand-js-on-maroon)] shadow-md'
                              : 'text-muted-foreground hover:bg-muted',
                          )}
                          data-flow={flow}
                          aria-pressed={accessFlow === flow}
                        >
                          {flowConfig[flow].icon}
                          {flow === 'admin'
                            ? 'Admin'
                            : flow === 'candidato'
                              ? 'Candidato'
                              : 'Empresa'}
                        </button>
                      ),
                    )}
                  </div>
                )}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={accessFlow}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="mb-8 text-center">
                      <div
                        className={cn(
                          'mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl backdrop-blur-sm',
                          accessFlow === 'admin'
                            ? 'bg-[var(--brand-js-maroon)]/20 text-[var(--brand-js-maroon)]'
                            : 'bg-[var(--brand-js-maroon)]/10 text-[var(--brand-js-maroon)]',
                        )}
                      >
                        {config.icon}
                      </div>
                      <h1 className="text-foreground text-3xl font-bold">
                        {config.title}
                      </h1>
                      <p className="text-muted-foreground mt-2 text-sm">
                        {config.subtitle}
                      </p>
                    </div>

                    {config.allowOAuth && (
                      <div className="mb-5 space-y-2">
                        {accessFlow === 'candidato' ? (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              size="lg"
                              className="w-full"
                              onClick={() =>
                                handleOAuth('google', 'candidate-signin')
                              }
                              loading={isSubmitting}
                              data-provider="google"
                              data-oauth-intent="candidate-signin"
                            >
                              <GoogleIcon />
                              Entrar com Google
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="lg"
                              className="w-full"
                              onClick={() =>
                                handleOAuth('azure', 'candidate-signin')
                              }
                              loading={isSubmitting}
                              data-provider="azure"
                              data-oauth-intent="candidate-signin"
                            >
                              <MicrosoftIcon />
                              Entrar com Microsoft
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              size="lg"
                              className="w-full"
                              onClick={() => handleOAuth('google')}
                              loading={isSubmitting}
                              data-provider="google"
                            >
                              <GoogleIcon />
                              Continuar com Google
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="lg"
                              className="w-full"
                              onClick={() => handleOAuth('azure')}
                              loading={isSubmitting}
                              data-provider="azure"
                            >
                              <MicrosoftIcon />
                              Continuar com Microsoft
                            </Button>
                          </>
                        )}
                        <div className="text-muted-foreground flex items-center gap-3 text-xs uppercase">
                          <span className="bg-border h-px flex-1" />
                          <span>ou</span>
                          <span className="bg-border h-px flex-1" />
                        </div>
                      </div>
                    )}

                    {error && (
                      <div
                        role="alert"
                        className="bg-destructive/10 text-destructive mb-4 rounded-xl p-4 text-sm"
                      >
                        {error}
                      </div>
                    )}
                    {accessFlow === 'candidato' && /confirm/i.test(error) && (
                      <div className="border-primary/20 bg-primary/5 mb-4 rounded-xl border p-4 text-sm">
                        <p className="text-foreground font-medium">
                          Seu e-mail ainda não foi confirmado?
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleResendConfirmation()}
                          disabled={resending || resendCooldown > 0}
                          className="text-primary mt-2 font-medium disabled:opacity-50"
                        >
                          {resending
                            ? 'Solicitando novo link…'
                            : resendCooldown > 0
                              ? `Reenviar novamente em ${resendCooldown}s`
                              : 'Reenviar link de verificação'}
                        </button>
                        {resendStatus && (
                          <p
                            role="status"
                            className="text-muted-foreground mt-2 text-xs"
                          >
                            {resendStatus}
                          </p>
                        )}
                      </div>
                    )}

                    <form
                      onSubmit={handleSubmit(onSignIn, onInvalid)}
                      className="space-y-5"
                      data-mode="signin"
                    >
                      <Input
                        label={config.emailLabel}
                        type="email"
                        autoComplete="email"
                        placeholder={config.placeholderEmail}
                        error={errors.email?.message}
                        {...rhfRegister('email')}
                      />

                      <div className="relative">
                        <Input
                          label={config.passwordLabel}
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          error={errors.password?.message}
                          autoComplete="current-password"
                          {...rhfRegister('password')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-muted-foreground hover:text-foreground absolute top-9 right-3"
                          aria-label={
                            showPassword ? 'Ocultar senha' : 'Mostrar senha'
                          }
                        >
                          {showPassword ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="border-input text-primary focus:ring-primary h-4 w-4 rounded"
                          />
                          <span className="text-muted-foreground text-sm">
                            Lembrar de mim
                          </span>
                        </label>
                        <Link
                          to="/recuperar-senha"
                          className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                        >
                          Esqueceu a senha?
                        </Link>
                      </div>

                      <Turnstile
                        ref={turnstileRef}
                        onTokenChange={setTurnstileToken}
                        action="login"
                      />

                      <Button
                        type="submit"
                        variant="primary"
                        size="xl"
                        className="w-full"
                        loading={isSubmitting}
                        leftIcon={<LogIn className="h-5 w-5" />}
                      >
                        {config.signinLabel}
                      </Button>
                    </form>

                    {config.allowSignup && (
                      <div className="mt-4 text-center">
                        {accessFlow === 'empresa' ? (
                          <Link
                            to="/cadastro/empresa"
                            className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                            data-testid="empresa-signup-link"
                          >
                            Ainda não tem conta? Cadastre sua empresa
                          </Link>
                        ) : (
                          <Link
                            to="/cadastro/candidato"
                            className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                            data-testid="candidato-signup-link"
                          >
                            Ainda não tem conta? Cadastre-se como candidato
                          </Link>
                        )}
                      </div>
                    )}

                    {!config.allowSignup && (
                      <div className="mt-4 text-center">
                        <p className="text-muted-foreground text-xs">
                          Cadastro restrito a convite administrativo.
                        </p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="mt-6 text-center">
                  <p className="text-muted-foreground/80 text-xs">
                    {config.footer}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.84h5.52c-.24 1.44-1.74 4.2-5.52 4.2-3.3 0-6-2.76-6-6.18s2.7-6.18 6-6.18c1.92 0 3.18.81 3.9 1.5l2.64-2.55C16.98 3.06 14.7 2 12 2 6.96 2 2.88 6.06 2.88 11.1S6.96 20.2 12 20.2c6.84 0 9.12-4.8 9.12-9.24 0-.6-.06-1.08-.12-1.56H12z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="mr-2 h-5 w-5" viewBox="0 0 23 23" aria-hidden="true">
      <path fill="#f25022" d="M1 1h10v10H1z" />
      <path fill="#00a4ef" d="M12 1h10v10H12z" />
      <path fill="#7fba00" d="M1 12h10v10H1z" />
      <path fill="#ffb900" d="M12 12h10v10H12z" />
    </svg>
  );
}
