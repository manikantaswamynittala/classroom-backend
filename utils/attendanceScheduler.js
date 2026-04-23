const cron = require('node-cron');
const mongoose = require('mongoose');

const scheduleAttendanceTasks = () => {
  console.log('Initializing attendance scheduler...');

  // Create sessions every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('Running automatic session creation at 8:00 AM');
    try {
      const { createAutomaticSessions } = require('../controllers/attendanceController');
      await createAutomaticSessions();
    } catch (error) {
      console.error('Error in scheduled session creation:', error);
    }
  }, {
    timezone: process.env.TIMEZONE || 'Asia/Kolkata'
  });

  // Close sessions every day at 12:00 PM
  cron.schedule('0 12 * * *', async () => {
    console.log('Running automatic session closure at 12:00 PM');
    try {
      const { closeAutomaticSessions } = require('../controllers/attendanceController');
      await closeAutomaticSessions();
    } catch (error) {
      console.error('Error in scheduled session closure:', error);
    }
  }, {
    timezone: process.env.TIMEZONE || 'Asia/Kolkata'
  });

  // Also run on server startup for current day if needed
  const now = new Date();
  const currentHour = now.getHours();
  
  if (currentHour >= 8 && currentHour < 12) {
    console.log('Server started during attendance hours, checking for sessions...');
    try {
      const { createAutomaticSessions } = require('../controllers/attendanceController');
      createAutomaticSessions();
    } catch (error) {
      console.error('Error creating sessions on startup:', error);
    }
  }

  console.log('Attendance scheduler initialized successfully');
};

module.exports = { scheduleAttendanceTasks };
