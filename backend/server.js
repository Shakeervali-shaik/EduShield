const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'src/uploads')));

// Connect to DB
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB Connected');
    try {
      const Timetable = require('./src/models/Timetable');
      const slots = await Timetable.find({});
      for (const slot of slots) {
        const raw = slot.toObject();
        if (raw.faculty && !Array.isArray(raw.faculty)) {
          await Timetable.updateOne({ _id: slot._id }, { $set: { faculty: [raw.faculty] } });
          console.log(`Migrated timetable slot ${slot._id} faculty to array`);
        }
      }
    } catch (migErr) {
      console.error('Timetable schema migration failed:', migErr);
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/mentor', require('./src/routes/mentor.routes'));
app.use('/api/faculty', require('./src/routes/faculty.routes'));
app.use('/api/student', require('./src/routes/student.routes'));
app.use('/api/progress', require('./src/routes/progress.routes'));
app.use('/api/risk', require('./src/routes/risk.routes'));
app.use('/api/sections', require('./src/routes/section.routes'));
app.use('/api/academic-calendar', require('./src/routes/calendar.routes'));
app.use('/api/messages', require('./src/routes/message.routes'));
app.use('/api/mentor/audit-logs', require('./src/routes/audit.routes'));
app.use('/api/success-hub', require('./src/routes/successHub.routes'));
app.use('/api/performance', require('./src/routes/performance.routes'));

app.use('/api/ai', require('./src/routes/ai.routes'));
app.use('/api/join', require('./src/routes/onboarding.routes'));
app.use('/api', require('./src/routes/invite.routes'));





// Basic route
app.get('/', (req, res) => {
  res.send('EduShield API is running...');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
