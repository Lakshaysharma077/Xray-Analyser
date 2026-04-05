const Contact = require('../models/Contact');

exports.submitContact = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, subject and message are required.' });
    }
    const contact = await Contact.create({ name, email, phone, subject, message });
    res.status(201).json({ success: true, message: 'Your message has been submitted successfully. Our team will contact you soon.', data: { id: contact._id } });
  } catch (err) { next(err); }
};

exports.getContacts = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = status ? { status } : {};
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [contacts, total] = await Promise.all([
      Contact.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Contact.countDocuments(query),
    ]);
    res.status(200).json({ success: true, data: contacts, pagination: { current: parseInt(page), total: Math.ceil(total / parseInt(limit)), totalRecords: total } });
  } catch (err) { next(err); }
};

exports.updateContactStatus = async (req, res, next) => {
  try {
    const contact = await Contact.findByIdAndUpdate(req.params.id, { status: req.body.status, reply: req.body.reply, repliedAt: new Date() }, { new: true });
    if (!contact) return res.status(404).json({ success: false, message: 'Contact not found.' });
    res.status(200).json({ success: true, data: contact });
  } catch (err) { next(err); }
};
