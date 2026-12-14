import { Router } from "express";
import { Part, Barcode, Log } from "../schema/model.js";
import { categories } from "../config/categories.js";

const router = Router();
const editable = ["title", "price", "storeCategory", "status"];

// GET ALL PARTS
router.get("/parts", async (req, res) => {
  /* #swagger.responses[200] = { description: 'List of parts' } */
  const parts = await Part.find().sort({ sku: 1 });
  const barcodes = await Barcode.find({
    productId: { $in: parts.map((p) => p._id) },
  });
  const logs = await Log.find({ sku: parts.sku }).sort({ when: -1 }).limit(20);
  res.json({ parts, barcodes, logs });
});

// CREATE PART (the SKU is generated)
router.post("/parts", async (req, res) => {
  /* #swagger.parameters['body'] = { in: 'body', schema: {
       title: 'Desk lamp', price: 25, storeCategory: 'Lamps',
       barcode: '00118156', shelf: 'A-1' } } */
  /* #swagger.responses[201] = { description: 'Part created' } */
  const { title, price, storeCategory, status, barcode, shelf } =
    req.body ?? {};

  if (!Object.hasOwn(categories, storeCategory)) {
    return res.status(400).json({ message: "Invalid store category" });
  }
  if (barcode !== undefined && typeof barcode !== "string") {
    return res.status(400).json({ message: "Send the barcode as a string" });
  }

  const part = await Part.create({
    title,
    price,
    storeCategory,
    status,
    ...categories[storeCategory],
  });

  if (barcode) {
    try {
      await Barcode.create({ code: barcode, shelf, productId: part._id });
    } catch (error) {
      await part.deleteOne(); // don't leave a part without its barcode
      throw error;
    }
  }
  res.status(201).json({ message: "Part created", part });
});

// UPDATE ONLY THE FIELDS THAT WERE SENT
router.patch("/parts/:sku", async (req, res) => {
  /* #swagger.parameters['body'] = { in: 'body', schema: { price: 2300 } } */
  /* #swagger.responses[200] = { description: 'Part updated' } */
  const part = await Part.findOne({ sku: req.params.sku.toUpperCase() });
  if (!part) return res.status(404).json({ message: "Part not found" });

  const logs = [];
  for (const field of editable) {
    if (req.body?.[field] === undefined) continue; // not sent: keep old value

    const oldValue = part[field];
    part[field] = req.body[field];
    if (part[field] !== oldValue) {
      logs.push({
        who: "unknown",
        sku: part.sku,
        field,
        oldValue,
        newValue: part[field],
      });
    }
  }

  await part.save();
  await Log.insertMany(logs);
  res.json(part);
});

// GET PART, BARCODES AND LAST 20 LOGS
router.get("/parts/:sku", async (req, res) => {
  /* #swagger.responses[200] = { description: 'Part and history' } */
  const part = await Part.findOne({ sku: req.params.sku.toUpperCase() });
  if (!part) return res.status(404).json({ message: "Part not found" });

  const barcodes = await Barcode.find({ productId: part._id });
  const logs = await Log.find({ sku: part.sku }).sort({ when: -1 }).limit(20);
  res.json({ part, barcodes, logs });
});

// UPDATE ONLY THE SHELF
router.patch("/barcodes/:code", async (req, res) => {
  /* #swagger.parameters['body'] = { in: 'body', schema: { shelf: 'B-7' } } */
  /* #swagger.responses[200] = { description: 'Shelf updated' } */
  const { shelf } = req.body ?? {};
  if (typeof shelf !== "string") {
    return res.status(400).json({ message: "Send a shelf" });
  }

  const barcode = await Barcode.findOne({ code: req.params.code });
  const part = barcode && (await Part.findById(barcode.productId));
  if (!part) return res.status(404).json({ message: "Barcode not found" });

  const oldValue = barcode.shelf;
  barcode.shelf = shelf;
  if (barcode.shelf !== oldValue) {
    await barcode.save();
    await Log.create({
      who: "unknown",
      sku: part.sku,
      field: "shelf",
      oldValue,
      newValue: barcode.shelf,
    });
  }
  res.json(barcode);
});

export default router;
