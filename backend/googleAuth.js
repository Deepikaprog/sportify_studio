const { OAuth2Client } = require("google-auth-library");
const { rateLimit } = require("express-rate-limit");

function registerGoogleAuth(app, db, createSession) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const client = new OAuth2Client(clientId);

  const googleLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Too many login attempts. Try again later."
    }
  });

  app.get("/api/auth/google-config", (req, res) => {
    res.json({
      enabled: Boolean(clientId),
      clientId: clientId || null
    });
  });

  app.post("/api/auth/google", googleLimiter, async (req, res) => {
    if (!clientId) {
      return res.status(503).json({
        message: "Google Sign-In is not configured."
      });
    }

    const { credential } = req.body || {};

    if (
      typeof credential !== "string" ||
      !credential ||
      credential.length > 10000
    ) {
      return res.status(400).json({
        message: "Invalid Google credential."
      });
    }

    let profile;

    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId
      });

      profile = ticket.getPayload();
    } catch {
      return res.status(401).json({
        message: "Google authentication failed."
      });
    }

    if (
      !profile?.sub ||
      !profile?.email ||
      profile.email_verified !== true
    ) {
      return res.status(401).json({
        message: "A verified Google account is required."
      });
    }

    const email = profile.email.trim().toLowerCase();
    const name = (profile.name || "Google User").slice(0, 100);
    const picture = (profile.picture || "").slice(0, 512);

    try {
      const [googleUsers] = await db.execute(
        "SELECT id, name, email, role FROM users WHERE google_sub = ?",
        [profile.sub]
      );

      let user = googleUsers[0];

      if (!user) {
        const [existingUsers] = await db.execute(
          "SELECT id FROM users WHERE email = ?",
          [email]
        );

        if (existingUsers.length > 0) {
          return res.status(409).json({
            message:
              "An account already exists. Please use your existing login method."
          });
        }

        const [result] = await db.execute(
          `INSERT INTO users
          (name, email, password_hash, role, google_sub,
           picture_url, email_verified, auth_provider, last_login_at)
          VALUES (?, ?, NULL, 'customer', ?, ?, TRUE, 'google', NOW())`,
          [name, email, profile.sub, picture]
        );

        user = {
          id: result.insertId,
          name,
          email,
          role: "customer"
        };
      }

      await db.execute(
        "UPDATE users SET last_login_at = NOW() WHERE id = ?",
        [user.id]
      );

      createSession(res, user);

      return res.json({
        message: "Google Sign-In successful.",
        user
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "Account already exists. Please try signing in again."
        });
      }

      console.error("Google authentication database error:", error.code);

      return res.status(500).json({
        message: "Unable to complete Google Sign-In."
      });
    }
  });
}

module.exports = { registerGoogleAuth };