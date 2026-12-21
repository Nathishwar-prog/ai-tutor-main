"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Settings, CreditCard, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";

const Identity = createContext(null);
export const useIdentity = () => useContext(Identity);

export async function requestAuth(action, values = {}) {
  const response = await fetch("/api/auth", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...values, action }), cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to complete request.");
  return data;
}

export function accountChanged() {
  try {
    for (const key of ["knowgrow_activity_log","focus_timer_state","knowgrow_streak","knowgrow_max_streak","knowgrow_last_visit"]) {
      localStorage.removeItem(key);
    }
    localStorage.setItem("kg-auth-change", String(Date.now()));
  } catch { /* Private browsing may block storage. Cookie sign-out still works. */ }
}

export async function signOut({ all = false } = {}) {
  try {
    await requestAuth(all ? "logoutAll" : "logout");
    accountChanged();
    window.location.replace("/");
  } catch (error) { toast.error(error.message); }
}

export function IdentityProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const refresh = useCallback(async () => {
    const data = await requestAuth("session");
    setUser(data.user);
  }, []);
  useEffect(() => {
    const sync = event => {
      if (event.key === "kg-auth-change" || event.persisted) window.location.reload();
    };
    refresh().catch(() => setUser(null));
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [refresh]);
  return <Identity.Provider value={{ user, isLoaded: user !== undefined, isSignedIn: !!user, refresh, signOut }}>
    {children}
  </Identity.Provider>;
}

export function Portrait({ user, size = "size-9" }) {
  const initials = user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return user.avatar
    ? <img src={user.avatar} alt="" className={size + " rounded-full object-cover"} />
    : <span className={size + " inline-grid place-items-center rounded-full bg-primary/10 font-semibold text-primary"}>{initials}</span>;
}

export function AccountMenu() {
  const { user } = useIdentity();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open account menu" className="rounded-full">
          <Portrait user={user} />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <div className="flex items-center gap-3 pr-5">
          <Portrait user={user} size="size-12 shrink-0" />
          <div className="min-w-0">
            <DialogTitle className="truncate">{user.name}</DialogTitle>
            <DialogDescription className="truncate">{user.email}</DialogDescription>
          </div>
        </div>
        <div className="grid gap-1 border-y py-3">
          {[[Settings, "Manage account", "profile"], [ShieldCheck, "Security & devices", "profile/security"],
            [CreditCard, "Plan & billing", "billing"]].map(([Icon, label, path]) => (
            <Button key={path} asChild variant="ghost" className="justify-start text-foreground">
              <Link href={"/workspace/" + path} onClick={() => setOpen(false)}><Icon />{label}</Link>
            </Button>
          ))}
        </div>
        <Button variant="outline" onClick={() => signOut()}><LogOut /> Sign out</Button>
      </DialogContent>
    </Dialog>
  );
}
