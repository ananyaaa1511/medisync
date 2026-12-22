// Single list of doctor specialties used by the backend.
// Keep it in sync with medisync-frontend/src/constants/specialties.js
const SPECIALTIES = [
    'General Medicine',
    'Cardiology',
    'Dermatology',
    'Neurology',
    'Orthopedics',
    'Pediatrics',
    'ENT',
    'Ophthalmology',
    'Gynecology',
    'Psychiatry',
    'Gastroenterology',
    'Pulmonology'
];

// Used when the AI gives no usable specialty
const DEFAULT_SPECIALTY = 'General Medicine';

// Returns the official spelling of a specialty (case-insensitive), or null if it is not in the list
const normalizeSpecialty = (value) => {
    if (typeof value !== 'string') return null;
    const wanted = value.trim().toLowerCase();
    return SPECIALTIES.find((s) => s.toLowerCase() === wanted) || null;
};

module.exports = { SPECIALTIES, DEFAULT_SPECIALTY, normalizeSpecialty };