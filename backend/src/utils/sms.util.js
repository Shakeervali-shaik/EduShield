/**
 * SMS Utility - Dummy implementation
 * Integration removed as per user request to ensure backend stability.
 */

const sendSMS = async (to, message) => {
    console.log(`[SMS INTEGRATION DISABLED] To: ${to}, Message: ${message}`);
    return { success: true, message: 'SMS integration disabled' };
};

const sendAttendanceAlert = async (studentName, parentMobile, percentage) => {
    console.log(`[SMS INTEGRATION DISABLED] Attendance alert for ${studentName} (${percentage}%) to ${parentMobile}`);
    return { success: true };
};

const sendLeaveStatusAlert = async (studentName, mobile, status) => {
    console.log(`[SMS INTEGRATION DISABLED] Leave status alert for ${studentName} (${status}) to ${mobile}`);
    return { success: true };
};

module.exports = {
    sendSMS,
    sendAttendanceAlert,
    sendLeaveStatusAlert
};