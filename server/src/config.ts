function envBool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined) return fallback;
  return v === 'true' || v === '1';
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT ?? '3000', 10),
  databaseUrl: process.env.DATABASE_URL ?? '',
  sessionSecret: process.env.SESSION_SECRET ?? 'dev-secret-not-for-production',
  publicUrl: process.env.PUBLIC_URL ?? 'http://localhost:5173',
  setupToken: process.env.SETUP_TOKEN ?? '',
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? '',
  vapidSubject: process.env.VAPID_SUBJECT ?? 'mailto:dev@example.com',
  emailDriver: (process.env.EMAIL_DRIVER ?? 'console') as 'console' | 'resend',
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  smsDriver: (process.env.SMS_DRIVER ?? 'console') as 'console' | 'twilio',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? '',
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? '',
  storageDriver: (process.env.STORAGE_DRIVER ?? 'local') as 'local' | 's3',
  s3Bucket: process.env.S3_BUCKET ?? '',
  s3Region: process.env.S3_REGION ?? '',
  s3AccessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
  s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
  s3Endpoint: process.env.S3_ENDPOINT ?? '',
  // ENABLE_DEV_LOGIN is ignored outright in production, regardless of the env value.
  enableDevLogin: envBool('ENABLE_DEV_LOGIN', false) && process.env.NODE_ENV !== 'production',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  redrawModel: process.env.REDRAW_MODEL ?? 'claude-sonnet-5',
};
