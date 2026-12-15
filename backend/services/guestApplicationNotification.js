const toE164 = (value) => {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (raw.startsWith("+") && digits.length >= 10) return `+${digits}`;
  return "";
};

const sendGuestApplicationNotification = async (application, status, details = {}) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  const channel = String(process.env.GUEST_NOTIFICATION_CHANNEL || "sms").toLowerCase();

  if (!accountSid || !authToken || !fromNumber) {
    return {
      sent: false,
      warning: "Guest notification was not sent. Configure Twilio credentials and TWILIO_FROM_NUMBER.",
    };
  }
  if (!["sms", "whatsapp"].includes(channel)) {
    return { sent: false, warning: "Guest notification channel must be sms or whatsapp." };
  }

  const phone = toE164(application.mobileNumber);
  if (!phone) {
    return { sent: false, warning: "Guest notification could not be sent because the phone number is invalid." };
  }

  const to = channel === "whatsapp" ? `whatsapp:${phone}` : phone;
  const from = channel === "whatsapp" && !fromNumber.startsWith("whatsapp:")
    ? `whatsapp:${fromNumber}`
    : fromNumber;
  const statusText = status === "Approved"
    ? `Your application for ${application.pgName} has been approved. You have been assigned Room ${details.roomNumber}.`
    : `Your application for ${application.pgName} was not approved.${details.reason ? ` Reason: ${details.reason}` : ""}`;
  const body = `Hi ${application.name}, ${statusText} - StayEase`;

  try {
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: to, From: from, Body: body }).toString(),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      console.error("[Guest Notification Error]", result.message || response.statusText);
      return { sent: false, warning: "Application status was updated, but the guest notification could not be sent." };
    }
    return { sent: true };
  } catch (err) {
    console.error("[Guest Notification Error]", err.message);
    return { sent: false, warning: "Application status was updated, but the guest notification could not be sent." };
  }
};

module.exports = { sendGuestApplicationNotification };
