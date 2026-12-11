import { useEffect, useState } from "react";
import { Outlet, useLocation, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "../../utils/api";
import { addUser } from "../../utils/userSlice";

const Body = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const user = useSelector((store) => store.user);
  const [session, setSession] = useState("checking");
  const [attempt, setAttempt] = useState(0);
  const isLogin = location.pathname === "/login";

  useEffect(() => {
    if (user) return;
    const controller = new AbortController();
    api.get("/profile/view", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) dispatch(addUser(data.data));
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSession(error.response?.status === 401 ? "guest" : "error");
        }
      });

    return () => controller.abort();
  }, [user, dispatch, attempt]);

  if (!user && session === "checking") {
    return <p role="status" className="p-8">Checking your session…</p>;
  }
  if (!user && session === "error") {
    return (
      <div className="p-8">
        <p role="alert">Could not check your session.</p>
        <button type="button" onClick={() => {
          setSession("checking");
          setAttempt((value) => value + 1);
        }}>Try again</button>
      </div>
    );
  }
  if (!user && !isLogin) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (user && isLogin) {
    return <Navigate to={location.state?.from || "/"} replace />;
  }
\n  return (
    <div className="flex flex-col min-h-screen bg-[#070913] text-slate-100 relative overflow-x-hidden selection:bg-rose-500 selection:text-white">
      {/* Ambient background glow effects */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-rose-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="fixed top-1/2 right-10 w-72 h-72 bg-orange-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      <main className="flex-1 flex flex-col relative z-10">
        <Outlet />
      </main>
    </div>
  );
};

export default Body;\n\n