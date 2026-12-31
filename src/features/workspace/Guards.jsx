import {
  Navigate,
  Outlet,
} from "react-router-dom";
import { Suspense } from "react";
import { useWorkspace } from "./useWorkspace";
import WorkspaceLayout from "./WorkspaceLayout";
import { Empty } from "./ui";
import { auth } from "../../api/auth.api";
import { PageLoader } from "@/components/feedback/LoadingState";

export function RequireAccount({ kind, roles, plans }) {
  const { actor, loading, authError } = useWorkspace();
  if (loading) return <PageLoader label="Đang kiểm tra phiên đăng nhập…" />;
  if (authError && auth.hasSession() && !actor)
    return (
      <Empty>
        {authError}{" "}
        <button onClick={() => void auth.refresh().catch(() => {})}>
          Thử lại
        </button>{" "}
        <button onClick={() => void auth.signOut()}>Đăng nhập lại</button>
      </Empty>
    );
  if (!actor) return <Navigate to="/login" replace />;
  const home = actor.role === "kid" ? "/dashboard/kid" : "/dashboard";
  if (kind && actor.kind !== kind) return <Navigate to={home} replace />;
  if (roles && !roles.includes(actor.role)) {
    return (
      <Navigate
        to={actor.role === "guest" ? "/dashboard/plans" : home}
        replace
      />
    );
  }
  if (plans && !plans.includes(actor.plan))
    return <Navigate to={home} replace />;
  return <Outlet />;
}

export function Shell() {
  return (
    <WorkspaceLayout>
      <Suspense fallback={<PageLoader compact label="Đang mở nội dung…" />}>
        <Outlet />
      </Suspense>
    </WorkspaceLayout>
  );
}

export function AccountHome() {
  const { actor } = useWorkspace();
  return (
    <Navigate
      to={
        !actor
          ? "/login"
          : actor.role === "kid"
            ? "/dashboard/kid"
            : "/dashboard"
      }
      replace
    />
  );
}

// Hỗ trợ link bản đồ cũ, bao gồm nút thoát nằm trong player hiện tại.
export function LessonsEntry() {
  const { actor } = useWorkspace();
  const destination =
    actor?.role === "kid"
      ? "/dashboard/kid/lessons"
      : actor?.role === "guest"
        ? "/dashboard/demo"
        : "/dashboard";
  return <Navigate to={destination} replace />;
}

export function LegacyGameEntry() {
  const { actor } = useWorkspace();
  const destination =
    actor?.role === "kid"
      ? `/dashboard/kid/play`
      : actor?.role === "guest"
        ? `/dashboard/demo/play`
        : "/dashboard";
  return <Navigate to={destination} replace />;
}

export function NotFound() {
  return (
    <WorkspaceLayout>
      <Empty>
        Trang này chưa có trong luồng hiện tại. Hãy chọn một mục trên thanh điều
        hướng.
      </Empty>
    </WorkspaceLayout>
  );
}
