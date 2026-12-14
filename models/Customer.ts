import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICustomer extends Document {
  name: string;
  email: string;
  otp?: string;
  avatar?: string;
  defaultShagun?: {
    qrUrl?: string;
    upiId?: string;
    label?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    otp: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      trim: true,
    },
    defaultShagun: {
      qrUrl: { type: String, default: "", trim: true },
      upiId: { type: String, default: "", trim: true },
      label: { type: String, default: "Shagun & Blessings", trim: true },
    },
  },
  {
    timestamps: true,
    collection: "customers",
  }
);

if (
  mongoose.models.Customer &&
  !mongoose.models.Customer.schema.path("defaultShagun.upiId")
) {
  delete mongoose.models.Customer;
}

const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>("Customer", CustomerSchema);

export default Customer;
