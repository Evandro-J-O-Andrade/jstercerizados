import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Search, Send, MessageSquare, RefreshCw } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase';
import {
  connectRepository,
  createPrivateConnectInboxChannel,
  createPrivateConnectRoomChannel,
  isJseConnectEnabled,
} from '@/modules/connect';
import type {
  ConnectMessage,
  ConnectParticipant,
  ConnectRoom,
} from '@/modules/connect';

function roomLabel(room: ConnectRoom) {
  return room.title?.trim() || `Conversa ${room.id.slice(0, 8)}`;
}

function mergeRoomMessages(
  current: readonly ConnectMessage[],
  incoming: readonly ConnectMessage[],
  roomId: string,
): ConnectMessage[] {
  const byId = new Map<string, ConnectMessage>();
  for (const message of [...current, ...incoming]) {
    if (message.roomId === roomId) byId.set(message.id, message);
  }
  return [...byId.values()].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
}

export function ConnectInboxPage() {
  const [rooms, setRooms] = useState<ConnectRoom[]>([]);
  const [myRoomIds, setMyRoomIds] = useState<Set<string>>(new Set());
  const [selectedRoom, setSelectedRoom] = useState<ConnectRoom | null>(null);
  const [participants, setParticipants] = useState<ConnectParticipant[]>([]);
  const [messages, setMessages] = useState<ConnectMessage[]>([]);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sendingRoomIds, setSendingRoomIds] = useState<Set<string>>(new Set());
  const [claimingRoomId, setClaimingRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);
  const sendingRoomIdsRef = useRef<Set<string>>(new Set());
  const draftRevisionRef = useRef(0);
  const inboxLoadRevisionRef = useRef(0);
  const sending = selectedRoom ? sendingRoomIds.has(selectedRoom.id) : false;

  const loadInbox = useCallback(async () => {
    const loadRevision = ++inboxLoadRevisionRef.current;
    const isCurrentLoad = () => inboxLoadRevisionRef.current === loadRevision;

    if (!isJseConnectEnabled()) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [myRooms, queueRooms] = await Promise.all([
        connectRepository.listMyRooms(),
        connectRepository.listSupportQueue(),
      ]);
      if (!isCurrentLoad()) return;
      setMyRoomIds(new Set(myRooms.map((room) => room.id)));
      const byId = new Map(
        [...queueRooms, ...myRooms].map((room) => [room.id, room]),
      );
      setRooms([...byId.values()]);
      setSelectedRoom((current) =>
        current ? (byId.get(current.id) ?? current) : current,
      );
      setError(null);
    } catch (cause: unknown) {
      if (!isCurrentLoad()) return;
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível carregar o Inbox.',
      );
    } finally {
      if (isCurrentLoad()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();

    const supabase = getSupabaseClient();
    const channel = supabase
      ? createPrivateConnectInboxChannel(supabase, () => {
          void loadInbox();
        }).subscribe()
      : null;

    return () => {
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [loadInbox]);

  function selectRoom(room: ConnectRoom) {
    if (activeRoomIdRef.current === room.id) return;
    activeRoomIdRef.current = room.id;
    setParticipants([]);
    setMessages([]);
    draftRevisionRef.current += 1;
    setDraft('');
    setError(null);
    setConversationLoading(true);
    setSelectedRoom(room);
  }

  function updateDraft(value: string) {
    draftRevisionRef.current += 1;
    setDraft(value);
  }

  async function handleClaim(room: ConnectRoom) {
    const selectedAtClaimStart = activeRoomIdRef.current;
    setClaimingRoomId(room.id);
    setError(null);
    try {
      await connectRepository.claimRoom(room.id);
      const [myRooms, queueRooms] = await Promise.all([
        connectRepository.listMyRooms(),
        connectRepository.listSupportQueue(),
      ]);
      setMyRoomIds(new Set(myRooms.map((item) => item.id)));
      const byId = new Map(
        [...queueRooms, ...myRooms].map((item) => [item.id, item]),
      );
      setRooms([...byId.values()]);
      const claimedRoom = byId.get(room.id) ?? room;
      if (
        activeRoomIdRef.current === selectedAtClaimStart ||
        activeRoomIdRef.current === null
      ) {
        selectRoom(claimedRoom);
      } else if (activeRoomIdRef.current === room.id) {
        setSelectedRoom(claimedRoom);
      }
    } catch (cause: unknown) {
      if (
        activeRoomIdRef.current !== room.id &&
        activeRoomIdRef.current !== null
      )
        return;
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível assumir o atendimento.',
      );
    } finally {
      setClaimingRoomId(null);
    }
  }

  useEffect(() => {
    if (!selectedRoom || !isJseConnectEnabled()) return undefined;

    const roomId = selectedRoom.id;
    let cancelled = false;
    const isActiveRoom = () => !cancelled && activeRoomIdRef.current === roomId;
    const supabase = getSupabaseClient();
    setConversationLoading(true);
    setError(null);

    Promise.all([
      connectRepository.listParticipants(roomId),
      connectRepository.listMessages(roomId),
    ])
      .then(([nextParticipants, nextMessages]) => {
        if (isActiveRoom()) {
          setParticipants(nextParticipants);
          setMessages((current) =>
            mergeRoomMessages(current, nextMessages, roomId),
          );
        }
      })
      .catch((cause: unknown) => {
        if (!isActiveRoom()) return;
        if (!cancelled)
          setError(
            cause instanceof Error
              ? cause.message
              : 'Não foi possível carregar a conversa.',
          );
      })
      .finally(() => {
        if (isActiveRoom()) setConversationLoading(false);
      });

    const refreshMessages = async () => {
      try {
        const nextMessages = await connectRepository.listMessages(roomId);
        if (!isActiveRoom()) return;
        setMessages((current) =>
          mergeRoomMessages(current, nextMessages, roomId),
        );
      } catch (cause: unknown) {
        if (!isActiveRoom()) return;
        setError(
          cause instanceof Error
            ? cause.message
            : 'Falha ao atualizar as mensagens.',
        );
      }
    };

    const channel = supabase
      ? createPrivateConnectRoomChannel(supabase, roomId, () => {
          void refreshMessages();
        }).subscribe()
      : null;

    return () => {
      cancelled = true;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [selectedRoom]);

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    if (!normalizedSearch) return rooms;
    return rooms.filter((room) =>
      `${roomLabel(room)} ${room.type}`
        .toLocaleLowerCase()
        .includes(normalizedSearch),
    );
  }, [rooms, search]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRoom || !draft.trim()) return;
    const roomId = selectedRoom.id;
    if (sendingRoomIdsRef.current.has(roomId)) return;
    const content = draft.trim();
    const draftRevision = draftRevisionRef.current;
    const pendingRoomIds = new Set(sendingRoomIdsRef.current);
    pendingRoomIds.add(roomId);
    sendingRoomIdsRef.current = pendingRoomIds;
    setSendingRoomIds(pendingRoomIds);
    setError(null);
    try {
      const sentMessage = await connectRepository.sendMessage({
        roomId,
        content,
      });
      if (activeRoomIdRef.current === roomId) {
        setMessages((current) =>
          mergeRoomMessages(current, [sentMessage], roomId),
        );
        if (draftRevisionRef.current === draftRevision) {
          draftRevisionRef.current += 1;
          setDraft('');
        }
      }
    } catch (cause: unknown) {
      if (activeRoomIdRef.current !== roomId) return;
      setError(
        cause instanceof Error ? cause.message : 'Mensagem não persistida.',
      );
    } finally {
      const pendingRoomIds = new Set(sendingRoomIdsRef.current);
      pendingRoomIds.delete(roomId);
      sendingRoomIdsRef.current = pendingRoomIds;
      setSendingRoomIds(pendingRoomIds);
    }
  }

  if (!isJseConnectEnabled()) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-6 py-12">
        <section
          className="border-border bg-card w-full max-w-xl rounded-2xl border p-8 text-center shadow-sm"
          aria-labelledby="connect-disabled-title"
        >
          <MessageSquare
            className="text-muted-foreground mx-auto mb-4 h-10 w-10"
            aria-hidden="true"
          />
          <h1 id="connect-disabled-title" className="text-2xl font-semibold">
            J&S Connect indisponível
          </h1>
          <p className="text-muted-foreground mt-3">
            O Inbox será liberado somente após a homologação da RLS por
            participante e dos canais privados.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main
      className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl flex-col gap-4 px-4 py-6 lg:px-8"
      aria-labelledby="connect-inbox-title"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-primary text-sm font-medium">J&S Connect</p>
          <h1
            id="connect-inbox-title"
            className="text-3xl font-semibold tracking-tight"
          >
            Inbox
          </h1>
        </div>
        <button
          type="button"
          className="border-border inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
          onClick={() => void loadInbox()}
          disabled={loading}
          aria-busy={loading}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Atualizar
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-4 py-3 text-sm"
        >
          {error}
        </p>
      )}

      <section className="border-border bg-card grid min-h-[32rem] flex-1 overflow-hidden rounded-2xl border lg:grid-cols-[20rem_1fr]">
        <aside
          className="border-border border-b lg:border-r lg:border-b-0"
          aria-label="Conversas"
        >
          <div className="border-border border-b p-4">
            <label className="relative block">
              <span className="sr-only">Pesquisar conversas</span>
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pesquisar conversas"
                className="border-border bg-background focus:ring-primary w-full rounded-lg border py-2 pr-3 pl-9 text-sm outline-none focus:ring-2"
              />
            </label>
          </div>
          <div className="max-h-80 overflow-y-auto lg:max-h-[calc(100vh-15rem)]">
            {loading && (
              <p className="text-muted-foreground p-4 text-sm">
                Carregando conversas…
              </p>
            )}
            {!loading && filteredRooms.length === 0 && (
              <p className="text-muted-foreground p-4 text-sm">
                Nenhuma conversa autorizada encontrada.
              </p>
            )}
            {filteredRooms.map((room) => (
              <div
                key={room.id}
                className={`border-border hover:bg-muted/50 border-b px-4 py-3 transition-colors ${selectedRoom?.id === room.id ? 'bg-muted' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => selectRoom(room)}
                  className="block w-full text-left"
                >
                  <span className="block truncate font-medium">
                    {roomLabel(room)}
                  </span>
                  <span className="text-muted-foreground mt-1 block text-xs">
                    {room.type} · {room.status}
                  </span>
                </button>
                {!myRoomIds.has(room.id) && (
                  <button
                    type="button"
                    onClick={() => void handleClaim(room)}
                    disabled={claimingRoomId === room.id}
                    className="border-primary text-primary mt-2 rounded-md border px-2 py-1 text-xs disabled:opacity-50"
                  >
                    {claimingRoomId === room.id
                      ? 'Assumindo…'
                      : 'Assumir atendimento'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </aside>

        <section
          className="flex min-h-[28rem] min-w-0 flex-col"
          aria-label="Mensagens"
        >
          {!selectedRoom && (
            <div className="text-muted-foreground flex flex-1 items-center justify-center p-8 text-center">
              Selecione uma conversa autorizada para consultar o histórico.
            </div>
          )}
          {selectedRoom && (
            <>
              <header className="border-border border-b px-5 py-4">
                <h2 className="font-semibold">{roomLabel(selectedRoom)}</h2>
                <p className="text-muted-foreground text-xs">
                  {participants.length} participante(s) autorizado(s)
                </p>
              </header>
              <div
                className="flex-1 space-y-3 overflow-y-auto p-5"
                aria-live="polite"
              >
                {conversationLoading && (
                  <p className="text-muted-foreground text-sm">
                    Carregando histórico…
                  </p>
                )}
                {!conversationLoading && messages.length === 0 && (
                  <p className="text-muted-foreground text-sm">
                    Nenhuma mensagem nesta conversa.
                  </p>
                )}
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className="border-border bg-background max-w-[42rem] rounded-xl border px-4 py-3"
                  >
                    <p className="text-sm break-words whitespace-pre-wrap">
                      {message.content}
                    </p>
                    <time
                      className="text-muted-foreground mt-2 block text-xs"
                      dateTime={message.createdAt}
                    >
                      {new Date(message.createdAt).toLocaleString('pt-BR')}
                    </time>
                  </article>
                ))}
              </div>
              <form
                onSubmit={handleSend}
                className="border-border border-t p-4"
              >
                <label className="sr-only" htmlFor="connect-message">
                  Mensagem
                </label>
                <div className="flex gap-2">
                  <textarea
                    id="connect-message"
                    value={draft}
                    onChange={(event) => updateDraft(event.target.value)}
                    rows={2}
                    maxLength={4000}
                    placeholder="Digite uma mensagem…"
                    className="border-border bg-background focus:ring-primary min-w-0 flex-1 resize-none rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="bg-primary text-primary-foreground self-end rounded-lg px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">Enviar mensagem</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </section>
    </main>
  );
}

export default ConnectInboxPage;
