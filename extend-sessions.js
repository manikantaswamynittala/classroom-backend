const mongoose = require('mongoose');
const AttendanceSession = require('./models/AttendanceSession');
require('dotenv').config();

const extendTodaySessions = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Extend all active sessions for today to 11:59 PM
    const result = await AttendanceSession.updateMany(
      {
        date: today,
        status: 'active'
      },
      {
        $set: {
          endTime: new Date(today.getTime() + 23 * 60 * 60 * 1000 + 59 * 60 * 1000) // 11:59 PM
        }
      }
    );

    console.log(`Extended ${result.modifiedCount} attendance sessions until 11:59 PM`);

    // Show current sessions
    const sessions = await AttendanceSession.find({
      date: today,
      status: 'active'
    }).populate('classId', 'name');

    console.log('\nCurrent active sessions:');
    sessions.forEach(session => {
      console.log(`- Class: ${session.classId.name}, Start: ${session.startTime}, End: ${session.endTime}`);
    });

    console.log('\nSession extension completed successfully');
  } catch (error) {
    console.error('Error extending sessions:', error);
  } finally {
    await mongoose.disconnect();
  }
};

extendTodaySessions();
