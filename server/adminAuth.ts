import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Request, Response, NextFunction } from "express";
import {
  appendAudit,
  deleteSession,
  deleteUserSessions,
  findSession,
  readState,
  saveSession,
  writeState,
} from "./database";

export type AdminRole =
  | "super-admin"
  | "pastoral"
  | "finance"
  | "secretariat"
  | "protocol";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  roleLabel: string;
  phone?: string;
  /** Can sign in. False while a request is pending or after a suspension. */
  isActive: boolean;
  /** Asked for access through the staff page; not yet approved. */
  pending?: boolean;
  /** The ministry or department the person said they serve in. */
  department?: string;
  /** Set when an administrator chose the password: the owner must replace it. */
  mustChangePassword?: boolean;
  failedLogins?: number;
  lockedUntil?: string;
  passwordHash: string;
  createdAt: string;
  lastLogin?: string;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_COOKIE = "wt_admin_session";
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 10;

const dataPath = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "admin-users.json");

const seedUsers = [
  {
    id: "staff-1",
    name: "Rev. Gabriel Dela",
    email: process.env.ADMIN_EMAIL || "shepherd@wisdomtemple.org",
    role: "super-admin" as const,
    roleLabel: "Senior Minister & Head Administrator",
    phone: "+233 24 500 9764",
    password:
      process.env.ADMIN_PASSWORD ||
      (process.env.NODE_ENV === "production" ? "" : "7788"),
  },
];

const roleLabels: Record<AdminRole, string> = {
  "super-admin": "Senior Minister & Head Administrator",
  finance: "Treasury & Accounts Officer",
  pastoral: "Pastoral Care & Prayer Lead",
  secretariat: "Secretariat & Correspondence",
  protocol: "Protocol & Guest Reception",
};

/* ------------------------------------------------------------------ */
/* Passwords                                                           */
/* ------------------------------------------------------------------ */

function hashPassword(
  password: string,
  salt = crypto.randomBytes(16).toString("hex"),
) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string) {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
}

// Checked against unknown emails too, so a wrong email takes as long as a
// wrong password and the response time doesn't reveal who has an account.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString("hex"));

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password123", "1234567890", "0123456789",
  "qwertyuiop", "iloveyou", "jesusislord", "godisgood", "wisdomtemple",
  "wisdomtemple1", "welcome123", "admin12345", "changeme123",
]);

/** Returns why a new password isn't acceptable, or null when it is. */
export function passwordProblem(password: string, email = "", name = "") {
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > 200) return "Use a shorter password.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    return "Use a mix of letters and numbers.";
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return "That password is too easy to guess.";
  const emailName = email.split("@")[0]?.toLowerCase();
  if (emailName && emailName.length >= 4 && lower.includes(emailName))
    return "Don't use your email address in your password.";
  const firstName = name.trim().split(/\s+/).find((part) => part.length >= 4 && !part.endsWith("."));
  if (firstName && lower.includes(firstName.toLowerCase()))
    return "Don't use your name in your password.";
  return null;
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

async function readUsers(): Promise<AdminUser[]> {
  const storedUsers = readState<AdminUser[] | null>("admin-users", null);
  if (storedUsers) return storedUsers;

  try {
    const raw = await fs.readFile(dataPath, "utf8");
    const users = JSON.parse(raw) as AdminUser[];
    writeState("admin-users", users);
    return users;
  } catch {
    if (!seedUsers[0].password) {
      throw new Error(
        "ADMIN_PASSWORD must be configured before creating production admin credentials.",
      );
    }
    await fs.mkdir(path.dirname(dataPath), { recursive: true });
    const users: AdminUser[] = seedUsers.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      roleLabel: user.roleLabel,
      phone: user.phone,
      isActive: true,
      passwordHash: hashPassword(user.password),
      createdAt: new Date().toISOString(),
    }));
    await fs.writeFile(dataPath, JSON.stringify(users, null, 2), "utf8");
    writeState("admin-users", users);
    return users;
  }
}

async function writeUsers(users: AdminUser[]) {
  writeState("admin-users", users);
}

function publicUser(user: AdminUser) {
  const { passwordHash: _passwordHash, failedLogins: _failed, ...safeUser } = user;
  return safeUser;
}

const activeSuperAdmins = (users: AdminUser[]) =>
  users.filter((user) => user.role === "super-admin" && user.isActive && !user.pending);

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

