import { WebSocketServer } from 'ws';
import { recommendBestSlots, getDoctorSuggestions, createChatbotAppointment } from './services/ai.service.js';

let wss;

export const initWebSocket = (server) => {
  wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    ws.on('message', async (message) => {
      try {
        const raw = message.toString();
        let data = null;

        try {
          data = JSON.parse(raw);
        } catch {
          data = { type: 'chatbot', message: raw };
        }

        if (data?.type === 'ai-recommendation') {
          const recommendation = await recommendBestSlots(data.doctorId);
          ws.send(JSON.stringify({ type: 'ai-recommendation', payload: recommendation }));
          return;
        }

        if (data?.type === 'chatbot' || data?.message) {
          if (data?.type === 'chatbot' && data?.doctorId && data?.timeSlot) {
            const booking = await createChatbotAppointment(data.doctorId, data.timeSlot, data.patientId, data.reason || 'Booked via chatbot');
            ws.send(JSON.stringify({
              type: 'chatbot',
              reply: `Your appointment is confirmed. Please come on ${new Date(booking.appointment.timeSlot).toLocaleString()}.`,
              appointment: booking.appointment,
            }));
            return;
          }

          const suggestion = await getDoctorSuggestions(data?.message || raw || '');
          const reply = {
            type: 'chatbot',
            reply: suggestion.type === 'symptom'
              ? `I can help with that. ${suggestion.message}`
              : suggestion.type === 'booking'
                ? `Absolutely. ${suggestion.message}`
                : `Hello! I can help you book a visit. ${suggestion.message}`,
            doctors: suggestion.doctors || [],
            nextPrompt: suggestion.nextPrompt,
            intent: suggestion.type,
          };
          ws.send(JSON.stringify(reply));
          return;
        }

        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Unsupported message type' } }));
      } catch (error) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: error.message } }));
      }
    });
  });
};

export const broadcastToClients = (payload) => {
  if (!wss) return;
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(message);
    }
  }
};
