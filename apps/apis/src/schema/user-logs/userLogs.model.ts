import mongoose from "mongoose";

const userLogsSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      requird: true,
    },
    service:{
        type:String
    },
    serviceType:{
        type:String
    }
  },
  {
    timestamps: true,
  },
);

export const UserLogs =
  mongoose.models.userlogs || mongoose.model("userlog", userLogsSchema);
