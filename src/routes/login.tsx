import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Brand } from "@/components/brand";
import { LanguageToggle } from "@/components/clinical-shell";
import { useClinicalAuth } from "@/hooks/use-clinical-auth";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { homeFor, meta } from "@/lib/clinical";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ error: z.string().optional(), error_description: z.string().optional() }),
  component: Login,
  head: () => meta("Sign in", "Sign in to DENTBRIDGE or create a student account to practise with AI virtual dental patients."),
});

type Mode = "signin" | "signup" | "forgot";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width={18} height={18} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function Login() {
  const { tr } = useI18n();
  const search = Route.useSearch();
  const { user, account, accountError } = useClinicalAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user && account && !account.suspended) void nav({ to: homeFor(account.roles) });
  }, [user, account, nav]);

  const friendly = (message: string) => {
    const m = message.toLowerCase();
    if (m.includes("invalid login credentials")) return tr("The email or password is not correct.", "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
    if (m.includes("email not confirmed")) return tr("Confirm your email first: open the link we sent you, then sign in.", "أكّد بريدك أولًا: افتح الرابط الذي أرسلناه إليك ثم سجّل الدخول.");
    if (m.includes("already registered")) return tr("This email already has an account. Sign in instead.", "لهذا البريد حساب بالفعل. سجّل الدخول.");
    if (m.includes("banned")) return tr("This account has been suspended. Contact your administrator.", "تم تعليق هذا الحساب. تواصل مع المدير.");
    if (m.includes("weak") || m.includes("pwned") || m.includes("password")) return tr("Choose a stronger password: at least 8 characters, and not one found in known data leaks.", "اختر كلمة مرور أقوى: 8 أحرف على الأقل وغير مسرّبة سابقًا.");
    if (m.includes("rate limit")) return tr("Too many attempts. Wait a few minutes and try again.", "محاولات كثيرة. انتظر بضع دقائق ثم حاول مجددًا.");
    return tr("Something went wrong. Please try again.", "حدث خطأ. يرجى المحاولة مرة أخرى.");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const address = email.trim().toLowerCase();
    try {
      if (mode === "signin") {
        const { error: failed } = await supabase.auth.signInWithPassword({ email: address, password });
        if (failed) setError(friendly(failed.message));
      } else if (mode === "signup") {
        const { data, error: failed } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: `${window.location.origin}/login`, data: { full_name: name.trim().slice(0, 100) } } });
        if (failed) setError(friendly(failed.message));
        else if (!data.session) {
          setNotice(tr("Almost there. We sent a confirmation link to your email — open it, then sign in here.", "اقتربت. أرسلنا رابط تأكيد إلى بريدك — افتحه ثم سجّل الدخول هنا."));
          setMode("signin");
          setPassword("");
        }
      } else {
        const { error: failed } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/reset-password` });
        if (failed) setError(friendly(failed.message));
        else setNotice(tr("If this email has an account, a link to choose a new password is on its way.", "إن كان لهذا البريد حساب، فسيصلك رابط لاختيار كلمة مرور جديدة."));
      }
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/login`, extraParams: { prompt: "select_account" } });
    if (result.error) setError(tr("Google sign-in did not complete. Please try again.", "لم يكتمل تسجيل الدخول عبر Google. حاول مرة أخرى."));
  };

  const title = mode === "signup" ? tr("Create your student account", "أنشئ حساب الطالب") : mode === "forgot" ? tr("Reset your password", "استعادة كلمة المرور") : tr("Welcome to DENTBRIDGE", "أهلًا بك في DENTBRIDGE");
  const intro =
    mode === "signup"
      ? tr("Use your university email and choose a password. We will email you a link to confirm the address.", "استخدم بريدك الجامعي واختر كلمة مرور. سنرسل إليك رابطًا لتأكيد البريد.")
      : mode === "forgot"
        ? tr("Enter your email and we will send you a link to choose a new password.", "أدخل بريدك وسنرسل إليك رابطًا لاختيار كلمة مرور جديدة.")
        : tr("Sign in with your email and password, or continue with Google.", "سجّل الدخول ببريدك وكلمة المرور، أو تابع عبر Google.");

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="mb-2 flex justify-end">
          <LanguageToggle />
        </div>
        <Brand />
        <h1>{title}</h1>
        <p>{intro}</p>
        {search.error && !error && (
          <div role="alert" className="error-message">
            <strong>{tr("Sign-in did not complete.", "لم يكتمل تسجيل الدخول.")}</strong> {search.error_description ?? tr("Please try again.", "يرجى المحاولة مرة أخرى.")}
          </div>
        )}
        {user && accountError && (
          <div role="alert" className="error-message">
            {accountError}
          </div>
        )}
        {user && account?.suspended && (
          <div role="alert" className="error-message">
            {tr("This account has been suspended. Contact your administrator.", "تم تعليق هذا الحساب. تواصل مع المدير.")}
          </div>
        )}
        {error && (
          <div role="alert" className="error-message">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="info-banner">
            {notice}
          </div>
        )}
        <form onSubmit={(e) => void submit(e)}>
          {mode === "signup" && (
            <div className="field">
              <label htmlFor="auth-name">{tr("Full name", "الاسم الكامل")}</label>
              <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">{tr("Email", "البريد الإلكتروني")}</label>
            <input id="auth-email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={255} required />
          </div>
          {mode !== "forgot" && (
            <div className="field">
              <label htmlFor="auth-password">{tr("Password", "كلمة المرور")}</label>
              <input id="auth-password" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : 1} maxLength={72} required />
            </div>
          )}
          {mode === "signin" && (
            <button type="button" className="forgot-button" onClick={() => { setMode("forgot"); setError(null); setNotice(null); }}>
              {tr("Forgot your password?", "نسيت كلمة المرور؟")}
            </button>
          )}
          <button type="submit" className="primary-button" disabled={busy}>
            {mode === "signup" ? tr("Create student account", "إنشاء حساب طالب") : mode === "forgot" ? tr("Send reset link", "إرسال رابط الاستعادة") : tr("Sign in", "تسجيل الدخول")}
          </button>
        </form>
        {mode !== "forgot" && (
          <>
            <div className="auth-divider">{tr("or", "أو")}</div>
            <div className="social-buttons">
              <button type="button" className="outlined-button google-button justify-center" onClick={() => void google()}>
                <GoogleMark />
                {tr("Continue with Google", "المتابعة عبر Google")}
              </button>
            </div>
          </>
        )}
        <p className="auth-bottom">
          {mode === "signin" ? tr("New student?", "طالب جديد؟") : tr("Already have an account?", "لديك حساب؟")}{" "}
          <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); setNotice(null); }}>
            {mode === "signin" ? tr("Create an account", "أنشئ حسابًا") : tr("Sign in", "تسجيل الدخول")}
          </button>
        </p>
        <p className="muted mt-5 text-sm">
          {tr(
            "Every new account starts as a student. Doctors are invited by the Super Admin and receive their role after signing in with the invited email address.",
            "كل حساب جديد يبدأ كطالب. الأطباء يدعوهم المدير العام ويحصلون على دورهم بعد تسجيل الدخول بالبريد المدعوّ.",
          )}
        </p>
        <Link to="/" className="auth-back">
          {tr("Back to home", "العودة إلى الرئيسية")}
        </Link>
      </div>
    </div>
  );
}
