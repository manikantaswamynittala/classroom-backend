const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const fixStudentClassAssignment = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Fixing Student Class Assignment ===');

    // Get test student and class
    const student = await User.findOne({ role: 'student' });
    const testClass = await Class.findOne({ status: 'active' });

    if (!student) {
      console.log('❌ No test student found');
      return;
    }

    if (!testClass) {
      console.log('❌ No test class found');
      return;
    }

    console.log(`\nStudent: ${student.name}`);
    console.log(`Class: ${testClass.name} ${testClass.section || ''}`);

    // Update student with both classId and class fields
    const updatedStudent = await User.findByIdAndUpdate(student._id, {
      classId: testClass._id,
      class: testClass._id,
      schoolId: testClass.schoolId || testClass.school
    }, { new: true });

    console.log('✅ Student assigned to class successfully');
    console.log(`Student classId: ${updatedStudent.classId}`);
    console.log(`Student class: ${updatedStudent.class}`);
    console.log(`Student schoolId: ${updatedStudent.schoolId}`);

    console.log('\n=== Student Assignment Fixed ===');
    console.log('✅ Student is now properly assigned to class');
    console.log('✅ Ready for attendance marking');
    console.log('\n🚀 Test student attendance at: /student/attendance');

  } catch (error) {
    console.error('Error fixing student class:', error);
  } finally {
    await mongoose.disconnect();
  }
};

fixStudentClassAssignment();
