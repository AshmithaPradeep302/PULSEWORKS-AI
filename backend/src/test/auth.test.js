import requireAuth from "../middleware/auth";
import { expect, test, describe } from "@babel/core";

describe("Authentication Middleware", () => {
    req= {
        headers: {}
    }
    test("Auth head is missing" , () => {
        req = { headers : {
            auhtorization: "Bearer tokenGoesHere"
        }}
        requireAuth(req,res,next);
        expect(res.status).toBe(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login required"});
        expect(next).not.toHaveBeenCalledWith();

    })

    test("Auth token is valid", () => {
        let token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2N2Y0ZDI3YjQyYjA0MDAwMTQxZDAwMDAiLCJpYXQiOjE2OTg4NzQ4MDAsImV4cCI6MTY5ODg3ODQwMH0.7k8z8v8z8v8z8v8z8v8z8v8z8v8z8v8z8v8z8v8z8"
        req = { headers : {
            authorization: `Bearer ${token}`
        }}
        requireAuth(req,res,next);
        expect(next).toHaveBeenCalledWith(1);
    })

})

