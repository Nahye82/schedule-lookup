export default async function handler(req, res) {
  const { name, code } = req.query;
  if (!name || !code) {
    return res.status(400).json({ error: "이름과 인증번호를 입력해 주세요." });
  }

  const NOTION_TOKEN = process.env.NOTION_TOKEN;
  const DATABASE_ID = process.env.NOTION_DATABASE_ID;

  if (!NOTION_TOKEN || !DATABASE_ID) {
    return res.status(500).json({ error: "서버 환경 변수(NOTION_TOKEN, NOTION_DATABASE_ID)가 설정되지 않았습니다." });
  }

  try {
    const response = await fetch(`https://api.notion.com/v1/databases/${DATABASE_ID}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NOTION_TOKEN}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filter: {
          property: "학생명",
          title: { equals: String(name).trim() },
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.message || "노션 조회 오류" });
    }

    const getText = (prop) => {
      if (!prop) return "";
      if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("");
      if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("");
      if (prop.type === "select") return prop.select ? prop.select.name : "";
      if (prop.type === "number") return prop.number !== null ? String(prop.number) : "";
      return "";
    };

    const inputCode = String(code).trim();
    const match = (data.results || []).find((page) => {
      const rowCode = getText(page.properties["인증번호"]).trim();
      return rowCode === inputCode || rowCode.replace(/^0+/, "") === inputCode.replace(/^0+/, "");
    });

    if (!match) {
      return res.status(404).json({ error: "일치하는 학생 정보가 없습니다." });
    }

    const p = match.properties;
    return res.status(200).json({
      학생명: getText(p["학생명"]),
      인증번호: getText(p["인증번호"]),
      학교학년: getText(p["학교학년"]),
      학기기간: getText(p["학기기간"]),
      "학기중 정규수업시간": getText(p["학기중 정규수업시간"]),
      방학기간: getText(p["방학기간"]),
      "방학중 정규수업시간": getText(p["방학중 정규수업시간"]),
      특강과목: getText(p["특강과목"]),
      특강기간: getText(p["특강기간"]),
      특강시간: getText(p["특강시간"]),
      비고: getText(p["비고"]),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
