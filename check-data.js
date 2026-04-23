const mongoose = require('mongoose');
const Class = require('./models/Class');
const School = require('./models/School');
const User = require('./models/User');
require('dotenv').config();

const checkData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    const schools = await School.find({});
    console.log(`Found ${schools.length} schools:`);
    schools.forEach((school, i) => {
      console.log(`${i + 1}. ${school.name} (ID: ${school._id})`);
    });

    const classes = await Class.find({});
    console.log(`\nFound ${classes.length} classes:`);
    classes.forEach((cls, i) => {
      console.log(`${i + 1}. ${cls.name} (ID: ${cls._id}, School: ${cls.schoolId}, Status: ${cls.status})`);
    });

    const users = await User.find({ role: { $in: ['admin', 'super_admin'] } });
    console.log(`\nFound ${users.length} admin users:`);
    users.forEach((user, i) => {
      console.log(`${i + 1}. ${user.name} (${user.role}, ID: ${user._id})`);
    });

    // If no classes, create a test one
    if (classes.length === 0 && schools.length > 0) {
      console.log('\nCreating test class...');
      const testClass = await Class.create({
        name: 'Test Class',
        section: 'A',
        schoolId: schools[0]._id,
        status: 'active'
      });
      console.log(`Created test class: ${testClass.name} (ID: ${testClass._id})`);
    }

  } catch (error) {
    console.error('Error checking data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkData();
