export function notFound(_req, res) {
  res.status(404).json({ error: "Route not found." });
}

export function errorHandler(err, _req, res, _next) {
  if (res.headersSent) return;
  if (err?.name === "CastError") {
    res.status(400).json({ error: "Invalid id." });
    return;
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "record";
    const message =
      field.includes("startsAt") || field === "doctorId"
        ? "That slot was just taken. Pick another time."
        : "That record already exists.";
    res.status(409).json({ error: message });
    return;
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? "Something went wrong." : err.message || "Something went wrong.",
  });
}
