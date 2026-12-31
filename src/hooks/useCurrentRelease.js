import { useAutoRefresh } from './useAutoRefresh.js';
import { useEffect, useState } from "react";
import { getCurrentRelease } from "../api/content.api.js";

export function useCurrentRelease({ autoRefresh = true } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ attempt: null, chapters: [], error: "" });
  useEffect(() => {
    let active = true;
    getCurrentRelease({ force: attempt > 0 }).then((release) => {
      if (!Array.isArray(release?.chapters)) throw new Error("Không tải được danh sách chương.");
      if (active) setResult({ attempt, chapters: release.chapters, error: "" });
    }).catch((error) => {
      if (active) setResult({ attempt, chapters: [], error: error.message, unpublished: error.code === 1003 });
    });
    return () => { active = false; };
  }, [attempt]);
  useAutoRefresh(async ({ isCurrent }) => {
    const release = await getCurrentRelease({ force: true });
    if (!Array.isArray(release?.chapters)) throw new Error('Không tải được danh sách chương.');
    if (isCurrent()) setResult({ attempt, chapters: release.chapters, error: '' });
  }, { enabled: autoRefresh && result.attempt === attempt, scope: attempt });
  const current = result.attempt === attempt;
  return {
    chapters: current ? result.chapters : [],
    loading: !current,
    unpublished: current && result.unpublished,
    error: current ? result.error : "",
    retry: () => setAttempt((value) => value + 1),
  };
}
