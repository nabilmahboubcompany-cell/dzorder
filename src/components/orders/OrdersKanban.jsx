import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { formatDate, formatMoney, statusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";

const COLUMNS = ["new", "pending", "confirmed", "preparing", "shipped", "delivered", "cancelled"];

export default function OrdersKanban({ orders, counts = {}, onOpen, onMove, canWriteOrders = false }) {
  const handleDragEnd = (result) => {
    const { draggableId, source, destination } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;
    const order = orders.find((item) => item.id === draggableId);
    if (!order || !onMove) return;
    onMove(order, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {COLUMNS.map((status) => {
          const columnOrders = orders.filter((order) => order.status === status);
          const meta = statusMeta(status);
          return (
            <div key={status} className="flex w-[264px] shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between gap-2 border-b border-border bg-paper-2 px-3 py-2.5">
                <span className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                  <span className={cn("h-2 w-2 rounded-full border", meta.tone)} />
                  {meta.label}
                </span>
                <span className="num rounded-full bg-paper-3 px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                  {counts[status] ?? columnOrders.length}
                </span>
              </div>

              <Droppable droppableId={status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "max-h-[560px] min-h-[120px] space-y-2 overflow-y-auto p-2 transition-colors",
                      snapshot.isDraggingOver && "bg-accent/50",
                    )}
                  >
                    {columnOrders.length === 0 && !snapshot.isDraggingOver ? (
                      <p className="py-6 text-center text-[11px] text-muted-foreground">لا توجد طلبات</p>
                    ) : null}

                    {columnOrders.map((order, index) => (
                      <Draggable key={order.id} draggableId={order.id} index={index} isDragDisabled={!canWriteOrders}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={cn(
                              "rounded-md border border-border bg-card p-2.5 text-right transition-colors",
                              dragSnapshot.isDragging
                                ? "border-primary shadow-lift ring-2 ring-primary/20"
                                : "hover:border-line-strong hover:bg-paper-2/70",
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => onOpen?.(order)}
                              className="w-full text-right"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="num text-[11px] font-semibold text-muted-foreground">{order.order_number}</p>
                                <span className="text-[10px] text-muted-foreground">{formatDate(order.created_date)}</span>
                              </div>
                              <p className="mt-1 truncate text-[13px] font-semibold text-foreground">{order.customer_name}</p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {order.wilaya_name || "—"}
                                {order.municipality ? ` — ${order.municipality}` : ""}
                              </p>
                              <p className="num mt-1.5 text-[13px] font-bold text-foreground">{formatMoney(order.total)}</p>
                            </button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{canWriteOrders ? "اسحب بطاقة الطلب إلى عمود آخر لتغيير حالته." : "وضع العرض فقط — لا تملك صلاحية تغيير حالة الطلب."}</p>
    </DragDropContext>
  );
}