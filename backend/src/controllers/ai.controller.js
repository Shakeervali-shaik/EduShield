const AIChatHistory = require('../models/AIChatHistory');
const AIBuddyLabel = require('../models/AIBuddyLabel');
const { askGemini } = require('../utils/gemini.util');

// POST /api/ai/chat
const chatWithBuddy = async (req, res) => {
  try {
    const { prompt, portal, labelId, subLabelId } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ message: 'Prompt is required' });
    }
    if (!portal) {
      return res.status(400).json({ message: 'Portal type is required' });
    }

    // Call Gemini API helper
    const responseText = await askGemini(prompt);

    // Save as individual document for chat log
    const chatRecord = await AIChatHistory.create({
      user: req.user.id,
      role: portal,
      label: labelId || null,
      subLabel: subLabelId || null,
      prompt,
      response: responseText
    });

    res.status(201).json(chatRecord);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/ai/history
const getChatHistory = async (req, res) => {
  try {
    const { portal, labelId, subLabelId } = req.query;
    if (!portal) {
      return res.status(400).json({ message: 'Portal query is required' });
    }

    const query = { user: req.user.id, role: portal };
    
    if (labelId) {
      query.label = labelId;
    }
    if (subLabelId) {
      query.subLabel = subLabelId;
    }

    const history = await AIChatHistory.find(query).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/ai/labels
const getLabels = async (req, res) => {
  try {
    const { portal } = req.query;
    if (!portal) {
      return res.status(400).json({ message: 'Portal query is required' });
    }

    // Fetch all labels created by the current user for the active portal
    const labels = await AIBuddyLabel.find({ user: req.user.id, portal }).sort({ createdAt: 1 });
    res.json(labels);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/ai/labels
const createLabel = async (req, res) => {
  try {
    const { name, portal, parentLabel } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Label name is required' });
    }
    if (!portal) {
      return res.status(400).json({ message: 'Portal is required' });
    }

    const newLabel = await AIBuddyLabel.create({
      user: req.user.id,
      portal,
      name,
      parentLabel: parentLabel || null
    });

    res.status(201).json(newLabel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/ai/labels/:labelId
const deleteLabel = async (req, res) => {
  try {
    const { labelId } = req.params;

    // Delete the label itself
    const label = await AIBuddyLabel.findOneAndDelete({ _id: labelId, user: req.user.id });
    if (!label) {
      return res.status(404).json({ message: 'Label not found' });
    }

    // Delete any sub-labels of this label
    await AIBuddyLabel.deleteMany({ parentLabel: labelId, user: req.user.id });

    // Delete any chats associated with deleted label/sub-labels
    await AIChatHistory.deleteMany({
      $or: [
        { label: labelId },
        { subLabel: labelId }
      ],
      user: req.user.id
    });

    res.json({ message: 'Label and all sub-elements deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  chatWithBuddy,
  getChatHistory,
  getLabels,
  createLabel,
  deleteLabel
};
