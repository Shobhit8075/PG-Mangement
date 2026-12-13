const Bed = require('../models/Bed');
const Payment = require('../models/Payment');
const Application = require('../models/Application');
const Notification = require('../models/Notification');

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const endOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

const buildCollectionChart = (paidPayments, now) => {
  const todayStart = startOfDay(now);

  // 1. Last 7 days
  const dayBuckets = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(todayStart);
    d.setDate(todayStart.getDate() - (6 - idx));
    const end = endOfDay(d);
    const label = idx === 6 ? 'Today' : DAY_NAMES[d.getDay()];
    return { label, start: d.getTime(), end: end.getTime(), amount: 0 };
  });

  // 2. Last 4 weeks (7-day rolling windows ending today)
  const weekBuckets = Array.from({ length: 4 }, (_, idx) => {
    const daysBackEnd = (3 - idx) * 7;
    const end = new Date(todayStart);
    end.setDate(todayStart.getDate() - daysBackEnd);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const label = idx === 3 ? 'This Wk' : `Wk ${idx + 1}`;
    return { label, start: start.getTime(), end: endOfDay(end).getTime(), amount: 0 };
  });

  // 3. Last 6 months
  const monthBuckets = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    return {
      label: MONTH_NAMES[d.getMonth()],
      start: d.getTime(),
      end: end.getTime(),
      amount: 0,
    };
  });

  for (const item of paidPayments) {
    const time = new Date(item.paidAt).getTime();
    const amount = Number(item.amount) || 0;

    for (const bucket of dayBuckets) {
      if (time >= bucket.start && time <= bucket.end) bucket.amount += amount;
    }
    for (const bucket of weekBuckets) {
      if (time >= bucket.start && time <= bucket.end) bucket.amount += amount;
    }
    for (const bucket of monthBuckets) {
      if (time >= bucket.start && time <= bucket.end) bucket.amount += amount;
    }
  }

  const stripBounds = (buckets) => buckets.map(({ label, amount }) => ({ label, amount }));

  return {
    day: stripBounds(dayBuckets),
    week: stripBounds(weekBuckets),
    month: stripBounds(monthBuckets),
  };
};

const getHomeDashboard = async (req, res, next) => {
  try {
    const adminId = req.adminId;
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [availableBedsList, paidPayments, pendingPayments, pendingRequests, unreadNotifications] =
      await Promise.all([
        Bed.find({ adminId, status: 'available' }).select('roomId').lean(),
        Payment.find({ adminId, status: 'paid', paidAt: { $gte: sixMonthsStart } })
          .select('amount paidAt')
          .lean(),
        Payment.find({ adminId, status: 'pending', dueDate: { $lte: todayEnd } })
          .select('amount')
          .lean(),
        Application.countDocuments({ adminId, status: 'pending' }),
        Notification.countDocuments({ adminId, isRead: false }),
      ]);

    const availableBeds = availableBedsList.length;
    const availableRooms = new Set(availableBedsList.map((bed) => String(bed.roomId))).size;

    const todayCollected = paidPayments.reduce((sum, item) => {
      const paidTime = new Date(item.paidAt).getTime();
      return paidTime >= todayStart.getTime() && paidTime <= todayEnd.getTime()
        ? sum + (Number(item.amount) || 0)
        : sum;
    }, 0);

    const todayToCollect = pendingPayments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const chart = buildCollectionChart(paidPayments, now);

    return res.status(200).json({
      success: true,
      message: 'Home dashboard fetched successfully',
      data: {
        summary: {
          availableRooms,
          availableBeds,
          todayCollected,
          todayToCollect,
          pendingRequests,
        },
        unreadNotifications,
        chart,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ adminId: req.adminId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return res.status(200).json({
      success: true,
      data: { notifications },
    });
  } catch (error) {
    return next(error);
  }
};

const markNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { adminId: req.adminId, isRead: false },
      { $set: { isRead: true } }
    );
    return res.status(200).json({
      success: true,
      message: 'Notifications marked as read',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getHomeDashboard,
  getNotifications,
  markNotificationsRead,
};
