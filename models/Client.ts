import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type ShagunType = "cash" | "upi" | "gift" | "both";

export interface IClient extends Document {
  customerId: Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  shagunAmount?: number;
  shagunType?: ShagunType;
  shagunNote?: string;
  shagunReceivedAt?: Date;
  invitationSent?: boolean;
  invitationSentAt?: Date;
  status: "active" | "archived";
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema = new Schema<IClient>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Owner Customer ID is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    shagunAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    shagunType: {
      type: String,
      enum: ["cash", "upi", "gift", "both"],
      default: "cash",
    },
    shagunNote: {
      type: String,
      trim: true,
    },
    shagunReceivedAt: {
      type: Date,
    },
    invitationSent: {
      type: Boolean,
      default: false,
    },
    invitationSentAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

ClientSchema.index({ customerId: 1, status: 1 });

const Client: Model<IClient> =
  mongoose.models.Client || mongoose.model<IClient>("Client", ClientSchema);

export default Client;
