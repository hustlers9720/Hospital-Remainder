import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";
import { StatusBadge } from "../components/common/StatusBadge";

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const data = await api.get("/notifications");
    setItems(data.notifications);
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function markRead() {
    try {
      await api.patch("/notifications");
      await load();
      toast.success("Notifications marked as read.");
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <div className="px-4 py-10">Loading notifications…</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-hospital-dark">Notifications</h1>
          <p className="text-sm text-slate-500">In-app copies of appointment and reminder messages.</p>
        </div>
        <button type="button" onClick={markRead} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium">
          Mark all read
        </button>
      </div>
      {error ? <p className="rounded-lg bg-rose-50 p-3 text-rose-700">{error}</p> : null}
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-sm text-slate-500 ring-1 ring-sky-100">No notifications yet. Reminder emails also appear here when they are sent.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className={`rounded-2xl bg-white p-4 ring-1 ring-sky-100 ${item.readAt ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{item.message}</p>
                </div>
                <StatusBadge value={item.deliveryStatus} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {item.channel} · {new Date(item.createdAt).toLocaleString()}
                {item.appointmentId ? (
                  <>
                    {" · "}
                    <Link to={`/appointments/${item.appointmentId}`} className="text-hospital">
                      View appointment
                    </Link>
                  </>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
