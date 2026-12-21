"use client";
import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useIdentity } from "@/components/account";

const Learning = createContext(null);
export const useLearning = () => useContext(Learning);

export function LearningProvider({children}) {
  const { user } = useIdentity();
  const [feed,setFeed] = useState(null);
  const [error,setError] = useState(false);
  const [limit,setLimit] = useState(30);
  const previous = useRef(null);
  const sequence = useRef(0);
  const id = user?.id;

  const refresh = useCallback(async () => {
    if (!id) return;
    const ticket = ++sequence.current;
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const response = await fetch("/api/notifications?" + new URLSearchParams({zone,limit}),{cache:"no-store"});
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (ticket !== sequence.current) return;
      const old = previous.current;
      if (old) {
        const fresh = data.items.filter(item => !item.read &&
          Number(item.key.slice(2)) > (item.kind === "achievement" ? old.badges : old.activities));
        for (const item of fresh) {
          if (item.kind === "achievement") toast.success("Achievement unlocked · " + item.title,{description:item.detail});
          else toast(item.title);
        }
      }
      previous.current = data;
      setFeed(data);
      setError(false);
    } catch { if (ticket === sequence.current) setError(true); }
  },[id,limit]);

  useEffect(() => {
    previous.current = null;
    setFeed(null);
    setLimit(30);
  },[id]);

  useEffect(() => {
    if (!id) return;
    let stream, retry, day = new Date().toDateString();
    function connect() {
      stream?.close();
      clearInterval(retry);
      if (document.hidden) return;
      refresh();
      if (!window.EventSource) { retry = setInterval(refresh,15000); return; }
      stream = new EventSource("/api/notifications/stream");
      stream.onmessage = refresh;
      stream.addEventListener("expired", () => { stream.close(); window.location.reload(); });
      stream.onerror = () => {
        clearInterval(retry);
        retry = setInterval(refresh,15000);
      };
      stream.onopen = () => { if (retry) refresh(); clearInterval(retry); retry = null; };
    }
    connect();
    const clock = setInterval(() => {
      if (!document.hidden && day !== new Date().toDateString()) {
        day = new Date().toDateString();
        refresh();
      }
    },30000);
    document.addEventListener("visibilitychange",connect);
    window.addEventListener("learning-update",refresh);
    return () => {
      sequence.current++;
      stream?.close();
      clearInterval(retry);
      clearInterval(clock);
      window.removeEventListener("learning-update",refresh);
      document.removeEventListener("visibilitychange",connect);
    };
  },[id,refresh]);

  async function markRead(key) {
    try {
      const response = await fetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({key})});
      if (!response.ok) throw new Error();
      await refresh();
    } catch { toast.error("Could not mark notifications as read."); }
  }

  return <Learning.Provider value={{feed,error,refresh,markRead,loadMore:()=>setLimit(n=>n+30)}}>
    {children}
  </Learning.Provider>;
}
