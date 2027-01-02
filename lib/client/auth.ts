import { db, deleteKv, setKv } from "@/lib/db";
import type { UserAccount } from "@/lib/types";

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateSalt(length = 16): string {
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  return toHex(buf);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  const actual = await hashPassword(password, salt);
  return timingSafeEqual(actual, expectedHash);
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
}

export interface AuthResult {
  ok: boolean;
  user?: UserAccount;
  error?: string;
}

export async function registerUser(input: {
  username: string;
  email: string;
  displayName: string;
  password: string;
  rememberMe: boolean;
}): Promise<AuthResult> {
  const username = normalizeUsername(input.username);
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim() || username;
  if (username.length < 3) return { ok: false, error: "Username must have at least 3 characters." };
  if (input.password.length < 6) return { ok: false, error: "Password must have at least 6 characters." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const existing = await db.users.where("username").equals(username).first();
  if (existing) return { ok: false, error: "That username already exists. Log in instead." };

  const salt = generateSalt();
  const passwordHash = await hashPassword(input.password, salt);
  const now = Date.now();
  const user: UserAccount = {
    id: `u_${now}_${generateSalt(4)}`,
    username,
    email,
    displayName,
    passwordHash,
    salt,
    rememberMe: input.rememberMe,
    createdAt: now,
    lastLoginAt: now,
  };

  await db.users.put(user);
  if (input.rememberMe) {
    await setKv("authUserId", user.id);
  } else {
    await deleteKv("authUserId");
  }
  await setKv("guestMode", false);
  return { ok: true, user };
}

export async function loginUser(input: {
  identifier: string;
  password: string;
  rememberMe: boolean;
}): Promise<AuthResult> {
  const raw = input.identifier.trim().toLowerCase();
  if (!raw || !input.password) {
    return { ok: false, error: "Enter your username or email and password." };
  }
  const byUsername = await db.users.where("username").equals(normalizeUsername(raw)).first();
  const user = byUsername ?? (await db.users.where("email").equals(raw).first());
  if (!user) return { ok: false, error: "Account not found. Check your username or create an account." };

  const valid = await verifyPassword(input.password, user.salt, user.passwordHash);
  if (!valid) return { ok: false, error: "Password does not match." };

  const updated: UserAccount = { ...user, rememberMe: input.rememberMe, lastLoginAt: Date.now() };
  await db.users.put(updated);
  if (input.rememberMe) {
    await setKv("authUserId", updated.id);
  } else {
    await deleteKv("authUserId");
  }
  await setKv("guestMode", false);
  return { ok: true, user: updated };
}

export async function getRememberedUser(): Promise<UserAccount | null> {
  const row = await db.kv.get("authUserId");
  const id = typeof row?.value === "string" ? row.value : "";
  if (!id) return null;
  const user = await db.users.get(id);
  return user ?? null;
}

export async function logoutUser(): Promise<void> {
  await deleteKv("authUserId");
  await setKv("guestMode", false);
}

export async function enterGuestMode(): Promise<void> {
  await deleteKv("authUserId");
  await setKv("guestMode", true);
}

export async function updateAccountIdentity(patch: {
  username?: string;
  displayName?: string;
  email?: string;
}): Promise<AuthResult> {
  const current = await getRememberedUser();
  if (!current) return { ok: true };
  const nextUsername = patch.username ? normalizeUsername(patch.username) : current.username;
  if (nextUsername.length < 3) {
    return { ok: false, error: "Username must have at least 3 characters." };
  }
  if (nextUsername !== current.username) {
    const taken = await db.users.where("username").equals(nextUsername).first();
    if (taken && taken.id !== current.id) {
      return { ok: false, error: "That username is already used by another local account." };
    }
  }
  const nextEmail = patch.email !== undefined ? patch.email.trim().toLowerCase() : current.email;
  if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  const updated: UserAccount = {
    ...current,
    username: nextUsername,
    displayName: patch.displayName?.trim() || current.displayName,
    email: nextEmail,
  };
  await db.users.put(updated);
  return { ok: true, user: updated };
}
