"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Camera, CheckCircle2, ChevronRight, KeyRound, Monitor, Mail, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Portrait, accountChanged, requestAuth, signOut, useIdentity } from "@/components/account";
import { Field } from "@/components/access-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

function ProfileDetails({ user, refresh }) {
  const [avatar, setAvatar] = useState(user.avatar);
  const [busy, setBusy] = useState(false);
  async function photo(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5000000) return toast.error("Choose an image under 5 MB.");
    try {
      const image = await createImageBitmap(file);
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      canvas.getContext("2d").drawImage(image, (image.width-side)/2, (image.height-side)/2, side, side, 0, 0, 256, 256);
      image.close();
      setAvatar(canvas.toDataURL("image/jpeg", 0.85));
    } catch { toast.error("Choose a valid photo."); }
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await requestAuth("profile", { avatar, name: new FormData(event.currentTarget).get("name") });
      await refresh();
      toast.success("Your profile has been updated.");
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="space-y-6">
      <h2 className="text-lg font-semibold">Personal details</h2>
      <div className="flex flex-wrap items-center gap-3">
        <Portrait size="size-20 text-2xl" user={{ ...user, avatar }} />
        <label className="relative flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent focus-within:ring-2">
          <Camera className="size-4" /> Change photo
          <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={photo} />
        </label>
        {avatar && <Button variant="ghost" type="button" onClick={() => setAvatar(null)}>Remove</Button>}
      </div>
      <Field name="name" label="Full name" maxLength={100} defaultValue={user.name} autoComplete="name" />
      <Button disabled={busy}>Save changes</Button>
    </form>
  );
}

const labels = {
  password: "Change password", email: "Change email", setup: "Set up two-step verification",
  enable: "Verify authenticator", disable: "Disable two-step verification", delete: "Delete account",
};

function SecurityForm({ action, user, close, refresh }) {
  const [step, setStep] = useState(action);
  const [email, setEmail] = useState("");
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = step === "email" && !email;

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (sending) {
        await requestAuth("send", { email: values.email, purpose: "email" });
        setEmail(values.email);
        return;
      }
      const result = await requestAuth(step, { ...values, email });
      if (step === "setup") {
        setSetup(result);
        setStep("enable");
        return;
      }
      if (step === "delete") {
        accountChanged();
        window.location.replace("/");
        return;
      }
      if (result.codes) setCodes(result.codes);
      await refresh();
      if (!result.codes) close();
      toast.success("Security settings updated.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  if (codes) return <>
    <DialogTitle>Save your recovery codes</DialogTitle>
    <DialogDescription>Keep these somewhere safe. Each code works once in place of an authenticator code. They won’t be shown again.</DialogDescription>
    <div className="grid gap-2 rounded-xl bg-muted p-4 font-mono text-sm sm:grid-cols-2">{codes.map(code => <span key={code}>{code}</span>)}</div>
    <Button onClick={close}>I’ve saved my codes</Button>
  </>;

  return <>
    <DialogTitle>{labels[step]}</DialogTitle>
    <DialogDescription>
      {step === "delete" ? "Permanently delete your account, progress and quizzes. Courses with other learners will remain available anonymously." :
        sending ? "We’ll send a verification code to the new address if it’s available." :
        setup ? "Scan the QR code in your authenticator app or enter the key manually." :
        "Confirm your identity to continue. Saving this change signs out your other devices."}
    </DialogDescription>
    <form className="space-y-4" onSubmit={submit} key={step + email}>
      {sending && <Field name="email" label="New email address" type="email" autoComplete="email" />}
      {email && <Field label={"Code sent to " + email} name="code" pattern="[0-9]{8}" autoComplete="one-time-code" />}
      {setup && <div className="text-center">
        <img className="mx-auto size-44" src={setup.qr} alt="Authenticator setup QR code" />
        <code className="break-all">{setup.seed}</code>
      </div>}
      {!sending && <Field label="Current password" type="password" name="currentPassword" autoComplete="current-password" />}
      {step === "password" && <Field label="New password (12–128 characters)" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} />}
      {!sending && (user.mfa || setup) && <Field name="otp" label={setup ? "Authenticator code" : "Authenticator or recovery code"} autoComplete="one-time-code" />}
      {step === "delete" && <Field name="confirm" label="Type DELETE to confirm" pattern="DELETE" />}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" disabled={busy} variant={step === "delete" ? "destructive" : "default"}>
        {sending ? "Send verification code" : labels[step]}
      </Button>
    </form>
  </>;
}

