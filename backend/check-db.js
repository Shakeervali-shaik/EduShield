const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Section = require('./src/models/Section');
const User = require('./src/models/User');

dotenv.config();

const check = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');
  const sections = await Section.find({});
  console.log('Sections found:', sections.length);
  sections.forEach(s => console.log(s));
  const mentors = await User.find({ role: 'mentor' });
  console.log('Mentors found:', mentors.length);
  mentors.forEach(m => console.log(m.username, m._id));
  process.exit(0);
};

check();
