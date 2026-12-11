const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ actor = null, actorRole = 'system', action, targetType = '', targetId = '', details = '' }) => {
  try {
    await ActivityLog.create({
      actor,
      actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
    });
  } catch (err) {
    console.error('ActivityLog error:', err.message);
  }
};

module.exports = { logActivity };
