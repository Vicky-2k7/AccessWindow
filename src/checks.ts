export function assess(id: number, answer: string) {
  if (!answer)
    return "Additional information required. Answer the screening question.";
  if (id === 2)
    return "Additional information required. The forms list does not establish eligibility.";
  if (answer === "no")
    return "Criteria not satisfied for this specific step. Ask the department about alternatives.";
  if (id === 1)
    return "Eligible based on available information for the listed duplicate reason only. The licensing authority decides.";
  return "Potentially eligible. This checks one prerequisite only. Other conditions may apply.";
}
export function scan(raw: string, now = new Date()) {
  const text = raw.replace(/\s+/g, " ");
  const kind = [
    ["Income certificate", /income certificate/i],
    ["Form LLD", /form\s*[-:]?\s*LLD/i],
    ["Aadhaar", /aadhaar/i],
    ["Study records", /bonafide|study certificate/i],
    ["SSC details", /ssc|secondary school/i],
  ] as const;
  const found = kind.filter(([, pattern]) => pattern.test(text));
  const warnings: string[] = [];
  if (found.length !== 1)
    warnings.push("Unknown or multiple document types. Review manually.");
  if (!/name\s*[:\-]?\s*[a-z]{2}/i.test(text))
    warnings.push("Name field not recognized");
  if (
    found.some(([name]) => name === "Income certificate") &&
    !/income.{0,25}\d/i.test(text)
  )
    warnings.push("Income figure not recognized");
  const dates = [
    ...text.matchAll(
      /(expir(?:y|es)|valid (?:until|upto|to)|issued?|date of issue)\s*(?:date)?\s*[:.-]?\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})/gi,
    ),
  ];
  let expiry = 0,
    issue = 0;
  for (const [_, label, d, m, y] of dates) {
    const value = Date.UTC(+y, +m - 1, +d);
    if (new Date(value).getUTCDate() !== +d || +m > 12 || +m === 0) {
      warnings.push("Invalid date");
      continue;
    }
    if (/issue/i.test(label)) issue = value;
    else expiry = value;
  }
  if (expiry && expiry + 86400000 <= now.getTime())
    warnings.push("Possible expiry");
  if (issue && expiry && issue > expiry)
    warnings.push("Issue date follows expiry");
  if (!expiry)
    warnings.push("No recognized expiry. Check manually if applicable.");
  return { kind: found.length === 1 ? found[0][0] : "Unclear", warnings };
}
