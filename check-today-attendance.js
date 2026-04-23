const mongoose = require('mongoose');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
require('dotenv').config();

const checkTodayAttendance = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Checking Today\'s Attendance Records ===');

    // Get today's date (normalized to start of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    console.log(`\nChecking attendance for date: ${today.toDateString()}`);

    // Find all attendance records for today
    const todayAttendance = await Attendance.find({
      date: {
        $gte: today,
        $lt: tomorrow
      }
    }).populate('studentId', 'name email').populate('classId', 'name section');

    console.log(`\nFound ${todayAttendance.length} attendance records for today:`);

    todayAttendance.forEach((record, index) => {
      console.log(`\nRecord ${index + 1}:`);
      console.log(`  Student: ${record.studentId?.name} (${record.studentId?.email})`);
      console.log(`  Class: ${record.classId?.name} ${record.classId?.section || ''}`);
      console.log(`  Date: ${record.date.toDateString()}`);
      console.log(`  Status: ${record.status}`);
      console.log(`  Marked At: ${record.markedAt}`);
      console.log(`  Method: ${record.method}`);
    });

    // Check specific students
    const students = await User.find({ role: 'student' });
    console.log(`\n=== Student Attendance Status ===`);

    for (const student of students) {
      const studentAttendance = await Attendance.findOne({
        studentId: student._id,
        date: {
          $gte: today,
          $lt: tomorrow
        }
      });

      console.log(`\n${student.name} (${student.email}):`);
      console.log(`  Has attendance today: ${studentAttendance ? 'YES' : 'NO'}`);
      if (studentAttendance) {
        console.log(`  Status: ${studentAttendance.status}`);
        console.log(`  Marked at: ${studentAttendance.markedAt}`);
      }
    }

    console.log('\n=== Recommendation ===');
    if (todayAttendance.length > 0) {
      console.log('✅ Attendance already exists for today');
      console.log('✅ Students cannot mark attendance again on the same date');
      console.log('✅ This is the correct behavior - preventing duplicates');
      console.log('\n🚀 To test attendance marking:');
      console.log('1. Change the date in the attendance page to tomorrow');
      console.log('2. Or clear today\'s attendance records if testing');
    } else {
      console.log('❌ No attendance records found for today');
      console.log('✅ Students should be able to mark attendance');
    }

  } catch (error) {
    console.error('Error checking attendance:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkTodayAttendance();
