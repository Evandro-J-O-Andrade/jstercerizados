import { useState, useRef } from 'react';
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
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const submittedRef = useRef(false);
  const { register: registerUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CandidateFormData>({
    resolver: zodResolver(candidateSchema),
  });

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
      } else {
        navigate('/dashboard/candidato');
      }
    } catch (err) {
      submittedRef.current = true;
      setError(toSafeMessage(err));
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

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {pendingNotice && (
              <div
                role="alert"
                className="border-primary/20 bg-primary/5 rounded-xl border p-4 text-sm"
              >
                <p className="text-foreground font-medium">Cadastro realizado com sucesso.</p>
                <p className="text-muted-foreground mt-1">
                  <span className="text-foreground font-medium">Confirmação pendente.</span>{' '}
                  Verifique seu e-mail para confirmar a conta e concluir o acesso.
                </p>
                <Link
                  to="/entrar/candidato"
                  className="text-primary hover:text-primary/80 mt-2 inline-block font-medium transition-colors"
                >
                  Ir para o acesso
                </Link>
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

            <Input
              label="Confirmar senha"
              type={showPassword ? 'text' : 'password'}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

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
              disabled={pendingNotice}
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
