import Brand from "@/components/Brand";
import { FormEvent, KeyboardEvent, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";

function getAuthErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "Não foi possível continuar.";

  const message = error.message.toLowerCase();

  if (message.includes("rate limit") || message.includes("security purposes")) {
    return "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";
  }

  if (message.includes("already registered") || message.includes("already been registered")) {
    return "Confira seu e-mail ou tente entrar com sua conta.";
  }

  if (message.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }

  if (message.includes("email not confirmed")) {
    return "Confirme seu e-mail antes de entrar.";
  }

  return "Não foi possível continuar. Confira os dados e tente novamente.";
}

const AuthPage = () => {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { configured, loading, recoveryMode, resetPassword, signIn, signUp, updatePassword, user } = useAuth();

  if (!loading && user && !recoveryMode) {
    return <Navigate to="/profile" replace />;
  }

  const switchMode = (nextMode: "login" | "signup" | "reset") => {
    setMode(nextMode);
    setAcceptedTerms(false);
    window.setTimeout(() => {
      if (nextMode === "signup") {
        nameInputRef.current?.focus();
        return;
      }

      emailInputRef.current?.focus();
    }, 0);
  };

  const focusOnEnter = (event: KeyboardEvent<HTMLInputElement>, nextInput?: HTMLInputElement | null) => {
    if (event.key !== "Enter" || !nextInput) return;
    event.preventDefault();
    nextInput.focus();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (mode === "signup" && !acceptedTerms) { toast.error("Aceite os Termos de Serviço para criar sua conta."); return; }
    setSubmitting(true);

    try {
      if (recoveryMode) {
        await updatePassword(password);
        toast.success("Senha atualizada com sucesso.");
        navigate("/profile");
        return;
      }
      if (mode === "reset") {
        await resetPassword(email);
        toast.success("Se houver uma conta com este e-mail, enviaremos o link de recuperação.");
        setMode("login");
        return;
      }
      if (mode === "login") {
        await signIn(email, password);
        toast.success("Login realizado com sucesso.");
      } else {
        await signUp(email, password, displayName.trim(), acceptedTerms);
        toast.success("Confira seu e-mail para continuar o cadastro, se necessário.");
      }

      navigate("/profile");
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="revolution-screen relative min-h-screen overflow-hidden bg-black">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(229,9,20,0.28),transparent_28%),linear-gradient(180deg,rgba(0,0,0,0.35),rgba(0,0,0,0.88))]" />
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "url('/login-background.png')", backgroundSize: "cover", backgroundPosition: "center" }} />

      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8">
        <section className="w-full max-w-md rounded-3xl border border-white/10 bg-black/72 p-5 sm:rounded-[2rem] sm:p-7">
          <div className="text-center"><Brand centered /></div>
          <h1 className="mt-5 text-center text-2xl sm:mt-6 sm:text-3xl font-bold text-white">
            {recoveryMode ? "Nova senha" : mode === "login" ? "Entrar" : mode === "reset" ? "Recuperar senha" : "Criar conta"}
          </h1>
          <p className="mt-2 text-center text-xs leading-5 sm:mt-3 sm:text-sm sm:leading-6 text-white/58">
            {recoveryMode
              ? "Escolha uma nova senha com pelo menos 12 caracteres."
              : mode === "reset"
                ? "Informe seu e-mail para receber um link de redefinição."
                : "Organize sua lista e continue assistindo com seu perfil."}
          </p>

          {!recoveryMode && <div className="mt-6 flex gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`flex-1 rounded-full px-4 py-2.5 text-sm transition-colors ${
                mode === "login" || mode === "reset" ? "bg-primary text-white" : "text-white/68 hover:text-white"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`flex-1 rounded-full px-4 py-2.5 text-sm transition-colors ${
                mode === "signup" ? "bg-primary text-white" : "text-white/68 hover:text-white"
              }`}
            >
              Cadastro
            </button>
          </div>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!recoveryMode && mode === "signup" && (
              <div>
                <label htmlFor="signup-name" className="mb-2 block text-sm text-white/70">Nome do perfil</label>
                <Input
                  id="signup-name" ref={nameInputRef}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onKeyDown={(e) => focusOnEnter(e, emailInputRef.current)}
                  required
                  className="h-12 rounded-2xl border-white/10 bg-white/[0.04] text-white"
                />
              </div>
            )}

            {!recoveryMode && <div>
              <label htmlFor="auth-email" className="mb-2 block text-sm text-white/70">E-mail</label>
              <Input
                id="auth-email" ref={emailInputRef}
                type="email"
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => focusOnEnter(e, mode === "reset" ? null : passwordInputRef.current)}
                required
                className="h-12 rounded-2xl border-white/10 bg-white/[0.04] text-white"
              />
            </div>}

            {(recoveryMode || mode !== "reset") && <div>
              <label htmlFor="auth-password" className="mb-2 block text-sm text-white/70">{recoveryMode ? "Nova senha" : "Senha"}</label>
              <Input
                id="auth-password" ref={passwordInputRef}
                type="password"
                autoComplete={recoveryMode || mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={recoveryMode || mode === "signup" ? 12 : 1}
                maxLength={128}
                className="h-12 rounded-2xl border-white/10 bg-white/[0.04] text-white"
              />
            </div>}

            {!recoveryMode && mode === "login" && (
              <div className="flex justify-end">
                <button type="button" onClick={() => switchMode("reset")} className="text-xs text-white/55 underline underline-offset-4 hover:text-white">
                  Esqueci minha senha
                </button>
              </div>
            )}
            {!recoveryMode && mode === "reset" && (
              <div className="flex justify-end">
                <button type="button" onClick={() => switchMode("login")} className="text-xs text-white/55 underline underline-offset-4 hover:text-white">
                  Voltar ao login
                </button>
              </div>
            )}

            {!recoveryMode && mode === "signup" && <div className="flex items-start gap-3">
              <input id="signup-terms" type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} required disabled={submitting} className="mt-1 h-4 w-4 shrink-0 accent-red-600" />
              <label htmlFor="signup-terms" className="text-xs leading-6 text-white/65">Li e aceito os <Link to="/termos" target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">Termos de Serviço</Link> e estou ciente da <Link to="/privacidade" target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">Política de Privacidade</Link>.</label>
            </div>}
            <Button
              type="submit"
              disabled={submitting || !configured || (!recoveryMode && mode === "signup" && !acceptedTerms)}
              className="mt-2 h-12 w-full rounded-full border border-primary bg-primary px-7 text-sm font-semibold text-white transition-colors duration-200 hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Carregando..." : recoveryMode ? "Atualizar senha" : mode === "reset" ? "Enviar link" : mode === "login" ? "Entrar" : "Criar conta"}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
};

export default AuthPage;
