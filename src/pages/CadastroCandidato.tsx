import { useEffect, useState, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Briefcase, Eye, EyeOff } from 'lucide-react';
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

const candidateSchema = z
  .object({
    full_name: z.string().min(2, 'Nome é obrigatório'),
    email: z.string().email('E-mail inválido'),
    password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
    confirmPassword: z.string().min(6, 'Confirmação de senha é obrigatória'),
    phone: z.string().min(1, 'Telefone é obrigatório'),
    acceptedTerms: z.boolean().refine((val) => val === true, {
      message: 'Você deve aceitar os Termos de Uso e a Política de Privacidade',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Senhas não coincidem',
    path: ['confirmPassword'],
  });

type CandidateFormData = z.infer<typeof candidateSchema>;

export default function CandidateRegister() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [socialSubmitting, setSocialSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const submittedRef = useRef(false);
  const {
    register: registerUser,
    resendSignupConfirmation,
    loginWithProvider,
    isAuthenticated,
  } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
  });

  const passwordValue = watch('password') ?? '';

  const passwordStrength = useMemo(
    () => calculatePasswordStrength(passwordValue),
    [passwordValue],
  );

  const passwordStrengthText = useMemo(
    () => getPasswordStrengthText(passwordStrength),
    [passwordStrength],
  );

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendCooldown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  /** Exibe mensagem segura: reutiliza texto já normalizado pelo AuthContext quando aplicável. */
  const toSafeMessage = (err: unknown): string => {
    if (typeof err === 'string' && err.trim()) return err;
    return normalizeError(err).userMessage;
  };

  const onSubmit = async (data: CandidateFormData): Promise<void> => {
    setError('');
    setPendingNotice(false);
    submittedRef.current = false;

    try {
      const result = await registerUser(data.email, data.password, {
        email: data.email,
        full_name: data.full_name,
        phone: data.phone,
        signupContext: 'candidato',
        emailRedirectTo: '/entrar/candidato',
        turnstileToken: turnstileToken ?? undefined,
      });

      if (result.error) {
        submittedRef.current = true;
        const userMessage = toSafeMessage(result.error);
        setError(userMessage);
        if (/captcha/i.test(userMessage)) {
          setTurnstileToken(null);
          turnstileRef.current?.reset();
        }
      } else if (result.status === 'email_pending') {
        setPendingNotice(true);
        setPendingEmail(data.email.trim().toLowerCase());
        setResendStatus(null);
      } else {
        navigate('/dashboard/candidato');
      }
    } catch (err) {
      submittedRef.current = true;
      setError(toSafeMessage(err));
    }
  };

  const handleResendConfirmation = async () => {
    if (!pendingEmail || resendCooldown > 0 || resending) return;
    setResending(true);
    setResendStatus(null);
    const result = await resendSignupConfirmation(pendingEmail);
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

  const handleSocialSignup = async (provider: 'google' | 'azure') => {
    setError('');
    setSocialSubmitting(true);
    try {
      const result = await loginWithProvider(provider, {
        intent: 'candidate-signup',
      });
      if (result.error) setError(toSafeMessage(result.error));
    } catch (err) {
      setError(toSafeMessage(err));
    } finally {
      setSocialSubmitting(false);
    }
  };

  if (isAuthenticated) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md text-center"
        >
          <h2 className="text-foreground mb-4 text-2xl font-bold">
            Você já está logado!
          </h2>
          <Link to="/dashboard">
            <Button variant="primary" size="lg">
              Ir para o Painel
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <SEO
        title={`Cadastro de Candidato — ${COMPANY.name}`}
        description={`Cadastre seu currículo na ${COMPANY.name}.`}
        noindex
      />
      <SafeImage
        src={IMAGES.hero.login.src}
        fallbackSrc={IMAGES.hero.login.fallback}
        className="absolute inset-0 h-full w-full"
      />
      <div className="bg-background/85 absolute inset-0 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="border-border/40 bg-card shadow-glass rounded-3xl border p-8">
          <div className="mb-6 text-center">
            <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl">
              <Briefcase className="h-8 w-8" />
            </div>
            <h1 className="text-foreground text-3xl font-bold">
              Cadastro de Candidato
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              Crie sua conta e cadastre seu currículo.
            </p>
          </div>

          <div className="mb-6 space-y-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex w-full items-center justify-center gap-2"
              onClick={() => handleSocialSignup('google')}
              loading={socialSubmitting}
            >
              <GoogleIcon />
              Cadastrar com Google
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex w-full items-center justify-center gap-2"
              onClick={() => handleSocialSignup('azure')}
              loading={socialSubmitting}
            >
              <MicrosoftIcon />
              Cadastrar com Microsoft
            </Button>
            <p className="text-muted-foreground text-center text-xs">
              Ou cadastre-se com e-mail e senha
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {pendingNotice && (
              <div
                role="alert"
                className="border-primary/20 bg-primary/5 rounded-xl border p-4 text-sm"
              >
                <p className="text-foreground font-medium">
                  Cadastro realizado com sucesso.
                </p>
                <p className="text-muted-foreground mt-1">
                  <span className="text-foreground font-medium">
                    Confirmação pendente.
                  </span>{' '}
                  Verifique seu e-mail para confirmar a conta e concluir o
                  acesso.
                </p>
                <Link
                  to="/entrar/candidato"
                  className="text-primary hover:text-primary/80 mt-2 inline-block font-medium transition-colors"
                >
                  Ir para o acesso
                </Link>
                <button
                  type="button"
                  onClick={() => void handleResendConfirmation()}
                  disabled={resending || resendCooldown > 0}
                  className="text-primary hover:text-primary/80 mt-3 block font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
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
            {error && (
              <div
                role="alert"
                className="bg-destructive/10 text-destructive rounded-xl p-4 text-sm"
              >
                {error}
              </div>
            )}

            <Input
              label="Nome completo"
              error={errors.full_name?.message}
              {...register('full_name')}
            />

            <Input
              label="E-mail"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Telefone"
              error={errors.phone?.message}
              {...register('phone')}
            />

            <div className="relative">
              <Input
                label="Senha"
                type={showPassword ? 'text' : 'password'}
                error={errors.password?.message}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted-foreground hover:text-foreground absolute top-9 right-3"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs font-medium">
                Força da senha
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={cn(
                      'h-1.5 w-12 rounded-sm transition-all duration-200',
                      passwordStrength >= level ? 'bg-primary' : 'bg-border',
                    )}
                  />
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                {passwordStrengthText}
              </p>
            </div>

            <Input
              label="Confirmar senha"
              type={showPassword ? 'text' : 'password'}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="acceptedTerms"
                className="border-input text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                {...register('acceptedTerms', {
                  value: false,
                  setValueAs: (v: boolean) => v,
                })}
              />
              <label
                htmlFor="acceptedTerms"
                className="text-muted-foreground text-sm leading-none"
              >
                Li e aceito os{' '}
                <span className="text-primary hover:text-primary/80 underline underline-offset-4">
                  Termos de Uso
                </span>{' '}
                e a{' '}
                <span className="text-primary hover:text-primary/80 underline underline-offset-4">
                  Política de Privacidade
                </span>
                .
              </label>
            </div>

            <Turnstile
              ref={turnstileRef}
              onTokenChange={setTurnstileToken}
              action="signup"
            />

            <Button
              type="submit"
              variant="primary"
              size="xl"
              className="w-full"
              loading={isSubmitting}
              disabled={pendingNotice || !(watch('acceptedTerms') ?? false)}
              leftIcon={<UserPlus className="h-5 w-5" />}
            >
              Criar conta
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              Já tem conta?{' '}
              <Link
                to="/login"
                className="text-primary hover:text-primary/80 font-medium"
              >
                Entrar
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function calculatePasswordStrength(password: string): number {
  if (!password) return 0;
  let strength = 0;
  if (password.length >= 6) strength += 1;
  if (password.length >= 8) strength += 1;
  if (/[A-Z]/.test(password)) strength += 1;
  if (/[0-9]/.test(password) || /[^A-Za-z]/.test(password)) strength += 1;
  return Math.min(strength, 4);
}

function getPasswordStrengthText(strength: number): string {
  switch (strength) {
    case 0:
      return '';
    case 1:
      return 'Fraca';
    case 2:
      return 'Razoável';
    case 3:
      return 'Boa';
    case 4:
      return 'Forte';
    default:
      return '';
  }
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
