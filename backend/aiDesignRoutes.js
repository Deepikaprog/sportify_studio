const { generateDesigns } = require("./aiDesign");
const { rateLimit } = require("express-rate-limit");

function registerAIDesignRoutes(app, requireAuth, catalogue) {
  const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    message: {
      message: "Too many AI requests. Please try again later."
    }
  });

  app.post(
    "/api/ai/design/interpret",
    requireAuth,
    aiLimiter,
    async (req, res) => {
      try {
        const {
          sport,
          garmentId,
          userPrompt,
          currentDesign = {},
          conversationHistory = [],
          language = "en"
        } = req.body || {};

        if (
          typeof userPrompt !== "string" ||
          !userPrompt.trim() ||
          userPrompt.length > 1000
        ) {
          return res.status(400).json({
            message: "Enter a valid design prompt."
          });
        }

        const product = catalogue.find(
          (p) => p.id === garmentId && p.sportSlug === sport
        );

        if (!product) {
          return res.status(404).json({
            message: "Invalid sport or garment."
          });
        }

        if (
          !currentDesign ||
          typeof currentDesign !== "object" ||
          Array.isArray(currentDesign) ||
          !Array.isArray(conversationHistory)
        ) {
          return res.status(400).json({
            message: "Invalid design data."
          });
        }
        if (
          process.env.NODE_ENV !== "production" &&
          process.env.AI_PROVIDER === "ollama"
        ) {
          const output = await generateDesigns(
            userPrompt.trim(),
            product.sport
          );

          const designs = Array.isArray(output)
            ? output
            : output.designs;

          const selected = designs?.[0];

          if (!selected) {
            throw new Error("No valid design generated");
          }

          return res.json({
            assistantMessage: selected.description,
            designChanges: {
              colours: {
                  body: selected.primaryColor,
                  back: selected.primaryColor,
                  leftSleeve: selected.primaryColor,
                  rightSleeve: selected.primaryColor,
                  shoulders: selected.primaryColor,
                  collar: selected.secondaryColor,
                  cuffs: selected.secondaryColor,
                  sidePanels: selected.primaryColor,
                  secondary: selected.secondaryColor,
                  trim: selected.secondaryColor
                },
              patternId: selected.pattern
            },
            changeSummary: [
              `Primary colour: ${selected.primaryColor}`,
              `Secondary colour: ${selected.secondaryColor}`,
              `Pattern: ${selected.pattern}`
            ],
            unsupportedRequests: []
          });
        }

        if (!process.env.GEMINI_API_KEY?.trim()) {
          return res.status(503).json({
            message: "AI service is not configured yet."
          });
        }

        const { interpretDesignPrompt } = await import(
          "./ai/designInterpreter.js"
        );

        const sportConfig = {
          name: product.sport,
          slug: product.sportSlug,
          modelConfig: {
            allowedPatterns: [
              "solid", "stripes", "horizontal",
              "diagonal", "gradient", "geometric",
              "abstract", "dotted", "camo", "wave",
              "grid", "speedlines", "chessboard",
              "target", "lightning", "tricolour"
            ]
          }
        };

        const result = await interpretDesignPrompt({
          userPrompt: userPrompt.trim(),
          sportConfig,
          product,
          currentDesign,
          conversationHistory: conversationHistory
            .filter(
              (m) =>
                m &&
                ["user", "assistant"].includes(m.role) &&
                typeof m.content === "string"
            )
            .slice(-6)
            .map((m) => ({
              role: m.role,
              content: m.content.slice(0, 300)
            })),
          preferredLanguage: ["en", "ta", "hi", "te", "bn", "mr"]
            .includes(language) ? language : "en"
        });

        if (
          result.designChanges?.patternId &&
          !sportConfig.modelConfig.allowedPatterns.includes(
            result.designChanges.patternId
          )
        ) {
          delete result.designChanges.patternId;
          result.unsupportedRequests.push(
            "Requested pattern is not supported."
          );
        }

        return res.json(result);

      } catch (error) {
        console.error("AI design error:", error.name, error.statusCode);

        return res.status(503).json({
          message: "AI Design Assistant is temporarily unavailable."
        });
      }
    }
  );
}

module.exports = { registerAIDesignRoutes };
