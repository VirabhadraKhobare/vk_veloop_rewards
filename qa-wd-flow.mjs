const BASE = "http://127.0.0.1:5000/api";
const t = Date.now() % 100000;
const user = {
  fullName: "WD Flow Tester",
  username: "wdflow" + t,
  email: `wdflow${t}@test.dev`,
  password: "Passw0rd!123",
};
const j = (r) => r.json();
const cookieOf = (r) => (r.headers.get("set-cookie") || "").split(";")[0];

// Register (welcome bonus) + login
await fetch(`${BASE}/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(user),
});
const cookie = cookieOf(
  await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, password: user.password }),
  }),
);
const acookie = cookieOf(
  await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@veloop.com",
      password: "Adminviru@123",
    }),
  }),
);

// Admin tops up so we can complete the withdrawal
await fetch(`${BASE}/admin/rewards/grant-trial`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie: acookie },
  body: JSON.stringify({
    tokens: 100,
    reason: "WD lifecycle QA",
    scope: "all",
  }),
});

// Create withdrawal
const wd = await j(
  await fetch(`${BASE}/withdrawals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({
      amount: 20,
      payoutMethod: "bank",
      payoutDetails: "QA-ACC-777",
    }),
  }),
);
const id = wd.data._id;
console.log("created:", wd.data.status, wd.data.referenceId);

// lifecycle: pending -> approved -> completed
const patch = async (status) => {
  const r = await fetch(`${BASE}/admin/withdrawals/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie: acookie },
    body: JSON.stringify({ status, reason: `QA move to ${status}` }),
  });
  const b = await j(r);
  return `${r.status}:${b.data?.status || b.message}`;
};
console.log("approve:", await patch("approved"));
console.log("complete:", await patch("completed"));

const after = await j(
  await fetch(`${BASE}/withdrawals/summary`, { headers: { cookie } }),
);
console.log("user withdrawal summary:", JSON.stringify(after.data));
const sum = await j(
  await fetch(`${BASE}/rewards/summary`, { headers: { cookie } }),
);
console.log("balances after completion:", JSON.stringify(sum.data.balances));
const tx = await j(
  await fetch(`${BASE}/rewards/transactions?limit=5`, { headers: { cookie } }),
);
console.log(
  "transactions:",
  tx.data.items
    .map((i) => `${i.amount > 0 ? "+" : ""}${i.amount} ${i.type}`)
    .join(" | "),
);

// rejection path too
const wd2 = await j(
  await fetch(`${BASE}/withdrawals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({
      amount: 15,
      payoutMethod: "paypal",
      payoutDetails: "QA-PAYPAL-1",
    }),
  }),
);
const r2 = await fetch(`${BASE}/admin/withdrawals/${wd2.data._id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json", cookie: acookie },
  body: JSON.stringify({ status: "rejected", reason: "QA reject" }),
});
console.log("reject:", r2.status, (await j(r2)).data?.status);
const after2 = await j(
  await fetch(`${BASE}/withdrawals/summary`, { headers: { cookie } }),
);
console.log(
  "summary after reject (reserved released):",
  JSON.stringify(after2.data),
);
