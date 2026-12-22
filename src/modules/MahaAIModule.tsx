import React, { useRef, useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Paperclip,
  Pause,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { useVoiceAssistant } from '../hooks/useVoice';
import { sendMahaAssistantMessage } from '../services/geminiService';
import type { ChatMessage } from '../types/maha';

const STARTER_PROMPTS = [
  'E roju em curry cheyyalo suggest chey',
  'Na daggara tomato, potato unnayi. Em vandachu?',
  'Vitamin D tablet deniki use chestaru?',
  'Add milk and curry leaves to my shopping list',
];

export const MahaAIModule: React.FC = () => {
  const {
    userData,
    geminiKey,
    setActiveModule,
    appendChatMessage,
    updateChatActionStatus,
    executeConfirmedAIAction,
    clearChatHistory,
  } = useMaha();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'te-IN' | 'en-IN' | 'en-US'>('en-IN');
  const [handsFree, setHandsFree] = useState(false);
  const [attachment, setAttachment] = useState<{ base64: string; mimeType: string; fileName: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const voice = useVoiceAssistant(userData?.profile.preferences.voiceRate ?? 1.0);

  if (!userData) return null;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setAttachment({ base64, mimeType: file.type || 'image/jpeg', fileName: file.name });
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (textOverride?: string, originalTranscript?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt && !attachment) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      text: prompt || `Shared attachment: ${attachment?.fileName}`,
      originalTranscript,
      attachmentName: attachment?.fileName,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };
    appendChatMessage(userMsg);
    setInput('');
    const currentAttachment = attachment;
    setAttachment(null);
    setSending(true);

    try {
      const result = await sendMahaAssistantMessage({
        apiKey: geminiKey,
        userPrompt: prompt,
        userData,
        attachment: currentAttachment ?? undefined,
      });

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        text: result.text,
        pendingActions: result.proposedActions.length > 0 ? result.proposedActions : undefined,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      appendChatMessage(assistantMsg);
      if (handsFree) {
        voice.speak(result.text, voiceLang);
      }
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        text: err instanceof Error ? err.message : 'Unable to reach Gemini API.',
        error: true,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      appendChatMessage(errMsg);
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceMic = () => {
    if (voice.isListening) {
      voice.stopListening();
      return;
    }
    voice.startListening(voiceLang, (finalText) => {
      // Preserve exact original transcript for review; never silently alter medicines/dosages
      setInput(finalText);
      if (handsFree) {
        void sendMessage(finalText, finalText);
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header & Voice Controls Bar */}
      <div className="maha-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--deity-accent)]" />
            <h2 className="font-display text-xl font-semibold">MAHA AI Companion</h2>
          </div>
          <p className="text-xs text-[var(--maha-text-muted)] mt-1">
            Understands English, Telugu (తెలుగు), and Roman Telugu · Always ready for your daily questions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Voice language"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value as typeof voiceLang)}
            className="px-3 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
          >
            <option value="en-IN">Voice: English (India)</option>
            <option value="te-IN">Voice: తెలుగు (Telugu)</option>
            <option value="en-US">Voice: English (US)</option>
          </select>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--maha-surface-alt)] text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={handsFree}
              onChange={(e) => setHandsFree(e.target.checked)}
              className="accent-[var(--deity-accent)]"
            />
            <span>Hands-free</span>
          </label>

          {userData.chatHistory.length > 0 && (
            <button
              type="button"
              onClick={clearChatHistory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Friendly BYOK Prompt when no Gemini API Key is saved yet */}
      {!geminiKey && (
        <div
          data-testid="missing-gemini-key-banner"
          className="maha-card-gold p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <p className="text-[var(--maha-text)] leading-relaxed">
            <strong>Connect your personal Gemini API Key:</strong> Paste your free Google AI Studio key in Settings to activate MAHA AI chat, voice actions, meal nutrition estimates, and medical report summaries.
          </p>
          <button
            type="button"
            onClick={() => setActiveModule('settings')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--deity-active-pill)' }}
          >
            Open Settings → AI Companion
          </button>
        </div>
      )}

      {/* Active TTS Playback Bar */}
      {voice.isSpeaking && (
        <div className="maha-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--deity-accent)]">
            <Volume2 className="w-4 h-4" />
            <span>{voice.isPaused ? 'Voice playback paused' : 'Reading aloud...'}</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-[var(--maha-text-muted)] flex items-center gap-1.5">
              <span>Speed</span>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={voice.speechRate}
                onChange={(e) => voice.setSpeechRate(Number(e.target.value))}
                className="w-20 accent-[var(--deity-accent)]"
              />
              <span className="font-mono-num">{voice.speechRate.toFixed(2)}x</span>
            </label>
            <button
              type="button"
              onClick={voice.isPaused ? voice.resumeSpeech : voice.pauseSpeech}
              className="p-1.5 rounded-lg bg-[var(--maha-surface-alt)] cursor-pointer"
              aria-label={voice.isPaused ? 'Resume voice' : 'Pause voice'}
            >
              {voice.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={voice.stopSpeech}
              className="p-1.5 rounded-lg bg-[var(--maha-surface-alt)] cursor-pointer"
              aria-label="Stop voice"
            >
              <Square className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Conversation Feed */}
      <div className="maha-card p-5 min-h-[340px] max-h-[520px] overflow-y-auto space-y-4">
        {userData.chatHistory.length === 0 ? (
          <div className="py-6 space-y-5">
            <div className="text-center max-w-md mx-auto">
              <p className="font-display text-lg font-semibold">Ask MAHA anything in Telugu or English</p>
              <p className="text-xs text-[var(--maha-text-muted)] mt-1">
                Ask for curry suggestions, upload a meal photo or report, or say &ldquo;Add milk to my shopping list&rdquo;. Important actions always ask your confirmation before saving.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(prompt)}
                  className="p-3 rounded-xl text-left text-xs bg-[var(--maha-surface-alt)] hover:bg-[var(--deity-accent-soft)] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          userData.chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'text-white'
                    : msg.error
                    ? 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                    : 'bg-[var(--maha-surface-alt)] text-[var(--maha-text)]'
                }`}
                style={msg.role === 'user' ? { backgroundColor: 'var(--deity-accent)' } : undefined}
              >
                {msg.attachmentName && (
                  <p className="text-xs opacity-85 mb-1">Attachment: {msg.attachmentName}</p>
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {msg.originalTranscript && (
                  <p className="mt-1.5 pt-1.5 border-t border-white/20 text-[11px] opacity-85">
                    Voice transcript preserved: &ldquo;{msg.originalTranscript}&rdquo;
                  </p>
                )}

                {/* Proposed Structured Actions — Explicit User Confirmation Required */}
                {msg.pendingActions && msg.pendingActions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[var(--maha-border)] space-y-2">
                    <p className="text-xs font-semibold text-[var(--deity-accent)]">
                      Please confirm before saving:
                    </p>
                    {msg.pendingActions.map((act) => (
                      <div
                        key={act.id}
                        className="p-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <span className="text-xs text-[var(--maha-text)]">{act.summary}</span>
                        {act.status === 'pending' ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const res = executeConfirmedAIAction(act);
                                updateChatActionStatus(msg.id, act.id, res.ok ? 'confirmed' : 'failed');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--deity-accent)' }}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Confirm &amp; Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateChatActionStatus(msg.id, act.id, 'cancelled')}
                              className="px-2 py-1 rounded-lg text-xs border border-[var(--maha-border)] text-[var(--maha-text-muted)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            {act.status === 'confirmed'
                              ? 'Saved'
                              : act.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Save failed'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--maha-text-muted)]">
                <span>{msg.timestamp}</span>
                {msg.role === 'assistant' && !msg.error && (
                  <button
                    type="button"
                    onClick={() => voice.speak(msg.text, voiceLang)}
                    className="inline-flex items-center gap-1 hover:text-[var(--deity-accent)] cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Read aloud</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="text-xs text-[var(--maha-text-muted)]">MAHA is thinking gently...</div>
        )}
      </div>

      {/* Composer with Large Voice Mic & Multimodal Upload */}
      <div className="maha-card p-4 space-y-3">
        {voice.voiceError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{voice.voiceError}</p>
        )}
        {voice.isListening && (
          <p className="text-xs font-medium text-[var(--deity-accent)]">
            Listening ({voiceLang})... {voice.transcript || 'Speak now'}
          </p>
        )}
        {attachment && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--maha-surface-alt)] text-xs">
            <span>Attached: {attachment.fileName}</span>
            <button
              type="button"
              aria-label="Remove attachment"
              onClick={() => setAttachment(null)}
              className="text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex items-center gap-2.5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFilePick}
            className="hidden"
          />
          <button
            type="button"
            aria-label="Attach meal photo or medical report PDF"
            onClick={() => fileInputRef.current?.click()}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--maha-border)] flex items-center justify-center text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={voice.isListening ? 'Stop voice recording' : 'Start voice input'}
            onClick={toggleVoiceMic}
            className={`min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              voice.isListening
                ? 'bg-rose-600 text-white'
                : 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
            }`}
          >
            {voice.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            aria-label="Message MAHA AI"
            disabled={sending}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or speak in English, Telugu, or Roman Telugu..."
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={sending || (!input.trim() && !attachment)}
            className="min-w-[44px] min-h-[44px] px-4 rounded-xl text-white font-medium text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
