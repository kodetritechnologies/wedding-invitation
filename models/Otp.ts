import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOtp extends Document {
  key: string;
  role: "admin" | "client";
  otp: string;
  expiresAt: Date;
  createdAt: Date;
}

const OtpSchema = new Schema<IOtp>(
  {
    key: { type: String, required: true, trim: true },
    role: { type: String, enum: ["admin", "client"], required: true },
    otp: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

OtpSchema.index({ key: 1, role: 1 }, { unique: true });

const Otp: Model<IOtp> =
  mongoose.models.Otp || mongoose.model<IOtp>("Otp", OtpSchema);

export default Otp;
