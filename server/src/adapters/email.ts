import { logger } from '../logger.js';
import { config } from '../config.js';

export interface EmailAdapter {
  sendRecoveryCode(to: string, code: string): Promise<void>;
}

class ConsoleEmailAdapter implements EmailAdapter {
  async sendRecoveryCode(to: string, code: string): Promise<void> {
    logger.info({ to, code }, '[dev email] recovery code');
  }
}

class ResendEmailAdapter implements EmailAdapter {
  async sendRecoveryCode(to: string, code: string): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Party of Honor <onboarding@resend.dev>',
        to,
        subject: 'Your recovery code',
        text: `Your recovery code is ${code}. It expires in 10 minutes.`,
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend send failed: ${res.status}`);
    }
  }
}

export const emailAdapter: EmailAdapter =
  config.emailDriver === 'resend' ? new ResendEmailAdapter() : new ConsoleEmailAdapter();
