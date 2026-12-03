import mongoose, { Schema, Document, Model } from "mongoose";

export interface INavigation extends Document {
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const NavigationSchema = new Schema<INavigation>(
  {
    name: {
      type: String,
      required: [true, "Navigation name is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Navigation slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "navitems",
  }
);

const Navigation: Model<INavigation> =
  mongoose.models.Navigation ||
  mongoose.model<INavigation>("Navigation", NavigationSchema);

export default Navigation;
