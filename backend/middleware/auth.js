import jwt from "jsonwebtoken";
import { HttpError } from "../utils/httpError.js";

export function requireAuth(roles = []) {
  return (req, _res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return next(new HttpError(401, "Please sign in."));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (!payload?.id || !payload?.role) return next(new HttpError(401, "Please sign in."));
      req.user = {
        id: String(payload.id),
        name: String(payload.name || ""),
        email: String(payload.email || ""),
        role: payload.role,
      };
      if (roles.length && !roles.includes(req.user.role)) {
        return next(new HttpError(403, "You do not have access to this action."));
      }
      return next();
    } catch {
      return next(new HttpError(401, "Please sign in."));
    }
  };
}
