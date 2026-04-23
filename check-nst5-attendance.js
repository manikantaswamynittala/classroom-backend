const mongoose = require('mongoose');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
require('dotenv').config();

const checkNst5Attendance = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Checking nst5@gmail.com Attendance ===');

    // Find student nst5@gmail.com
    const student = await User.findOne({ email: 'nst5@gmail.com' });
    
    if (!student) {
      console.log('❌ Student nst5@gmail.com not found');
      return;
    }

    console.log(`\nStudent: ${student.name} (${student.email})`);
    console.log(`Student ID: ${student._id}`);
    console.log(`Class ID: ${student.classId}`);
    console.log(`School ID: ${student.schoolId}`);

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    console.log(`\nChecking attendance for date: ${today.toDateString()}`);

    // Check all attendance for this student
    const allAttendance = await Attendance.find({
      studentId: student._id
    });

    console.log(`\n=== All Attendance Records for ${student.name} ===`);
    console.log(`Total records: ${allAttendance.length}`);

    allAttendance.forEach((record, index) => {
      console.log(`\nRecord ${index + 1}:`);
      console.log(`  Date: ${record.date.toISOString()}`);
      console.log(`  Date (readable): ${record.date.toDateString()}`);
      console.log(`  Status: ${record.status}`);
      console.log(`  Class ID: ${record.classId}`);
      console.log(`  Student ID: ${record.studentId}`);
      console.log(`  Marked At: ${record.markedAt}`);
      console.log(`  Method: ${record.method}`);
    });

    // Check specifically for today
    const todayAttendance = await Attendance.findOne({
      studentId: student._id,
      date: {
        $gte: today,
        $lt: tomorrow
      }
    });

    console.log(`\n=== Today's Attendance Check ===`);
    console.log(`Found attendance for today: ${todayAttendance ? 'YES' : 'NO'}`);
    
    if (todayAttendance) {
      console.log(`Today's attendance details:`);
      console.log(`  ID: ${todayAttendance._id}`);
      console.log(`  Date: ${todayAttendance.date.toISOString()}`);
      console.log(`  Status: ${todayAttendance.status}`);
      console.log(`  Class ID: ${todayAttendance.classId}`);
      console.log(`  Student ID: ${todayAttendance.studentId}`);
    }

    console.log('\n=== Recommendation ===');
    if (todayAttendance) {
      console.log('❌ Student already has attendance for today');
      console.log('✅ This explains the 409 error');
      console.log('✅ System is working correctly - preventing duplicates');
      console.log('\n🚀 To test attendance marking:');
      console.log('1. Try a different date (tomorrow)');
      console.log('2. Or clear today\'s attendance record if testing');
    } else {
      console.log('✅ No attendance for today - should be able to mark');
      console.log('❌ If still getting 409, there might be a date/time issue');
    }

  } catch (error) {
    console.error('Error checking attendance:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkNst5Attendance();
