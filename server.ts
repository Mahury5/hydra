import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { GameEngine } from './server/gameEngine.ts';
import type { ClientToServerMessage } from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, game: 'Mafia 3ZZ0' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const engine = new GameEngine();

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as ClientToServerMessage;
        if (!msg || typeof msg.type !== 'string') return;

        switch (msg.type) {
          case 'create_room':
            engine.handleCreateRoom(ws, msg.playerName || 'Host');
            break;
          case 'join_room':
            engine.handleJoinRoom(ws, msg.roomCode || '', msg.playerName || 'Player', msg.sessionToken);
            break;
          case 'update_settings':
            engine.handleUpdateSettings(ws, msg.settings || {});
            break;
          case 'apply_preset':
            engine.handleApplyPreset(ws, msg.preset);
            break;
          case 'randomize_roles':
            engine.handleRandomizeRoles(ws);
            break;
          case 'start_game':
            engine.handleStartGame(ws);
            break;
          case 'kick_player':
            engine.handleKickPlayer(ws, msg.targetPlayerId);
            break;
          case 'toggle_pause':
            engine.handleTogglePause(ws);
            break;
          case 'skip_phase':
            engine.handleSkipPhase(ws);
            break;
          case 'mark_reveal_ready':
            engine.handleMarkRevealReady(ws);
            break;
          case 'submit_night_action':
            engine.handleSubmitNightAction(ws, msg.targetId);
            break;
          case 'submit_mafia_kill_vote':
            engine.handleSubmitMafiaKillVote(ws, msg.targetId);
            break;
          case 'mayor_reveal':
            engine.handleMayorReveal(ws);
            break;
          case 'submit_vote':
            engine.handleSubmitVote(ws, msg.targetId);
            break;
          case 'submit_hunter_shot':
            engine.handleSubmitHunterShot(ws, msg.targetId);
            break;
          case 'send_chat':
            engine.handleSendChat(ws, msg.channel, msg.text || '');
            break;
          case 'return_to_lobby':
            engine.handleReturnToLobby(ws);
            break;
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      engine.handleDisconnect(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Mafia 3ZZ0 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
