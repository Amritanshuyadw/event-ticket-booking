
import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

export type UserRole = "USER" | "ADMIN";

export interface AuthenticatedUser {
  userId: number;
  role: UserRole;
}

// Extend Express Request so we can attach the authenticated user.
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const authenticate: RequestHandler = (req, res, next) => {
  const authorizationHeader = req.headers.authorization;

  // 1. Check whether the Authorization header exists.
  if (!authorizationHeader) {
    res.status(401).json({ message: "Authorization token is required" });
    return;
  }

  // 2. Ensure the header follows the Bearer token format.
  const match = authorizationHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match || !match[1]) {
    res.status(401).json({ message: "Invalid authorization header" });
    return;
  }

  const token = match[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({ message: "Authentication is not configured" });
    return;
  }

  try {
    // 3. Verify the token's signature and expiration.
    const verified = jwt.verify(token, secret);

    // 4. Reject tokens whose payload is a string.
    if (typeof verified === "string") {
      res.status(401).json({ message: "Invalid token payload" });
      return;
    }

    // Add our custom JWT properties to the JwtPayload type.
    const decoded = verified as JwtPayload & {
      userId?: unknown;
      role?: unknown;
    };

    const userId = decoded.userId;
    const role = decoded.role;

    // 5. Validate the information inside the token.
    if (
      typeof userId !== "number" ||
      (role !== "USER" && role !== "ADMIN")
    ) {
      res.status(401).json({ message: "Invalid token payload" });
      return;
    }

    // 6. Attach authenticated user information to the request.
    req.user = { userId, role };

    // 7. Continue to the next middleware or controller.
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req, res, next) => {
    // Authentication must happen before authorization.
    if (!req.user) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    // Check whether the user's role is permitted.
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    next();
  };
}
