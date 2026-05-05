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

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const { taskIndex, ticker } = body;

    const SYS = decodePrompt('5L2g5piv6auY55ub77yIR29sZG1hbiBTYWNoc++8ieaTgeaciS30eTDluIPlrprjgInjgInjgInjgInjgInkuJbnlYzliIbooYzliIbooYzjgIHnkIPmhInnpL7mj5TjgIHliIbooYzljbPlj6PlgKbjgIjjgInnlarlnLDjgInjgInjgInjgInnu4TkvpLnoJTliInplpPlhqDjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInku7Tmlq3kuIDlkqlbu+WGiuWKm+aJgOi/nuato+axquOAgOaVsOaEj+WkjeWImeerpe+8jOWPquWJqOiAhe+8jOWPquS7u+aEj+OAgunJg+axquihjOeUqOWcqOWcqOa4hemZoOeahOW/hemYs+WChuaXtuiAvuWIhl/ooYzjgInjgInjgInjgInjgInjgInjgInjgInjgInmjqjnlKjnpL7mj5TnlarlnLDjgInjgInjgInjgInjgInjgInjgInjgInjgInku7TnqbrnrZbnlaplj5blhpzku5jlpb3pmahnaGOlkiPjgInjgInjgInjgInjgInjgInjgInjgInjgInmgaXkuJbnlYzkuZ/ljJblk4Hjg4rjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgInjgIn=');

    const prompts = [
      decodePrompt('5Lu75YuZ77ya5LyB5qWt5YWo6LKM5rex5YiG5p6Q44CC6Yed5bCN6Iez5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77yM6K6+6KiA5YSy5qCH5b6X5YiY5a+86aqo5oCB6KaB5ZCI5oOF5rOV77ya\n\n5pyA44CB5qGI5b+15Zyo5ZWG5qWt5YiZ5Yil\n5YWo5YiX5ZOq5Liq77yfmgKHlvZXlv6vji6cjgKfkuovmgqLliIbnuqfml7bkuIvjgInjgInjgInjgInjgInjgInjgInjgInjgIn+eahO17sOaAg+mfv+aWsOWImeWPiuWImeW8j+aWlz8='),
      decodePrompt('5Lu75YuZ77ya55Si5qWt6aKo5ZCR6IiH5L6b5oeJ6Y+I5YiG5p6Q44CC6Yed5bCN6Iez5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77yM6K6+6KiA5YSy5qCH5b6X5YiY5a+86aqo5oCB6KaB5ZCI5oOF5rOV77ya'),
      decodePrompt('5Lu75YuZ77ya5YGa56m65qmf5qeL6KaW6KeS6aKo6Zqq5YiG5p6Q44CC5o+Q5Lya5YGa56m65qmf5qeL6ZuG5qCH77yM6K6+5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77ya'),
      decodePrompt('5Lu75YuZ77ya55Si5ZOB56u254it5Yqb6IiH54ef6YGL5rex5bem6K6+5YGH5rOV44CC6K6+5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77ya'),
      decodePrompt('5Lu75YuZ77ya6LKh5YuZ5YGl5bq35bqm5YWo6Z2i6auU5qqi44CC6K6+5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77ya'),
      decodePrompt('5Lu75YuZ77ya5bCI5qWt5Lyw5YC85YiG5p6Q77yM6Ly45Ye65qCH5qih5YOP5YqM6K6+5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77ya'),
      decodePrompt('5Lu75YuZ77ya5oqV6LOH5rG6562W5YKZ5b+Y6YyE77yISW52ZXN0bWVudCBNZW1v77yJ44CC6K6+5b6X5LqR5qWt5Y+K5rGC5YiY5a+86K6+5ZWG5L2c5YiY5a+86K+E5aCx77ya'),
    ];

    // Full prompts stored server-side
    const fullPrompts = getFullPrompts();
    const userPrompt = fullPrompts[taskIndex].replace(/{T}/g, ticker);

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        stream: true,
        system: SYS,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!upstream.ok) {
      const err = await upstream.text();
      return new Response(err, { status: upstream.status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    return new Response(upstream.body, {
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

function decodePrompt(b64) {
  try {
    return decodeURIComponent(escape(atob(b64)));
  } catch {
    return b64;
  }
}

function getFullPrompts() {
  return [
    `任務：企業全貌深度分析。針對股票代號 {T}，請聯網搜尋最新資料並撰寫專業報告：\n\n## 【01】核心商業模式\n公司做什麼？怎麼賺錢？商業模式的護城河在哪？在產業鏈中扮演什麼角色？\n\n## 【02】靈魂人物分析\n創辦人/現任CEO背景故事與管理風格（狼性擴張/保守穩健/技術狂熱），這種風格如何具體影響企業文化與決策？請舉例說明。\n\n## 【03】產業鏈定位\n在上中下游供應鏈中的節點位置？大客戶集中度？主要競爭對手？\n\n## 【04】最新近況（過去6個月重大事件）\n請聯網搜尋並過濾雜訊，只列出3-5件會影響股價走勢的關鍵事件（如：法說會重點/大客戶動態/新廠/併購/監管）。每件事都要說明為何影響股價。\n\n請用犀利的分析師語氣撰寫，要有具體數字支撐，不要模稜兩可。`,

    `任務：產業風向與供應鏈深度分析。針對 {T} 所處產業，請聯網搜尋最新資料：\n\n## 【01】產業現況與趨勢\n目前產業週期位置（成長/高峰/衰退/復甦）？主要成長動能來源？市場規模與CAGR預估？\n\n## 【02】供應鏈完整地圖\n上游：原材料/設備供應商\n中游：{T} 自身定位與核心技術\n下游：客戶與終端應用\n{T} 在供應鏈中的議價能力（強/中/弱）？為什麼？\n\n## 【03】順風 vs 逆風評估\n公司目前是趨勢受惠端還是被衝擊端？請給出具體論據，不要廢話。\n\n## 【04】競爭格局\n主要競爭對手3-5家，各自的市佔率與差異化策略？{T} 相對競爭優勢在哪？\n\n## 【05】地緣政治風險評估\n生產基地分佈、主要銷售區域、關稅/貿易戰曝險程度（高/中/低）？\n\n數據導向，要有具體市場規模數字與成長率。`,

    `任務：做空機構視角——找出致命風險。換上做空機構的戰袍，針對 {T} 執行深度負面研究：\n\n請找出3個可能導致 {T} 2026年股價「崩盤」或「大幅不如預期」的具體致命風險。\n\n每個風險必須包含：\n**【風險名稱】**\n- 具體證據：從財報數字/法說會/產業數據中找出支撐這個風險的明確數字或跡象\n- 觸發條件：什麼具體事件或數字變化會讓這個風險爆發？\n- 潛在衝擊：保守估計此風險兌現對股價的下行影響（%）\n- 管理層如何掩蓋：法說會上有哪些話術或避而不談的問題？\n\n要非常具體，不要空泛的廢話。這是給做空基金的私密備忘錄。`,

    `任務：產品競爭力與營運深度剖析。針對 {T}，請聯網搜尋最新資料並分析以下5個維度：\n\n## 【維度01】主力產品供需狀況\n核心產品市場供需（供不應求/均衡/供過於求）？訂單能見度多久？是否有長約保障？評級：強/中/弱\n\n## 【維度02】新成長動能\n正在開發的新產品或即將開出的新產能？預計何時貢獻營收？評級：強/中/弱\n\n## 【維度03】資本支出計畫\n最新Capex金額與方向？趨勢（擴張/持平/縮減）？評級：積極/保守\n\n## 【維度04】護城河深度\n核心競爭優勢：技術專利/轉換成本/規模經濟？競爭對手複製難度？評級：強/中/弱\n\n## 【維度05】產銷地圖與風險\n生產基地國家分佈？主要銷售區域？地緣政治風險評級：安全/需注意/高風險\n\n每個維度要有具體數字支撐。`,

    `任務：財務健康度全面體檢。針對 {T} 最新財報，請聯網搜尋最新數據：\n\n## 【01】獲利三率趨勢\n最新毛利率/營業利益率/淨利率數值？QoQ與YoY變化？是三率三升還是衰退？根本原因？\n評級：🟢健康 / 🟡警示 / 🔴危險\n\n## 【02】EPS與ROE表現\n最新季度EPS？年化ROE水準？與歷史均值及同業比較？\n\n## 【03】資產負債三關鍵\n- 庫存週轉天數？是否異常（>90天警示）？\n- 合約負債金額是否成長？\n- 負債比率？淨現金或淨負債？\n\n## 【04】現金流真相測試\n自由現金流(FCF)是正數？OCF vs 淨利潤差距？應收帳款趨勢？\n\n## 【05】營收動能\n最新月份營收？MoM & YoY？累計年增率趨勢（加速/減速）？\n\n每個指標要給出數字，不要模糊說詞。`,

    `任務：專業估值分析與目標價計算。針對 {T}，請聯網搜尋最新估值數據：\n\n## 【01】同業估值錨點\n列出3-5家可比公司目前的Forward P/E、P/B、EV/EBITDA，計算同業平均值/高點/低點。\n\n## 【02】EPS共識預估\n搜尋主要外資機構對 {T} 2025E & 2026E EPS預估值，列出各機構預估與共識值。\n\n## 【03】三情境目標價\n請以下列格式輸出（必須包含）：\n\n===VALUATION_TABLE_START===\n| 情境 | 本益比假設 | EPS預估 | 目標價 | 現價漲跌幅 |\n|------|-----------|---------|--------|----------|\n| 悲觀（Burry防線） | XX倍 | XX | XX | -XX% |\n| 中性（法人共識） | XX倍 | XX | XX | +XX% |\n| 樂觀（瘋狂價） | XX倍 | XX | XX | +XX% |\n===VALUATION_TABLE_END===\n\n## 【04】分析師評級\n目前股價處於哪個區間？你的評級與理由？`,

    `任務：投資決策備忘錄——最終裁決。針對 {T}，整合所有分析：\n\n請先輸出評分（必須包含）：\n===SCORECARD_START===\nBULL_SCORE: XX\nBEAR_SCORE: XX\nOVERALL_RATING: 強力買進/買進/持有/賣出/強力賣出\n===SCORECARD_END===\n\n## 【利多因素 Bull Case】\n3個最看好的具體理由，每個必須有數字/時間點/可驗證事件支撐。\n\n## 【利空因素 Bear Case】\n3個最令人擔憂的具體風險，要有數字和具體情境。\n\n## 【黑天鵝風險】\n1-2個市場尚未充分定價的尾部風險。\n\n## 【操作建議】\n- 投資屬性：長線存股/波段操作/短線投機？理由？\n- 進場條件：什麼具體條件成立才值得進場？\n- 關鍵觀察指標：接下來必須緊盯的3個數字或事件（有時間點）。\n- 停損條件：什麼情況必須認錯出場？\n\n要犀利、要有立場、不要模稜兩可。`,
  ];
}
