import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { Employee, Attendance, Admin } from './models.js';
import { requireAdmin, validate } from './middleware.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// Employee-facing endpoints return only the matching employee, never the company directory.
app.get('/api/public/employees/:employeeId', async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ employeeId: req.params.employeeId.toUpperCase() }).select('name employeeId department');
    if (!employee) return res.status(404).json({ message: 'No employee was found with that Employee ID.' });
    res.json(employee);
  } catch (error) { next(error); }
});

app.post('/api/public/attendance', async (req, res, next) => {
  try {
    const { employeeId, status, date } = req.body;
    if (!employeeId || !date || !['Present', 'Absent'].includes(status)) return res.status(400).json({ message: 'Employee ID, date, and a valid status are required.' });
    const employee = await Employee.findOne({ employeeId: employeeId.toUpperCase() });
    if (!employee) return res.status(404).json({ message: 'No employee was found with that Employee ID.' });
    const checkInTime = status === 'Present' ? new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null;
    await Attendance.create({ employee: employee._id, status, date, checkInTime });
    res.status(201).json({ message: 'Your attendance has been recorded.' });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'Your attendance is already marked for this date.' });
    next(error);
  }
});

app.get('/api/public/dashboard/:employeeId', async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ employeeId: req.params.employeeId.toUpperCase() }).select('name employeeId department');
    if (!employee) return res.status(404).json({ message: 'No employee was found with that Employee ID.' });
    const records = await Attendance.find({ employee: employee._id }).sort({ date: -1, createdAt: -1 }).select('date status checkInTime');
    const presentDays = records.filter((record) => record.status === 'Present').length;
    const absentDays = records.filter((record) => record.status === 'Absent').length;
    res.json({ employee, records, summary: { totalDays: records.length, presentDays, absentDays } });
  } catch (error) { next(error); }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    if (!validate(['username', 'password'], req.body)) return res.status(400).json({ message: 'Username and password are required.' });
    const admin = await Admin.findOne({ username: req.body.username.trim() });
    if (!admin || !(await bcrypt.compare(req.body.password, admin.password))) return res.status(401).json({ message: 'Invalid username or password.' });
    const token = jwt.sign({ id: admin._id, username: admin.username }, config.jwtSecret, { expiresIn: '8h' });
    res.json({ token, username: admin.username });
  } catch (error) { next(error); }
});

app.put('/api/auth/password', requireAdmin, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    const admin = await Admin.findById(req.admin.id);
    if (!(await bcrypt.compare(currentPassword, admin.password))) return res.status(400).json({ message: 'Current password is incorrect.' });
    admin.password = await bcrypt.hash(newPassword, 12); await admin.save();
    res.json({ message: 'Password changed successfully.' });
  } catch (error) { next(error); }
});

app.get('/api/employees', requireAdmin, async (req, res, next) => {
  try { res.json(await Employee.find().sort({ createdAt: -1 })); } catch (error) { next(error); }
});
app.get('/api/employees/:employeeId', requireAdmin, async (req, res, next) => {
  try { const employee = await Employee.findOne({ employeeId: req.params.employeeId.toUpperCase() }); if (!employee) return res.status(404).json({ message: 'Employee not found.' }); res.json(employee); } catch (error) { next(error); }
});
app.post('/api/employees', requireAdmin, async (req, res, next) => {
  try {
    if (!validate(['name', 'employeeId', 'email', 'department'], req.body)) return res.status(400).json({ message: 'All employee fields are required.' });
    const employee = await Employee.create(req.body); res.status(201).json(employee);
  } catch (error) { next(error); }
});

app.post('/api/attendance', requireAdmin, async (req, res, next) => {
  try {
    const { employeeId, status, date } = req.body;
    if (!employeeId || !date || !['Present', 'Absent'].includes(status)) return res.status(400).json({ message: 'Employee ID, date, and a valid status are required.' });
    const employee = await Employee.findOne({ employeeId: employeeId.toUpperCase() });
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });
    const checkInTime = status === 'Present' ? new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null;
    const record = await Attendance.create({ employee: employee._id, status, date, checkInTime });
    res.status(201).json(await record.populate('employee'));
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'Attendance is already marked for this employee on this date.' });
    next(error);
  }
});

app.get('/api/attendance', requireAdmin, async (req, res, next) => {
  try {
    const { search = '', date = '', status = '' } = req.query;
    const employees = search ? await Employee.find({ $or: [{ employeeId: new RegExp(search, 'i') }, { name: new RegExp(search, 'i') }] }).select('_id') : null;
    const filter = {}; if (date) filter.date = date; if (status) filter.status = status; if (employees) filter.employee = { $in: employees.map(e => e._id) };
    res.json(await Attendance.find(filter).populate('employee').sort({ date: -1, createdAt: -1 }));
  } catch (error) { next(error); }
});

app.get('/api/dashboard', requireAdmin, async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const [totalEmployees, present, absent] = await Promise.all([Employee.countDocuments(), Attendance.countDocuments({ date, status: 'Present' }), Attendance.countDocuments({ date, status: 'Absent' })]);
    res.json({ date, totalEmployees, present, absent });
  } catch (error) { next(error); }
});

app.use((error, _, res, __) => {
  console.error(error);
  if (error?.code === 11000) return res.status(409).json({ message: 'That employee ID or email address is already registered.' });
  res.status(error.name === 'ValidationError' ? 400 : 500).json({ message: error.name === 'ValidationError' ? 'Please provide valid data.' : 'Something went wrong. Please try again.' });
});
mongoose.connect(config.mongoUri).then(() => app.listen(config.port, () => console.log(`Server running on port ${config.port}`))).catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
