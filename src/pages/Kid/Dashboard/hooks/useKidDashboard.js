import { useAutoRefresh } from '../../../../hooks/useAutoRefresh.js';
import { useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth as authSession } from "@/api/auth.api";
import { useWorkspace } from "@/features/workspace/useWorkspace";
import { useCurrentRelease } from "../../../../hooks/useCurrentRelease.js";

export default function useKidDashboard() {
  const {
    actor,
    learnerDashboard,
    learnerDashboardLoading,
    learnerDashboardError,
  } = useWorkspace();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const autoRefresh = !pathname.endsWith('/play') && !/\/quiz\/[^/]+/.test(pathname);
  const release = useCurrentRelease({ autoRefresh });
  useAutoRefresh(() => authSession.ensureLearnerDashboard({ force: true }), { enabled: autoRefresh && actor?.role === 'kid', scope: actor?.id });
  const refresh = useCallback(
    async (force = false) => {
      try {
        await authSession.ensureLearnerDashboard({ force });
      } catch (error) {
        if ([3007, 3009].includes(error.code))
          navigate("/login?as=kid&reason=slot-ended", { replace: true });
        else if (error.code === 3003)
          navigate("/login?as=kid", { replace: true });
      }
    },
    [navigate],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const progress = learnerDashboard?.progress;
  return {
    user: {
      ...actor,
      name: learnerDashboard?.learner?.displayName || actor?.name,
    },
    dashboard: learnerDashboard,
    loading: (!learnerDashboard && learnerDashboardLoading) || release.loading,
    error: learnerDashboardError || release.error,
    homeNotice: learnerDashboardError || (release.unpublished
      ? "Trò chơi chưa được phát hành. Em có thể xem bản đồ trước nhé!"
      : release.error),
    refresh: () => { release.retry(); return refresh(true); },
    streak: progress?.streak || 0,
    completedChapters: progress?.completedChapters || 0,
    totalChapters: release.chapters.length,
    chapters: release.chapters,
    continueChapter: progress?.continueChapter || release.chapters[0]?.id || 1,
    postTestRequired: progress?.postTestRequired || null,
    continueLessons: progress?.continueChapter
      ? [
          {
            id: progress.continueChapter,
            title: `Chương ${progress.continueChapter}`,
            subject: "Tài chính",
            emoji: "📖",
            progress: 0,
          },
        ]
      : [],
  };
}
