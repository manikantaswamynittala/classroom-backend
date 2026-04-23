const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const checkAllStudents = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Checking All Students ===');

    // Get all students
    const students = await User.find({ role: 'student' });
    console.log(`\nTotal Students Found: ${students.length}`);

    if (students.length === 0) {
      console.log('❌ No students found in database');
      console.log('This might be why the frontend shows no class assignment');
      return;
    }

    students.forEach((student, index) => {
      console.log(`\nStudent ${index + 1}:`);
      console.log(`  Name: ${student.name}`);
      console.log(`  Email: ${student.email}`);
      console.log(`  ID: ${student._id}`);
      console.log(`  classId: ${student.classId || 'null'}`);
      console.log(`  class: ${student.class || 'null'}`);
      console.log(`  schoolId: ${student.schoolId || 'null'}`);
    });

    // Get classes
    const classes = await Class.find({ status: 'active' });
    console.log(`\nAvailable Classes: ${classes.length}`);

    classes.forEach((cls, index) => {
      console.log(`\nClass ${index + 1}:`);
      console.log(`  Name: ${cls.name}`);
      console.log(`  Section: ${cls.section || 'none'}`);
      console.log(`  ID: ${cls._id}`);
    });

    // If we have students but no class assignments, fix them
    const studentsWithoutClass = students.filter(s => !s.classId && !s.class);
    if (studentsWithoutClass.length > 0 && classes.length > 0) {
      console.log(`\n=== Fixing ${studentsWithoutClass.length} Students Without Classes ===`);
      
      for (const student of studentsWithoutClass) {
        const firstClass = classes[0];
        await User.findByIdAndUpdate(student._id, {
          classId: firstClass._id,
          class: firstClass._id,
          schoolId: firstClass.schoolId || firstClass.school
        });
        console.log(`✅ Assigned ${student.name} to ${firstClass.name} ${firstClass.section || ''}`);
      }
    }

    console.log('\n=== Recommendation ===');
    console.log('✅ Check if the logged-in user matches any student in database');
    console.log('✅ If not, the user might need to re-login or be created');

  } catch (error) {
    console.error('Error checking students:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkAllStudents();
