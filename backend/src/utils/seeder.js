require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const XrayReport = require('../models/XrayReport');
const Contact = require('../models/Contact');
const Notification = require('../models/Notification');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('🗑️  Clearing all existing data...');

  await Promise.all([
    User.deleteMany({}),
    XrayReport.deleteMany({}),
    Contact.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log('✅ All collections cleared.');

  // Create only the real admin
  const admin = await User.create({
    name: 'Nikhil Dhull',
    email: 'nikhildhull5652@gmail.com',
    password: 'nikhil@123',
    role: 'admin',
    isActive: true,
    isEmailVerified: true,
  });

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Admin created successfully!');
  console.log('   Email:    nikhildhull5652@gmail.com');
  console.log('   Password: nikhil@123');
  console.log('   Role:     admin');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  process.exit(0);
};

seed().catch(e => { console.error('❌ Seeder failed:', e.message); process.exit(1); });
