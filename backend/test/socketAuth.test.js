import assert from "node:assert/strict";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import socketAuth from "../src/sockets/socketAuth.js";

const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "test-secret";

after(() => {
  if (originalSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalSecret;
  }
});

test("accepts a valid token and attaches the user ID", async () => {
  const token = jwt.sign({ userId: "user-123" }, process.env.JWT_SECRET);
  const socket = { handshake: { auth: { token } }, data: {} };

  await new Promise((resolve, reject) => {
    socketAuth(socket, (error) => error ? reject(error) : resolve());
  });

  assert.equal(socket.data.userId, "user-123");
});

test("rejects a missing token", async () => {
  const error = await new Promise((resolve) => {
    socketAuth({ handshake: { auth: {} }, data: {} }, resolve);
  });

  assert.equal(error.message, "Authentication required.");
});
