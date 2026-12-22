require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDb = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const slotRoutes = require('./routes/slotRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes')
const symptomRoutes = require('./routes/symptomRoutes');
const app = express();
// Hosting platforms put one proxy in front of the app; this gives the rate limiter the visitor's real IP
app.set('trust proxy', 1);
const allowedOrigins = [
    "http://localhost:5173",
    "https://medisync-jbkx.vercel.app"
];

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));
mongoose.set('sanitizeFilter',true);
connectDb();
mongoose.connection.once('open', () => {
    console.log('Connected to database:', mongoose.connection.name);
});
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);

app.use('/api/slots', slotRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/symptoms', symptomRoutes);
const PORT = process.env.PORT || 5000;
app.get('/api/test', (req, res) => {
    res.json({ message: "API is working" });
});
app.listen(PORT, () => {
    console.log(`server running on port ${PORT}`)
});