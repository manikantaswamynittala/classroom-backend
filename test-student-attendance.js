const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
const AttendanceSession = require('./models/AttendanceSession');
require('dotenv').config();

const testStudentAttendance = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Testing Student Attendance Setup ===');

    // Get test student and class
    const student = await User.findOne({ role: 'student' });
    const testClass = await Class.findOne({ status: 'active' });

    if (!student) {
      console.log('❌ No test student found');
      return;
    }

    if (!testClass) {
      console.log('❌ No test class found');
      return;
    }

    console.log(`\nTest Student: ${student.name}`);
    console.log(`Test Class: ${testClass.name} ${testClass.section || ''}`);

    // Ensure student is assigned to class
    const updatedStudent = await User.findByIdAndUpdate(student._id, {
      classId: testClass._id,
      class: testClass._id
    }, { new: true });

    console.log('✅ Student assigned to class');

    // Create session for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let session = await AttendanceSession.findOne({
      classId: testClass._id,
      date: today
    });

    if (!session) {
      session = await AttendanceSession.create({
        classId: testClass._id,
        schoolId: testClass.schoolId || testClass.school,
        date: today,
        startTime: new Date(today.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
        endTime: new Date(today.getTime() + 12 * 60 * 60 * 1000), // 12:00 PM
        status: 'active',
        createdBy: new mongoose.Types.ObjectId()
      });
      console.log('✅ Created attendance session for today');
    } else {
      console.log('✅ Attendance session already exists');
    }

    console.log('\n=== Student Attendance Ready ===');
    console.log('✅ Student can now mark attendance');
    console.log('✅ Calendar view will show attendance records');
    console.log('✅ Session is active for today');
    console.log('\n🚀 Test student attendance at: /student/attendance');

  } catch (error) {
    console.error('Error in test:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testStudentAttendance();
