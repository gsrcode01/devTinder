import { useEffect, useState, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import api from "../utils/api";
import TopHeader from "../components/Dashboard/TopHeader";
import Sidebar from "../components/Dashboard/Sidebar";
import FiltersPanel from "../components/Dashboard/FiltersPanel";
import SwipeDeck from "../components/Dashboard/SwipeDeck";
import ActivityPanel from "../components/Dashboard/ActivityPanel";
import { MessageSquare, CheckCircle2 } from "lucide-react";

const Feed = () => {
  const [source, setSource] = useState("members");
  return <DiscoveryFeed key={source} source={source} setSource={setSource} />;
};

const DiscoveryFeed = ({ source, setSource }) => {
  const user = useSelector((store) => store.user);
  const request = useRef(null);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);\n  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const [filters, setFilters] = useState({ role: "", skills: [] });
  const skillQuery = filters.skills.join(",");
  const queryKey = JSON.stringify([source, searchQuery, filters.role, skillQuery]);
  const [loadedQuery, setLoadedQuery] = useState(null);
  const showingCurrentQuery = loadedQuery === queryKey;

  const getFeed = useCallback(async (pageNum = 1, nextCursor = null) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    try {
      const endpoint = source === "github" ? "/feed/github" : "/feed";
      const { data } = await api.get(endpoint, {
        params: source === "github"
          ? { page: pageNum }
          : { cursor: nextCursor || undefined, search: searchQuery, role: filters.role, skills: skillQuery, limit: 30 },
        signal: controller.signal,
      });
      setFeed((current) => {
        if (pageNum === 1 && !nextCursor) return data.data;
        const existingIds = new Set(current.map((profile) => profile._id));
        return [...current, ...data.data.filter((profile) => !existingIds.has(profile._id))];
      });
      setPage(pageNum);
      setCursor(data.nextCursor ?? null);\n      setHasMore(source === "github" ? data.hasMore : Boolean(data.nextCursor));
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.response?.data?.message || "Could not load developers. Try again.");
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setLoadedQuery(queryKey);\n        setLoading(false);
      }
    }
  }, [source, searchQuery, filters.role, skillQuery, queryKey]);

  useEffect(() => {
    const timer = user?._id && setTimeout(() => getFeed(), source === "members" ? 200 : 0);
    return () => {
      clearTimeout(timer);\n      request.current?.abort();
      request.current = null;
    };
  }, [user?._id, getFeed, source]);

  const loadMoreFeed = useCallback(() => {
    if (showingCurrentQuery && !loading && hasMore && !error) getFeed(page + 1, cursor);
  }, [showingCurrentQuery, loading, hasMore, error, page, cursor, getFeed]);

  const handleAction = async (status, toUserId) => {
    if (source === "members") {
      try {
        await api.post(`/request/send/${status}/${toUserId}`, {});
      } catch (err) {
        if (err.response?.status === 409) {
          setFeed((current) => current.filter((profile) => profile._id !== toUserId));
          setToastMessage("You already have an interaction with this member.");
        } else {
          setToastMessage("Could not save your action. Try again.");
        }
        setTimeout(() => setToastMessage(""), 3000);
        return;
      }
    }
    setFeed((current) => current.filter((profile) => profile._id !== toUserId));
    setToastMessage(status === "interested" ? "Connection request sent" : "Candidate skipped");
    setTimeout(() => setToastMessage(""), 3000);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#070913] text-slate-100 selection:bg-rose-500 selection:text-white">
      {/* Toast Notification (Pure Tailwind CSS) */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-2xl flex items-center gap-2.5 text-xs font-bold border border-white/15">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Top Header - Always pinned at top */}
      <TopHeader searchQuery={searchQuery} setSearchQuery={source === "members" ? setSearchQuery : undefined} />

      {/* Main Dashboard Body with 3 Columns */}
      <div className="flex-1 flex overflow-hidden max-w-[1720px] w-full mx-auto">
        {/* 1. Left Sidebar Navigation */}
        <Sidebar />

        {/* 2. Middle Content Area (Banners, Filters & Swipe Deck) - Scrolls internally */}
        <main className="flex-1 flex flex-col p-4 sm:p-6 lg:p-8 space-y-7 overflow-y-auto overflow-x-hidden h-full">
          {/* Top Banner Row with elegant spacing */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-shrink-0">
            {/* Banner 1: Find your developer match */}
            <div className="md:col-span-4 bg-gradient-to-r from-[#17142b] via-[#151c2e] to-[#0e1424] border border-white/[0.08] rounded-3xl p-5 shadow-xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500/20 to-purple-600/30 border border-rose-500/30 flex items-center justify-center flex-shrink-0 text-rose-400 shadow-lg">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                  <span>Find your developer match</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Connect, collaborate, build something amazing.
                </p>
              </div>
            </div>

            {/* Banner 2: 10,000+ developers connected */}
            <div className="md:col-span-8 bg-gradient-to-r from-[#181124] via-[#131929] to-[#0c1220] border border-white/[0.08] rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden relative">
              {/* Connected Avatars & Text */}
              <div className="flex items-center gap-3.5 z-10">
                <div className="flex -space-x-2.5 overflow-hidden">
                  <img
                    className="inline-block h-8 w-8 rounded-full ring-2 ring-[#131929]"
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100"
                    alt="Dev 1"
                  />
                  <img
                    className="inline-block h-8 w-8 rounded-full ring-2 ring-[#131929]"
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100"
                    alt="Dev 2"
                  />
                  <img
                    className="inline-block h-8 w-8 rounded-full ring-2 ring-[#131929]"
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"
                    alt="Dev 3"
                  />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className="text-rose-400">Developer discovery</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Browse public GitHub profiles from India or connect with DevTinder members.
                  </p>
                </div>
              </div>

              {/* World Connection Visual Lines */}
              <div className="hidden sm:flex items-center gap-2 opacity-60 z-10">
                <div className="h-0.5 w-16 bg-gradient-to-r from-rose-500/50 to-purple-500/50"></div>
                <img
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80"
                  alt="Dev Network"
                  className="w-7 h-7 rounded-full ring-1 ring-purple-400"
                />
              </div>

              {/* Ambient purple backlight */}
              <div className="absolute top-0 right-0 w-48 h-full bg-purple-600/10 blur-2xl pointer-events-none"></div>
            </div>
          </div>

          <div className="flex gap-2" role="group" aria-label="Discovery source">
            <button type="button" onClick={() => setSource("github")} aria-pressed={source === "github"} className="rounded-xl border border-white/15 px-3 py-2 text-xs aria-pressed:bg-rose-500/25">
              GitHub · India
            </button>
            <button type="button" onClick={() => setSource("members")} aria-pressed={source === "members"} className="rounded-xl border border-white/15 px-3 py-2 text-xs aria-pressed:bg-rose-500/25">
              DevTinder members
            </button>
          </div>
          {showingCurrentQuery && error && feed.length > 0 && (
            <p role="status" className="text-xs text-slate-300">
              {error} <button type="button" className="underline" onClick={() => getFeed(page + 1, cursor)}>Retry</button>
            </p>
          )}

          {/* Main Discover Area: Filters (Left) + 3D Swipe Deck (Right) */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Filters Panel */}
            {source === "members" && <FiltersPanel
              filters={filters}
              setFilters={setFilters}
              onReset={() => setSearchQuery("")}
            />}

            {/* 3D Stack Swipe Deck with Continuous Infinite Pagination & Detail Modal */}
            <SwipeDeck
              profiles={showingCurrentQuery ? feed : []}
              onAction={handleAction}\n              onBlocked={(id) => setFeed((current) => current.filter((member) => member._id !== id))}
              onLoadMore={source === "members" ? loadMoreFeed : undefined}
              onRefresh={() => getFeed(1)}
              loading={loading || !showingCurrentQuery}
              error={error}
            />
          </div>
          {source === "github" && hasMore && !error && (
            <button type="button" disabled={loading} onClick={loadMoreFeed} className="self-center rounded-xl border border-white/15 px-4 py-2 text-xs disabled:opacity-50">
              {loading ? "Loading GitHub profiles…" : "Load more GitHub profiles"}
            </button>
          )}
        </main>

        {/* 3. Right Sidebar Activity & Top Matches Column - Scrolls internally with proper margins */}
        <div className="hidden xl:block w-84 flex-shrink-0 p-4 lg:p-5 border-l border-white/[0.08] bg-[#090d16] h-full overflow-y-auto">
          <ActivityPanel />
        </div>
      </div>
    </div>
  );
};

export default Feed;
\n\n\n\n\n