function Sessions({ user }) {
  const [sessions, setSessions] = useState([]);
  useEffect(() => {
    requestAuth("sessions").then(data => setSessions(data.sessions)).catch(err => toast.error(err.message));
  }, [user]);
  async function revoke(id) {
    try {
      await requestAuth("revoke", { id });
      setSessions(items => items.filter(row => row.id !== id));
    } catch (err) { toast.error(err.message); }
  }
  return <Card className="divide-y px-5 sm:px-7">
    <div className="flex flex-wrap items-center justify-between gap-3 py-5">
      <h2 className="text-lg font-semibold">Active sessions</h2>
      <Button size="sm" variant="outline" onClick={() => signOut({ all: true })}>Sign out everywhere</Button>
    </div>
    {sessions.map(row => <div key={row.id} className="flex items-center gap-3 py-5">
      <Monitor className="size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="break-words font-medium">{row.device}</p>
        <p className="mt-1 text-xs text-muted-foreground">Signed in {new Date(row.created_at).toLocaleString()}</p>
      </div>
      {row.current ? <Badge variant="subtle">This device</Badge> :
        <Button size="sm" variant="outline" onClick={() => revoke(row.id)}>Sign out</Button>}
    </div>)}
  </Card>;
}

export default function Profile() {
  const { user, refresh, isLoaded } = useIdentity();
  const { rest } = useParams();
  const security = rest?.[0] === "security";
  const [action, setAction] = useState(null);
  if (!user) return <p role="status">{isLoaded ? <Link href="/sign-in">Sign in to manage your account</Link> : "Loading account…"}</p>;
  return (
    <div className="mx-auto max-w-5xl space-y-7 py-5">
      <h1 className="text-3xl font-semibold tracking-tight">Manage account</h1>
      <div className="grid items-start gap-6 md:grid-cols-[210px_minmax(0,1fr)]">
        <nav className="flex flex-wrap gap-2 md:grid">
          {[[UserRound, "Profile", false], [ShieldCheck, "Security & devices", true]].map(([Icon, label, selected]) =>
            <Button asChild key={label} variant={security === selected ? "secondary" : "ghost"} className="justify-start">
              <Link href={"/workspace/profile" + (selected ? "/security" : "")}><Icon />{label}</Link>
            </Button>)}
        </nav>
        <div className="min-w-0 space-y-5">
          {!security && <Card className="p-5 sm:p-7"><ProfileDetails user={user} refresh={refresh} /></Card>}
          <Card className="divide-y px-5 sm:px-7">
            {(security ? [[KeyRound,"password","Use a unique password for this account."],
              [ShieldCheck,user.mfa ? "disable" : "setup",user.mfa ? "Authenticator enabled" : "Protect sign-in with an authenticator app."]] :
              [[Mail,"email",user.email]]).map(([Icon, key, description]) =>
                <button key={key} className="flex w-full items-center gap-4 py-6 text-left hover:text-primary" onClick={() => setAction(key)}>
                  <Icon className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{labels[key]}</p>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{description}
                      {key === "email" && <CheckCircle2 className="ml-1 inline size-4 text-primary" aria-label="Verified" />}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0" />
                </button>)}
          </Card>
          {security && <Sessions user={user} />}
          {security && <Button variant="ghost" className="text-destructive" onClick={() => setAction("delete")}><Trash2 />Delete account</Button>}
        </div>
      </div>
      <Dialog open={!!action} onOpenChange={open => !open && setAction(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {action && <SecurityForm action={action} user={user} refresh={refresh} close={() => setAction(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
