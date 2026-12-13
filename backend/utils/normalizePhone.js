const normalizePhone = (phone) => String(phone || "").replace(/\D/g, "");

module.exports = normalizePhone;
