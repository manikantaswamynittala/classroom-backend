const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const checkStudentData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Checking Student Data ===');

    // Get all students
    const students = await User.find({ role: 'student' });
    console.log(`\nTotal Students Found: ${students.length}`);

    students.forEach((student, index) => {
      console.log(`\nStudent ${index + 1}:`);
      console.log(`  Name: ${student.name}`);
      console.log(`  Email: ${student.email}`);
      console.log(`  classId: ${student.classId || 'null'}`);
      console.log(`  class: ${student.class || 'null'}`);
      console.log(`  schoolId: ${student.schoolId || 'null'}`);
      console.log(`  school: ${student.school || 'null'}`);
    });

    // Check if any student has class assignment
    const studentsWithClass = students.filter(s => s.classId || s.class);
    console.log(`\nStudents with Class Assignment: ${studentsWithClass.length}`);

    if (studentsWithClass.length === 0) {
      console.log('\n❌ ISSUE: No students are assigned to classes');
      console.log('This is causing the "You are not assigned to any class" error');
    }

    // Get classes
    const classes = await Class.find({ status: 'active' });
    console.log(`\nAvailable Classes: ${classes.length}`);
    classes.forEach((cls, index) => {
      console.log(`\nClass ${index + 1}:`);
      console.log(`  Name: ${cls.name}`);
      console.log(`  Section: ${cls.section || 'none'}`);
      console.log(`  _id: ${cls._id}`);
    });

    console.log('\n=== Recommendation ===');
    if (studentsWithClass.length === 0 && classes.length > 0) {
      console.log('✅ Assign first student to first available class');
      const firstStudent = students[0];
      const firstClass = classes[0];
      
      await User.findByIdAndUpdate(firstStudent._id, {
        classId: firstClass._id,
        class: firstClass._id,
        schoolId: firstClass.schoolId || firstClass.school
      });
      
      console.log(`✅ Assigned ${firstStudent.name} to ${firstClass.name} ${firstClass.section || ''}`);
    }

  } catch (error) {
    console.error('Error checking student data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkStudentData();
