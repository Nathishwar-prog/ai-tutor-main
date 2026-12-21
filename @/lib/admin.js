import { currentUser } from "./session";

const admins = (process.env.ADMIN_EMAILS || "").split(",").map(e => e.trim().toLowerCase()).filter(Boolean);

export async function getAdminUser() {
  const user = await currentUser();
  if (!user || !admins.includes(user.email)) return null;
  return { id: user.id, email: user.email, name: user.name, imageUrl: user.avatar };
}

export async function isAdmin() {
  return Boolean(await getAdminUser());
}

export async function requireAdmin() {
  const admin = await getAdminUser();
  if (!admin) throw new Error("Unauthorized: Admin access required");
  return admin;
}
