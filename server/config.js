import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://152.59.191.64/32/employee-attendance',
  jwtSecret: process.env.JWT_SECRET || 'development_only_change_me'
};
