const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const { nextId } = require("../utils/ids");
const HttpError = require("../utils/httpError");

const SALT_ROUNDS = 10;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
  };
}

async function listUsers() {
  const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
  return users.map(publicUser);
}

async function createUser({ name, username, password, role, active }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  return prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "user", "U");
    const user = await tx.user.create({
      data: {
        id,
        name,
        username,
        passwordHash,
        role: role || "Staff",
        active: active !== false,
      },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `User added: ${user.name}` },
    });
    return publicUser(user);
  });
}

async function updateUser(id, { name, username, password, role, active }) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "User not found");

  const data = {};
  if (name !== undefined) data.name = name;
  if (username !== undefined) data.username = username;
  if (role !== undefined) data.role = role;
  if (active !== undefined) data.active = active;
  if (password) data.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  if (user.role === "Administrator" && (active === false || role === "Staff")) {
    const otherAdmins = await prisma.user.count({
      where: { role: "Administrator", active: true, id: { not: id } },
    });
    if (otherAdmins === 0) {
      throw new HttpError(422, "At least one active administrator account is required");
    }
  }

  const updated = await prisma.user.update({ where: { id }, data });
  return publicUser(updated);
}

async function toggleUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "User not found");
  if (user.role === "Administrator" && user.active) {
    const otherAdmins = await prisma.user.count({
      where: { role: "Administrator", active: true, id: { not: id } },
    });
    if (otherAdmins === 0) {
      throw new HttpError(422, "The only active administrator account cannot be deactivated");
    }
  }
  const updated = await prisma.user.update({
    where: { id },
    data: { active: !user.active },
  });
  await prisma.$transaction(async (tx) => {
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: {
        id: activityId,
        text: `User ${updated.active ? "activated" : "deactivated"}: ${updated.name}`,
      },
    });
  });
  return publicUser(updated);
}

async function deleteUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "User not found");
  if (user.role === "Administrator") {
    const admins = await prisma.user.count({
      where: { role: "Administrator", active: true },
    });
    if (admins <= 1) {
      throw new HttpError(422, "The only administrator account cannot be deleted");
    }
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `User deleted: ${user.name}` },
    });
  });
  return { message: "User deleted" };
}

module.exports = { listUsers, createUser, updateUser, toggleUser, deleteUser };
