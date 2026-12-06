import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type RsvpStatus = "pending" | "attending" | "declined";
export type GuestSide = "bride" | "groom";
export type GuestCategory =
  | "family"
  | "relative"
  | "friend"
  | "neighbour"
  | "office"
  | "business"
  | "society"
  | "other";
export type DistributionStatus =
  | "not_sent"
  | "shared"
  | "sms_sent"
  | "delivered"
  | "viewed"
  | "rsvp_received";
export type DistributionChannel = "whatsapp" | "sms" | "link" | "manual";

export interface IGuest extends Document {
  weddingId: Types.ObjectId;
  customerId: Types.ObjectId;
  name: string;
  phone?: string;
  email?: string;
  inviteCode: string;
  invitedEvents: Types.ObjectId[];
  rsvpStatus: RsvpStatus;
  attendeeCount: number;
  attendingEvents: Types.ObjectId[];
  guestMessage?: string;
  dietaryPreference?: string;
  invitationSent: boolean;
  invitationSentAt?: Date;
  submittedAt?: Date;
  side: GuestSide;
  category: GuestCategory;
  familyGroup?: string;
  expectedMembers: number;
  address?: string;
  notes?: string;
  distributionStatus: DistributionStatus;
  channel?: DistributionChannel;
  viewedAt?: Date;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const GuestSchema = new Schema<IGuest>(
  {
    weddingId: {
      type: Schema.Types.ObjectId,
      ref: "Wedding",
      required: [true, "Wedding ID is required"],
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Owner Customer ID is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Guest name is required"],
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    inviteCode: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    invitedEvents: [
      {
        type: Schema.Types.ObjectId,
        ref: "WeddingEvent",
      },
    ],
    rsvpStatus: {
      type: String,
      enum: ["pending", "attending", "declined"],
      default: "pending",
      index: true,
    },
    attendeeCount: {
      type: Number,
      default: 1,
      min: 0,
    },
    attendingEvents: [
      {
        type: Schema.Types.ObjectId,
        ref: "WeddingEvent",
      },
    ],
    guestMessage: {
      type: String,
      trim: true,
    },
    dietaryPreference: {
      type: String,
      trim: true,
    },
    invitationSent: {
      type: Boolean,
      default: false,
    },
    invitationSentAt: {
      type: Date,
    },
    submittedAt: {
      type: Date,
    },
    side: {
      type: String,
      enum: ["bride", "groom"],
      default: "bride",
      index: true,
    },
    category: {
      type: String,
      enum: ["family", "relative", "friend", "neighbour", "office", "business", "society", "other"],
      default: "relative",
      index: true,
    },
    familyGroup: {
      type: String,
      trim: true,
    },
    expectedMembers: {
      type: Number,
      default: 1,
      min: 1,
    },
    address: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    distributionStatus: {
      type: String,
      enum: ["not_sent", "shared", "sms_sent", "delivered", "viewed", "rsvp_received"],
      default: "not_sent",
      index: true,
    },
    channel: {
      type: String,
      enum: ["whatsapp", "sms", "link", "manual"],
    },
    viewedAt: {
      type: Date,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
GuestSchema.index({ weddingId: 1, inviteCode: 1 }, { unique: true });
GuestSchema.index({ weddingId: 1, rsvpStatus: 1 });

const Guest: Model<IGuest> =
  mongoose.models.Guest || mongoose.model<IGuest>("Guest", GuestSchema);

export default Guest;
