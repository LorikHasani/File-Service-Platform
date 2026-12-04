import type { SupabaseClient } from '@supabase/supabase-js';

// Shared by api/stripe-webhook.ts and api/verify-session.ts. The leading
// underscore keeps Vercel from serving this file as an endpoint.
//
// The admin is emailed by whichever of the two paths actually adds the
// balance (add_stripe_credits() returns 'credits_added' to exactly one of
// them), so the notification goes out even when the Stripe webhook is not
// delivered, and never twice.

const RESEND_API_KEY = process.env.RESEND_API_KEY!;
const BRAND_NAME = 'ChipTuneFiles';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const SITE_URL = process.env.SITE_URL || 'https://chiptunefiles.com';
const FROM_EMAIL = process.env.FROM_EMAIL || `${BRAND_NAME} <onboarding@resend.dev>`;
const LOGO_URL = `${SITE_URL}/logo.png`;

export async function sendTopupAdminEmail(
  supabase: SupabaseClient,
  userId: string,
  credits: number,
  packageName: string,
  amountPaid: number
): Promise<void> {
  try {
    if (!ADMIN_EMAIL) {
      console.warn('ADMIN_EMAIL is not set: no admin email for this top-up');
      return;
    }

    const { data: client } = await supabase
      .from('profiles')
      .select('contact_name, email')
      .eq('id', userId)
      .single();

    const clientName = client?.contact_name || 'Unknown';
    const clientEmail = client?.email || 'Unknown';
    const accent = '#dc2626';
    const footer = `
        </td></tr>
        <tr><td style="padding:30px 10px 0;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="vertical-align:middle;">
                <p style="margin:0 0 4px;font-size:13px;color:#333;">
                  <strong style="color:${accent};">${BRAND_NAME}</strong>
                </p>
              </td>
              <td style="vertical-align:middle;text-align:right;width:80px;">
                <img src="${LOGO_URL}" alt="${BRAND_NAME}" style="height:45px;max-width:80px;" />
              </td>
            </tr>
          </table>
        </td></tr>`;

  const adminHtml = `
<!DOCTYPE html><html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f0f0f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f0f0;padding:40px 20px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
      <tr><td style="background-color:#ffffff;border-radius:12px;padding:40px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <h1 style="margin:0 0 24px;color:${accent};font-size:24px;font-weight:900;text-transform:uppercase;">NEW BALANCE TOP-UP</h1>
        <p style="margin:0 0 24px;color:#333;font-size:15px;">A client has topped up their balance on <strong>${BRAND_NAME}</strong>.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;border:1px solid #eee;border-radius:8px;">
          <tr style="background-color:#f9f9f9;"><td style="padding:12px 16px;font-weight:600;color:#666;font-size:13px;">CLIENT</td><td style="padding:12px 16px;color:#333;font-size:14px;">${clientName} (${clientEmail})</td></tr>
          <tr><td style="padding:12px 16px;font-weight:600;color:#666;font-size:13px;border-top:1px solid #eee;">PACKAGE</td><td style="padding:12px 16px;color:#333;font-size:14px;border-top:1px solid #eee;">${packageName}</td></tr>
          <tr style="background-color:#f9f9f9;"><td style="padding:12px 16px;font-weight:600;color:#666;font-size:13px;border-top:1px solid #eee;">ADDED TO BALANCE</td><td style="padding:12px 16px;color:#22c55e;font-size:14px;font-weight:700;border-top:1px solid #eee;">+&euro;${credits.toFixed(2)}</td></tr>
          <tr><td style="padding:12px 16px;font-weight:600;color:#666;font-size:13px;border-top:1px solid #eee;">AMOUNT PAID</td><td style="padding:12px 16px;color:#333;font-size:14px;font-weight:700;border-top:1px solid #eee;">&euro;${amountPaid.toFixed(2)}</td></tr>
        </table>
        <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="left" style="padding:8px 0 0;">
          <a href="${SITE_URL}/admin/users" style="display:inline-block;background-color:${accent};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:14px 32px;border-radius:8px;">&rarr; Log in to portal</a>
        </td></tr></table>
        ${footer}
    </table>
  </td></tr>
</table>
</body></html>`;

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${RESEND_API_KEY}` },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: ADMIN_EMAIL,
        subject: `Balance top-up — ${clientName} added €${credits.toFixed(2)} — ${BRAND_NAME}`,
        html: adminHtml,
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend error: ${JSON.stringify(await response.json())}`);
    }
    console.log(`Top-up admin email sent to ${ADMIN_EMAIL}`);
  } catch (err: any) {
    // Never fail the purchase over a notification.
    console.error('Failed to send top-up admin email:', err?.message || err);
  }
}
