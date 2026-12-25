const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Assuming models are inside src/models
const User = require('./src/models/User');
const MentorProfile = require('./src/models/MentorProfile');
const FacultyProfile = require('./src/models/FacultyProfile');
const StudentProfile = require('./src/models/StudentProfile');

const seedDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI not found in .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected for Seeding');

    // Users to insert
    const usersData = [
      {
        username: 'mentor1',
        password: 'password123',
        role: 'mentor',
        name: 'Demo Mentor'
      },
      {
        username: 'faculty1',
        password: 'password123',
        role: 'faculty',
        name: 'Demo Faculty'
      },
      {
        username: 'student1',
        password: 'password123',
        role: 'student',
        name: 'Demo Student'
      }
    ];

    for (const userData of usersData) {
      // Check if user already exists
      let user = await User.findOne({ username: userData.username });
      
      if (!user) {
        console.log(`Creating user: ${userData.username}`);
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(userData.password, salt);

        user = await User.create({
          ...userData,
          password: hashedPassword
        });

        // Create specific profile based on role
        if (userData.role === 'mentor') {
          await MentorProfile.create({ user: user._id });
        } else if (userData.role === 'faculty') {
          await FacultyProfile.create({ user: user._id });
        } else if (userData.role === 'student') {
          await StudentProfile.create({ user: user._id });
        }
        console.log(`Created profile for: ${userData.username}`);
      } else {
        console.log(`User ${userData.username} already exists, skipping.`);
      }
    }

    console.log('Database Seeding Completed');
    process.exit(0);
  } catch (error) {
    console.error('Error with Seeding DB:', error);
    process.exit(1);
  }
};

seedDB();
