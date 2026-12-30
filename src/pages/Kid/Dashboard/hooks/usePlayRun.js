import { useEffect, useRef, useState } from "react";
import { createSession } from "./playSession";
import { startRun } from "../api/runApi";

export function usePlayRun(api) {
  const session = useRef(null);
  const [state, setState] = useState({ phase: "LOADING" });
  useEffect(() => {
    const current = createSession(api, startRun, setState);
    session.current = current;
    window.addEventListener("offline", current.disconnect);
    window.addEventListener("online", current.connect);
    document.addEventListener("visibilitychange", current.hide);
    queueMicrotask(current.retry);
    return () => {
      current.dispose();
      window.removeEventListener("offline", current.disconnect);
      window.removeEventListener("online", current.connect);
      document.removeEventListener("visibilitychange", current.hide);
    };
  }, [api]);
  return { ...state, advance: () => session.current.advance(), choose: id => session.current.choose(id),
    begin: () => session.current.begin(), retry: () => session.current.retry() };
}
