import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Brand } from "@/components/brand";
import { LanguageToggle } from "@/components/clinical-shell";
import { useClinicalAuth } from "@/hooks/use-clinical-auth";
import { supabase } from "@/integrations/supabase/client";
import { meta } from "@/lib/clinical";
import { useI18n } from "@/lib/i18n";

// The links in password-reset and invitation emails land here, already signed in for this one step.
export const Route = createFileRoute("/reset-password")({
  component: ResetPassword,
  head: () => meta("Choose a password", "Choose a new password for your DENTBRIDGE account."),
});

function ResetPassword() {
  const { tr } = useI18n();
  const { user, loading } = useClinicalAuth();
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== again) {
      setError(tr("The two passwords do not match.", "كلمتا المرور غير متطابقتين."));
      return;
    }
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) {
      setError(tr("Choose a stronger password: at least 8 characters, and not one found in known data leaks.", "اختر كلمة مرور أقوى: 8 أحرف على الأقل وغير مسرّبة سابقًا."));
      return;
    }
    await nav({ to: "/login" });
  };

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="mb-2 flex justify-end">
          <LanguageToggle />
        </div>
        <Brand />
        <h1>{tr("Choose a password", "اختر كلمة مرور")}</h1>
        {loading ? (
          <p>{tr("Checking your link…", "جارٍ التحقق من الرابط…")}</p>
        ) : !user ? (
          <>
            <p>{tr("This link has expired or was already used. Ask for a new one from the sign-in page.", "انتهت صلاحية هذا الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا من صفحة تسجيل الدخول.")}</p>
            <Link to="/login" className="primary-button">
              {tr("Go to sign in", "الذهاب إلى تسجيل الدخول")}
            </Link>
          </>
        ) : (
          <>
            <p>{tr(`Set a new password for ${user.email}.`, `عيّن كلمة مرور جديدة للحساب ${user.email}.`)}</p>
            {error && (
              <div role="alert" className="error-message">
                {error}
              </div>
            )}
            <form onSubmit={(e) => void submit(e)}>
              <div className="field">
                <label htmlFor="new-password">{tr("New password", "كلمة المرور الجديدة")}</label>
                <input id="new-password" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={72} required />
              </div>
              <div className="field">
                <label htmlFor="new-password-again">{tr("Repeat the password", "أعد كتابة كلمة المرور")}</label>
                <input id="new-password-again" type="password" dir="ltr" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" minLength={8} maxLength={72} required />
              </div>
              <button type="submit" className="primary-button" disabled={busy}>
                {tr("Save password", "حفظ كلمة المرور")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
