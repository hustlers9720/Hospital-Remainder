export function DoctorList({ doctors, doctorId, onSelect }) {
  return (
    <ul className="mt-3 space-y-2">
      {doctors.map((doctor) => (
        <li key={doctor.id}>
          <button
            type="button"
            onClick={() => onSelect(doctor.id)}
            className={`doctor-option text-sm ${doctorId === doctor.id ? "is-selected" : ""}`}
          >
            <span className="block font-medium">{doctor.name}</span>
            <span className="text-slate-500">
              {doctor.specialization} · {doctor.department}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
