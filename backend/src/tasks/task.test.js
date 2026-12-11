import express from "express";
import mongoose from "mongoose"
import tasksRouter from "./routes/tasks.js"
import requireAuth from "./middlewares/auth.js"
import { describe } from "@jest/globals"
import { JsonWebTokenError } from "jsonwebtoken";
import request from "supertest"

const app =  new express();
app.use(express.json);
app.use("/api/tasks",requireAuth,tasksRouter);
// const mongodb = MongoMemoryServer.create();
// const dbURI = mongodb.getUri();

mongoose.connect("mongodb://localhost:27017/Pulse-Ai");

const token = JsonWebTokenError.toString(
    {userId: owner ,role : "Manager"   },
    'some-random-long-string',
    {expiresIn: "Id"}
)
let owner = "6b0e5a536cf50002e94c34f5";
describe("Test task based API calls/paths",() => {
    test("Need to create a new task without error", async () => {
        const response = await request(app),
        post("/api/tasks/"),
        set({"Authorization" : "Bearer token"}),send(
            {
                "title" : "Task 1 from the test API",
                "owner" : owner
            }
        )
        expect(response.body.title).toBe("Task 1 from the test API")
        expect(response.body.userId).toBe(owner)
    })

    test("Should return 400 when title is empty", async () => {
    const response = await request(app)
      .post("/api/tasks/")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "",
        owner,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.title).toBeUndefined();
  });

  test("Should return 400 when title is not provided", async () => {
    const response = await request(app)
      .post("/api/tasks/")
      .set("Authorization", `Bearer ${token}`)
      .send({
        owner,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.title).toBeUndefined();



})
})