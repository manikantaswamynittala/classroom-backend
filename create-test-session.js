const mongoose = require('mongoose');
const AttendanceSession = require('./models/AttendanceSession');
const Class = require('./models/Class');
require('dotenv').config();

const createTestSession = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get first active class
    const classroom = await Class.findOne({ status: 'active' });
    if (!classroom) {
      console.log('No active classes found');
      return;
    }

    console.log(`Creating session for class: ${classroom.name}`);

    // Check if session already exists
    const existingSession = await AttendanceSession.findOne({
      classId: classroom._id,
      date: today
    });

    if (existingSession) {
      console.log('Session already exists for today');
      console.log(`Current session: Start ${existingSession.startTime}, End ${existingSession.endTime}, Status ${existingSession.status}`);
      
      // Update the existing session to extend time
      existingSession.endTime = new Date(today.getTime() + 23 * 60 * 60 * 1000 + 59 * 60 * 1000); // 11:59 PM
      existingSession.status = 'active';
      await existingSession.save();
      console.log('Extended existing session until 11:59 PM');
    } else {
      // Create new session
      const session = await AttendanceSession.create({
        classId: classroom._id,
        schoolId: classroom.schoolId,
        date: today,
        startTime: new Date(today.getTime() + 8 * 60 * 60 * 1000), // 8:00 AM
        endTime: new Date(today.getTime() + 23 * 60 * 60 * 1000 + 59 * 60 * 1000), // 11:59 PM
        status: 'active'
      });

      console.log('Created new session from 8:00 AM to 11:59 PM');
      console.log(`Session ID: ${session._id}`);
    }

    console.log('\nTest session setup completed');
  } catch (error) {
    console.error('Error creating test session:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createTestSession();
