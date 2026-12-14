import mongoose from "mongoose";

const { Schema, model } = mongoose;

// Short code used to build the SKU, e.g. ELC or HDP
const code = {
  type: String,
  required: true,
  uppercase: true,
  trim: true,
  match: /^[A-Z0-9]{2,4}$/i,
};

// Keeps the last used number for each category and type
const Counter = model(
  "Counter",
  new Schema({ _id: String, seq: Number }, { versionKey: false }),
);

const partSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, immutable: true },
    category: code,
    type: code,
    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    storeCategory: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["draft", "ended"], default: "draft", required: true },
  },
  { versionKey: false },
);

// Generate the SKU for new parts, e.g. ELC-HDP-01
partSchema.pre("validate", async function () {
  if (!this.isNew || this.sku || !this.category || !this.type) return;

  const prefix = `${this.category}-${this.type}`;
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );

  this.sku = `${prefix}-${String(counter.seq).padStart(2, "0")}`;
});

// The barcode points at the part. It is a String so leading zeros are kept
const barcodeSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    productId: { type: Schema.Types.ObjectId, ref: "Part", required: true, index: true },
    shelf: { type: String, trim: true, default: "" },
  },
  { versionKey: false },
);

const logSchema = new Schema(
  {
    who: String,
    when: { type: Date, default: Date.now },
    sku: String,
    field: String,
    oldValue: Schema.Types.Mixed,
    newValue: Schema.Types.Mixed,
  },
  { versionKey: false },
);
logSchema.index({ sku: 1, when: -1 });

export const Part = model("Part", partSchema);
export const Barcode = model("Barcode", barcodeSchema);
export const Log = model("Log", logSchema);