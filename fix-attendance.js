const mongoose = require('mongoose');
const AttendanceSession = require('./models/AttendanceSession');
const AttendanceConfig = require('./models/AttendanceConfig');
require('dotenv').config();

const fixAttendanceSessions = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Update all active sessions for today to extend until 11:59 PM
    const result = await AttendanceSession.updateMany(
      {
        date: today,
        status: 'active',
        endTime: { $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) } // Before end of day
      },
      {
        $set: {
          endTime: new Date(today.getTime() + 23 * 60 * 60 * 1000 + 59 * 60 * 1000) // 11:59 PM
        }
      }
    );

    console.log(`Updated ${result.modifiedCount} attendance sessions to extend until 11:59 PM`);

    // Create default attendance config if not exists
    const existingConfig = await AttendanceConfig.findOne({});
    if (!existingConfig) {
      await AttendanceConfig.create({
        schoolId: '64f1a2b3c4d5e6f7g8h9i0j1', // Replace with actual school ID
        startTime: '08:00',
        endTime: '23:59',
        isActive: true,
        createdBy: '64f1a2b3c4d5e6f7g8h9i0j2' // Replace with actual admin user ID
      });
      console.log('Created default attendance configuration');
    }

    console.log('Attendance fix completed successfully');
  } catch (error) {
    console.error('Error fixing attendance:', error);
  } finally {
    await mongoose.disconnect();
  }
};

fixAttendanceSessions();
