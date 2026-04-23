const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
const Attendance = require('./models/Attendance');
require('dotenv').config();

const debugAttendanceCheck = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Debugging Attendance Check Logic ===');

    // Get the student nst3@gmail.com
    const student = await User.findOne({ email: 'nst3@gmail.com' });
    if (!student) {
      console.log('❌ Student not found');
      return;
    }

    console.log(`\nStudent: ${student.name} (${student.email})`);
    console.log(`Student ID: ${student._id}`);
    console.log(`Class ID: ${student.classId}`);

    // Get the class
    const classroom = await Class.findById(student.classId);
    if (!classroom) {
      console.log('❌ Class not found');
      return;
    }

    console.log(`Class: ${classroom.name} ${classroom.section || ''}`);

    // Simulate the date normalization from the backend
    const normalizeDay = (date) => {
      const normalizedDate = new Date(date);
      normalizedDate.setHours(0, 0, 0, 0);
      return normalizedDate;
    };

    // Test with today's date (what frontend sends)
    const today = new Date();
    const frontendDate = today.toISOString().split('T')[0]; // YYYY-MM-DD format
    const targetDate = normalizeDay(new Date(frontendDate));

    console.log(`\n=== Date Processing ===`);
    console.log(`Frontend date: ${frontendDate}`);
    console.log(`Normalized target date: ${targetDate.toISOString()}`);
    console.log(`Target date (readable): ${targetDate.toDateString()}`);

    // Check for existing attendance exactly like the backend does
    console.log(`\n=== Attendance Query ===`);
    console.log(`Query: {
      studentId: ${student._id},
      classId: ${classroom._id},
      date: ${targetDate}
    }`);

    const existingAttendance = await Attendance.findOne({
      studentId: student._id,
      classId: classroom._id,
      date: targetDate
    });

    console.log(`\nResult: ${existingAttendance ? 'FOUND' : 'NOT FOUND'}`);
    
    if (existingAttendance) {
      console.log(`Found attendance record:`);
      console.log(`  ID: ${existingAttendance._id}`);
      console.log(`  Date: ${existingAttendance.date.toISOString()}`);
      console.log(`  Status: ${existingAttendance.status}`);
      console.log(`  Marked At: ${existingAttendance.markedAt}`);
    } else {
      console.log('No existing attendance found - should be able to mark');
    }

    // Also check all attendance for this student
    const allStudentAttendance = await Attendance.find({
      studentId: student._id
    });

    console.log(`\n=== All Attendance Records for ${student.name} ===`);
    console.log(`Total records: ${allStudentAttendance.length}`);

    allStudentAttendance.forEach((record, index) => {
      console.log(`\nRecord ${index + 1}:`);
      console.log(`  Date: ${record.date.toISOString()}`);
      console.log(`  Date (readable): ${record.date.toDateString()}`);
      console.log(`  Status: ${record.status}`);
      console.log(`  Class ID: ${record.classId}`);
    });

  } catch (error) {
    console.error('Error debugging attendance:', error);
  } finally {
    await mongoose.disconnect();
  }
};

debugAttendanceCheck();
