"use server";

import { redirect } from "next/navigation";
import prisma from "@/app/lib/prisma";
import type { ActionState } from "@/app/lib/action-state";
import { createSession, deleteCurrentSession, getCurrentUser } from "@/app/lib/auth";
import { hashPassword, verifyPassword } from "@/app/lib/password";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function setupAdmin(_state: ActionState, formData: FormData): Promise<ActionState> {
  const hasAdmin = await prisma.user.count({ where: { role: "ADMIN" } });
  if (hasAdmin > 0) return { error: "Setup is already complete. Sign in instead." };

  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");
  const confirmPassword = text(formData, "confirmPassword");

  if (!validEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must contain at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords do not match." };

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
      mustChangePassword: false,
    },
  });
  await createSession(user.id);
  redirect("/admin");
}

export async function login(_state: ActionState, formData: FormData): Promise<ActionState> {
  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Incorrect email or password." };
  }

  await createSession(user.id);
  if (user.mustChangePassword) redirect("/change-password");
  redirect(user.role === "ADMIN" ? "/admin" : "/student");
}

export async function logout() {
  await deleteCurrentSession();
  redirect("/login");
}

export async function changePassword(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const password = text(formData, "password");
  const confirmPassword = text(formData, "confirmPassword");
  if (password.length < 8) return { error: "Password must contain at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords do not match." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(password), mustChangePassword: false },
  });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  await createSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/student");
}
