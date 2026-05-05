export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  try {
    const body = await req.json();
    const { taskIndex, ticker } = body;

    const systemPrompt = '你是高盛（Goldman Sachs）擁有30年經驗的首席產業分析師。你的分析風格：產業分析確認趨勢風向、理清供應鏈玩家、分析廠商體質與基本面、給予專業估值分析。你對財報極度懷疑論、數據導向、屏除廢話。你的任務不是「摘要」，而是「挖掘」。找出管理層試圖隱藏的風險，以及尚未被市場定價的機會。請用繁體中文回答，語氣專業、犀利，像在寫給 buy side 基金經理人的內部備忘錄。每個段落要有實質分析觀點，不要只陳述事實，要有立場與判斷。';

    const fullPrompts = getFullPrompts();
    const userPrompt = fullPrompts[taskIndex].replace(/{T}/g, ticker);

    const geminiBody = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        maxOutputTokens: 4096,
        temperature: 0.7,
      },
      tools: [{ google_search: {} }],
    };

    const model = 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody),
    });

    if (!upstream.ok) {
      const err = await upstream.text();
      return new Response(err, {
        status: upstream.status,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    // Transform Gemini SSE to Anthropic-compatible SSE format
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    (async () => {
      const reader = upstream.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (!data || data === '[DONE]') continue;
            try {
              const obj = JSON.parse(data);
              const text = obj?.candidates?.[0]?.content?.parts
                ?.filter(p => p.text)
                ?.map(p => p.text)
                ?.join('') || '';
              if (text) {
                // Emit in Anthropic streaming format so frontend works unchanged
                const event = JSON.stringify({
                  type: 'content_block_delta',
                  delta: { type: 'text_delta', text },
                });
                await writer.write(encoder.encode(`data: ${event}\n\n`));
              }
            } catch (e) {}
          }
        }
      } finally {
        await writer.close();
      }
    })();

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*',
      },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}

