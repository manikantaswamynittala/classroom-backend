const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const findAndFixNst3 = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Finding and Fixing nst3@gmail.com ===');

    // Find user by email
    const user = await User.findOne({ email: 'nst3@gmail.com' });
    
    if (!user) {
      console.log('❌ User not found with email: nst3@gmail.com');
      
      // Create the user if not found
      console.log('Creating new user...');
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const activeClass = await Class.findOne({ status: 'active' });
      if (!activeClass) {
        console.log('❌ No active classes found');
        return;
      }

      const newUser = await User.create({
        name: 'nst3',
        email: 'nst3@gmail.com',
        password: hashedPassword,
        role: 'student',
        classId: activeClass._id,
        class: activeClass._id,
        schoolId: activeClass.schoolId || activeClass.school,
        phone: '1234567890'
      });

      console.log('✅ New user created:');
      console.log(`ID: ${newUser._id}`);
      console.log(`Name: ${newUser.name}`);
      console.log(`Email: ${newUser.email}`);
      console.log(`classId: ${newUser.classId}`);
      console.log(`class: ${newUser.class}`);
      console.log(`schoolId: ${newUser.schoolId}`);
      return;
    }

    console.log(`\nFound User:`);
    console.log(`ID: ${user._id}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role: ${user.role}`);
    console.log(`Current classId: ${user.classId || 'null'}`);
    console.log(`Current class: ${user.class || 'null'}`);
    console.log(`Current schoolId: ${user.schoolId || 'null'}`);

    // Get an active class
    const activeClass = await Class.findOne({ status: 'active' });
    
    if (!activeClass) {
      console.log('❌ No active classes found');
      return;
    }

    // Update the user with class assignment if missing
    if (!user.classId || !user.class) {
      console.log(`\nAssigning to Class: ${activeClass.name} ${activeClass.section || ''}`);
      
      const updatedUser = await User.findByIdAndUpdate(user._id, {
        classId: activeClass._id,
        class: activeClass._id,
        schoolId: activeClass.schoolId || activeClass.school
      }, { new: true });

      console.log('\n✅ User Updated Successfully:');
      console.log(`classId: ${updatedUser.classId}`);
      console.log(`class: ${updatedUser.class}`);
      console.log(`schoolId: ${updatedUser.schoolId}`);
    } else {
      console.log('\n✅ User already has class assignment');
    }

    console.log('\n=== User Assignment Complete ===');
    console.log('✅ User nst3@gmail.com is properly assigned to class');
    console.log('✅ Ready for attendance marking');
    console.log('\n🚀 The user should now be able to mark attendance');
    console.log('📝 User may need to refresh or re-login to see updated data');

  } catch (error) {
    console.error('Error fixing user:', error);
  } finally {
    await mongoose.disconnect();
  }
};

findAndFixNst3();
