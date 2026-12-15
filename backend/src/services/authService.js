const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
const env = require("../config/env");
const HttpError = require("../utils/httpError");
const { nextId } = require("../utils/ids");

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    active: user.active,
  };
}

async function status() {
  const adminCount = await prisma.user.count({
    where: { role: "Administrator", active: true },
  });
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  return {
    hasAdmin: adminCount > 0,
    labName: settings?.labName || "SHIFA COMPUTERISED LABORATORY",
  };
}

async function setup({ name, username, password }) {
  const adminCount = await prisma.user.count({
    where: { role: "Administrator", active: true },
  });
  if (adminCount > 0) {
    throw new HttpError(409, "An administrator account already exists");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const id = await nextId(tx, "user", "U");
    const created = await tx.user.create({
      data: { id, name, username, passwordHash, role: "Administrator", active: true },
    });
    await tx.settings.upsert({
      where: { id: 1 },
      update: { adminName: name, username, role: "Administrator" },
      create: { id: 1, adminName: name, username, role: "Administrator" },
    });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Administrator account created: ${name}` },
    });
    return created;
  });

  return { token: signToken(user), user: publicUser(user) };
}

async function login({ username, password }) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    throw new HttpError(401, "Invalid username or password");
  }
  if (!user.active) {
    throw new HttpError(403, "This account has been deactivated");
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, "Invalid username or password");
  }
  return { token: signToken(user), user: publicUser(user) };
}

async function forgotPassword({ name, username, password }) {
  const user = await prisma.user.findFirst({
    where: { name, username, role: "Administrator", active: true },
  });
  if (!user) {
    throw new HttpError(422, "Account verification failed");
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    const activityId = await nextId(tx, "activity", "ACT");
    await tx.activity.create({
      data: { id: activityId, text: `Password reset for administrator: ${user.name}` },
    });
  });
  return { message: "Password reset successfully" };
}

async function currentUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError(404, "User not found");
  }
  return publicUser(user);
}

module.exports = { status, setup, login, forgotPassword, currentUser, publicUser };
