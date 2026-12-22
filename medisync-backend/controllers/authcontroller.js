const User=require('../models/User');
const mongoose = require('mongoose');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken')
const Doctor = require('../models/Doctor');
const { SPECIALTIES, normalizeSpecialty } = require('../config/specialties');
const registerUser = async (req, res) => {
    try {

        const {
            name,
            email,
            password,
            role,
            specialization,
            qualification,
            experienceYears,
            consultationFee,
            bio
        } = req.body || {};

        // Check the basic details here too, since the API can be called without the frontend
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ message: 'Name is required' });
        }
        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ message: 'Please provide a valid email address' });
        }
        // Must be checked before hashing: the hash is always longer than 6 characters
        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }
        if (!['patient', 'doctor'].includes(role)) {
            return res.status(400).json({ message: 'Role must be patient or doctor' });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        // Doctor professional information is required
        let doctorSpecialization = null;
        if (role === "doctor") {

            if (
                !specialization ||
                !qualification ||
                experienceYears === undefined ||
                consultationFee === undefined
            ) {
                return res.status(400).json({
                    message: "All doctor professional details are required"
                });
            }
             // Specialization must come from the shared list (checked before any user is created)
            doctorSpecialization = normalizeSpecialty(specialization);
            if (!doctorSpecialization) {
                return res.status(400).json({
                    message: `Specialization must be one of: ${SPECIALTIES.join(', ')}`
                });
            }
        }

        const salt = await bcrypt.genSalt(10);

        const hashedPassword = await bcrypt.hash(
            password,
            salt
        );

               // Choose the new user's ID now, so the doctor profile can be checked before anything is saved
        const userId = new mongoose.Types.ObjectId();

        // If doctor, build the profile and check its rules BEFORE saving the user
        let doctorProfile = null;
        if (role === "doctor") {
            doctorProfile = new Doctor({
                user: userId,
                specialization: doctorSpecialization,
                qualification,
                experienceYears,
                consultationFee,
                bio
            });

            try {
                await doctorProfile.validate();
            } catch (validationError) {
                const messages = Object.values(validationError.errors || {}).map((e) => e.message);
                return res.status(400).json({
                    message: messages.length ? messages.join(', ') : 'Invalid doctor details'
                });
            }
        }

        // Create User
        const user = await User.create({
            _id: userId,
            name,
            email,
            password: hashedPassword,
            role
        });

        // Save the doctor profile. If that still fails, remove the user so no half-created account is left
        if (doctorProfile) {
            try {
                await doctorProfile.save();
            } catch (profileError) {
                await User.deleteOne({ _id: user._id });
                throw profileError;
            }
        }
        // Create JWT
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }
};

const loginUser=async(req,res)=>{
    try{
        const{email,password}=req.body||{};
         if(typeof email!=='string'||typeof password!=='string'||!email.trim()||!password){
         return res.status(400).json({message:'Email and password are required'});
        }
        const userexists=await User.findOne({email});
        if(!userexists){
         return res.status(400).json({message:'user not found'});
        }
const Match=await bcrypt.compare(password,userexists.password);
if(!Match){
return res.status(400).json(
    {message:"invalid credentials"});
}
const token=jwt.sign({id:userexists._id,role:userexists.role},
    process.env.JWT_SECRET,
    {expiresIn:'7d'}
)

res.status(200).json({
    _id:userexists.id,
    email:userexists.email,
    role:userexists.role,
    token
})
}catch(error){
res.status(500).json({message:error.message})
}
}
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        console.error('getMe error:', error);   // <-- Add this line
        res.status(500).json({ message: error.message });
    }
};

module.exports={registerUser,loginUser,getMe};