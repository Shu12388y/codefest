import { UserAuth } from "../../../../schema/user-auth/userAuth.model.js";

type NewUserAuth = {
  firstname: string;
  lastname?: string;
  email: string;
  password: string;
};

export class UserAuthRepo {
  static async existsByEmail(email: string) {
    return UserAuth.exists({ email });
  }

  static async findByEmailWithPassword(email: string) {
    return UserAuth.findOne({ email }).select("+password");
  }

  static async create(data: NewUserAuth) {
    return UserAuth.create(data);
  }
}
