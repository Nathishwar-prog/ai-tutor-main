"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowLeft, BookOpen, Eye, EyeOff, KeyRound, MailCheck, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card } from "./ui/card";
import { accountChanged, requestAuth, useIdentity } from "./account";

export function Field({ label, type = "text", ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-2">
      <label htmlFor={props.name} className="text-sm font-medium">{label}</label>
      <div className="relative">
        <Input className={type === "password" ? "pr-12" : ""} id={props.name}
          required type={show ? "text" : type} {...props} />
        {type === "password" && (
          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-0.5"
            onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff /> : <Eye />}
          </Button>
        )}
      </div>
    </div>
  );
}

function destination() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return "/workspace";
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin && /^\/(workspace|course|admin)(\/|$)/.test(url.pathname)
    ? url.href : "/workspace";
}

export default function AccessForm({ signup = false }) {
  const [mode, setMode] = useState(signup ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [factor, setFactor] = useState(false);
  const { user, signOut } = useIdentity();
  const login = mode === "login";
  const reset = mode === "reset";

  function change(next) {
    setMode(next);
    setError("");
    setSent(false);
    setFactor(false);
    setNotice("");
  }

  async function submit(event, resend = false) {
    event.preventDefault();
    const values = resend ? {} : Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!login && (!sent || resend)) {
        await requestAuth("send", { email, purpose: mode });
        setSent(true);
        setNotice("If this address is eligible, a code will arrive shortly. It expires in 10 minutes.");
      } else {
        await requestAuth(mode, { ...values, email, remember: !!values.remember });
        accountChanged();
        window.location.replace(destination());
      }
    } catch (err) {
      if (err.message.includes("authenticator")) setFactor(true);
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-gradient-to-br from-primary/10 via-background to-background px-4 py-10">
      <div className="w-full max-w-[430px]">
        <Link href="/" className="mx-auto mb-7 flex w-fit items-center gap-2 text-xl font-semibold tracking-tight">
          <img src="/knowgrow.svg" alt="" width="40" height="40" className="size-10 shrink-0 rounded-lg ring-1 ring-black/5 transition-transform group-hover:scale-105" /> KnowGrow
        </Link>
        <Card className="space-y-5 p-6 shadow-lg shadow-primary/5 sm:p-8">
          {user ? <>
            <h1 className="text-xl font-semibold">Signed in as {user.name}</h1>
            <Button className="w-full" asChild><Link href="/workspace">Open workspace</Link></Button>
            <Button variant="outline" className="w-full" onClick={() => signOut()}>Sign out</Button>
          </> : <>
            <div className="space-y-2">
              {sent ? <MailCheck className="mb-4 text-primary" /> : reset && <KeyRound className="mb-4 text-primary" />}
              <h1 className="text-2xl font-semibold tracking-tight">
                {sent ? "Check your email" : login ? "Welcome back" : reset ? "Set a new password" : "Create your account"}
              </h1>
              <p className="break-words text-sm leading-relaxed text-muted-foreground">
                {sent ? "Enter the code sent to " + email : login ? "Sign in to continue learning." :
                  reset ? "Already had an account? Verify your email to keep your courses and progress." :
                  "Verify your email to start building your learning plan."}
              </p>
            </div>
            <form onSubmit={submit} className="space-y-4" key={mode + sent}>
              {!sent && <Field label="Email address" name="email" type="email" autoComplete="email"
                value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />}
              {sent && <Field label="8-digit verification code" name="code" inputMode="numeric" pattern="[0-9]{8}" autoComplete="one-time-code" />}
              {sent && !reset && <Field label="Full name" name="name" autoComplete="name" maxLength={100} />}
              {(login || sent) && <>
                <Field label={login ? "Password" : "New password"} name="password" type="password"
                  minLength={login ? 1 : 12} maxLength={128} placeholder={login ? "" : "At least 12 characters"}
                  autoComplete={login ? "current-password" : "new-password"} />
                {factor && <Field label="Authenticator or recovery code" name="otp" autoComplete="one-time-code" autoFocus />}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="remember" className="accent-primary" /> Stay signed in for 30 days</label>
              </>}
              {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button className="h-11 w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {login ? "Sign in" : !sent ? "Send verification code" : reset ? "Save password and sign in" : "Create account"} <ArrowRight />
              </Button>
            </form>
            {sent && <div className="flex justify-between">
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => change(mode)}><ArrowLeft /> Edit email</Button>
              <Button variant="link" size="sm" disabled={busy} onClick={e => submit(e, true)}>Resend code</Button>
            </div>}
            <div className="grid gap-2 border-t pt-4 text-center text-sm">
              {login && <button className="font-medium text-primary hover:underline" onClick={() => change("reset")}>
                Forgot password or moving an existing account?
              </button>}
              {reset ? <button onClick={() => change("login")}>Back to sign in</button> :
                <p className="text-muted-foreground">{login ? "New to KnowGrow? " : "Already registered? "}
                  <Link className="font-medium text-primary" href={login ? "/sign-up" : "/sign-in"}>{login ? "Create account" : "Sign in"}</Link>
                </p>}
            </div>
          </>}
        </Card>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/security/terms-conditions">Terms of use</Link> · <Link href="/security/privacy">Privacy policy</Link>
        </p>
      </div>
    </main>
  );
}
