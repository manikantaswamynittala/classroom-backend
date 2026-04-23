const mongoose = require('mongoose');
const User = require('./models/User');
const Class = require('./models/Class');
require('dotenv').config();

const fixSpecificUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/classroom-lms');
    console.log('Connected to MongoDB');

    console.log('\n=== Fixing User ID 69e5b3bb0c477ab7b3f4b25d ===');

    // Find the specific user by ID
    const userId = '69e5b3bb0c477ab7b3f4b25d';
    const user = await User.findById(userId);
    
    if (!user) {
      console.log('❌ User not found with ID:', userId);
      return;
    }

    console.log(`\nFound User:`);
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

    console.log(`\nAssigning to Class: ${activeClass.name} ${activeClass.section || ''}`);
    console.log(`Class ID: ${activeClass._id}`);

    // Update the user with class assignment
    const updatedUser = await User.findByIdAndUpdate(userId, {
      classId: activeClass._id,
      class: activeClass._id,
      schoolId: activeClass.schoolId || activeClass.school
    }, { new: true });

    console.log('\n✅ User Updated Successfully:');
    console.log(`Name: ${updatedUser.name}`);
    console.log(`Email: ${updatedUser.email}`);
    console.log(`classId: ${updatedUser.classId}`);
    console.log(`class: ${updatedUser.class}`);
    console.log(`schoolId: ${updatedUser.schoolId}`);

    console.log('\n=== User Assignment Complete ===');
    console.log('✅ User is now properly assigned to class');
    console.log('✅ Ready for attendance marking');
    console.log('\n🚀 The user should now be able to mark attendance');
    console.log('📝 User may need to refresh or re-login to see updated data');

  } catch (error) {
    console.error('Error fixing user:', error);
  } finally {
    await mongoose.disconnect();
  }
};

fixSpecificUser();
