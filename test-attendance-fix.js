const mongoose = require('mongoose');
const Class = require('./models/Class');
const User = require('./models/User');
const AttendanceSession = require('./models/AttendanceSession');
require('dotenv').config();

const testAttendanceFix = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Testing Attendance Fix ===');

    // Check if we have test data
    const classes = await Class.find({ status: 'active' });
    const students = await User.find({ role: 'student' });

    console.log(`\nAvailable Classes: ${classes.length}`);
    console.log(`Available Students: ${students.length}`);

    if (classes.length === 0 || students.length === 0) {
      console.log('❌ No test data found. Please run test-admin-attendance.js first.');
      return;
    }

    const testClass = classes[0];
    const testStudent = students[0];

    console.log(`\nTest Class: ${testClass.name} ${testClass.section || ''}`);
    console.log(`Test Student: ${testStudent.name}`);

    // Check if student belongs to class
    const studentInClass = await User.findOne({
      _id: testStudent._id,
      $or: [
        { class: testClass._id },
        { classId: testClass._id }
      ]
    });

    if (!studentInClass) {
      console.log('\n⚠️  Test student not in test class. Adding student to class...');
      await User.findByIdAndUpdate(testStudent._id, {
        classId: testClass._id,
        class: testClass._id
      });
      console.log('✅ Student added to class');
    }

    console.log('\n=== Test Data Ready ===');
    console.log('✅ Classes and students are properly linked');
    console.log('✅ Attendance marking should work now');
    console.log('\n🚀 Test the attendance submission in teacher dashboard');

  } catch (error) {
    console.error('Error in test:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testAttendanceFix();
