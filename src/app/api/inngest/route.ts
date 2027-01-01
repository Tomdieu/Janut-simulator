import { serve } from 'inngest/next';
import {
  sendMailToUserAfterSignUp,
  sendPasswordResetCode,
} from '@/inngest/functions';
import { inngest } from '@/inngest/inngest';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [sendMailToUserAfterSignUp, sendPasswordResetCode],
});
