const mongoose = require('mongoose');
const Attendance = require('./models/Attendance');
const AttendanceSession = require('./models/AttendanceSession');
const Class = require('./models/Class');
const User = require('./models/User');
require('dotenv').config();

const createTestCalendarData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    // Get existing test class and student
    const testClass = await Class.findOne();
    const testStudent = await User.findOne({ role: 'student' });

    if (!testClass || !testStudent) {
      console.log('No test class or student found. Please run test-admin-attendance.js first.');
      return;
    }

    // Create attendance records for the past few days
    const today = new Date();

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) {
        continue;
      }

      // Check if session exists for this date
      let session = await AttendanceSession.findOne({
        classId: testClass._id,
        date: date
      });

      // Create session if it doesn't exist
      if (!session) {
        session = await AttendanceSession.create({
          classId: testClass._id,
          schoolId: testClass.schoolId,
          date: date,
          startTime: new Date(date.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
          endTime: new Date(date.getTime() + 12 * 60 * 60 * 1000), // 12:00 PM
          status: 'active',
          createdBy: new mongoose.Types.ObjectId()
        });
        console.log(`Created session for ${date.toISOString().split('T')[0]}`);
      }

      // Check if attendance already exists for this session
      const existingAttendance = await Attendance.findOne({
        sessionId: session._id,
        studentId: testStudent._id,
        date: date
      });

      if (!existingAttendance) {
        // Create attendance record with random status
        const statuses = ['present', 'absent', 'late'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

        await Attendance.create({
          sessionId: session._id,
          classId: testClass._id,
          studentId: testStudent._id,
          schoolId: testClass.schoolId,
          date: date,
          status: randomStatus,
          markedAt: new Date(),
          method: 'manual'
        });

        console.log(`Created attendance for ${date.toISOString().split('T')[0]}: ${randomStatus}`);
      }
    }

    console.log('\n=== Test Calendar Data Created ===');
    console.log('Calendar should now show attendance data for the past week');

  } catch (error) {
    console.error('Error creating test calendar data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createTestCalendarData();
