const BASE = "http://127.0.0.1:5000/api";
const t = Date.now() % 100000;
const user = {
  fullName: "Trial Tester",
  username: "trial" + t,
  email: `trial${t}@test.dev`,
  password: "Passw0rd!123",
};
const j = (r) => r.json();

// 1. Register — expect welcome bonus
const reg = await fetch(`${BASE}/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(user),
});
const regBody = await j(reg);
console.log("register:", reg.status, JSON.stringify(regBody).slice(0, 120));

// login (cookie via manual jar)
let cookie = "";
const login = await fetch(`${BASE}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: user.email, password: user.password }),
});
cookie = (login.headers.get("set-cookie") || "").split(";")[0];
console.log("login:", login.status);

// 2. Check rewards summary — tokens should be 25
const sum = await fetch(`${BASE}/rewards/summary`, { headers: { cookie } });
const sumBody = await j(sum);
console.log(
  "new-user balances:",
  JSON.stringify(sumBody.data.balances),
  "level",
  sumBody.data.level,
);

// 3. Withdraw 10 tokens — should succeed with the trial balance
const wd = await fetch(`${BASE}/withdrawals`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie },
  body: JSON.stringify({
    amount: 10,
    payoutMethod: "bank",
    payoutDetails: "TEST-ACC-001",
  }),
});
console.log(
  "withdraw 10:",
  wd.status,
  JSON.stringify(await j(wd)).slice(0, 140),
);

const sum2 = await j(
  await fetch(`${BASE}/withdrawals/summary`, { headers: { cookie } }),
);
console.log("withdrawal summary:", JSON.stringify(sum2.data));

// 4. Admin login + grant trial tokens
const alog = await fetch(`${BASE}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "admin@veloop.com",
    password: "Adminviru@123",
  }),
});
const acookie = (alog.headers.get("set-cookie") || "").split(";")[0];
console.log("admin login:", alog.status);

// non-admin should be denied
const denied = await fetch(`${BASE}/admin/rewards/grant-trial`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie },
  body: JSON.stringify({ tokens: 100, reason: "should fail", scope: "active" }),
});
console.log("non-admin grant (expect 403):", denied.status);

const grant = await fetch(`${BASE}/admin/rewards/grant-trial`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie: acookie },
  body: JSON.stringify({ tokens: 100, reason: "QA trial grant", scope: "all" }),
});
console.log("admin grant:", grant.status, JSON.stringify(await j(grant)));

// 5. User balance after grant — should be 25 + 100 - 10 reserved = 115 available
const sum3 = await j(
  await fetch(`${BASE}/rewards/summary`, { headers: { cookie } }),
);
console.log("after grant balances:", JSON.stringify(sum3.data.balances));

const tx = await j(
  await fetch(`${BASE}/rewards/transactions?limit=5`, { headers: { cookie } }),
);
console.log(
  "recent transactions:",
  tx.data.items
    .map((i) => `${i.amount > 0 ? "+" : ""}${i.amount} ${i.type} [${i.source}]`)
    .join(" | "),
);
