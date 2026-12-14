import mongoose from 'mongoose';
import users from '../data/users.js';
import products from '../data/products.js';
import { ensureLocalDbSeeded, isUsingLocalDb } from '../utils/localDb.js';

const connectDB = async () => {
  try {
    if (isUsingLocalDb()) {
      await ensureLocalDbSeeded(users, products);
      console.log('Local JSON Store Ready (no external MongoDB required): .local-db.json');
      return;
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
