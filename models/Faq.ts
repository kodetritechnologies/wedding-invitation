import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFaqItem {
  question: string;
  answer: string;
}

export interface IFaq extends Document {
  name: string;
  slug: string;
  items: IFaqItem[];
  createdAt: Date;
  updatedAt: Date;
}

const FaqItemSchema = new Schema<IFaqItem>(
  {
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
      trim: true,
    },
  },
  { _id: false }
);

const FaqSchema = new Schema<IFaq>(
  {
    name: {
      type: String,
      required: [true, "FAQ group name is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    items: {
      type: [FaqItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Faq: Model<IFaq> =
  mongoose.models.Faq || mongoose.model<IFaq>("Faq", FaqSchema);

export default Faq;
