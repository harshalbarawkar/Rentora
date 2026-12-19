export const categories = [
  "Cameras",
  "Electronics",
  "Outdoors",
  "Sports",
  "Music",
  "Gaming",
  "Furniture",
  "Tools",
  "Events",
  "Travel",
  "Fashion",
  "Vehicles",
  "Other",
];
export const dateAt = (n = 0) =>
  new Date(Date.now() + 19800000 + n * 86400000).toISOString().slice(0, 10);
export function days(start, end) {
  const count = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  if (!Number.isInteger(count) || count < 1 || count > 90) return [];
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(start) + 86400000 * i).toISOString().slice(0, 10),
  );
}
export function quote(rate, deposit, n) {
  const discount = n >= 30 ? 20 : n >= 7 ? 10 : 0;
  const rent = Math.round((rate * n * (100 - discount)) / 100);
  return { rent, deposit, discount, total: rent + deposit };
}
export function late(b, asOf = dateAt()) {
  return (
    Math.max(
      0,
      (Date.parse(b.returned || asOf) - Date.parse(b.end)) / 86400000,
    ) * b.rate
  );
}
