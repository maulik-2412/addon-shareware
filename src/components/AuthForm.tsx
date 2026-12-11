"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
import { apiRequest, uploadImage } from "@/lib/client";

type Props = { mode: "login" | "signup" };

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [values, setValues] = useState({ name: "", email: "", phone: "", password: "", description: "" });
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiRequest(`/api/auth/${isSignup ? "signup" : "login"}`, {
        method: "POST",
        body: JSON.stringify({ ...values, logoUrl: "" }),
      });
      if (isSignup && logo) {
        try {
          const logoUrl = await uploadImage(logo);
          await apiRequest("/api/organizations/me", { method: "PATCH", body: JSON.stringify({ logoUrl }) });
        } catch (reason) {
          const message = reason instanceof Error ? reason.message : "The logo upload failed.";
          throw new Error(`Your account was created, but the optional logo could not be uploaded. Please log in to continue without it. ${message}`);
        }
      }
      router.push("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign you in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-wrap">
      <aside className="auth-aside">
        <Link className="brand" href="/"><span className="brand-mark"><CalendarDays size={18} /></span>gather<span className="brand-period">.</span></Link>
        <div className="auth-shape" />
        <div className="auth-aside-copy">
          <span className="eyebrow">GOOD THINGS HAPPEN TOGETHER</span>
          <h1>Bring your<br />people <em>closer.</em></h1>
          <p>One calm place to make your next gathering feel like the best one yet.</p>
        </div>
        <div className="auth-aside-footer">Made for moments that matter.</div>
      </aside>
      <section className="auth-panel-wrap">
        <div className="auth-panel">
          <span className="eyebrow">{isSignup ? "LET'S GET YOU STARTED" : "WELCOME BACK"}</span>
          <h2>{isSignup ? "Create your account" : "Good to see you again."}</h2>
          <p className="auth-subtitle">{isSignup ? "Set up your organization and start creating memorable events." : "Sign in to pick up where you left off."}</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <form onSubmit={submit}>
            <div className="form-grid">
              {isSignup && <div className="form-field full"><label htmlFor="org-name">Organization name</label><input id="org-name" autoComplete="organization" required minLength={2} maxLength={120} value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} placeholder="e.g. Studio North" /></div>}
              <div className={`form-field ${isSignup ? "full" : ""}`}><label htmlFor="org-email">Work email</label><input id="org-email" type="email" autoComplete="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} placeholder="you@organization.com" /></div>
              {isSignup && <div className="form-field full"><label htmlFor="org-phone">Phone number</label><input id="org-phone" type="tel" autoComplete="tel" required minLength={7} value={values.phone} onChange={(e) => setValues({ ...values, phone: e.target.value })} placeholder="+1 (555) 000-0000" /></div>}
              <div className={`form-field ${isSignup ? "full" : ""}`}><label htmlFor="org-password">Password</label><input id="org-password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : 1} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} placeholder={isSignup ? "At least 8 characters" : "Your password"} /></div>
              {isSignup && <div className="form-field full"><label htmlFor="org-description">A little about your organization <span className="muted-hint">(optional)</span></label><textarea id="org-description" maxLength={1000} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} placeholder="What kind of gatherings do you bring to life?" /></div>}
              {isSignup && <div className="form-field full"><label htmlFor="org-logo">Organization logo <span className="muted-hint">(optional, JPG/PNG/WebP under 5 MB)</span></label><input id="org-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setLogo(e.target.files?.[0] ?? null)} /></div>}
            </div>
            <button type="submit" className="button button-coral auth-submit" disabled={busy}>{busy ? "One moment..." : isSignup ? "Create your account" : "Log in to Gather"}</button>
          </form>
          <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Gather?"} <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>
          <p className="muted-hint" style={{ textAlign: "center", marginTop: 16 }}>By continuing, you agree to use Gather responsibly and keep your account details secure.</p>
        </div>
      </section>
    </main>
  );
}
