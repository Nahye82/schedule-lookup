import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const NOTION_TOKEN = process.env.NOTION_TOKEN;
const DATABASE_ID = process.env.NOTION_DATABASE_ID;

const getPlainText = (prop) => {
  if (!prop) return "";
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("");
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("");
  if (prop.type === "number") return prop.number != null ? String(prop.number) : "";
  return "";
};

app.post("/api/schedule", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const code = String(req.body?.code || "").trim();

    if (!name || !code) {
      return res.status(400).json({ error: "학생 이름과 인증번호를 모두 입력해 주세요." });
    }

    const response = await fetch(`https://api.notion.com/v1/databases/${DATABASE_ID}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NOTION_TOKEN}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filter: {
          and: [
            { property: "학생명", title: { equals: name } },
            { property: "인증번호", rich_text: { equals: code } },
          ],
        },
      }),
    });

    if (!response.ok) {
      return res.status(502).json({ error: "일정 조회 중 오류가 발생했습니다." });
    }

    const data = await response.json();
    const page = data.results?.[0];

    if (!page) {
      return res.status(404).json({ error: "일치하는 학생 정보를 찾을 수 없습니다." });
    }

    const p = page.properties;
    return res.json({
      studentName: getPlainText(p["학생명"]),
      schoolGrade: getPlainText(p["학년학교"]),
      regularSchedule: getPlainText(p["정규시간표"]),
      specialLecture: getPlainText(p["특강일정"]),
      note: getPlainText(p["비고"]),
    });
  } catch (err) {
    return res.status(500).json({ error: "서버 오류가 발생했습니다." });
  }
});

app.listen(3000, () => {
  console.log("Schedule lookup server running on http://localhost:3000");
});