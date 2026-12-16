"use client";

import { useEffect, useState } from "react";
import { authFetch } from "../lib/authFetch";
import Button from "./Button";
import Card from "./Card";

export default function PartyChat({ partyId }) {
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [canSend, setCanSend] = useState(false);
  const [sending, setSending] = useState(false);
  const url = '/api/parties/' + partyId + '/chat';

  useEffect(() => {
    const request = new AbortController();
    let timer;

    async function loadMessages() {
      try {
        const response = await authFetch(url, { signal: request.signal });
        if (request.signal.aborted) {
          return;
        }
        if ([401, 403, 404].includes(response.status)) {
          setMessages([]);
          setMembers([]);
          setCanSend(false);
        }
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error);
        }
        if (request.signal.aborted) {
          return;
        }
        setMessages(data.messages);
        setMembers(data.members);
        setCanSend(true);
        setError("");
      } catch (err) {
        if (!request.signal.aborted) {
          setError(err.message || "Could not load chat.");
        }
      } finally {
        if (!request.signal.aborted) {
          timer = setTimeout(loadMessages, 1000);
        }
      }
    }

    loadMessages();
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [url]);

  async function sendMessage(event) {
    event.preventDefault();
    const messageText = text.trim();
    if (!canSend || sending || !messageText) {
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const response = await authFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: messageText })
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      setText("");
    } catch (err) {
      setSendError(err.message || "Could not send message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Card title="Party chat">
      {error && <p className="field-error">{error}</p>}
      {members.length > 0 && (
        <ul aria-label="Party members">
          {members.map((member) => <li key={member.id}>{member.name}</li>)}
        </ul>
      )}
      <ul>
        {messages.map((message) => (
          <li key={message.id}><strong>{message.name}:</strong> {message.text}</li>
        ))}
      </ul>
      {canSend && (
        <form onSubmit={sendMessage}>
          <label htmlFor="partyMessage">Message</label>
          <input id="partyMessage" value={text} maxLength={500} disabled={sending}
            onChange={(event) => setText(event.target.value)} />
          <Button type="submit" disabled={sending || !text.trim()}>Send</Button>
          {sendError && <p className="field-error">{sendError}</p>}
        </form>
      )}
    </Card>
  );
}
