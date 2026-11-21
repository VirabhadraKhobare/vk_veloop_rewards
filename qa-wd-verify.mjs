const BASE = "http://127.0.0.1:5000/api";
const t = Date.now() % 100000;
const user = {
  fullName: "WD Verify",
  username: "wdv" + t,
  email: `wdv${t}@test.dev`,
  password: "Passw0rd!123",
};
const j = (r) => r.json();
const cookieOf = (r) => (r.headers.get("set-cookie") || "").split(";")[0];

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
await fetch(`${BASE}/admin/rewards/grant-trial`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie: acookie },
  body: JSON.stringify({ tokens: 100, reason: "WD verify", scope: "all" }),
});

const wd = await j(
  await fetch(`${BASE}/withdrawals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({
      amount: 20,
      payoutMethod: "bank",
      payoutDetails: "QA-ACC",
    }),
  }),
);
const id = wd.data._id;
const patch = async (status) => {
  const r = await fetch(`${BASE}/admin/withdrawals/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie: acookie },
    body: JSON.stringify({ status, reason: `verify ${status}` }),
  });
  const b = await j(r);
  return {
    code: r.status,
    status: b.data?.status,
    history: b.data?.statusHistory?.map((h) => h.status),
  };
};
console.log("approve:", JSON.stringify(await patch("approved")));
console.log("complete:", JSON.stringify(await patch("completed")));
// double-complete must fail
const again = await fetch(`${BASE}/admin/withdrawals/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json", cookie: acookie },
  body: JSON.stringify({ status: "completed", reason: "verify again" }),
});
console.log("re-complete (expect 409):", again.status);
// user sees completed status + transaction trail
const list = await j(
  await fetch(`${BASE}/withdrawals`, { headers: { cookie } }),
);
console.log(
  "user list:",
  list.data.map((x) => `${x.referenceId}:${x.status}`).join(" | "),
);
const sum = await j(
  await fetch(`${BASE}/rewards/summary`, { headers: { cookie } }),
);
console.log("balances:", JSON.stringify(sum.data.balances));
const tx = await j(
  await fetch(`${BASE}/rewards/transactions?limit=6`, { headers: { cookie } }),
);
console.log(
  "transactions:",
  tx.data.items
    .map((i) => `${i.amount > 0 ? "+" : ""}${i.amount} ${i.type} [${i.source}]`)
    .join(" | "),
);
const wsum = await j(
  await fetch(`${BASE}/withdrawals/summary`, { headers: { cookie } }),
);
console.log("withdrawal summary:", JSON.stringify(wsum.data));
