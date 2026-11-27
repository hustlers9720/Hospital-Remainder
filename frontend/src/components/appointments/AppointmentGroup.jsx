import { Link } from "react-router-dom";
import { StatusBadge } from "../common/StatusBadge";

export function AppointmentGroup({ title, items }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-2xl text-hospital-dark">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">None yet.</p>
      ) : (
        <ul className="mt-3">
          {items.map((item) => (
            <li key={item.id} className="list-row flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#0b1f3a]">{item.doctor?.name}</p>
                <p className="text-sm text-slate-500">
                  {item.displayWhen} · {item.doctor?.specialization}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge value={item.status} />
                <Link to={`/appointments/${item.id}`} className="text-link text-sm">
                  Details
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
