const mongoose = require('mongoose');
const Class = require('./models/Class');
require('dotenv').config();

const fixClassStatus = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    // Update all classes to have 'active' status if undefined
    const result = await Class.updateMany(
      { status: { $in: [undefined, null] } },
      { $set: { status: 'active' } }
    );

    console.log(`\n=== Fixed Class Status ===`);
    console.log(`Updated ${result.modifiedCount} classes to active status`);

    // Verify the fix
    const activeClasses = await Class.find({ status: 'active' });
    console.log(`\n=== Active Classes (${activeClasses.length}) ===`);
    activeClasses.forEach(cls => {
      console.log(`- ${cls.name} ${cls.section || ''} (ID: ${cls._id})`);
    });

  } catch (error) {
    console.error('Error fixing class status:', error);
  } finally {
    await mongoose.disconnect();
  }
};

fixClassStatus();
