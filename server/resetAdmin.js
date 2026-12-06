import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { Admin } from './models.js';

// Development recovery tool: it changes only the named admin account.
await mongoose.connect(config.mongoUri);
const username = ;
const password = ;
const passwordHash = await bcrypt.hash(password, 12);
await Admin.findOneAndUpdate({ username }, { password: passwordHash }, { upsert: true, new: true, setDefaultsOnInsert: true });
console.log('Admin reset complete:  / ');
await mongoose.disconnect();
