export interface ParsedMfsSms {
  provider: "bkash" | "nagad";
  trxId: string;
  amount: number;
  senderPhone: string;
  reference: string | null;
  timestamp: string;
}

export function parseBkashSms(smsText: string): ParsedMfsSms | null {
  const trxMatch = smsText.match(/TrxID\s+([A-Z0-9]+)/i);
  const amountMatch = smsText.match(/Tk\s*([\d,]+(?:\.\d{1,2})?)/i);
  const phoneMatch = smsText.match(/from\s+(\+?8801\d{9}|01\d{9})/i);
  const refMatch = smsText.match(/Ref\s+([^\s.]+)/i);

  if (!trxMatch || !amountMatch || !phoneMatch) return null;

  const rawPhone = phoneMatch[1].startsWith("01") ? `+88${phoneMatch[1]}` : phoneMatch[1].startsWith("880") ? `+${phoneMatch[1]}` : phoneMatch[1];

  return {
    provider: "bkash",
    trxId: trxMatch[1].toUpperCase(),
    amount: Number(amountMatch[1].replace(/,/g, "")),
    senderPhone: rawPhone,
    reference: refMatch ? refMatch[1] : null,
    timestamp: new Date().toISOString(),
  };
}