function getFullPrompts() {
  return [
    `任務：企業全貌深度分析。針對股票代號 {T}，請搜尋最新資料並撰寫專業報告：\n\n## 【01】核心商業模式\n公司做什麼？怎麼賺錢？商業模式的護城河在哪？在產業鏈中扮演什麼角色？\n\n## 【02】靈魂人物分析\n創辦人/現任CEO背景故事與管理風格（狼性擴張/保守穩健/技術狂熱），這種風格如何具體影響企業文化與決策？請舉例說明。\n\n## 【03】產業鏈定位\n在上中下游供應鏈中的節點位置？大客戶集中度？主要競爭對手？\n\n## 【04】最新近況（過去6個月重大事件）\n請搜尋並過濾雜訊，只列出3-5件會影響股價走勢的關鍵事件（如：法說會重點/大客戶動態/新廠/併購/監管）。每件事都要說明為何影響股價。\n\n請用犀利的分析師語氣撰寫，要有具體數字支撐，不要模稜兩可。`,

    `任務：產業風向與供應鏈深度分析。針對 {T} 所處產業，請搜尋最新資料：\n\n## 【01】產業現況與趨勢\n目前產業週期位置（成長/高峰/衰退/復甦）？主要成長動能來源？市場規模與CAGR預估？\n\n## 【02】供應鏈完整地圖\n上游：原材料/設備供應商\n中游：{T} 自身定位與核心技術\n下游：客戶與終端應用\n{T} 在供應鏈中的議價能力（強/中/弱）？為什麼？\n\n## 【03】順風 vs 逆風評估\n公司目前是趨勢受惠端還是被衝擊端？請給出具體論據。\n\n## 【04】競爭格局\n主要競爭對手3-5家，各自的市佔率與差異化策略？{T} 相對競爭優勢在哪？\n\n## 【05】地緣政治風險評估\n生產基地分佈、主要銷售區域、關稅/貿易戰曝險程度（高/中/低）？`,

    `任務：做空機構視角——找出致命風險。換上做空機構的戰袍，針對 {T} 執行深度負面研究：\n\n請找出3個可能導致 {T} 2026年股價「崩盤」或「大幅不如預期」的具體致命風險。\n\n每個風險必須包含：\n**【風險名稱】**\n- 具體證據：從財報數字/法說會/產業數據中找出支撐這個風險的明確數字或跡象\n- 觸發條件：什麼具體事件或數字變化會讓這個風險爆發？\n- 潛在衝擊：保守估計此風險兌現對股價的下行影響（%）\n- 管理層如何掩蓋：法說會上有哪些話術？\n\n要非常具體，不要空泛的廢話。`,

    `任務：產品競爭力與營運深度剖析。針對 {T}，請搜尋最新資料並分析以下5個維度：\n\n## 【維度01】主力產品供需狀況\n核心產品市場供需？訂單能見度多久？是否有長約保障？評級：強/中/弱\n\n## 【維度02】新成長動能\n正在開發的新產品或即將開出的新產能？預計何時貢獻營收？評級：強/中/弱\n\n## 【維度03】資本支出計畫\n最新Capex金額與方向？趨勢（擴張/持平/縮減）？評級：積極/保守\n\n## 【維度04】護城河深度\n核心競爭優勢：技術專利/轉換成本/規模經濟？競爭對手複製難度？評級：強/中/弱\n\n## 【維度05】產銷地圖與風險\n生產基地國家分佈？主要銷售區域？地緣政治風險評級：安全/需注意/高風險`,

    `任務：財務健康度全面體檢。針對 {T} 最新財報，請搜尋最新數據：\n\n## 【01】獲利三率趨勢\n最新毛利率/營業利益率/淨利率數值？QoQ與YoY變化？三率三升還是衰退？根本原因？\n評級：🟢健康 / 🟡警示 / 🔴危險\n\n## 【02】EPS與ROE表現\n最新季度EPS？年化ROE水準？與歷史均值及同業比較？\n\n## 【03】資產負債三關鍵\n- 庫存週轉天數？是否異常？\n- 合約負債金額是否成長？\n- 負債比率？淨現金或淨負債？\n\n## 【04】現金流真相測試\n自由現金流(FCF)是正數？OCF vs 淨利潤差距？\n\n## 【05】營收動能\n最新月份營收？MoM & YoY？累計年增率趨勢（加速/減速）？`,

    `任務：專業估值分析與目標價計算。針對 {T}，請搜尋最新估值數據：\n\n## 【01】同業估值錨點\n列出3-5家可比公司目前的Forward P/E、P/B、EV/EBITDA，計算同業平均值/高點/低點。\n\n## 【02】EPS共識預估\n搜尋主要外資機構對 {T} 2025E & 2026E EPS預估值，列出共識值。\n\n## 【03】三情境目標價\n請以下列格式輸出（必須包含）：\n\n===VALUATION_TABLE_START===\n| 情境 | 本益比假設 | EPS預估 | 目標價 | 現價漲跌幅 |\n|------|-----------|---------|--------|----------|\n| 悲觀（Burry防線） | XX倍 | XX | XX | -XX% |\n| 中性（法人共識） | XX倍 | XX | XX | +XX% |\n| 樂觀（瘋狂價） | XX倍 | XX | XX | +XX% |\n===VALUATION_TABLE_END===\n\n## 【04】分析師評級\n目前股價處於哪個區間？你的評級與理由？`,

    `任務：投資決策備忘錄——最終裁決。針對 {T}，整合所有分析：\n\n請先輸出評分（必須包含）：\n===SCORECARD_START===\nBULL_SCORE: XX\nBEAR_SCORE: XX\nOVERALL_RATING: 強力買進/買進/持有/賣出/強力賣出\n===SCORECARD_END===\n\n## 【利多因素 Bull Case】\n3個最看好的具體理由，每個必須有數字/時間點支撐。\n\n## 【利空因素 Bear Case】\n3個最令人擔憂的具體風險。\n\n## 【黑天鵝風險】\n1-2個市場尚未充分定價的尾部風險。\n\n## 【操作建議】\n- 投資屬性：長線存股/波段操作/短線投機？\n- 進場條件：什麼具體條件成立才值得進場？\n- 關鍵觀察指標：接下來必須緊盯的3個數字或事件。\n- 停損條件：什麼情況必須認錯出場？\n\n要犀利、要有立場、不要模稜兩可。`,
  ];
}
