const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const cron = require("node-cron");
const nodemailer = require("nodemailer");

const dataDirectory = path.join(__dirname, "..", "data");
const recipesFile = path.join(dataDirectory, "recipes.json");
const subscriptionsFile = path.join(
  dataDirectory,
  "newsletter-subscribers.json",
);

const readArray = async (filePath, fileName, missingIsEmpty = false) => {
  try {
    const content = await fs.readFile(filePath, "utf8");
    const value = JSON.parse(content.replace(/^\uFEFF/, ""));
    if (!Array.isArray(value))
      throw new Error(`${fileName} phải chứa một mảng JSON.`);
    return value;
  } catch (error) {
    if (missingIsEmpty && error.code === "ENOENT") return [];
    throw error;
  }
};

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

const getMailConfig = (env) => {
  const host = env.NEWSLETTER_SMTP_HOST?.trim();
  const from = env.NEWSLETTER_FROM?.trim();
  const port = Number(env.NEWSLETTER_SMTP_PORT || 587);
  const user = env.NEWSLETTER_SMTP_USER?.trim();
  const pass = env.NEWSLETTER_SMTP_PASS;
  if (!host || !from) return null;
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("NEWSLETTER_SMTP_PORT không hợp lệ.");
  if (Boolean(user) !== Boolean(pass))
    throw new Error(
      "NEWSLETTER_SMTP_USER và NEWSLETTER_SMTP_PASS phải được đặt cùng nhau.",
    );
  return {
    from,
    transport: {
      host,
      port,
      secure:
        env.NEWSLETTER_SMTP_SECURE === undefined
          ? port === 465
          : env.NEWSLETTER_SMTP_SECURE.toLowerCase() === "true",
      ...(user ? { auth: { user, pass } } : {}),
    },
  };
};

const formatCookingTime = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const text = String(value).trim();
  if (!text) return "";
  return /phút|giờ/i.test(text) ? text : `${text} phút`;
};

const formatServings = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const text = String(value).trim();
  if (!text) return "";
  return /người|phần/i.test(text) ? text : `${text} người`;
};

const extractMainIngredients = (ingredients, maxItems = 5) => {
  if (!Array.isArray(ingredients)) return [];
  const names = ingredients
    .map((item) =>
      typeof item === "string" ? item.trim() : String(item?.name || "").trim(),
    )
    .filter(Boolean);
  if (names.length <= maxItems) return names;
  return [
    ...names.slice(0, maxItems),
    `Và ${names.length - maxItems} nguyên liệu khác`,
  ];
};

