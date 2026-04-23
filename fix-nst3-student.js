const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const fixNst3Student = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Fixing Student nst3@gmail.com Class Assignment ===');

    // Find the student nst3@gmail.com
    const student = await User.findOne({ email: 'nst3@gmail.com', role: 'student' });
    
    if (!student) {
      console.log('❌ Student nst3@gmail.com not found');
      return;
    }

    console.log(`\nFound Student: ${student.name}`);
    console.log(`Email: ${student.email}`);
    console.log(`Current classId: ${student.classId || 'null'}`);
    console.log(`Current class: ${student.class || 'null'}`);
    console.log(`Current schoolId: ${student.schoolId || 'null'}`);

    // Get an active class
    const activeClass = await Class.findOne({ status: 'active' });
    
    if (!activeClass) {
      console.log('❌ No active classes found');
      return;
    }

    console.log(`\nAssigning to Class: ${activeClass.name} ${activeClass.section || ''}`);
    console.log(`Class ID: ${activeClass._id}`);

    // Update the student with class assignment
    const updatedStudent = await User.findByIdAndUpdate(student._id, {
      classId: activeClass._id,
      class: activeClass._id,
      schoolId: activeClass.schoolId || activeClass.school
    }, { new: true });

    console.log('\n✅ Student Updated Successfully:');
    console.log(`Name: ${updatedStudent.name}`);
    console.log(`classId: ${updatedStudent.classId}`);
    console.log(`class: ${updatedStudent.class}`);
    console.log(`schoolId: ${updatedStudent.schoolId}`);

    console.log('\n=== Student Assignment Complete ===');
    console.log('✅ Student nst3@gmail.com is now properly assigned to class');
    console.log('✅ Ready for attendance marking');
    console.log('\n🚀 Refresh the student attendance page to test');

  } catch (error) {
    console.error('Error fixing student:', error);
  } finally {
    await mongoose.disconnect();
  }
};

fixNst3Student();
