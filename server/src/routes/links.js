const router = require("express").Router(),
  axios = require("axios"),
  cheerio = require("cheerio"),
  { Link, C } = require("../models/Link");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const key = (s) => {
  try {
    let u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return (
      u.hostname.replace(/^www\./i, "") +
      u.pathname.replace(/\/$/, "") +
      u.search
    ).toLowerCase();
  } catch {
    return s
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/$/, "");
  }
};

const web = (s) => /^https?:\/\//i.test(s);

const classify = (t) => {
  t = (t || "").toLowerCase();
  if (/job|career/.test(t)) return "office";
  if (/shop|buy|food/.test(t)) return "shopping and food";
  if (/photo|image/.test(t)) return "photography";
  if (/travel|hotel|flight/.test(t)) return "travel";
  if (/game/.test(t)) return "games";
  if (/learn|course|school/.test(t)) return "education";
  if (/finance|bank|pay/.test(t)) return "finance";
  return "others";
};

async function check(raw) {
  if (!web(raw)) return { healthStatus: "UNCHECKED", statusCode: null };
  try {
    let r = await axios.head(raw, {
      timeout: +(process.env.REQUEST_TIMEOUT_MS || 5000),
      maxRedirects: 5,
      validateStatus: () => true,
    });
    if (r.status >= 400) {
      try {
        r = await axios.get(raw, {
          timeout: +(process.env.REQUEST_TIMEOUT_MS || 5000),
          maxRedirects: 5,
          validateStatus: () => true,
        });
      } catch {}
    }
    return {
      healthStatus:
        r.status >= 200 && r.status < 400
          ? "LIVE"
          : r.status === 401 || r.status === 403
            ? "BLOCKED"
            : "DEAD",
      statusCode: r.status,
    };
  } catch {
    return { healthStatus: "DEAD", statusCode: null };
  }
}

router.post("/preview", async (req, res, next) => {
  try {
    let raw = (req.body.rawLink || "").trim(),
      out = await check(raw),
      title = "",
      description = "",
      favicon = "",
      category = "others";
    if (web(raw))
      try {
        let r = await axios.get(raw, {
            timeout: +(process.env.REQUEST_TIMEOUT_MS || 5000),
          }),
          $ = cheerio.load(r.data),
          base = new URL(raw);
        title = $("title").first().text().trim();
        description = $("meta[name=description]").attr("content") || "";
        let icon = $("link[rel*=icon]").attr("href");
        favicon = icon ? new URL(icon, base).href : "";
        category = classify(title + " " + description);
      } catch {}
    res.json({ rawLink: raw, title, description, favicon, category, ...out });
  } catch (e) {
    next(e);
  }
});

router.get("/duplicates", async (req, res, next) => {
  try {
    let k = key(req.query.rawLink || "");
    res.json({
      exactMatch: await Link.findOne({ normalizedKey: k }).select(
        "title category rawLink",
      ),
      partialMatches: await Link.find({
        normalizedKey: { $regex: escapeRegex(k), $options: "i" },
      })
        .limit(5)
        .select("title category rawLink"),
    });
  } catch (e) {
    next(e);
  }
});

router.get("/", async (req, res, next) => {
  try {
    let q = {};
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(req.query.search), "i");
      q.$or = [{ title: rx }, { rawLink: rx }, { tags: rx }];
    }
    if (req.query.category) q.category = req.query.category;
    if (req.query.pinned === "true") q.isPinned = true;
    if (req.query.healthStatus) q.healthStatus = req.query.healthStatus;
    let sort = { createdAt: -1 };
    if (req.query.sort === "pinned") sort = { isPinned: -1, createdAt: -1 };
    if (req.query.sort === "mostUsed") sort = { clickCount: -1 };
    if (req.query.sort === "recentlyOpened") sort = { lastOpenedAt: -1 };
    if (req.query.sort === "health") sort = { healthStatus: 1 };
    res.json(await Link.find(q).sort(sort));
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    let b = req.body;
    if (!b.title || !b.rawLink || !C.includes(b.category))
      return res
        .status(400)
        .json({ error: "title, rawLink and valid category are required" });
    res
      .status(201)
      .json(await Link.create({ ...b, normalizedKey: key(b.rawLink) }));
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    let b = { ...req.body };
    if (b.rawLink) b.normalizedKey = key(b.rawLink);
    let x = await Link.findByIdAndUpdate(req.params.id, b, {
      new: true,
      runValidators: true,
    });
    if (!x) return res.status(404).json({ error: "Link not found" });
    res.json(x);
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/open", async (req, res, next) => {
  try {
    let x = await Link.findByIdAndUpdate(
      req.params.id,
      { $inc: { clickCount: 1 }, $set: { lastOpenedAt: new Date() } },
      { new: true },
    );
    if (!x) return res.status(404).json({ error: "Link not found" });
    res.json(x);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/check", async (req, res, next) => {
  try {
    let x = await Link.findById(req.params.id);
    if (!x) return res.status(404).json({ error: "Link not found" });
    let r = await check(x.rawLink);
    Object.assign(x, r, { lastCheckedAt: new Date() });
    await x.save();
    res.json(x);
  } catch (e) {
    next(e);
  }
});

router.post("/check-visible", async (req, res, next) => {
  try {
    let xs = await Link.find({ _id: { $in: req.body.ids || [] } });
    let out = [];
    for (const x of xs) {
      let r = await check(x.rawLink);
      Object.assign(x, r, { lastCheckedAt: new Date() });
      await x.save();
      out.push(x);
    }
    res.json(out);
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    let x = await Link.findByIdAndDelete(req.params.id);
    if (!x) return res.status(404).json({ error: "Link not found" });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;