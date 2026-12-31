import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWorkspace } from "@/features/workspace/useWorkspace";
import { runApi } from "../api/runApi";
import { goalMessage } from "./playSession";

export function useJourney(load = runApi.load) {
  const { actor } = useWorkspace();
  const navigate = useNavigate();
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState({});
  const key = JSON.stringify([actor.id, attempt]);
  useEffect(() => {
    let active = true;
    load().then(data => {
      if (data != null && !data.finished && (!Number.isInteger(data.day) || data.day < 1 || data.day > 14)) {
        throw new Error("Chưa xác định được ngày đang chơi.");
      }
      if (active) setResult({ key, data: data ?? null });
    }).catch(error => {
      if (!active) return;
      if (error.status === 401) navigate("/login?as=kid", { replace: true });
      const message = error.code === 7008 ? goalMessage : error.code === 7007 ?
        "Game đang tạm dừng để kiểm tra" : error.message || "Chưa tải được tiến độ.";
      setResult({ key, error: message });
    });
    return () => { active = false; };
  }, [key, load, navigate]);
  const current = result.key === key;
  const run = current ? result.data : undefined;
  return { user: actor, run, loading: !current, error: current && result.error,
    retry: () => retry(n => n + 1), completed: run?.finished ? 14 : run ? run.day - 1 : 0,
    label: run?.finished ? "Xem lại đoạn cuối" : run ? "Chơi tiếp" : "Bắt đầu" };
}
