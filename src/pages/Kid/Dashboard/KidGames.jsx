import { createPortal } from "react-dom";
import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useWorkspace } from "@/features/workspace/useWorkspace";
import { demoApi, runApi } from "./api/runApi";
import { usePlayRun } from "./hooks/usePlayRun";
import GamePlayer from "./components/GamePlayer";

function Session({ demo, name, home }) {
  const [api] = useState(() => demo ? demoApi() : runApi);
  const run = usePlayRun(api);
  const player = <GamePlayer run={run} demo={demo} name={name} home={home} />;
  const fullscreen = ["PLAYING", "ASKING", "SENDING", "FINISHED", "OFFLINE", "RECONNECTING"].includes(run.phase);
  return fullscreen ? createPortal(player, document.body) : player;
}

export default function KidGames({ publicDemo = false }) {
  return publicDemo ? <Session demo home="/" /> : <AccountGame />;
}

function AccountGame() {
  const { actor } = useWorkspace();
  const { pathname, search } = useLocation();
  if (search) return <Navigate to={pathname} replace />;
  return <Session key={actor.id} demo={actor.role === "guest"} name={actor.name} />;
}
