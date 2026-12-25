const Message = require('../models/Message');
const User = require('../models/User');
const Section = require('../models/Section');
const StudentProfile = require('../models/StudentProfile');
const FacultyProfile = require('../models/FacultyProfile');

// 1. Get List of Chat Partners (Conversations directory list)
const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    // Find all messages involving current user, excluding messages they deleted for themselves
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
      deletedBy: { $ne: userId }
    })
      .populate('sender', 'name username role profilePhoto')
      .populate('receiver', 'name username role profilePhoto')
      .sort({ createdAt: -1 });

    const partnersMap = new Map();

    for (const msg of messages) {
      const partner = msg.sender._id.toString() === userId ? msg.receiver : msg.sender;
      if (!partner) continue;

      const partnerId = partner._id.toString();
      if (!partnersMap.has(partnerId)) {
        // Fetch extra metadata if the partner is a student or faculty
        let details = '';
        if (partner.role === 'student') {
          const profile = await StudentProfile.findOne({ user: partner._id });
          details = profile ? profile.rollNo : 'Student';
        } else if (partner.role === 'faculty') {
          const profile = await FacultyProfile.findOne({ user: partner._id });
          details = profile ? profile.department : 'Faculty';
        } else {
          details = 'Mentor';
        }

        partnersMap.set(partnerId, {
          _id: partner._id,
          name: partner.name,
          username: partner.username,
          role: partner.role,
          profilePhoto: partner.profilePhoto,
          details,
          lastMessage: msg.message,
          lastMessageTime: msg.createdAt,
          unread: msg.receiver._id.toString() === userId && msg.status === 'sent'
        });
      }
    }

    res.json(Array.from(partnersMap.values()));
  } catch (error) {
    console.error('[Controller Error] getConversations:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// 2. Get Chat History with a Specific Partner
const getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { partnerId } = req.query;

    if (!partnerId) {
      return res.status(400).json({ message: 'Partner ID is required' });
    }

    // Find all direct messages between user and partner, excluding messages deleted for me
    const history = await Message.find({
      $or: [
        { sender: userId, receiver: partnerId },
        { sender: partnerId, receiver: userId }
      ],
      deletedBy: { $ne: userId }
    })
      .populate('sender', 'name username role')
      .populate('receiver', 'name username role')
      .sort({ createdAt: 1 });

    res.json(history);
  } catch (error) {
    console.error('[Controller Error] getChatHistory:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// 3. Send a Message
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiverId, message, sectionId } = req.body;

    if (!receiverId || !message) {
      return res.status(400).json({ message: 'Receiver ID and Message content are required' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    const sender = await User.findById(senderId);
    if (!sender) {
      return res.status(404).json({ message: 'Sender not found' });
    }

    // Determine type based on roles
    let type = 'mentor_to_student';
    if (sender.role === 'mentor' && receiver.role === 'faculty') type = 'mentor_to_faculty';
    if (sender.role === 'faculty' && receiver.role === 'student') type = 'faculty_to_student';
    if (sender.role === 'student' && receiver.role === 'faculty') type = 'student_to_faculty';
    if (sender.role === 'student' && receiver.role === 'mentor') type = 'student_to_mentor';
    if (sender.role === 'faculty' && receiver.role === 'faculty') type = 'faculty_to_faculty';
    if (sender.role === 'faculty' && receiver.role === 'mentor') type = 'faculty_to_mentor';

    // Communication Boundary Verification checks
    if (sender.role === 'student') {
      const senderProfile = await StudentProfile.findOne({ user: senderId });
      if (!senderProfile || !senderProfile.section) {
        return res.status(403).json({ message: 'You must be assigned to an active section to send messages.' });
      }

      if (receiver.role === 'student') {
        const receiverProfile = await StudentProfile.findOne({ user: receiverId });
        if (!receiverProfile || receiverProfile.section.toString() !== senderProfile.section.toString()) {
          return res.status(403).json({ message: 'You can only send messages to students within your assigned section.' });
        }
      } else if (receiver.role === 'faculty') {
        const section = await Section.findById(senderProfile.section);
        const receiverFaculty = await FacultyProfile.findOne({ user: receiverId });
        if (!section || !receiverFaculty || !section.faculty.includes(receiverFaculty._id)) {
          return res.status(403).json({ message: 'You can only message faculty assigned to your section.' });
        }
      } else if (receiver.role === 'mentor') {
        const section = await Section.findById(senderProfile.section);
        if (!section || !section.mentor || section.mentor.toString() !== receiverId) {
          return res.status(403).json({ message: 'You can only message your assigned section advisor.' });
        }
      }
    } else if (sender.role === 'faculty') {
      const senderFaculty = await FacultyProfile.findOne({ user: senderId });
      if (!senderFaculty) {
        return res.status(403).json({ message: 'Faculty profile not found.' });
      }

      if (receiver.role === 'student') {
        const receiverProfile = await StudentProfile.findOne({ user: receiverId });
        if (!receiverProfile || !receiverProfile.section) {
          return res.status(403).json({ message: 'Target student has no assigned section.' });
        }
        const section = await Section.findById(receiverProfile.section);
        if (!section || !section.faculty.includes(senderFaculty._id)) {
          return res.status(403).json({ message: 'You can only message students inside sections you are assigned to.' });
        }
      } else if (receiver.role === 'faculty') {
        const receiverFaculty = await FacultyProfile.findOne({ user: receiverId });
        if (!receiverFaculty) {
          return res.status(403).json({ message: 'Colleague not found.' });
        }
        const sharedSection = await Section.findOne({
          faculty: { $all: [senderFaculty._id, receiverFaculty._id] }
        });
        if (!sharedSection) {
          return res.status(403).json({ message: 'You can only message faculty members sharing section assignments with you.' });
        }
      } else if (receiver.role === 'mentor') {
        const sections = await Section.find({ faculty: senderFaculty._id });
        const mentorIds = sections.map(s => s.mentor?.toString()).filter(Boolean);
        if (!mentorIds.includes(receiverId)) {
          return res.status(403).json({ message: 'You can only message mentors of sections you teach.' });
        }
      }
    }

    // Auto-resolve section if not sent and either participant is student
    let resolvedSectionId = sectionId;
    if (!resolvedSectionId) {
      const studentId = sender.role === 'student' ? sender._id : receiver.role === 'student' ? receiver._id : null;
      if (studentId) {
        const profile = await StudentProfile.findOne({ user: studentId });
        if (profile) resolvedSectionId = profile.section;
      }
    }

    const newMsg = await Message.create({
      sender: senderId,
      senderRole: sender.role,
      receiver: receiverId,
      receiverRole: receiver.role,
      section: resolvedSectionId || null,
      message,
      type,
      status: 'sent'
    });

    const populated = await Message.findById(newMsg._id)
      .populate('sender', 'name username role')
      .populate('receiver', 'name username role');

    res.status(201).json(populated);
  } catch (error) {
    console.error('[Controller Error] sendMessage:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// 4. Send Section Broadcast (All Faculty or All Students in a Section)
const sendSectionBroadcast = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { sectionId, targetRole, message } = req.body;

    if (!sectionId || !targetRole || !message) {
      return res.status(400).json({ message: 'Section, Target Role, and Message are required' });
    }

    const section = await Section.findById(sectionId);
    if (!section) return res.status(404).json({ message: 'Section not found' });

    let recipients = [];
    if (targetRole === 'student') {
      const students = await StudentProfile.find({ section: sectionId }).populate('user');
      recipients = students.filter(st => st.user).map(st => st.user);
    } else if (targetRole === 'faculty') {
      const populatedSec = await Section.findById(sectionId).populate({
        path: 'faculty',
        populate: { path: 'user' }
      });
      recipients = populatedSec.faculty.filter(f => f.user).map(f => f.user);
    }

    if (recipients.length === 0) {
      return res.status(400).json({ message: `No ${targetRole} users found in this section to broadcast to.` });
    }

    const sender = await User.findById(senderId);

    const messages = await Promise.all(
      recipients.map(async (rec) => {
        const type = sender.role === 'mentor' 
          ? (targetRole === 'faculty' ? 'mentor_to_faculty_broadcast' : 'mentor_to_student_broadcast')
          : 'section_announcement';

        return Message.create({
          sender: senderId,
          senderRole: sender.role,
          receiver: rec._id,
          receiverRole: rec.role,
          section: sectionId,
          message,
          type,
          status: 'sent'
        });
      })
    );

    res.status(201).json({ message: 'Broadcast sent successfully', count: messages.length });
  } catch (error) {
    console.error('[Controller Error] sendSectionBroadcast:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// 5. Delete Message (Delete For Me or Delete For Everyone)
const deleteMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { messageId } = req.params;
    const { deleteType } = req.body; // 'for_me' | 'for_everyone'

    const msg = await Message.findById(messageId);
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (deleteType === 'for_everyone') {
      // Validate that current user is the sender
      if (msg.sender.toString() !== userId) {
        return res.status(403).json({ message: 'You can only delete messages sent by yourself for everyone.' });
      }

      // Check if message was sent within the configurable limit (e.g. 15 minutes)
      const diffMs = new Date() - new Date(msg.createdAt);
      const limitMs = 15 * 60 * 1000;
      if (diffMs > limitMs) {
        return res.status(400).json({ message: 'Delete For Everyone is only available within 15 minutes of sending.' });
      }

      msg.deletedForEveryone = true;
      msg.message = 'This message was deleted.';
      await msg.save();
    } else {
      // Default: 'for_me' (soft deletion for current user)
      msg.deletedBy.push(userId);
      await msg.save();
    }

    res.json({ message: 'Message deleted successfully', data: msg });
  } catch (error) {
    console.error('[Controller Error] deleteMessage:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

// 6. Get Chat Directory Contacts (Unified lookup based on Role)
const getChatContacts = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    let contacts = [];
    const seen = new Set();

    const addContact = (u, details) => {
      if (!u || seen.has(u._id.toString()) || u._id.toString() === req.user.id) return;
      seen.add(u._id.toString());
      contacts.push({
        _id: u._id,
        name: u.name,
        username: u.username,
        role: u.role,
        profilePhoto: u.profilePhoto,
        details
      });
    };

    if (user.role === 'student') {
      // Find current student profile
      const profile = await StudentProfile.findOne({ user: req.user.id }).populate('section');
      if (profile && profile.section) {
        // Add Section Mentor, Faculty, and classmates
        const section = await Section.findById(profile.section._id)
          .populate('mentor')
          .populate({
            path: 'faculty',
            populate: { path: 'user' }
          })
          .populate({
            path: 'students',
            populate: { path: 'user' }
          });

        if (section) {
          if (section.mentor) addContact(section.mentor, 'Section Mentor');
          (section.faculty || []).forEach(fac => {
            if (fac && fac.user) {
              addContact(fac.user, fac.subject || fac.department || 'Faculty');
            }
          });
          (section.students || []).forEach(st => {
            if (st && st.user) {
              addContact(st.user, st.rollNo || 'Classmate');
            }
          });
        }
      }
    } else if (user.role === 'faculty') {
      // Find current faculty profile
      const profile = await FacultyProfile.findOne({ user: req.user.id });
      if (profile) {
        // Find sections assigned to this faculty
        const sections = await Section.find({ faculty: profile._id })
          .populate('mentor')
          .populate({
            path: 'students',
            populate: { path: 'user' }
          })
          .populate({
            path: 'faculty',
            populate: { path: 'user' }
          });

        // Add Mentors, Students of those sections, and Faculty colleagues in the same sections
        sections.forEach(sec => {
          if (sec.mentor) addContact(sec.mentor, 'Section Mentor');
          (sec.students || []).forEach(st => {
            if (st && st.user) {
              addContact(st.user, st.rollNo || 'Student');
            }
          });
          (sec.faculty || []).forEach(fac => {
            if (fac && fac.user) {
              addContact(fac.user, fac.subject || fac.department || 'Faculty Colleague');
            }
          });
        });
      }
    } else if (user.role === 'mentor') {
      // Find sections mentored by this user
      const sections = await Section.find({ mentor: req.user.id })
        .populate({
          path: 'students',
          populate: { path: 'user' }
        })
        .populate({
          path: 'faculty',
          populate: { path: 'user' }
        });

      sections.forEach(sec => {
        (sec.students || []).forEach(st => {
          if (st && st.user) {
            addContact(st.user, st.rollNo || 'Student');
          }
        });
        (sec.faculty || []).forEach(fac => {
          if (fac && fac.user) {
            addContact(fac.user, fac.subject || fac.department || 'Faculty');
          }
        });
      });
    }

    res.json(contacts);
  } catch (error) {
    console.error('[Controller Error] getChatContacts:', error.stack);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getConversations,
  getChatHistory,
  sendMessage,
  sendSectionBroadcast,
  deleteMessage,
  getChatContacts
};
