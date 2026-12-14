'use server'

async function sendTelegramMessageToChat(message: string, chatId: string | undefined) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token || !chatId) {
    throw new Error('Variables de entorno de Telegram no configuradas.');
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML', // Opcional: permite negritas (<b>), cursivas (<i>), etc.
    }),
  });

  let data: { ok?: boolean; description?: string };
  try {
    data = await response.json();
  } catch {
    throw new Error(`Telegram respondió sin JSON válido (HTTP ${response.status}).`);
  }

  if (!data.ok) {
    throw new Error(`Error de Telegram: ${data.description}`);
  }

  return { success: true };
}

export async function sendTelegramMessage(message: string) {
  return sendTelegramMessageToChat(message, process.env.TELEGRAM_CHAT_ID);
}

export async function sendTelegramAttendanceChannel(message: string) {
  return sendTelegramMessageToChat(message, process.env.TELEGRAM_CHANNEL_ATTENDANCE);
}