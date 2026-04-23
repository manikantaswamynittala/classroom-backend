const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const createNst5Student = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Creating Student nst5@gmail.com ===');

    // Check if student already exists
    const existingStudent = await User.findOne({ email: 'nst5@gmail.com' });
    if (existingStudent) {
      console.log('❌ Student nst5@gmail.com already exists');
      console.log('Updating class assignment instead...');
      
      // Get an active class
      const activeClass = await Class.findOne({ status: 'active' });
      if (!activeClass) {
        console.log('❌ No active classes found');
        return;
      }

      // Update existing student with class assignment
      const updatedStudent = await User.findByIdAndUpdate(existingStudent._id, {
        classId: activeClass._id,
        class: activeClass._id,
        schoolId: activeClass.schoolId || activeClass.school
      }, { new: true });

      console.log('✅ Existing student updated with class assignment');
      console.log(`Name: ${updatedStudent.name}`);
      console.log(`classId: ${updatedStudent.classId}`);
      console.log(`class: ${updatedStudent.class}`);
      console.log(`schoolId: ${updatedStudent.schoolId}`);
      return;
    }

    // Get an active class
    const activeClass = await Class.findOne({ status: 'active' });
    if (!activeClass) {
      console.log('❌ No active classes found');
      return;
    }

    // Create the student
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const newStudent = await User.create({
      name: 'NST5 Student',
      email: 'nst5@gmail.com',
      password: hashedPassword,
      role: 'student',
      classId: activeClass._id,
      class: activeClass._id,
      schoolId: activeClass.schoolId || activeClass.school,
      phone: '1234567890'
    });

    console.log('\n✅ Student Created Successfully:');
    console.log(`Name: ${newStudent.name}`);
    console.log(`Email: ${newStudent.email}`);
    console.log(`Role: ${newStudent.role}`);
    console.log(`classId: ${newStudent.classId}`);
    console.log(`class: ${newStudent.class}`);
    console.log(`schoolId: ${newStudent.schoolId}`);

    console.log('\n=== Student Creation Complete ===');
    console.log('✅ Student nst5@gmail.com is now properly assigned to class');
    console.log('✅ Ready for attendance marking');
    console.log('\n🚀 The user should now be able to mark attendance');
    console.log('📝 Default password: password123 (if needed)');

  } catch (error) {
    console.error('Error creating student:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createNst5Student();
