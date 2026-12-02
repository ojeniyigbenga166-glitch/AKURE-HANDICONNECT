import { useCallback, useEffect, useRef, useState } from "react";
import { api, getMessageStreamUrl, tokenStorage, UserSession } from "@/lib/api";

export interface MessageNotification {
  id: string;
  kind?: "message" | "job";
  conversationId: string;
  senderName: string;
  text: string;
  time: string;
  recipientRole: "client" | "artisan";
}

export interface RealtimeMessageEventPayload {
  type: "new_message" | "messages_read" | "offer_updated" | "new_job";
  conversation_id?: number;
  recipient_role?: "client" | "artisan";
  sender_role?: "client" | "artisan";
  reader_id?: number;
  job_title?: string;
  job?: {
    id: number;
    title: string;
    category_name?: string;
    district_name?: string;
    budget_min?: number;
    budget_max?: number;
    created_at?: string;
  };
  message?: {
    id: number;
    sender: number;
    sender_name: string;
    message_type: "text" | "offer";
    text: string;
    offer_price: number | null;
    offer_eta: string;
    offer_status: "none" | "pending" | "accepted" | "declined";
    offer_job: number | null;
    is_read: boolean;
    created_at: string;
  };
}

export function useRealtimeMessages(currentUser: UserSession | null) {
  const [totalUnread, setTotalUnread] = useState(0);
  const [clientUnread, setClientUnread] = useState(0);
  const [artisanUnread, setArtisanUnread] = useState(0);
  const [notification, setNotification] = useState<MessageNotification | null>(null);

  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const hideTimerRef = useRef<number | null>(null);
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const dismissNotification = useCallback(() => {
    setNotification(null);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const showPopupNotification = useCallback((item: MessageNotification) => {
    setNotification(item);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setNotification(null);
      hideTimerRef.current = null;
    }, 6500);
  }, []);

  const refreshUnreadSummary = useCallback(async () => {
    if (!tokenStorage.getAccessToken() || !currentUserRef.current) return;
    const res = await api.messaging.getUnreadSummary();
    if (!res.data) return;

    setTotalUnread(Number(res.data.total_unread) || 0);
    setClientUnread(Number(res.data.client_unread) || 0);
    setArtisanUnread(Number(res.data.artisan_unread) || 0);

    const latest = res.data.latest_unread;
    if (latest) {
      const msgKey = String(latest.id);
      if (!seenMessageIdsRef.current.has(msgKey)) {
        seenMessageIdsRef.current.add(msgKey);
        showPopupNotification({
          id: msgKey,
          conversationId: String(latest.conversation_id),
          senderName: latest.sender_name || "New Message",
          text: latest.text || "",
          time: latest.created_at
            ? new Date(latest.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "Now",
          recipientRole: latest.recipient_role || "client",
        });
      }
    }
  }, [showPopupNotification]);

  useEffect(() => {
    if (!currentUser?.id || !tokenStorage.getAccessToken()) {
      setTotalUnread(0);
      setClientUnread(0);
      setArtisanUnread(0);
      setNotification(null);
      seenMessageIdsRef.current.clear();
      return;
    }

    // Initial summary load (seed seen IDs silently so initial page load doesn't popup old unreads as "just arrived" unless desired)
    api.messaging.getUnreadSummary().then((res) => {
      if (res.data) {
        setTotalUnread(Number(res.data.total_unread) || 0);
        setClientUnread(Number(res.data.client_unread) || 0);
        setArtisanUnread(Number(res.data.artisan_unread) || 0);
        if (res.data.latest_unread?.id) {
          seenMessageIdsRef.current.add(String(res.data.latest_unread.id));
        }
      }
    });

    const handleRefreshEvent = () => {
      refreshUnreadSummary();
    };
    window.addEventListener("akure:refresh_unread", handleRefreshEvent);

    let es: EventSource | null = null;
    let sseOpen = false;
    let reconnectTimeout: number | null = null;
    let disposed = false;

    const connectSse = () => {
      if (disposed) return;
      const token = tokenStorage.getAccessToken();
      if (!token || typeof EventSource === "undefined") return;

      es = new EventSource(getMessageStreamUrl(token));

      es.addEventListener("connected", () => {
        sseOpen = true;
      });

      es.addEventListener("message", (evt: MessageEvent) => {
        try {
          const payload: RealtimeMessageEventPayload = JSON.parse(evt.data);
          if (payload.type === "new_message" && payload.message) {
            const msg = payload.message;
            const msgId = String(msg.id);
            const meId = String(currentUserRef.current?.id ?? "");
            const isIncoming = String(msg.sender) !== meId;

            window.dispatchEvent(new CustomEvent("akure:realtime_message", { detail: payload }));

            if (isIncoming && !seenMessageIdsRef.current.has(msgId)) {
              seenMessageIdsRef.current.add(msgId);
              if (seenMessageIdsRef.current.size > 300) {
                const first = seenMessageIdsRef.current.values().next().value;
                if (first) seenMessageIdsRef.current.delete(first);
              }
              showPopupNotification({
                id: msgId,
                conversationId: String(payload.conversation_id),
                senderName: msg.sender_name || "Akure User",
                text: msg.message_type === "offer" ? `Custom Offer: ₦${Number(msg.offer_price || 0).toLocaleString()} — ${msg.text}` : msg.text,
                time: msg.created_at
                  ? new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "Now",
                recipientRole: payload.recipient_role || "client",
              });
            }
            refreshUnreadSummary();
          } else if (payload.type === "messages_read") {
            window.dispatchEvent(new CustomEvent("akure:messages_read", { detail: payload }));
            refreshUnreadSummary();
          } else if (payload.type === "offer_updated") {
            window.dispatchEvent(new CustomEvent("akure:offer_updated", { detail: payload }));
          } else if (payload.type === "new_job" && payload.job) {
            const job = payload.job;
            const jobKey = `job-${job.id}`;
            window.dispatchEvent(new CustomEvent("akure:new_job", { detail: job }));
            if (!seenMessageIdsRef.current.has(jobKey)) {
              seenMessageIdsRef.current.add(jobKey);
              const budgetText =
                job.budget_min || job.budget_max
                  ? `₦${Number(job.budget_min || 0).toLocaleString()}–₦${Number(
                      job.budget_max || job.budget_min || 0
                    ).toLocaleString()}`
                  : "Open Budget";
              showPopupNotification({
                id: jobKey,
                kind: "job",
                conversationId: "",
                senderName: `New ${job.category_name || "Service"} Job`,
                text: `${job.title} · ${job.district_name || "Akure"} · ${budgetText}`,
                time: job.created_at
                  ? new Date(job.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "Now",
                recipientRole: "artisan",
              });
            }
          }
        } catch {
          // ignore malformed SSE frame
        }
      });

      es.onerror = () => {
        sseOpen = false;
        es?.close();
        es = null;
        if (!disposed && !reconnectTimeout) {
          reconnectTimeout = window.setTimeout(() => {
            reconnectTimeout = null;
            connectSse();
          }, 3000);
        }
      };
    };

    connectSse();

    // Resilient sync when SSE is closed/reconnecting or window regains focus
    const pollInterval = window.setInterval(() => {
      if (!sseOpen) {
        refreshUnreadSummary();
      }
    }, 5000);

    const onFocus = () => refreshUnreadSummary();
    window.addEventListener("focus", onFocus);

    return () => {
      disposed = true;
      window.removeEventListener("akure:refresh_unread", handleRefreshEvent);
      window.removeEventListener("focus", onFocus);
      window.clearInterval(pollInterval);
      if (reconnectTimeout) window.clearTimeout(reconnectTimeout);
      if (es) es.close();
    };
  }, [currentUser?.id, refreshUnreadSummary, showPopupNotification]);

  return {
    totalUnread,
    clientUnread,
    artisanUnread,
    notification,
    dismissNotification,
    refreshUnreadSummary,
  };
}
