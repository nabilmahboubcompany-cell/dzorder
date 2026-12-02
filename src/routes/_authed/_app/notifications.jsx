import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, CheckCheck, Loader2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/notification-fns";
import { NOTIFICATION_CATEGORIES, categoryTone, notificationMeta } from "@/lib/notification-types";
import { formatDateTime } from "@/lib/constants";
import { PageHeader, EmptyState, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/notifications")({
  component: NotificationsPage,
});

const CHIP = "inline-flex items-center rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors";

function NotificationsPage() {
  const queryClient = useQueryClient();
  const fetchNotifications = useServerFn(listNotifications);
  const markRead = useServerFn(markNotificationRead);
  const markAll = useServerFn(markAllNotificationsRead);
  const [category, setCategory] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["notification-center", category, unreadOnly],
    queryFn: () => fetchNotifications({ data: { category: category || undefined, unread_only: unreadOnly } }),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["notification-center"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const readMutation = useMutation({
    mutationFn: (id) => markRead({ data: { id } }),
    onSuccess: refresh,
    onError: (error) => toast.error(error?.message || "تعذّر التحديث"),
  });

  const allMutation = useMutation({
    mutationFn: () => markAll(),
    onSuccess: () => {
      refresh();
      toast.success("تم تعليم كل الإشعارات كمقروءة");
    },
    onError: (error) => toast.error(error?.message || "تعذّر التحديث"),
  });

  const notifications = data?.notifications ?? [];
  const unread = data?.unread ?? 0;
  const hidden = new Set(data?.hidden_categories ?? []);

  return (
    <div>
      <PageHeader
        title="الإشعارات"
        description={unread ? `${unread} إشعار غير مقروء` : "كل الإشعارات مقروءة"}
        action={
          <>
            <Button
              asChild
              variant="outline"
              className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
            >
              <Link to="/notification-settings">
                <Settings2 className="h-4 w-4" /> التفضيلات
              </Link>
            </Button>
            {unread ? (
              <Button
                variant="outline"
                onClick={() => allMutation.mutate()}
                disabled={allMutation.isPending}
                className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
              >
                <CheckCheck className="h-4 w-4" /> تعليم الكل كمقروء
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategory("")}
          className={cn(
            CHIP,
            category === ""
              ? "border-rail bg-rail text-white"
              : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
          )}
        >
          الكل
        </button>
        {NOTIFICATION_CATEGORIES.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setCategory(item.value)}
            className={cn(
              CHIP,
              category === item.value
                ? "border-rail bg-rail text-white"
                : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setUnreadOnly((value) => !value)}
          className={cn(
            CHIP,
            unreadOnly
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-muted-foreground hover:bg-paper-2 hover:text-foreground",
          )}
        >
          غير المقروءة
        </button>
      </div>

      {hidden.size ? (
        <p className="mb-3 rounded-lg border border-border bg-paper-2 px-3.5 py-2.5 text-[11.5px] text-muted-foreground">
          بعض فئات الإشعارات معطّلة من التفضيلات.{" "}
          <Link to="/notification-settings" className="font-semibold text-primary hover:underline">
            إدارة التفضيلات
          </Link>
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="لا توجد إشعارات"
          description="ستصلك تنبيهات الطلبات والمخزون والدعم والاشتراك هنا."
        />
      ) : (
        <Panel>
          <div className="divide-y divide-border">
            {notifications.map((notification) => {
              const meta = notificationMeta(notification.type);
              return (
                <div
                  key={notification.id}
                  className={cn(
                    "flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 transition-colors sm:px-5",
                    !notification.is_read ? "bg-accent/40" : "hover:bg-paper-2/60",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.is_read ? <span className="h-1.5 w-1.5 rounded-full bg-primary" /> : null}
                      <p className="text-[13px] font-semibold text-foreground">{notification.title}</p>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-[2px] text-[10px] font-medium",
                          categoryTone[meta.category] || categoryTone.platform,
                        )}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{notification.message}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/80">{formatDateTime(notification.created_date)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {notification.link ? (
                      <Link to={notification.link} className="text-[12px] font-semibold text-primary hover:underline">
                        عرض
                      </Link>
                    ) : null}
                    {!notification.is_read ? (
                      <button
                        type="button"
                        onClick={() => readMutation.mutate(notification.id)}
                        className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        تعليم كمقروء
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}
    </div>
  );
}