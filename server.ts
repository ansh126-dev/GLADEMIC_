import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

interface LookupIdentifierBody {
  role?: unknown;
  identifier?: unknown;
}

app.post('/api/auth/lookup-identifier', (req, res) => {
  const body = (req.body || {}) as LookupIdentifierBody;
  const role = body.role === 'student' || body.role === 'mentor' ? body.role : null;
  const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

  if (!role) {
    res.status(400).json({ error: 'Invalid portal role specified.' });
    return;
  }

  if (!identifier || identifier.length < 3 || identifier.length > 160) {
    res.status(400).json({ error: 'Please enter a valid identifier.' });
    return;
  }

  if (identifier.includes('@')) {
    res.json({ email: identifier.toLowerCase() });
    return;
  }

  if (!/^[a-zA-Z0-9_\-]+$/.test(identifier)) {
    res.status(400).json({
      error:
        role === 'student'
          ? 'Roll number may only contain letters, digits, hyphens, and underscores.'
          : 'Faculty ID may only contain letters, digits, hyphens, and underscores.',
    });
    return;
  }

  // Note: Server-side Firestore reads via firebase-admin require a user-owned GCP project
  // with IAM enabled (not available on Google-hosted Starter Tier projects).
  res.status(501).json({
    code: 'STARTER_TIER_ADMIN_UNAVAILABLE',
    error:
      role === 'student'
        ? 'Roll number lookup requires upgrading this Firebase project from Starter Tier to enable backend Firestore access. Please sign in with your registered university email address.'
        : 'Faculty ID lookup requires upgrading this Firebase project from Starter Tier to enable backend Firestore access. Please sign in with your registered official email address.',
  });
});

interface SubjectSnapshot {
  name: string;
  present: number;
  total: number;
  marks: number;
  maxMarks: number;
}

interface AssignmentSnapshot {
  title: string;
  subject: string;
  due: string;
  status: string;
}

interface StudyAssistantRequest {
  question: string;
  role?: 'student' | 'mentor';
  studentName?: string;
  subjects?: SubjectSnapshot[];
  assignments?: AssignmentSnapshot[];
  weeklyHours?: number[];
  history?: Array<{ role: 'user' | 'model'; text: string }>;
}

app.post('/api/study-assistant', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body || {}) as StudyAssistantRequest;
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    res.status(400).json({ error: 'Please enter a study question.' });
    return;
  }

  const subjects = Array.isArray(body.subjects) ? body.subjects : [];
  const assignments = Array.isArray(body.assignments) ? body.assignments : [];
  const weeklyHours = Array.isArray(body.weeklyHours) ? body.weeklyHours : [];
  const role = body.role === 'mentor' ? 'mentor' : 'student';
  const studentName =
    typeof body.studentName === 'string' && body.studentName.trim()
      ? body.studentName.trim()
      : 'Student';

  const subjectSummary = subjects
    .map((s) => {
      const attPct = s.total > 0 ? Math.round((s.present / s.total) * 100) : 0;
      const marksPct = s.maxMarks > 0 ? Math.round((s.marks / s.maxMarks) * 100) : 0;
      return `- ${s.name}: Attendance ${s.present}/${s.total} (${attPct}%${attPct < 75 ? ' — BELOW 75% TARGET' : ''}), Marks ${s.marks}/${s.maxMarks} (${marksPct}%)`;
    })
    .join('\n');

  const assignmentSummary = assignments
    .map((a) => `- [${a.status}] ${a.title} (${a.subject}, Due: ${a.due})`)
    .join('\n');

  const totalWeeklyHours = weeklyHours.reduce((sum, h) => sum + (Number(h) || 0), 0);

  const systemInstruction = [
    'You are the GLADEMIC AI Study Assistant for GLA University (B.Tech Semester I).',
    role === 'mentor'
      ? `You are assisting a Class Mentor reviewing student ${studentName}'s academic record.`
      : `You are assisting B.Tech student ${studentName}.`,
    'Always base your advice strictly on the live academic data provided below. Reference exact official subject names, attendance percentages vs the mandatory 75% GLA threshold, marks, and assignment deadlines.',
    'Keep responses concise, structured, actionable, and encouraging (3-6 sentences or short bullet points, no markdown asterisks overload). When calculating how many consecutive classes are needed to reach 75% attendance from present/total, use exact math: find smallest k >= 0 such that (present + k) / (total + k) >= 0.75.',
    '',
    'LIVE ACADEMIC RECORD:',
    subjectSummary || 'No subjects provided.',
    '',
    'ASSIGNMENTS:',
    assignmentSummary || 'No assignments provided.',
    '',
    `WEEKLY STUDY HOURS LOGGED: ${totalWeeklyHours.toFixed(1)} hrs`,
  ].join('\n');

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const historyTurns = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
          .join('\n')
      : '';

    const contents = historyTurns
      ? `Recent conversation:\n${historyTurns}\n\nCurrent question: ${question}`
      : question;

    const maxAttempts = 3;
    let response;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
          },
        });
        break;
      } catch (attemptErr: unknown) {
        const raw = attemptErr instanceof Error ? attemptErr.message : '';
        const isTransient =
          raw.includes('503') ||
          raw.includes('UNAVAILABLE') ||
          raw.includes('high demand') ||
          raw.includes('DEADLINE_EXCEEDED');
        if (!isTransient || attempt === maxAttempts) {
          throw attemptErr;
        }
        await new Promise((resolve) => setTimeout(resolve, 750 * Math.pow(2, attempt - 1)));
      }
    }

    const reply = response?.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('Gemini API error:', err);
    const rawMessage = err instanceof Error ? err.message : 'Failed to generate study recommendation.';
    let cleanMessage = rawMessage;
    let statusCode = 500;

    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        cleanMessage = parsed.error.message;
      }
      if (parsed?.error?.code && parsed.error.code >= 400 && parsed.error.code < 600) {
        statusCode = parsed.error.code;
      }
    } catch {
      // rawMessage is already plain text
    }

    if (cleanMessage.includes('API_KEY_INVALID') || statusCode === 400 || statusCode === 403) {
      cleanMessage =
        'Your Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.';
    }

    res.status(statusCode).json({ error: cleanMessage });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GLADEMIC server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
