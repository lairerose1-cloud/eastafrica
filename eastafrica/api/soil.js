export default async function handler(req, res) {
const { lat, lon } = req.query;

if (!lat || !lon) {
return res.status(400).json({ error: "Missing lat or lon" });
}

if (!process.env.ISDA_EMAIL || !process.env.ISDA_PASSWORD) {
return res.status(503).json({ error: "iSDA credentials not configured yet" });
}

try {
const authRes = await fetch("https://isda-africa.com", {
method: "POST",headers: { "Content-Type": "application/x-www-form-urlencoded" },
body: new URLSearchParams({
username: process.env.ISDA_EMAIL,
password: process.env.ISDA_PASSWORD,
}),
});

if (!authRes.ok) throw new Error("iSDA login failed");
const { access_token } = await authRes.json();

const params = new URLSearchParams({ lat, lon, depth: "0-20" });
["ph", "texture_class"].forEach((p) => params.append("property", p));

const soilRes = await fetch(
`https://isda-africa.com{params}`,
{ headers: { Authorization: `Bearer ${access_token}` } }
);

const data = await soilRes.json();
const props = data.property || {};

return res.status(200).json({
ph: props.ph?.[0]?.value?.value ?? 6.2,
texture: props.texture_class?.[0]?.value?.value ?? "Sandy Loam",
source: "iSDAsoil (30m East Africa)"
});
} catch (err) {
return res.status(500).json({ error: err.message });
}
}