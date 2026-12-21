import { subscribe } from "./live.mjs";

export function learningStream(database,user,signal,interval=15000) {
  let stop;
  const body = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      let closed = false, last, timer;
      function send(message) {
        if (!closed) controller.enqueue(encoder.encode(message + "\n\n"));
      }
      const notify = () => send("data: refresh");
      const unsubscribe = subscribe(user.id,notify);
      stop = () => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        unsubscribe();
        signal.removeEventListener("abort",stop);
        controller.close();
      };
      signal.addEventListener("abort",stop,{once:true});
      // Catch up after reconnects and writes from other server processes.
      async function heartbeat() {
        try {
          const { rows } = await database.query(`SELECT
            (SELECT max(id) FROM user_activity WHERE "userEmail"=$2) AS activity,
            (SELECT max(id) FROM achievements WHERE "userId"=$1) AS award,
            (SELECT revision FROM learning_reads WHERE user_id=$1) AS read
            FROM auth_sessions WHERE id=$3 AND user_id=$1 AND expires_at>now()`,[user.id,user.ownerEmail,user.sid]);
          if (closed) return;
          if (!rows.length) { send("event: expired\ndata: logout"); stop(); return; }
          const version = JSON.stringify(rows[0]);
          if (last !== undefined && last !== version) notify();
          else send(": keep-alive");
          last = version;
          timer = setTimeout(heartbeat,interval);
        } catch { stop(); }
      }
      if (signal.aborted) { stop(); return; }
      send("retry: 5000");
      heartbeat();
    },
    cancel() { stop?.(); },
  });
  return new Response(body,{ headers:{
    "Content-Type":"text/event-stream", "Cache-Control":"private, no-cache, no-transform","X-Accel-Buffering":"no",
  }});
}
