// Slot dates and times are entered in Indian time (IST, UTC+05:30),
// so always include the offset instead of relying on the server's timezone
const getSlotDateTime = (date, time) => new Date(`${date}T${time}:00+05:30`);

const isSlotExpired = (date, startTime) => getSlotDateTime(date, startTime) <= new Date();

module.exports = { getSlotDateTime, isSlotExpired };
