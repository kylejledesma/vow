import { logger } from '../logger.js';
import { config } from '../config.js';

export interface SmsAdapter {
  sendRecoveryCode(to: string, code: string): Promise<void>;
}

class ConsoleSmsAdapter implements SmsAdapter {
  async sendRecoveryCode(to: string, code: string): Promise<void> {
    logger.info({ to, code }, '[dev sms] recovery code');
  }
}

class TwilioSmsAdapter implements SmsAdapter {
  async sendRecoveryCode(to: string, code: string): Promise<void> {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioAccountSid}/Messages.json`;
    const body = new URLSearchParams({
      To: to,
      From: config.twilioFromNumber,
      Body: `Your recovery code is ${code}. It expires in 10 minutes.`,
    });
    const auth = Buffer.from(`${config.twilioAccountSid}:${config.twilioAuthToken}`).toString(
      'base64',
    );
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (!res.ok) {
      throw new Error(`Twilio send failed: ${res.status}`);
    }
  }
}

export const smsAdapter: SmsAdapter =
  config.smsDriver === 'twilio' ? new TwilioSmsAdapter() : new ConsoleSmsAdapter();
