import mongoose from 'mongoose';
import { createSwitchableModel } from '../utils/localDb.js';

const reviewSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    rating: { type: Number, required: true },
    comment: { type: String, required: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

const productSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    name: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
    },
    image: {
      type: String,
      required: true,
    },
    images: [
      {
        url: { type: String },
        alt: { type: String },
      },
    ],
    brand: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    categorySlug: {
      type: String,
    },
    subCategory: {
      type: String,
    },
    shortDescription: {
      type: String,
    },
    description: {
      type: String,
      required: true,
    },
    specs: [
      {
        label: { type: String },
        value: { type: String },
      },
    ],
    reviews: [reviewSchema],
    rating: {
      type: Number,
      required: true,
      default: 0,
    },
    numReviews: {
      type: Number,
      required: true,
      default: 0,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
    },
    mrp: {
      type: Number,
    },
    countInStock: {
      type: Number,
      required: true,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      default: 'available',
    },
  },
  {
    timestamps: true,
  }
);

const Product = createSwitchableModel('Product', productSchema, 'products', {
  reviews: [],
  rating: 0,
  numReviews: 0,
  price: 0,
  countInStock: 0,
});

export default Product;
