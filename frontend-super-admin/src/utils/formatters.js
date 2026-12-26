export const formatINR = (amount) => {
  const numeric = Number(amount) || 0;
  return `₹${numeric.toLocaleString("en-IN")}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const buildRevenueSeries = (
  payments = [],
  subscriptions = [],
  monthsCount = 7
) => {
  const now = new Date();
  const buckets = [];
  const bucketMap = new Map();

  for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short" });
    const entry = { key, label, revenue: 0, subscriptions: 0 };
    buckets.push(entry);
    bucketMap.set(key, entry);
  }

  for (const payment of payments) {
    if (payment.status !== "Paid" || !payment.date) continue;
    const key = String(payment.date).slice(0, 7);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.revenue += Number(payment.amount || 0);
    }
  }

  for (const sub of subscriptions) {
    if (!["Active", "Trial"].includes(sub.status) || !sub.startDate) continue;
    const startKey = String(sub.startDate).slice(0, 7);
    const endKey = sub.renewalDate ? String(sub.renewalDate).slice(0, 7) : startKey;
    for (const bucket of buckets) {
      if (bucket.key >= startKey && bucket.key <= endKey) {
        bucket.subscriptions += 1;
      }
    }
  }

  return buckets.map(({ label, revenue, subscriptions: subCount }) => ({
    label,
    revenue,
    subscriptions: subCount,
  }));
};