function setSessionCookie(res: Response, token: string) {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`,
  );
}

function readSessionToken(req: Request) {
  const cookieHeader = req.headers.cookie || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(`${SESSION_COOKIE}=`.length);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

function startSession(res: Response, userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  saveSession(hashToken(token), userId, Date.now() + SESSION_TTL_MS);
  setSessionCookie(res, token);
}

/* ------------------------------------------------------------------ */
/* Sign in, sign out, request access                                   */
/* ------------------------------------------------------------------ */

export async function loginAdmin(req: Request, res: Response) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const users = await readUsers();
  const user = users.find((candidate) => candidate.email.toLowerCase() === email);

  if (user?.lockedUntil && Date.parse(user.lockedUntil) > Date.now()) {
    const minutes = Math.ceil((Date.parse(user.lockedUntil) - Date.now()) / 60000);
    res.status(423).json({
      error: `This account is locked after too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}, or ask the head administrator to reset your password.`,
    });
    return;
  }

  const passwordMatches = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    if (user) {
      user.failedLogins = (user.failedLogins || 0) + 1;
      if (user.failedLogins >= MAX_FAILED_LOGINS) {
        user.failedLogins = 0;
        user.lockedUntil = new Date(Date.now() + LOCKOUT_MS).toISOString();
        appendAudit(user.email, "locked", "staff", user.id);
      }
      await writeUsers(users);
      appendAudit(user.email, "login-failed", "staff", user.id);
    }
    res.status(401).json({ error: "That email and password don't match a staff account." });
    return;
  }

  // The password was right, so it's safe to say why the door stays shut.
  if (user.pending) {
    res.status(403).json({
      error: `Thank you, ${user.name.split(" ")[0]}. Your request is waiting for the head administrator to approve it. You can sign in as soon as it is approved.`,
    });
    return;
  }
  if (!user.isActive) {
    res.status(403).json({
      error: "This account is suspended. Please speak to the head administrator.",
    });
    return;
  }

  user.failedLogins = 0;
  delete user.lockedUntil;
  user.lastLogin = new Date().toISOString();
  await writeUsers(users);
  appendAudit(user.email, "login", "staff", user.id);
  startSession(res, user.id);
  res.json({ user: publicUser(user) });
}

export function logoutAdmin(req: Request, res: Response) {
  const token = readSessionToken(req);
  if (token) deleteSession(hashToken(token));
  clearSessionCookie(res);
  res.status(204).end();
}

/** A staff member asks for an account. It stays closed until approved. */
export async function requestAccess(req: Request, res: Response) {
  const body = req.body || {};
  // A hidden field people never see; form-filling bots do.
  if (body.website) {
    res.status(202).json({ ok: true });
    return;
  }

  const name = String(body.name || "").trim().slice(0, 120);
  const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
  const phone = String(body.phone || "").trim().slice(0, 40);
  const department = String(body.department || "").trim().slice(0, 120);
  const password = String(body.password || "");
  const role = body.role as AdminRole;

  if (!name || !email || !department) {
    res.status(400).json({ error: "Please fill in your name, email and department." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (!Object.hasOwn(roleLabels, role) || role === "super-admin") {
    res.status(400).json({ error: "Please choose the area you'll be working in." });
    return;
  }
  const problem = passwordProblem(password, email, name);
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  const users = await readUsers();
  // Answer the same way whether or not the email is taken, so the form
  // can't be used to find out who has an account.
  if (!users.some((user) => user.email.toLowerCase() === email)) {
    const user: AdminUser = {
      id: `staff-${crypto.randomUUID()}`,
      name,
      email,
      phone: phone || undefined,
      department,
      role,
      roleLabel: roleLabels[role],
      isActive: false,
      pending: true,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    await writeUsers(users);
    appendAudit(email, "access-requested", "staff", user.id);
  }
  res.status(202).json({ ok: true });
}

/* ------------------------------------------------------------------ */
/* Guards                                                              */
/* ------------------------------------------------------------------ */

/** Routes a staff member may still use before replacing a temporary password. */
const PASSWORD_CHANGE_ROUTES = new Set(["/api/admin/session", "/api/admin/password"]);

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = readSessionToken(req);
  const tokenHash = token ? hashToken(token) : undefined;
  const session = tokenHash ? findSession(tokenHash) : undefined;
  if (!session || session.expiresAt <= Date.now()) {
    if (tokenHash) deleteSession(tokenHash);
    res.status(401).json({ error: "Please sign in again." });
    return;
  }

  const users = await readUsers();
  const user = users.find(
    (candidate) => candidate.id === session.userId && candidate.isActive && !candidate.pending,
  );
  if (!user) {
    deleteSession(tokenHash!);
    res.status(401).json({ error: "This account can no longer sign in." });
    return;
  }

  if (user.mustChangePassword && !PASSWORD_CHANGE_ROUTES.has(req.path)) {
    res.status(403).json({
      error: "Please choose your own password before continuing.",
      code: "password-change-required",
    });
    return;
  }

  res.locals.adminUser = publicUser(user);
  res.locals.sessionTokenHash = tokenHash;
  next();
}

export async function getAdminSession(req: Request, res: Response) {
  await requireAdmin(req, res, () => {
    res.json({ user: res.locals.adminUser });
  });
}

export function requireRole(...roles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.adminUser as { role?: AdminRole } | undefined;
    if (!user || !roles.includes(user.role as AdminRole)) {
      res
        .status(403)
        .json({ error: "Your role doesn't include this section." });
      return;
    }
    next();
  };
}

/* ------------------------------------------------------------------ */
/* A staff member's own password                                       */
/* ------------------------------------------------------------------ */

export async function changeOwnPassword(req: Request, res: Response) {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  const users = await readUsers();
  const user = users.find((candidate) => candidate.id === res.locals.adminUser?.id);
  if (!user) {
    res.status(401).json({ error: "Please sign in again." });
    return;
  }
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    res.status(400).json({ error: "Your current password isn't right." });
    return;
  }
  if (currentPassword === newPassword) {
    res.status(400).json({ error: "Choose a password you haven't used here before." });
    return;
  }
  const problem = passwordProblem(newPassword, user.email, user.name);
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  user.passwordHash = hashPassword(newPassword);
  delete user.mustChangePassword;
  await writeUsers(users);
  // Sign out every other device that knew the old password.
  deleteUserSessions(user.id, res.locals.sessionTokenHash);
  appendAudit(user.email, "password-changed", "staff", user.id);
  res.json({ user: publicUser(user) });
}

/* ------------------------------------------------------------------ */
/* Staff directory (head administrator only)                           */
/* ------------------------------------------------------------------ */

export async function listStaff(_req: Request, res: Response) {
  const users = await readUsers();
  res.json({ users: users.map(publicUser) });
}

export async function createStaff(req: Request, res: Response) {
  const { name, email, phone, role, password, department } = req.body || {};
  if (!name || !email || !password || !Object.hasOwn(roleLabels, role)) {
    res
      .status(400)
      .json({ error: "Name, email, role and a temporary password are required." });
    return;
  }
  const problem = passwordProblem(String(password));
  if (problem) {
    res.status(400).json({ error: problem });
    return;
  }

  const users = await readUsers();
  const normalisedEmail = String(email).trim().toLowerCase();
  if (users.some((user) => user.email.toLowerCase() === normalisedEmail)) {
    res
      .status(409)
      .json({ error: "A staff account with that email already exists." });
    return;
  }

  const user: AdminUser = {
    id: `staff-${crypto.randomUUID()}`,
    name: String(name).trim(),
    email: normalisedEmail,
    phone: phone ? String(phone).trim() : undefined,
    department: department ? String(department).trim() : undefined,
    role,
    roleLabel: roleLabels[role as AdminRole],
    isActive: true,
    mustChangePassword: true,
    passwordHash: hashPassword(String(password)),
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  await writeUsers(users);
  appendAudit(res.locals.adminUser?.email ?? "?", "staff-created", "staff", user.id);
  res.status(201).json({ user: publicUser(user) });
}

export async function updateStaff(req: Request, res: Response) {
  const users = await readUsers();
  const user = users.find((candidate) => candidate.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: "Staff account not found." });
    return;
  }
  const actor = res.locals.adminUser as { id: string; email: string } | undefined;
  const isSelf = user.id === actor?.id;
  const body = req.body || {};

  if (body.role !== undefined && !Object.hasOwn(roleLabels, body.role)) {
    res.status(400).json({ error: "Unknown role." });
    return;
  }
  if (isSelf && (body.isActive === false || (body.role && body.role !== user.role))) {
    res.status(400).json({ error: "You can't suspend yourself or change your own role." });
    return;
  }
  if (body.password) {
    const problem = passwordProblem(String(body.password));
    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }
  }

  const wasSuperAdmin = user.role === "super-admin" && user.isActive && !user.pending;
  if (body.approve === true) {
    user.pending = false;
    user.isActive = true;
  }
  if (typeof body.isActive === "boolean" && !user.pending) user.isActive = body.isActive;
  if (body.role) {
    user.role = body.role;
    user.roleLabel = roleLabels[body.role as AdminRole];
  }
  if (wasSuperAdmin && activeSuperAdmins(users).length === 0) {
    res.status(400).json({ error: "The church needs at least one active head administrator." });
    return;
  }
  if (body.password) {
    user.passwordHash = hashPassword(String(body.password));
    user.mustChangePassword = true;
    user.failedLogins = 0;
    delete user.lockedUntil;
  }
  if (body.unlock === true) {
    user.failedLogins = 0;
    delete user.lockedUntil;
  }

  await writeUsers(users);
  // A suspension, a role change or a new password ends their open sessions.
  if (!user.isActive || body.role || body.password) deleteUserSessions(user.id);
  const action = body.approve ? "approved" : body.password ? "password-reset" : body.role ? "role-changed" : typeof body.isActive === "boolean" ? (body.isActive ? "reactivated" : "suspended") : "updated";
  appendAudit(actor?.email ?? "?", action, "staff", user.id);
  res.json({ user: publicUser(user) });
}

export async function removeStaff(req: Request, res: Response) {
  const users = await readUsers();
  if (req.params.id === res.locals.adminUser?.id) {
    res.status(400).json({ error: "You can't remove your own account." });
    return;
  }
  const remaining = users.filter((user) => user.id !== req.params.id);
  if (remaining.length === users.length) {
    res.status(404).json({ error: "Staff account not found." });
    return;
  }
  if (activeSuperAdmins(remaining).length === 0) {
    res.status(400).json({ error: "The church needs at least one active head administrator." });
    return;
  }
  await writeUsers(remaining);
  deleteUserSessions(String(req.params.id));
  appendAudit(res.locals.adminUser?.email ?? "?", "removed", "staff", String(req.params.id));
  res.status(204).end();
}
