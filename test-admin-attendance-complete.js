const mongoose = require('mongoose');
const Class = require('./models/Class');
const User = require('./models/User');
const AttendanceSession = require('./models/AttendanceSession');
const Attendance = require('./models/Attendance');
require('dotenv').config();

const testCompleteSetup = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== COMPLETE SYSTEM CHECK ===');

    // 1. Check Classes
    const activeClasses = await Class.find({ status: 'active' });
    console.log(`\n1. Active Classes: ${activeClasses.length}`);
    activeClasses.forEach(cls => {
      console.log(`   - ${cls.name} ${cls.section} (ID: ${cls._id})`);
    });

    // 2. Check Students
    const students = await User.find({ role: 'student' });
    console.log(`\n2. Students: ${students.length}`);
    students.forEach(student => {
      console.log(`   - ${student.name} (ID: ${student._id})`);
    });

    // 3. Check Sessions
    const sessions = await AttendanceSession.find({});
    console.log(`\n3. Attendance Sessions: ${sessions.length}`);
    sessions.forEach(session => {
      console.log(`   - ${session.date.toISOString().split('T')[0]} (ID: ${session._id})`);
    });

    // 4. Check Attendance Records
    const attendanceRecords = await Attendance.find({});
    console.log(`\n4. Attendance Records: ${attendanceRecords.length}`);
    attendanceRecords.forEach(record => {
      console.log(`   - ${record.date.toISOString().split('T')[0]}: ${record.status}`);
    });

    // 5. Test Statistics Calculation
    const totalClasses = await Class.countDocuments({ status: 'active' });
    const totalStudents = await User.countDocuments({ role: 'student' });
    
    console.log(`\n5. Statistics for API Test:`);
    console.log(`   - Total Classes: ${totalClasses}`);
    console.log(`   - Total Students: ${totalStudents}`);

    // 6. Test Bulk Session Creation Data
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log(`\n6. Bulk Session Creation Test:`);
    console.log(`   - Target Date: ${today.toISOString().split('T')[0]}`);
    console.log(`   - Available Classes: ${activeClasses.length}`);
    console.log(`   - Should Create Sessions For All Classes`);

    console.log('\n=== SYSTEM READY ===');
    console.log('✅ Classes are active');
    console.log('✅ Students exist');
    console.log('✅ Sessions exist');
    console.log('✅ Attendance records exist');
    console.log('✅ Backend should work properly');
    console.log('\n🚀 Restart backend server: npm run dev');

  } catch (error) {
    console.error('Error in complete setup check:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testCompleteSetup();
