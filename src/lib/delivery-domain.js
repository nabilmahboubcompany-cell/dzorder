const round = (value) => Math.round(Number(value) || 0);

export function collectedAmount(shipment) {
  return Math.max(0, round(shipment?.collected_amount ?? shipment?.cod_amount));
}

export function shipmentOutstanding(shipment) {
  return Math.max(0, collectedAmount(shipment) - round(shipment?.transferred_amount));
}

export function isShipmentTransferComplete(shipment) {
  return shipmentOutstanding(shipment) === 0;
}

export function mapShipmentStatusToOrderStatus(status) {
  if (["shipped", "in_transit", "out_for_delivery"].includes(status)) return "shipped";
  if (status === "delivered") return "delivered";
  if (status === "returned") return "returned";
  if (status === "refused") return "refused";
  if (status === "cancelled") return "cancelled";
  return null;
}

export function calculateDriverSettlement(shipments, previouslySettledShipmentIds = []) {
  const alreadyCharged = new Set(previouslySettledShipmentIds);
  const eligible = shipments
    .map((shipment) => {
      const outstanding = shipmentOutstanding(shipment);
      return {
        ...shipment,
        outstanding,
        commission_due: alreadyCharged.has(shipment.id) ? 0 : round(shipment.driver_commission),
      };
    })
    .filter((shipment) => shipment.outstanding > 0);

  const codOutstanding = eligible.reduce((sum, shipment) => sum + shipment.outstanding, 0);
  const deliveryFees = eligible.reduce((sum, shipment) => sum + round(shipment.delivery_fee), 0);
  const commissionTotal = eligible.reduce((sum, shipment) => sum + shipment.commission_due, 0);

  return {
    shipments: eligible,
    ordersCount: eligible.length,
    codCollected: codOutstanding,
    deliveryFees,
    commissionTotal,
    netAmount: Math.max(0, codOutstanding - commissionTotal),
  };
}