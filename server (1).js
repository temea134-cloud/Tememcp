import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// Ton mot de passe / jeton (tu peux le changer dans Render ou Railway avec la variable MCP_TOKEN)
const MCP_TOKEN = process.env.MCP_TOKEN || "mon-jeton-secret-123";
const PORT = process.env.PORT || 3000;

// Mémoire temporaire pour garder l'historique des tests
const jobs = [];

// Liste des 5 outils exposés
const TOOLS = [
  { name: "create_video_job", description: "Crée une nouvelle tâche vidéo" },
  { name: "extend_video_job", description: "Prolonge une vidéo existante" },
  { name: "edit_video_job", description: "Modifie une vidéo existante" },
  { name: "get_job_status", description: "Vérifie l'état d'une tâche" },
  { name: "list_history", description: "Affiche l'historique des tâches" }
];

// Vérifie le jeton envoyé par VisionGrid
function verifierJeton(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (token !== MCP_TOKEN) {
    return res.status(401).json({ error: "Jeton invalide ou manquant" });
  }
  next();
}

// 1. Test de santé (public, pour vérifier que le serveur tourne)
app.get("/", (req, res) => {
  res.json({ ok: true, service: "VisionGrid MCP", tools: TOOLS.map(t => t.name) });
});

// 2. Liste des outils (utilisé par le bouton "Tester la connexion")
app.get("/tools", verifierJeton, (req, res) => {
  res.json({ ok: true, tools: TOOLS });
});

// 3. Exécution réelle d'un outil MCP
app.post("/execute", verifierJeton, (req, res) => {
  const { tool, params = {} } = req.body || {};

  if (tool === "create_video_job") {
    const job = {
      id: "job_" + Date.now(),
      type: "create",
      status: "queued",
      prompt: params.prompt || "",
      provider: params.provider || "veo",
      resolution: params.resolution || "720p",
      duration: params.duration || 6,
      createdAt: new Date().toISOString()
    };
    jobs.unshift(job);
    return res.json({ ok: true, tool, result: job });
  }

  if (tool === "extend_video_job") {
    const job = {
      id: "job_" + Date.now(),
      type: "extend",
      status: "queued",
      sourceJobId: params.job_id || null,
      prompt: params.prompt || "",
      createdAt: new Date().toISOString()
    };
    jobs.unshift(job);
    return res.json({ ok: true, tool, result: job });
  }

  if (tool === "edit_video_job") {
    const job = {
      id: "job_" + Date.now(),
      type: "edit",
      status: "queued",
      sourceJobId: params.job_id || null,
      instruction: params.instruction || "",
      createdAt: new Date().toISOString()
    };
    jobs.unshift(job);
    return res.json({ ok: true, tool, result: job });
  }

  if (tool === "get_job_status") {
    const found = jobs.find(j => j.id === params.job_id);
    if (!found) return res.status(404).json({ ok: false, error: "Tâche introuvable" });
    return res.json({ ok: true, tool, result: found });
  }

  if (tool === "list_history") {
    return res.json({ ok: true, tool, result: jobs });
  }

  return res.status(400).json({ ok: false, error: `Outil inconnu : ${tool}` });
});

app.listen(PORT, () => {
  console.log(`Serveur MCP prêt sur le port ${PORT}`);
});
