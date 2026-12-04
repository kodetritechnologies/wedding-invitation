import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrderPayment {
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export interface IOrderCustomer {
  name: string;
  email: string;
  phone?: string;
}

export interface IOrder extends Document {
  orderId: string;
  customerId?: mongoose.Types.ObjectId;
  payment: IOrderPayment;
  customer: IOrderCustomer;
  templateId?: mongoose.Types.ObjectId;
  templateSlug: string;
  templateTitle: string;
  amount: number;
  currency: string;
  status: "created" | "paid" | "failed";
  notes?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const OrderPaymentSchema = new Schema<IOrderPayment>(
  {
    razorpayOrderId: {
      type: String,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      index: true,
    },
    razorpaySignature: {
      type: String,
    },
  },
  { _id: false }
);

const OrderCustomerSchema = new Schema<IOrderCustomer>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      index: true,
    },
    payment: {
      type: OrderPaymentSchema,
      default: {},
    },
    customer: {
      type: OrderCustomerSchema,
      required: true,
    },
    templateId: {
      type: Schema.Types.ObjectId,
      ref: "InvitationTemplate",
    },
    templateSlug: {
      type: String,
      required: true,
    },
    templateTitle: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
      index: true,
    },
    notes: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: "orders",
  }
);

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
