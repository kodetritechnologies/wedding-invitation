import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IContactPerson {
  name: string;
  phone: string;
  relation: string;
}

export interface IWedding extends Document {
  customerId: Types.ObjectId;
  clientId?: Types.ObjectId;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: Date;
  venue: string;
  city: string;
  slug: string;
  templateId?: Types.ObjectId;
  templateContent?: Record<string, any>;
  status: "draft" | "published" | "archived";
  story?: string;
  familyMessage?: string;
  contactPersons: IContactPerson[];
  gallery?: Array<{
    _id?: string;
    url: string;
    category: string;
    caption?: string;
    showOnInvite: boolean;
  }>;
  vendorContacts?: Array<{
    _id?: string;
    name: string;
    phone: string;
    category: string;
    notes?: string;
  }>;
  settings: {
    allowPublicRsvp: boolean;
    showHeadcount: boolean;
    notifyOnRsvp: boolean;
    shagunEnabled?: boolean;
    shagunQrUrl?: string;
    shagunUpiId?: string;
    shagunLabel?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ContactPersonSchema = new Schema<IContactPerson>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    relation: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const WeddingSchema = new Schema<IWedding>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Owner Customer ID is required"],
      index: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      index: true,
    },
    title: {
      type: String,
      required: [true, "Wedding title is required"],
      trim: true,
    },
    brideName: {
      type: String,
      required: [true, "Bride name is required"],
      trim: true,
    },
    groomName: {
      type: String,
      required: [true, "Groom name is required"],
      trim: true,
    },
    weddingDate: {
      type: Date,
      required: [true, "Wedding date is required"],
      index: true,
    },
    venue: {
      type: String,
      required: [true, "Wedding venue is required"],
      trim: true,
    },
    city: {
      type: String,
      default: "Indore",
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Unique slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    templateId: {
      type: Schema.Types.ObjectId,
      ref: "InvitationTemplate",
      index: true,
    },
    templateContent: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    story: {
      type: String,
      trim: true,
    },
    familyMessage: {
      type: String,
      trim: true,
    },
    gallery: [
      {
        url: { type: String, required: true, trim: true },
        category: {
          type: String,
          enum: ["couple", "engagement", "pre-wedding", "family", "moments"],
          default: "couple",
        },
        caption: { type: String, trim: true },
        showOnInvite: { type: Boolean, default: true },
      },
    ],
    vendorContacts: [
      {
        name: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        category: {
          type: String,
          enum: ["caterer", "photographer", "decorator", "dj", "pandit", "family"],
          default: "caterer",
        },
        notes: { type: String, trim: true },
      },
    ],
    contactPersons: {
      type: [ContactPersonSchema],
      default: [],
    },
    settings: {
      allowPublicRsvp: {
        type: Boolean,
        default: true,
      },
      showHeadcount: {
        type: Boolean,
        default: true,
      },
      notifyOnRsvp: {
        type: Boolean,
        default: true,
      },
      shagunEnabled: {
        type: Boolean,
        default: false,
      },
      shagunQrUrl: {
        type: String,
        trim: true,
        default: "",
      },
      shagunUpiId: {
        type: String,
        trim: true,
        default: "",
      },
      shagunLabel: {
        type: String,
        trim: true,
        default: "Shagun & Blessings",
      },
    },
  },
  {
    timestamps: true,
  }
);

WeddingSchema.index({ customerId: 1, status: 1 });
WeddingSchema.index({ slug: 1, status: 1 });

const Wedding: Model<IWedding> =
  mongoose.models.Wedding || mongoose.model<IWedding>("Wedding", WeddingSchema);

export default Wedding;