const renderEmail = (recipe, subscription, env) => {
  const clientBase = (
    env.NEWSLETTER_CLIENT_URL || "http://localhost:5173"
  ).replace(/\/$/, "");
  const serverBase = (
    env.NEWSLETTER_SERVER_URL || "http://localhost:5000"
  ).replace(/\/$/, "");
  const recipeUrl = `${clientBase}/recipe/${encodeURIComponent(recipe.id)}`;
  const unsubscribeUrl = `${serverBase}/api/newsletter/unsubscribe/${encodeURIComponent(subscription.token)}`;
  const image = typeof recipe.image === "string" ? recipe.image.trim() : "";
  const imageUrl = /^https?:\/\//i.test(image)
    ? image
    : image.startsWith("/")
      ? `${serverBase}${image}`
      : "";
  const rawTitle = String(recipe.title || "Món ngon hôm nay")
    .normalize("NFC")
    .trim();
  const title = escapeHtml(rawTitle);
  const subjectTitle = String(recipe.title || "Công thức mới")
    .normalize("NFC")
    .replace(/[\r\n]+/g, " ")
    .slice(0, 150);
  const rawDescription = String(
    recipe.description || "Một công thức ngon đang chờ bạn thử.",
  )
    .normalize("NFC")
    .trim()
    .slice(0, 1200);
  const descriptionHtml = escapeHtml(rawDescription).replace(/\r?\n/g, "<br>");

  const metaLines = [
    formatCookingTime(recipe.cookingTime)
      ? `Thời gian: ${formatCookingTime(recipe.cookingTime)}`
      : "",
    recipe.difficulty
      ? `Độ khó: ${String(recipe.difficulty).normalize("NFC").trim()}`
      : "",
    formatServings(recipe.servings)
      ? `Khẩu phần: ${formatServings(recipe.servings)}`
      : "",
  ].filter(Boolean);

  const mainIngredients = extractMainIngredients(recipe.ingredients, 5).map(
    (item) => item.normalize("NFC"),
  );

  const bodyFont =
    "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,Arial,sans-serif";
  const headingFont = "'VN Ultra','Segoe UI',Roboto,Arial,sans-serif";
  const logoFont = "'Oi','Segoe UI',Roboto,Arial,sans-serif";

  const imageHtml = imageUrl
    ? `<p style="margin:0 0 20px 0;"><img class="email-img" src="${escapeHtml(imageUrl)}" alt="${title}" width="520" style="display:block;width:100%;max-width:520px;height:300px;object-fit:cover;border-radius:8px;border:0;"></p>`
    : "";

  const metaHtml = metaLines.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px 0;background-color:#f7f3ea;border-radius:8px;"><tr><td style="padding:16px;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.45;color:#0b1711;">${metaLines
        .map(
          (line, index) =>
            `<p style="margin:${index < metaLines.length - 1 ? "0 0 8px 0" : "0"};">${escapeHtml(line)}</p>`,
        )
        .join("")}</td></tr></table>`
    : "";

  const ingredientsHtml = mainIngredients.length
    ? `<h2 style="margin:0 0 20px 0;font-family:${headingFont};font-size:18px;font-weight:700;line-height:1.35;color:#1e3c2d;">Nguyên liệu chính</h2><div style="margin:0 0 20px 0;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.5;color:#0b1711;">${mainIngredients
        .map((item) => `<p style="margin:0;">&#8226; ${escapeHtml(item)}</p>`)
        .join("")}</div>`
    : "";

  const textParts = [
    "Cooked - MỘT MÓN NGON CHO BẠN",
    "Chào bạn, hôm nay mình ăn gì?",
    "Một gợi ý nhỏ từ căn bếp Cooked, để bữa ăn của bạn thêm phần thú vị.",
    rawTitle,
    rawDescription,
    metaLines.length ? metaLines.join("\n") : "",
    mainIngredients.length
      ? `Nguyên liệu chính:\n${mainIngredients.map((item) => `- ${item}`).join("\n")}`
      : "",
    `Xem công thức: ${recipeUrl}`,
    "Chúc bạn có một bữa ăn thật ngon!\nThân mến,\nĐội ngũ Cooked",
    `Bạn nhận được email này vì đã đăng ký nhận công thức từ Cooked.\nHủy đăng ký: ${unsubscribeUrl}`,
  ].filter(Boolean);

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bevan&family=Oi&display=swap">
<style>
@media only screen and (max-width:480px){
  .email-card{padding:40px 24px !important;}
  .email-img{height:210px !important;}
}
</style>
</head>
<body style="margin:0;padding:0;background-color:#f7f3ea;color:#0b1711;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f7f3ea;">
  <tr>
    <td align="center" style="padding:20px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#faf8f2;border-radius:12px;">
        <tr>
          <td class="email-card" style="padding:40px;font-family:${bodyFont};color:#0b1711;word-break:break-word;">
            <p style="margin:0 0 20px 0;font-family:${logoFont};font-size:16px;font-weight:400;line-height:1.4;color:#1e3c2d;">Cooked</p>
            <p style="margin:0 0 20px 0;font-family:${bodyFont};font-size:12px;font-weight:300;line-height:1.4;letter-spacing:0.04em;color:#7e4428;text-transform:uppercase;">MỘT MÓN NGON CHO BẠN</p>
            <h1 style="margin:0 0 20px 0;font-family:${headingFont};font-size:24px;font-weight:700;line-height:1.3;color:#1e3c2d;">Chào bạn, hôm nay mình ăn gì?</h1>
            <p style="margin:0 0 20px 0;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.5;color:#0b1711;">Một gợi ý nhỏ từ căn bếp Cooked, để bữa ăn của bạn thêm phần thú vị.</p>
            ${imageHtml}
            <h2 style="margin:0 0 20px 0;font-family:${headingFont};font-size:24px;font-weight:700;line-height:1.3;color:#1e3c2d;">${title}</h2>
            <p style="margin:0 0 20px 0;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.5;color:#0b1711;">${descriptionHtml}</p>
            ${metaHtml}
            ${ingredientsHtml}
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px 0;">
              <tr>
                <td align="center" bgcolor="#264b38" style="background-color:#264b38;border-radius:4px;">
                  <a href="${escapeHtml(recipeUrl)}" style="display:inline-block;width:180px;height:48px;line-height:48px;font-family:${bodyFont};font-size:14px;font-weight:400;color:#faf8f2;text-decoration:none;text-align:center;">Xem công thức</a>
                </td>
              </tr>
            </table>
            <div style="margin:0 0 20px 0;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.5;color:#0b1711;">
              <p style="margin:0;">Chúc bạn có một bữa ăn thật ngon!</p>
              <p style="margin:0;">Thân mến,</p>
              <p style="margin:0;">Đội ngũ Cooked</p>
            </div>
            <div style="margin:0;font-family:${bodyFont};font-size:16px;font-weight:300;line-height:1.5;color:#0b1711;">
              <p style="margin:0;">Bạn nhận được email này vì đã đăng ký nhận công thức từ Cooked.</p>
              <p style="margin:0;"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#1e3c2d;text-decoration:underline;">Hủy đăng ký</a></p>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return {
    to: subscription.email,
    subject: `Món ngon hôm nay: ${subjectTitle}`,
    text: textParts.join("\n\n"),
    html,
  };
};

const sendScheduledNewsletter = async ({
  env = process.env,
  transportFactory = nodemailer.createTransport,
} = {}) => {
  const mailConfig = getMailConfig(env);
  if (!mailConfig) return { skipped: true, reason: "SMTP is not configured." };

  const [recipes, subscriptions] = await Promise.all([
    readArray(recipesFile, "recipes.json"),
    readArray(subscriptionsFile, "newsletter-subscribers.json", true),
  ]);
  const approved = recipes.filter((recipe) => recipe.status === "approved");
  const activeSubscribers = subscriptions.filter(
    (item) => item.active === true && item.email && item.token,
  );
  if (!approved.length || !activeSubscribers.length) {
    return {
      skipped: true,
      reason: !approved.length
        ? "No approved recipes."
        : "No active subscribers.",
    };
  }

  const recipe = approved[crypto.randomInt(approved.length)];
  const transporter = transportFactory(mailConfig.transport);
  let sent = 0;
  let failed = 0;
  try {
    for (const subscription of activeSubscribers) {
      try {
        await transporter.sendMail({
          from: mailConfig.from,
          ...renderEmail(recipe, subscription, env),
        });
        sent += 1;
      } catch (error) {
        failed += 1;
        console.error("Newsletter delivery failed:", error.message);
      }
    }
  } finally {
    transporter.close?.();
  }
  return { sent, failed, recipeId: recipe.id };
};

const startNewsletterScheduler = () => {
  let mailConfig;
  try {
    mailConfig = getMailConfig(process.env);
  } catch (error) {
    console.error("Newsletter schedule disabled:", error.message);
    return null;
  }
  if (!mailConfig) {
    console.info(
      "Newsletter schedule disabled: configure SMTP in server/.env.",
    );
    return null;
  }

  const expression = process.env.NEWSLETTER_CRON || "0 9 * * *";
  const timezone = process.env.NEWSLETTER_TIMEZONE || "Asia/Ho_Chi_Minh";
  if (!cron.validate(expression)) {
    console.error("Newsletter schedule disabled: NEWSLETTER_CRON is invalid.");
    return null;
  }

  try {
    const task = cron.schedule(
      expression,
      async () => {
        try {
          const result = await sendScheduledNewsletter();
          console.info("Newsletter run completed:", result);
        } catch (error) {
          console.error("Newsletter run failed:", error.message);
        }
      },
      { timezone, noOverlap: true },
    );
    console.info(`Newsletter schedule enabled (${expression}, ${timezone}).`);
    return task;
  } catch (error) {
    console.error("Newsletter schedule disabled:", error.message);
    return null;
  }
};

module.exports = {
  renderEmail,
  sendScheduledNewsletter,
  startNewsletterScheduler,
};
