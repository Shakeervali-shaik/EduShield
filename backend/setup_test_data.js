const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./src/models/User');
const StudentProfile = require('./src/models/StudentProfile');
const FacultyProfile = require('./src/models/FacultyProfile');
const Section = require('./src/models/Section');

const setup = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const hashedPassword = await bcrypt.hash('password123', 10);
    const sectionId = '6a5626f9c469dc81b0cfd6a5';

    // 1. Reset Student1
    let studentUser = await User.findOne({ username: 'student1' });
    if (studentUser) {
      studentUser.password = hashedPassword;
      await studentUser.save();
      console.log('Reset student1 password');

      let studentProfile = await StudentProfile.findOne({ user: studentUser._id });
      if (!studentProfile) {
        studentProfile = await StudentProfile.create({ user: studentUser._id, rollNo: 'ROLL-ST-1' });
      }
      studentProfile.section = sectionId;
      await studentProfile.save();
      console.log('Linked student1 profile to section');

      // Add to Section
      await Section.findByIdAndUpdate(sectionId, {
        $addToSet: { students: studentProfile._id }
      });
    }

    // 2. Reset Faculty1
    let facultyUser = await User.findOne({ username: 'faculty1' });
    if (facultyUser) {
      facultyUser.password = hashedPassword;
      await facultyUser.save();
      console.log('Reset faculty1 password');

      let facultyProfile = await FacultyProfile.findOne({ user: facultyUser._id });
      if (!facultyProfile) {
        facultyProfile = await FacultyProfile.create({ user: facultyUser._id, department: 'CSE', subject: 'Data Structures' });
      } else {
        facultyProfile.subject = 'Data Structures';
        facultyProfile.department = 'CSE';
        await facultyProfile.save();
      }

      // Add to Section
      await Section.findByIdAndUpdate(sectionId, {
        $addToSet: { faculty: facultyProfile._id }
      });
      console.log('Linked faculty1 to section');
    }

    console.log('Test setup completed!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

setup();
