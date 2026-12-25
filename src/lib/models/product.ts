import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  originalId: {
    type: String,
    required: true,
    unique: true
  },
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    required: true 
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    max: 1000000,
    validate: Number.isFinite
  },
  oldPrice: {
    type: Number,
    min: 0,
    max: 1000000,
    validate: Number.isFinite
  },
  categories: [{ 
    type: String 
  }],
  image: [{ 
    type: String 
  }],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
    validate: Number.isFinite
  },
  sales: {
    type: Number,
    default: 0,
    min: 0,
    validate: Number.isSafeInteger
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
    validate: Number.isSafeInteger
  },
  shop_category: { 
    type: String, 
    required: true 
  },
  unit_of_measure: { 
    type: String 
  },
  colors: [{ 
    type: String 
  }],
  sizes: [{
    type: String
  }],
  // ---- Optional electronics catalogue fields (absent on existing products) ----
  brand: { type: String },
  model: { type: String },
  productType: { type: String },
  specs: {
    display: String,
    processor: String,
    camera: String,
    battery: String,
    connectivity: String,
    os: String,
    ram: String,
    compatibility: String,
    form: String,
  },
  storageOptions: [{ type: String }],
  storageGb: [{ type: Number }],
  ramGb: [{ type: Number }],
  screenInches: { type: Number, min: 0, max: 100 },
  osFamily: { type: String },
  connectivityTags: [{ type: String }],
  releaseYear: { type: Number, min: 1990, max: 2100 },
  sources: [{ type: String }],
  verifiedAt: { type: String },
  officialPriceEUR: { type: Number, min: 0 },
  isDemoPrice: { type: Boolean },
  isDemoStock: { type: Boolean },
  imageIsIllustration: { type: Boolean },
  imageSource: { type: String, maxlength: 500 },
  catalogSource: { type: String },
  catalogVersion: { type: String },
  catalogNote: { type: String },
  // ---- Optional German texts (shown when the customer picks German) ----
  titleDe: { type: String },
  descriptionDe: { type: String },
}, {
  timestamps: true
});

productSchema.index({ shop_category: 1, brand: 1 });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
