import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";
import Sidebar from "../components/Dashboard/Sidebar";
import TopHeader from "../components/Dashboard/TopHeader";
import MemberSafety from "../components/common/MemberSafety";

function Conversation({ member, onBlocked }) {
  const userId = useSelector((store) => store.user._id);
  const [messages, setMessages] = useState([]);
  const [before, setBefore] = useState(undefined);
  const [draft, setDraft] = useState("");
  const [draftId, setDraftId] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const endpoint = "/conversations/" + member._id + "/messages";

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const { data } = await api.get(endpoint, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setMessages((current) => {
          const byId = new Map([...current, ...data.data].map((message) => [message._id, message]));
          return [...byId.values()].sort((a, b) => a._id.localeCompare(b._id));
        });
        setBefore((cursor) => cursor === undefined ? data.before : cursor);
      } catch (err) {
        if (!controller.signal.aborted) {
          if (err.response?.status === 404) {
            setMessages([]);
            setBefore(null);
          }
          setError(err.response?.status === 404 ? "This conversation is unavailable." : "Could not load messages.");
        }
      }
    }
    refresh();
    const timer = setInterval(refresh, 8000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [endpoint, attempt]);

  async function loadEarlier() {
    try {
      const { data } = await api.get(endpoint, { params: { before } });
      setMessages((current) => [...data.data, ...current.filter((row) => !data.data.some((old) => old._id === row._id))]);
      setBefore(data.before);
    } catch {
      setError("Could not load earlier messages.");
    }
  }

  async function send(event) {
    event.preventDefault();
    if (pending || !draft.trim()) return;
    const id = draftId || window.crypto.randomUUID();
    setDraftId(id);
    setPending(true);
    setError("");
    try {
      const { data } = await api.post(endpoint, { text: draft, clientMessageId: id });
      setMessages((current) => current.some((row) => row._id === data.data._id) ? current : [...current, data.data]);
      setDraft("");
      setDraftId(null);
    } catch {
      setError("Could not send your message. Your draft is still here.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="min-w-0 flex-1 space-y-4">
      <h2 className="text-lg font-bold">{member.firstName} {member.lastName}</h2>
      <MemberSafety memberId={member._id} onBlocked={onBlocked} />
      {error && <p role="alert">{error}{" "}
        <button type="button" className="underline" onClick={() => {
          setError("");
          setAttempt((value) => value + 1);
        }}>Reload messages</button>
      </p>}
      {before && <button type="button" className="underline" onClick={loadEarlier}>Load earlier messages</button>}
      <ol className="max-h-[50vh] space-y-2 overflow-y-auto" aria-label="Messages">
        {messages.map((message) => (
          <li key={message._id} className="rounded-xl bg-slate-900 p-3">
            <span className="text-xs text-slate-400">{message.senderId === userId ? "You" : member.firstName}</span>
            <p className="whitespace-pre-wrap break-words">{message.text}</p>
            {message.senderId !== userId && <MemberSafety memberId={member._id} messageId={message._id} />}
          </li>
        ))}
      </ol>
      <form onSubmit={send} className="flex gap-2">
        <textarea aria-label="Message" className="min-w-0 flex-1 rounded-xl bg-slate-900 p-3"
          value={draft} maxLength={2000} disabled={pending} onChange={(event) => {
            setDraft(event.target.value);
            setDraftId(null);
          }} />
        <button type="submit" disabled={pending || !draft.trim()} className="rounded-xl bg-rose-700 px-4 disabled:opacity-50">
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  );
}

export default function Messages() {
  const [params, setParams] = useSearchParams();
  const [members, setMembers] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const active = members?.find((member) => member._id === params.get("user")) ?? members?.[0];

  useEffect(() => {
    const controller = new AbortController();
    api.get("/user/connections", { signal: controller.signal })
      .then(({ data }) => setMembers(data.data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#070913] text-slate-100">
      <TopHeader />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-8">
          <h1 className="text-2xl font-bold">Messages</h1>
          {error ? <p role="alert">Could not load connections.{" "}
            <button type="button" className="underline" onClick={() => {
              setError(false);
              setAttempt((value) => value + 1);
            }}>Try again</button>
          </p> : !members ? <p role="status">Loading connections…</p> : !active ? <p>Accepted connections will appear here.</p> : (
            <div className="flex flex-col gap-6 lg:flex-row">
              <nav aria-label="Conversations" className="flex flex-wrap gap-2 lg:w-52 lg:flex-col">
                {members.map((member) => (
                  <button key={member._id} aria-pressed={member._id === active._id} type="button"
                    className="rounded-lg bg-slate-900 p-2 text-left aria-pressed:bg-rose-900"
                    onClick={() => setParams({ user: member._id })}>{member.firstName} {member.lastName}</button>
                ))}
              </nav>
              <Conversation key={active._id} member={active} onBlocked={() =>
                setMembers((current) => current.filter((member) => member._id !== active._id))
              } />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}\n\n\n