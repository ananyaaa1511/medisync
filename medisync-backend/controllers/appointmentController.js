const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');
const Doctor = require('../models/Doctor');
const { getSlotDateTime, isSlotExpired } = require('../config/slotTime');

// Helper: Check if appointment is within 24 hours
const isWithin24Hours = (date, startTime) => {
    const slotDateTime = getSlotDateTime(date, startTime);
    const now = new Date();
    const hoursDifference = (slotDateTime - now) / (1000 * 60 * 60);
    return hoursDifference < 24;
};

// Book an appointment (patient only)
const bookAppointment = async (req, res) => {
    try {
        if (req.user.role !== 'patient') {
            return res.status(403).json({ message: 'Only patients can book appointments' });
        }

        const { slotId } = req.body;

        if (!slotId) {
            return res.status(400).json({ message: 'Slot ID is required' });
        }
        // Reject anything that is not a valid slot ID (blocks values like {"$ne": null})
        if (typeof slotId !== 'string' || !mongoose.isValidObjectId(slotId)) {
            return res.status(400).json({ message: 'Invalid slot ID' });
        }
        const slot = await Slot.findOneAndUpdate(
            { _id: slotId, isBooked: false },
            { isBooked: true },
            { new: true }
        );

        if (!slot) {
            return res.status(400).json({ 
                message: 'Slot is already booked or does not exist' 
            });
        }

        if (isSlotExpired(slot.date, slot.startTime)) {
            await Slot.findByIdAndUpdate(slotId, { isBooked: false });
            return res.status(400).json({ 
                message: 'Cannot book a slot that has already passed' 
            });
        }

        const doctorProfile = await Doctor.findById(slot.doctor);
        if (!doctorProfile) {
            await Slot.findByIdAndUpdate(slotId, { isBooked: false });
            return res.status(404).json({ message: 'Doctor not found' });
        }
        let appointment;
        try {
            appointment = await Appointment.create({
                patient: req.user.id,
                doctor: doctorProfile._id,
                slot: slot._id,
                date: slot.date,
                startTime: slot.startTime,
                endTime: slot.endTime,
                status: 'confirmed'
            });
        } catch (error) {
            // Saving failed: free the slot again and stop here
            await Slot.findOneAndUpdate(
                { _id: slot._id, isBooked: true },
                { isBooked: false }
            );
            return res.status(500).json({ message: 'Failed to book appointment. Please try again.' });
        }

        const populatedAppointment = await Appointment.findById(appointment._id)
            .populate('patient', 'name email')
            .populate({
                path: 'doctor',
                populate: { path: 'user', select: 'name email' }
            });

        res.status(201).json({
            message: 'Appointment booked successfully',
            appointment: populatedAppointment
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get appointments (patient sees theirs, doctor sees their patients)
const getMyAppointments = async (req, res) => {
    try {
        let appointments;

        if (req.user.role === 'patient') {
            appointments = await Appointment.find({ patient: req.user.id })
                .populate({
                    path: 'doctor',
                    populate: { path: 'user', select: 'name email' }
                })
                .sort({ date: 1, startTime: 1 });
                
        } else if (req.user.role === 'doctor') {
            const doctorProfile = await Doctor.findOne({ user: req.user.id });
            if (!doctorProfile) {
                return res.status(404).json({ message: 'Doctor profile not found' });
            }
            appointments = await Appointment.find({ doctor: doctorProfile._id })
                .populate('patient', 'name email')
                .sort({ date: 1, startTime: 1 });
        } else {
            return res.status(403).json({ message: 'Invalid role' });
        }

        res.status(200).json({
            count: appointments.length,
            appointments
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Cancel appointment with 24-hour rule
const cancelAppointment = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found' });
        }

        const doctorProfile = await Doctor.findOne({ user: req.user.id });
        const isDoctor = doctorProfile && 
            appointment.doctor.toString() === doctorProfile._id.toString();
        const isPatient = appointment.patient.toString() === req.user.id;

        if (!isPatient && !isDoctor) {
            return res.status(403).json({ 
                message: 'You can only cancel your own appointments' 
            });
        }

        if (appointment.status === 'cancelled') {
            return res.status(400).json({ message: 'Appointment is already cancelled' });
        }

        if (appointment.status === 'completed') {
            return res.status(400).json({ message: 'Cannot cancel a completed appointment' });
        }

        if (isSlotExpired(appointment.date, appointment.startTime)) {
            return res.status(400).json({ 
                message: 'Cannot cancel an appointment that has already started or is in the past.' 
            });
        }

        // 24-hour rule applies to patients only
        if (isPatient && isWithin24Hours(appointment.date, appointment.startTime)) {
            return res.status(400).json({ 
                message: 'Cannot cancel appointment within 24 hours of the scheduled time.' 
            });
        }

              // Check and cancel in one step, so two requests cannot both cancel it
        const cancelledAppointment = await Appointment.findOneAndUpdate(
            {
                _id: appointment._id,
                status: mongoose.trusted({ $in: ['booked', 'confirmed'] })
            },
            {
                status: 'cancelled',
                cancelledBy: req.user.id,
                cancelledAt: new Date()
            },
            { new: true }
        );

        // Another request already changed it, so do not touch the slot
        if (!cancelledAppointment) {
            return res.status(400).json({ message: 'Appointment is no longer active' });
        }

        // Patient cancels: free the slot so another patient can book it.
        // Doctor cancels: the doctor is not available at that time, so remove the slot instead of reopening it.
        let message = 'Appointment cancelled successfully';
        if (isDoctor) {
            await Slot.findByIdAndDelete(appointment.slot);
            message = 'Appointment cancelled. This time slot has been removed from your schedule.';
        } else {
            await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });
        }

              res.status(200).json({ 
            message,
            appointment: cancelledAppointment
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Doctor marks appointment as completed
const completeAppointment = async (req, res) => {
    try {
        if (req.user.role !== 'doctor') {
            return res.status(403).json({ message: 'Only doctors can complete appointments' });
        }

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found' });
        }

        const doctorProfile = await Doctor.findOne({ user: req.user.id });
        if (!doctorProfile || appointment.doctor.toString() !== doctorProfile._id.toString()) {
            return res.status(403).json({ message: 'This is not your appointment' });
        }

        if (appointment.status === 'cancelled') {
            return res.status(400).json({ message: 'Cannot complete a cancelled appointment' });
        }

        if (appointment.status === 'completed') {
            return res.status(400).json({ message: 'Appointment is already completed' });
        }

        // An appointment can only be completed once its start time has passed
        if (!isSlotExpired(appointment.date, appointment.startTime)) {
            return res.status(400).json({ 
                message: 'You can only mark an appointment as completed after it has started' 
            });
        }

        appointment.status = 'completed';
        await appointment.save();

        res.status(200).json({ 
            message: 'Appointment marked as completed',
            appointment 
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { bookAppointment, getMyAppointments, cancelAppointment, completeAppointment };
