export const rs = (n) => "₹" + n.toLocaleString("en-IN");
export async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Request failed");
  return data;
}
export const fields = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
export async function photo(file) {
  if (!file.size) return;
  if (file.size > 8000000) throw Error("Choose a photo smaller than 8 MB");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 950 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}
export async function agreement(b) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  pdf.setFontSize(22).text("Rentora  /  Rental agreement", 18, 24);
  pdf
    .setFontSize(11)
    .text(
      pdf.splitTextToSize(
        [
          "Booking " + b._id,
          b.title,
          "Customer " + b.email,
          "Owner " + b.ownerEmail,
          "Inclusive dates " + b.start + " to " + b.end,
          "Rate INR " + b.rate + " per day | Discount " + b.discount + "%",
          "Rent INR " +
            b.rent +
            " | Deposit INR " +
            b.deposit +
            " | Total INR " +
            b.total,
          "Payment " + (b.payment || "Pending"),
          "",
          "The owner will provide the item at pickup. The renter will return it in the same condition by the end date. Late days cost the daily rate. Extension requires owner approval. Any damage deduction must be supported by a report. The parties settle changes and deposit refunds directly.",
          "",
          "Owner signature ____________________",
          "Customer signature _________________",
        ].join("\n"),
        170,
      ),
      18,
      40,
      { lineHeightFactor: 1.65 },
    );
  pdf.save("Rentora-" + b._id + ".pdf");
}
export async function checkout(order, b, success, onError) {
  if (!window.Razorpay)
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = resolve;
      s.onerror = () => reject(Error("Checkout could not load"));
      document.head.append(s);
    });
  const widget = new window.Razorpay({
    key: order.key,
    order_id: order.order,
    amount: b.total * 100,
    currency: "INR",
    name: "Rentora",
    description: b.title,
    prefill: { email: b.email },
    handler: success,
  });
  widget.on("payment.failed", () =>
    onError("Payment failed. Check your payment status before retrying."),
  );
  widget.open();
}
