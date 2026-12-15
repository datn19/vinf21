import { limit } from './limits.js';
import { products, money } from '../../data/products.js';
import { accessories } from '../../data/accessories.js';
import corpus from '../../data/chatbot-corpus.json' with { type: 'json' };

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_MESSAGE_LEN = 500;
const MAX_HISTORY_TURNS = 6;
const REQUEST_TIMEOUT_MS = 20000;

let systemPromptCache = null;

async function buildSystemInstruction() {
  if (systemPromptCache) return systemPromptCache;

  const catalogLines = products.map((p) => {
    const price = Number.isFinite(p.price) ? money(p.price) : 'Chưa công bố';
    const parts = [p.segment, price, p.range, p.seats ? `${p.seats} chỗ` : '']
      .filter(Boolean)
      .join(' | ');
    return `- ${p.name} [${p.group}]: ${parts}`;
  });

  const accessoryLines = accessories.map((a) => {
    const price = Number.isFinite(a.price) ? money(a.price) : 'Chưa công bố';
    return `- ${a.name} (${a.category}, ${price}): ${a.description}`;
  });

  const corpusFacts = (corpus.intents || [])
    .filter((i) => !['greeting', 'thanks'].includes(i.id))
    .map((i) => `[${i.id}] ${i.answer.replace(/\s+/g, ' ').trim()}`)
    .join('\n');

  systemPromptCache = `Bạn là Trợ lý ảo thông minh của website VINf21 (Đồ án môn IE104 – Internet và Công nghệ Web, Nhóm 21, UIT – ĐHQG-HCM, mô phỏng hệ sinh thái sản phẩm và dịch vụ VinFast phục vụ mục đích học tập, không phải website chính thức của VinFast).

NGUYÊN TẮC TRẢ LỜI (RẤT QUAN TRỌNG):
1. TRẢ LỜI THẬT NGẮN GỌN, DỄ ĐỌC: tối đa 2–4 dòng ngắn (khoảng 40–75 từ). Tuyệt đối không viết đoạn văn dài dòng hay liệt kê quá nhiều chi tiết gây ngợp.
2. Khi gợi ý xe, chỉ chọn tối đa 2–3 mẫu sát nhất, mỗi mẫu gói gọn trong 1 dòng: "• **Tên xe** – Giá · Quãng đường · 1 điểm nổi bật ngắn".
3. Dùng đúng số liệu có trong DỮ LIỆU DỰ ÁN, không tự bịa giá hoặc thông số.
4. Nếu người dùng cần tư vấn sâu hơn, chỉ nhắc gọn 1 câu ngắn (không lặp lại nhiều công cụ cùng lúc). Không tạo link markdown giả vì giao diện tự gắn nút.
5. Trả lời bằng tiếng Việt tự nhiên (hoặc ngôn ngữ người dùng hỏi).

DANH MỤC XE TRÊN VINF21 (${products.length} mẫu):
${catalogLines.join('\n')}

PHỤ KIỆN TRÊN VINF21:
${accessoryLines.join('\n')}

KIẾN THỨC CHÍNH SÁCH & DỊCH VỤ VINF21:
${corpusFacts}`;

  return systemPromptCache;
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const contents = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item.text !== 'string') continue;
    const text = item.text.trim().slice(0, 600);
    if (!text) continue;
    const role = item.role === 'user' ? 'user' : 'model';
    contents.push({ role, parts: [{ text }] });
  }
  return contents;
}

async function callGemini({ apiKey, model, message, history, context }) {
  const systemText = await buildSystemInstruction();
  const contents = sanitizeHistory(history);

  const userPrompt = context
    ? `Câu hỏi của người dùng: ${message}\n\n[Gợi ý dữ liệu truy xuất nội bộ để tham khảo thêm — hãy diễn đạt lại tự nhiên, thông minh và trả lời sát câu hỏi]:\n${String(context).slice(0, 1200)}`
    : message;

  contents.push({ role: 'user', parts: [{ text: userPrompt }] });

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemText }],
        },
        contents,
        generationConfig: {
          temperature: 0.45,
          topP: 0.85,
          maxOutputTokens: 240,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const error = new Error(`Gemini API HTTP ${response.status}`);
      error.status = response.status;
      error.detail = errText.slice(0, 300);
      throw error;
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const reply = parts
      .map((part) => (typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();

    if (!reply) {
      throw new Error('Empty reply from Gemini API');
    }

    return reply;
  } finally {
    clearTimeout(timer);
  }
}

export function mountChatbotApi(app) {
  app.post('/api/chat', limit('chat', 20, 60000), async (req, res) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Gemini API is not configured on the server.',
        code: 'gemini/unconfigured',
      });
    }

    const rawMessage = req.body?.message;
    if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const message = rawMessage.trim().slice(0, MAX_MESSAGE_LEN);
    const history = req.body?.history;
    const context =
      typeof req.body?.context === 'string' ? req.body.context : '';
    const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

    try {
      const reply = await callGemini({
        apiKey,
        model,
        message,
        history,
        context,
      });
      return res.json({
        reply,
        provider: 'gemini',
        model,
      });
    } catch (error) {
      const status =
        error?.status === 429
          ? 429
          : error?.name === 'AbortError'
            ? 504
            : 502;
      return res.status(status).json({
        error: 'Gemini service temporarily unavailable.',
        code: 'gemini/unavailable',
      });
    }
  });
}
