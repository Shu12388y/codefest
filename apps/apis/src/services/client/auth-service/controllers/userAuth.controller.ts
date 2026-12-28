import type { Context } from "hono";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { BcryptDI } from "../../../../utils/bcrypt/bcrypt.js";
import { JWT } from "../../../../utils/jwt/jwt.js";
import { UserAuthRepo } from "../repo/userAuth.repo.js";
import {isDuplicateKeyError,isRecord,isValidEmail} from "../helpers/helpers.js";


export class UserAuthController {
  static async signup(c: Context) {
    try {
      await DB_CONNECT(ENV.DB_URI);
      const body: unknown = await c.req.json();

      if (!isRecord(body)) {
        c.status(400);
        return c.json({ message: "Invalid signup details" });
      }

      const firstname =
        typeof body.firstname === "string" ? body.firstname.trim() : "";
      const lastname =
        typeof body.lastname === "string" ? body.lastname.trim() : undefined;
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";

      if (
        !firstname ||
        !email ||
        !isValidEmail(email) ||
        password.length < 8 ||
        (body.lastname !== undefined && typeof body.lastname !== "string")
      ) {
        c.status(400);
        return c.json({
          message:
            "A first name, valid email, and password of at least 8 characters are required",
        });
      }

      if (await UserAuthRepo.existsByEmail(email)) {
        c.status(409);
        return c.json({ message: "An account with this email already exists" });
      }

      const hashedPassword = await BcryptDI.hashing(password);
      await UserAuthRepo.create({
        firstname,
        ...(lastname ? { lastname } : {}),
        email,
        password: hashedPassword,
      });

      c.status(201);
      return c.json({ message: "User created successfully" });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        c.status(409);
        return c.json({ message: "An account with this email already exists" });
      }

      console.error("User signup failed", error);
      c.status(500);
      return c.json({ message: "Internal server error" });
    }
  }

  static async login(c: Context) {
    try {
      await DB_CONNECT(ENV.DB_URI);
      const body: unknown = await c.req.json();

      if (
        !isRecord(body) ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
      ) {
        c.status(400);
        return c.json({ message: "Email and password are required" });
      }

      const email = body.email.trim().toLowerCase();
      const password = body.password;

      if (!isValidEmail(email) || !password) {
        c.status(400);
        return c.json({ message: "Email and password are required" });
      }

      const user = await UserAuthRepo.findByEmailWithPassword(email);
      if (!user || !(await BcryptDI.compare(password, user.password))) {
        c.status(401);
        return c.json({ message: "Invalid email or password" });
      }

      const token = new JWT(
        { sub: user._id.toString(), email: user.email, role: "client" },
        ENV.JWT_SECRET,
      ).generate();

      c.status(200);
      return c.json({
        message: "success",
        data: token,
        user: {
          id: user._id.toString(),
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("User login failed", error);
      c.status(500);
      return c.json({ message: "Internal server error" });
    }
  }
}
