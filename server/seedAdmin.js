import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { Admin } from './models.js';

await mongoose.connect(config.mongoUri);
const username = '';
const password = '';
const existing = await Admin.findOne({ username });
if (!existing) {
  await Admin.create({ username, password: await bcrypt.hash(password, 12) });
  console.log('Admin created:  / ');
} else console.log('Admin account already exists.');
await mongoose.disconnect();
