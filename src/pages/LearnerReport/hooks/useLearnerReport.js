import { useAutoRefresh } from '../../../hooks/useAutoRefresh.js';
import { useCallback, useEffect, useState } from "react";
import { learnerReportApi as auth } from "../api/learnerReportApi";

const reportError = (error) =>
  ({
    3004: "Bạn không có quyền xem hồ sơ này.",
    5004: "Hồ sơ trẻ này không còn hoạt động.",
  })[error?.code] ||
  error?.message ||
  "Không thể tải báo cáo học tập.";

export default function useLearnerReport(id) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [postTestResults, setPostTestResults] = useState({});
  const [postTestLoading, setPostTestLoading] = useState("");
  const [postTestError, setPostTestError] = useState("");

  const refresh = useCallback(async ({ silent = false, isCurrent = () => true } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError("");
    try {
      const value = await auth.getSlotReport(id);
      if (isCurrent()) { setReport(value); setError(''); }
    } catch (loadError) {
      if (!silent && isCurrent()) setError(reportError(loadError));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useAutoRefresh(context => refresh({ ...context, silent: true }), { enabled: !loading, scope: id });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const isGenerating = report?.chapters?.some((chapter) => chapter?.summary?.status === "GENERATING") ||
    report?.finalReport?.summary?.status === "GENERATING";


  const loadPostTest = useCallback(async (quizId) => {
    if (!quizId || postTestResults[quizId]) return;
    setPostTestLoading(String(quizId));
    setPostTestError("");
    try {
      const value = await auth.getQuizResult(quizId, id);
      setPostTestResults((current) => ({ ...current, [quizId]: value }));
    } catch (loadError) {
      setPostTestError(loadError?.message || "Không thể tải bài trắc nghiệm sau chương.");
    } finally {
      setPostTestLoading("");
    }
  }, [id, postTestResults]);

  return { report, loading, error, refresh, isGenerating, postTestResults, postTestLoading, postTestError, loadPostTest };
}
