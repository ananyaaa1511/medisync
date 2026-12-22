const mongoose = require('mongoose');
const Slot = require('../models/Slot');
const Doctor = require('../models/Doctor');
const { getSlotDateTime, isSlotExpired } = require('../config/slotTime');

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;          // e.g. 2026-12-15
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;     // e.g. 09:30, 14:00 (24-hour)

// True if the text is a real calendar date (rejects things like 2026-02-30)
const isRealDate = (date) => {
    const d = new Date(`${date}T00:00:00Z`);
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
};

const createSlot = async (req, res) => {
    try {
        if (req.user.role !== 'doctor') {
            return res.status(403).json({ message: 'only doctors can create slots' });
        }

        const doctorProfile = await Doctor.findOne({ user: req.user.id });
        if (!doctorProfile) {
            return res.status(404).json({ 
                message: 'doctor profile not found, create your profile first' 
            });
        }

        const { date, startTime, endTime } = req.body;

        // 1. All three values must be present and correctly formatted
        if (typeof date !== 'string' || !DATE_FORMAT.test(date) || !isRealDate(date)) {
            return res.status(400).json({ message: 'Please provide a valid date (YYYY-MM-DD)' });
        }
        if (typeof startTime !== 'string' || !TIME_FORMAT.test(startTime) ||
            typeof endTime !== 'string' || !TIME_FORMAT.test(endTime)) {
            return res.status(400).json({ message: 'Please provide valid start and end times (HH:MM)' });
        }

        // 2. End time must be after start time ("HH:MM" strings compare correctly)
        if (endTime <= startTime) {
            return res.status(400).json({ message: 'End time must be later than start time' });
        }

        // 3. The slot must start in the future
        const slotStart = getSlotDateTime(date, startTime);
        if (slotStart <= new Date()) {
            return res.status(400).json({ message: 'Cannot create a slot in the past' });
        }

        // 4. Must not overlap any of this doctor's existing slots on the same date.
        //    Two slots overlap when one starts before the other ends, and ends after the other starts.
        const sameDaySlots = await Slot.find({ doctor: doctorProfile._id, date });
        const clash = sameDaySlots.find(
            (existing) => startTime < existing.endTime && endTime > existing.startTime
        );
        if (clash) {
            return res.status(400).json({
                message: `This slot overlaps your existing slot ${clash.startTime}-${clash.endTime} on ${date}`
            });
        }

        const slot = await Slot.create({
            doctor: doctorProfile._id,
            date,
            startTime,
            endTime
        });

        res.status(201).json(slot);

    } catch (error) {
        console.error('Create slot error:', error);
        res.status(500).json({ message: 'Unable to create slot. Please try again.' });
    }
};

const getSlotByDoctor = async (req, res) => {
    try {
        const { doctorId } = req.query;
        if (!doctorId) {
            return res.status(400).json({ message: 'doctorId query parameter is required' });
        }
        const slots = await Slot.find({ doctor: doctorId, isBooked: false })
            .sort({ date: 1, startTime: 1 });
        // Patients should only see slots that can still be booked
        res.status(200).json(slots.filter((slot) => !isSlotExpired(slot.date, slot.startTime)));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getMySlot = async (req, res) => {
    try {
        let doctorProfile = await Doctor.findOne({ user: req.user.id });
        if (!doctorProfile) {
            doctorProfile = await Doctor.findOne({ 
                user: new mongoose.Types.ObjectId(req.user.id) 
            });
        }
        if (!doctorProfile) {
            return res.status(404).json({ message: 'doctor profile not found' });
        }
        const slots = await Slot.find({ doctor: doctorProfile._id });
        res.status(200).json(slots);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createSlot, getSlotByDoctor, getMySlot };