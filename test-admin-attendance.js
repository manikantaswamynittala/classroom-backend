const mongoose = require('mongoose');
const AttendanceSession = require('./models/AttendanceSession');
const Class = require('./models/Class');
const User = require('./models/User');
require('dotenv').config();

const testAdminAttendance = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    // Check if we have any test data
    const classesCount = await Class.countDocuments();
    const usersCount = await User.countDocuments({ role: 'student' });
    const sessionsCount = await AttendanceSession.countDocuments();

    console.log(`\n=== Current Database Status ===`);
    console.log(`Classes: ${classesCount}`);
    console.log(`Students: ${usersCount}`);
    console.log(`Sessions: ${sessionsCount}`);

    // Create test data if needed
    if (classesCount === 0) {
      console.log('\nCreating test class...');
      const testClass = await Class.create({
        name: 'V', // Must be one of the enum values
        section: 'A',
        academicYear: '2025-26', // Required format YYYY-YY
        schoolId: new mongoose.Types.ObjectId(),
      });
      console.log(`Created test class: ${testClass.name} ${testClass.section}`);
    }

    if (usersCount === 0) {
      console.log('\nCreating test student...');
      const testStudent = await User.create({
        name: 'Test Student',
        email: 'student@test.com',
        role: 'student',
        schoolId: new mongoose.Types.ObjectId(),
        phone: '1234567890', // Required field
        password: 'password123'
      });
      console.log(`Created test student: ${testStudent.name}`);
    }

    // Create a test session for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingSession = await AttendanceSession.findOne({
      date: today
    });

    if (!existingSession) {
      console.log('\nCreating test session for today...');
      const session = await AttendanceSession.create({
        classId: (await Class.findOne())._id,
        schoolId: new mongoose.Types.ObjectId(),
        date: today,
        startTime: new Date(today.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
        endTime: new Date(today.getTime() + 12 * 60 * 60 * 1000), // 12:00 PM
        status: 'active',
        createdBy: new mongoose.Types.ObjectId() // Required field
      });
      console.log(`Created test session: ${session._id}`);
    }

    // Final counts
    const finalClasses = await Class.countDocuments();
    const finalStudents = await User.countDocuments({ role: 'student' });
    const finalSessions = await AttendanceSession.countDocuments();

    console.log(`\n=== After Test Setup ===`);
    console.log(`Classes: ${finalClasses}`);
    console.log(`Students: ${finalStudents}`);
    console.log(`Sessions: ${finalSessions}`);

    console.log('\n=== Test Data Ready ===');
    console.log('Now you can test the admin attendance dashboard');

  } catch (error) {
    console.error('Error setting up test data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testAdminAttendance();
