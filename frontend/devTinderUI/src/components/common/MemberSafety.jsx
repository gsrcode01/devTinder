import { useState } from "react";
import api from "../../utils/api";

export default function MemberSafety({ memberId, messageId, onBlocked }) {
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setFeedback("");
    setPending(true);
    try {
      await api.post("/members/" + memberId + "/" + action, { reason, messageId });
      if (action === "block") onBlocked?.();
      setFeedback(action === "report" ? "Report submitted." : "Member blocked.");
      setAction(null);
      setReason("");
    } catch {
      setFeedback("Could not save your action. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2 text-xs text-slate-300">
      {action ? (
        <form onSubmit={submit} className="space-y-2">
          {action === "report" ? (
            <label className="block">
              Why are you reporting this {messageId ? "message" : "member"}?
              <textarea className="mt-1 block w-full rounded bg-slate-900 p-2" required maxLength={500}
                value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
          ) : <p>Block this member and remove the conversation from both accounts?</p>}
          <button className="mr-4 text-rose-300" disabled={pending} type="submit">
            {action === "report" ? "Submit report" : "Confirm block"}
          </button>
          <button type="button" disabled={pending} onClick={() => setAction(null)}>Cancel</button>
        </form>
      ) : (
        <div className="flex gap-4">
          <button type="button" className="underline" onClick={() => setAction("report")}>
            Report {messageId ? "message" : "member"}
          </button>
          {!messageId && <button type="button" className="underline" onClick={() => setAction("block")}>Block member</button>}
        </div>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </div>
  );
}\n\n