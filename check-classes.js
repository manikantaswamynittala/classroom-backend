const mongoose = require('mongoose');
const Class = require('./models/Class');
require('dotenv').config();

const checkClasses = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    // Check all classes
    const allClasses = await Class.find({});
    console.log(`\n=== All Classes (${allClasses.length}) ===`);
    allClasses.forEach(cls => {
      console.log(`- ${cls.name} ${cls.section || ''} (ID: ${cls._id})`);
      console.log(`  Status: ${cls.status || 'undefined'}`);
      console.log(`  School: ${cls.schoolId || cls.school || 'undefined'}`);
    });

    // Check active classes
    const activeClasses = await Class.find({ status: 'active' });
    console.log(`\n=== Active Classes (${activeClasses.length}) ===`);
    activeClasses.forEach(cls => {
      console.log(`- ${cls.name} ${cls.section || ''} (ID: ${cls._id})`);
    });

    // Create a test active class if none exist
    if (activeClasses.length === 0) {
      console.log('\n=== Creating Test Active Class ===');
      const testClass = await Class.create({
        name: 'V',
        section: 'A',
        academicYear: '2025-26',
        schoolId: new mongoose.Types.ObjectId(),
        status: 'active'
      });
      console.log(`Created active class: ${testClass.name} ${testClass.section}`);
    }

  } catch (error) {
    console.error('Error checking classes:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkClasses();
