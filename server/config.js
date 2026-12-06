import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb:/employee-attendance',
  jwtSecret: process.env.JWT_SECRET || 'development_only_change_me'
};
